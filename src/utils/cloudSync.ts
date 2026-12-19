import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  deleteObject,
  getDownloadURL,
  listAll,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import { auth, db, googleProvider, handleFirestoreError, OperationType, storage } from '../firebase';
import type {
  AttendanceStatus,
  GiftConfirmation,
  GuestItem,
  InvitationData,
  InvitationProject,
  RsvpSessionChoice,
  RsvpWish,
  TierId,
  UserSession,
} from '../types/invitation';
import { ASSET_IMAGES, TIER_PHOTO_LIMITS } from '../data/themes';
import { normalizeInvitationData } from './storage';
import { generateGuestQrToken, GIFT_CONFIRM_LIMITS } from './qrCheckIn';
import { compressDataUrlForCloud } from './imageResize';
import {
  checkPublicSubmissionCooldown,
  enforceFirestorePayloadBudget,
  recordPublicSubmission,
  resolveCloudSyncTarget,
  sanitizeVoucherLeadForCloud,
} from './syncPolicy';
import { isAdminEmail } from './accessControl';

const SAFE_SLUG_REGEX = /^[a-z0-9-]+$/;
const FIRESTORE_BATCH_CHUNK_SIZE = 400;
const WISH_COOLDOWN_MS = 15_000;
const GIFT_COOLDOWN_MS = 20_000;
const VOUCHER_COOLDOWN_MS = 30_000;

export function sanitizeCloudSlug(rawSlug: string): string {
  const cleaned = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (cleaned.length >= 2 && SAFE_SLUG_REGEX.test(cleaned)) {
    return cleaned;
  }
  return 'bagas-nadin';
}

function toIsoString(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string; mime: string } | null {
  const match = /^data:([a-z0-9.+\/-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const base64 = match[2];
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const rawSub = (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/g, '');
    const ext = rawSub === 'jpeg' ? 'jpg' : rawSub === 'mpeg' ? 'mp3' : rawSub || 'bin';
    return { blob: new Blob([bytes], { type: mime }), ext, mime };
  } catch {
    return null;
  }
}

async function tryUploadMediaToStorage(
  ownerUid: string,
  slug: string,
  slot: string,
  dataUrl: string
): Promise<string | null> {
  const parsed = dataUrlToBlob(dataUrl);
  if (!parsed) return null;

  const objectRef = storageRef(storage, `invitations/${ownerUid}/${slug}/${slot}.${parsed.ext}`);
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error('Storage upload timeout')), 6000);
  });

  try {
    await Promise.race([
      uploadBytes(objectRef, parsed.blob, {
        contentType: parsed.mime,
        cacheControl: 'public, max-age=31536000',
      }),
      timeoutPromise,
    ]);
    return await Promise.race([getDownloadURL(objectRef), timeoutPromise]);
  } catch {
    return null;
  }
}

/**
 * Prepares invitation media for cloud sync: prefers Firebase Storage CDN URLs for
 * uploaded photos & custom audio, falls back gracefully to compact JPEG compression,
 * and enforces a strict < 850 KB UTF-8 budget so documents never breach Firestore's 1 MiB cap.
 */
async function prepareInvitationDataForCloud(
  data: InvitationData,
  ownerUid: string,
  slug: string,
  tier: TierId
): Promise<{ cloudData: Record<string, unknown>; warnings: string[] }> {
  const clone = JSON.parse(JSON.stringify(data)) as InvitationData;
  const warnings: string[] = [];

  if (clone.customAudioDataUrl && clone.customAudioDataUrl.startsWith('data:')) {
    const uploadedAudioUrl = await tryUploadMediaToStorage(
      ownerUid,
      slug,
      'custom-audio',
      clone.customAudioDataUrl
    );
    if (uploadedAudioUrl) {
      clone.customAudioDataUrl = uploadedAudioUrl;
    } else if (clone.customAudioDataUrl.length > 140_000) {
      clone.customAudioDataUrl = null;
      warnings.push(
        'Audio kustom terlalu besar untuk disimpan langsung ke dokumen cloud; tetap aktif secara lokal di perangkat ini.'
      );
    }
  }

  if (clone.cover.coverPhoto.startsWith('data:image/')) {
    const uploadedCover = await tryUploadMediaToStorage(
      ownerUid,
      slug,
      'cover-photo',
      clone.cover.coverPhoto
    );
    if (uploadedCover) {
      clone.cover.coverPhoto = uploadedCover;
    } else {
      const compressed = await compressDataUrlForCloud(clone.cover.coverPhoto, 640, 68_000);
      clone.cover.coverPhoto =
        compressed.length <= 95_000 ? compressed : ASSET_IMAGES.coverJapandi;
    }
  }

  if (clone.couple_profile.groomPhoto.startsWith('data:image/')) {
    const uploadedGroom = await tryUploadMediaToStorage(
      ownerUid,
      slug,
      'groom-photo',
      clone.couple_profile.groomPhoto
    );
    if (uploadedGroom) {
      clone.couple_profile.groomPhoto = uploadedGroom;
    } else {
      const compressed = await compressDataUrlForCloud(clone.couple_profile.groomPhoto, 560, 58_000);
      clone.couple_profile.groomPhoto =
        compressed.length <= 85_000 ? compressed : ASSET_IMAGES.portraitGroom;
    }
  }

  if (clone.couple_profile.bridePhoto.startsWith('data:image/')) {
    const uploadedBride = await tryUploadMediaToStorage(
      ownerUid,
      slug,
      'bride-photo',
      clone.couple_profile.bridePhoto
    );
    if (uploadedBride) {
      clone.couple_profile.bridePhoto = uploadedBride;
    } else {
      const compressed = await compressDataUrlForCloud(clone.couple_profile.bridePhoto, 560, 58_000);
      clone.couple_profile.bridePhoto =
        compressed.length <= 85_000 ? compressed : ASSET_IMAGES.portraitBride;
    }
  }

  const maxPhotos = TIER_PHOTO_LIMITS[tier] ?? 8;
  const slicedPhotos = clone.gallery.photos.slice(0, maxPhotos);
  if (clone.gallery.photos.length > maxPhotos) {
    warnings.push(`Galeri disesuaikan dengan batas paket (${maxPhotos} foto).`);
  }

  const processedGallery = [];
  for (let i = 0; i < slicedPhotos.length; i += 1) {
    const photo = slicedPhotos[i];
    let url = photo.url;
    if (url.startsWith('data:image/')) {
      const uploadedGalleryUrl = await tryUploadMediaToStorage(
        ownerUid,
        slug,
        `gallery-${i + 1}-${photo.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'img'}`,
        url
      );
      if (uploadedGalleryUrl) {
        url = uploadedGalleryUrl;
      } else {
        const compressed = await compressDataUrlForCloud(url, 520, 48_000);
        url = compressed.length <= 68_000 ? compressed : ASSET_IMAGES.galleryVenue;
      }
    }
    processedGallery.push({ ...photo, url });
  }
  clone.gallery.photos = processedGallery;

  const budgeted = enforceFirestorePayloadBudget(clone, {
    cover: ASSET_IMAGES.coverJapandi,
    groom: ASSET_IMAGES.portraitGroom,
    bride: ASSET_IMAGES.portraitBride,
    gallery: ASSET_IMAGES.galleryVenue,
  });
  if (budgeted.warning) {
    warnings.push(budgeted.warning);
  }

  return {
    cloudData: budgeted.data as unknown as Record<string, unknown>,
    warnings,
  };
}

async function upsertPrivateDraftDoc(
  slug: string,
  ownerUid: string,
  themeId: string,
  cloudData: Record<string, unknown>
): Promise<void> {
  const privateDraftRef = doc(db, 'invitations', slug, 'private', 'draft');
  const existingPrivate = await getDoc(privateDraftRef);
  if (!existingPrivate.exists()) {
    await setDoc(privateDraftRef, {
      slug,
      ownerUid,
      themeId,
      data: cloudData,
      updatedAt: serverTimestamp(),
    });
  } else {
    await updateDoc(privateDraftRef, {
      themeId,
      data: cloudData,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function getCurrentAuthIdToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export function buildUserSessionFromFirebaseUser(user: User): UserSession {
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Pemilik Studio').trim();
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'KN';

  return {
    uid: user.uid,
    email: user.email || '',
    name: displayName,
    avatarInitials: initials,
    photoUrl: user.photoURL || null,
    authProvider: 'google',
    signedInAt: new Date().toISOString(),
  };
}

export function subscribeFirebaseAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleCloud(): Promise<UserSession> {
  const cred = await signInWithPopup(auth, googleProvider);
  const user = cred.user;
  const session = buildUserSessionFromFirebaseUser(user);

  if (user.emailVerified) {
    const userPath = `users/${user.uid}`;
    try {
      const ref = doc(db, 'users', user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          email: (user.email || '').slice(0, 254),
          displayName: session.name.slice(0, 120),
          photoUrl: user.photoURL ? user.photoURL.slice(0, 512) : null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          email: (user.email || '').slice(0, 254),
          displayName: session.name.slice(0, 120),
          photoUrl: user.photoURL ? user.photoURL.slice(0, 512) : null,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }

  return session;
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

/**
 * Publishes or updates the studio invitation in Cloud Firestore.
 * Draft edits on already-published invitations are isolated inside `/invitations/{slug}/private/draft`
 * so live public guests never see unfinished edits until explicit Publish.
 */
export async function syncInvitationToCloud(
  project: InvitationProject,
  publish: boolean
): Promise<{ slug: string; syncedAt: string; warnings: string[]; savedToPrivateDraft: boolean }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu untuk sinkronisasi cloud.');
  }

  const slug = sanitizeCloudSlug(project.slug);
  const path = `invitations/${slug}`;
  const ref = doc(db, 'invitations', slug);
  const sourceData = publish ? (project.publishedJson ?? project.draftJson) : project.draftJson;
  const { cloudData, warnings } = await prepareInvitationDataForCloud(
    sourceData,
    user.uid,
    slug,
    project.tier
  );

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingOwner = existingSnap.data()?.ownerUid;
      if (existingOwner && existingOwner !== user.uid) {
        throw new Error(
          `Slug "${slug}" sudah digunakan akun lain. Ubah tautan slug undangan Anda terlebih dahulu.`
        );
      }
    }

    const existingStatus: 'none' | 'draft' | 'published' = !existingSnap.exists()
      ? 'none'
      : existingSnap.data()?.status === 'published'
      ? 'published'
      : 'draft';

    const target = resolveCloudSyncTarget(existingStatus, publish);

    if (target === 'create_root') {
      const initialTier: TierId = isAdminEmail(user.email, user.emailVerified)
        ? project.tier
        : 'trial';
      await setDoc(ref, {
        slug,
        ownerUid: user.uid,
        status: publish ? 'published' : 'draft',
        tier: initialTier,
        themeId: sourceData.themeId,
        publishedVersion: publish ? Math.max(1, project.publishedVersion) : project.publishedVersion,
        data: cloudData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        ...(publish ? { publishedAt: serverTimestamp() } : {}),
      });
      if (publish) {
        await upsertPrivateDraftDoc(slug, user.uid, sourceData.themeId, cloudData);
      }
    } else if (target === 'update_root_draft') {
      await updateDoc(ref, {
        themeId: sourceData.themeId,
        data: cloudData,
        updatedAt: serverTimestamp(),
      });
    } else if (target === 'publish_root_and_sync_private_draft') {
      await updateDoc(ref, {
        status: 'published',
        themeId: sourceData.themeId,
        publishedVersion: Math.max(
          Number(existingSnap.data()?.publishedVersion || 0),
          Math.max(1, project.publishedVersion)
        ),
        publishedAt: serverTimestamp(),
        data: cloudData,
        updatedAt: serverTimestamp(),
      });
      await upsertPrivateDraftDoc(slug, user.uid, sourceData.themeId, cloudData);
    } else {
      // target === 'upsert_private_draft': keep published root untouched
      await upsertPrivateDraftDoc(slug, user.uid, sourceData.themeId, cloudData);
    }

    return {
      slug,
      syncedAt: new Date().toISOString(),
      warnings,
      savedToPrivateDraft: target === 'upsert_private_draft',
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('Slug "')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function deleteSubcollectionInBatches(
  slug: string,
  subcollectionName: 'wishes' | 'giftConfirmations' | 'guests'
): Promise<void> {
  const colRef = collection(db, 'invitations', slug, subcollectionName);
  // Loop in chunks of 400 to stay well under Firestore's 500-op WriteBatch limit
  for (let round = 0; round < 25; round += 1) {
    const snap = await getDocs(query(colRef, limit(FIRESTORE_BATCH_CHUNK_SIZE)));
    if (snap.empty) break;
    const batch = writeBatch(db);
    snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
    if (snap.size < FIRESTORE_BATCH_CHUNK_SIZE) break;
  }
}

/**
 * Performs a clean cascade delete: wipes private draft, wishes, gift confirmations,
 * and guest records BEFORE deleting the parent invitation document (preserving parent-based
 * Firestore rule authorization), followed by best-effort Firebase Storage cleanup.
 */
export async function deleteCloudInvitation(rawSlug: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}`;
  try {
    // 1. Delete subcollections & private draft while parent document still exists for owner rules
    try {
      await deleteDoc(doc(db, 'invitations', slug, 'private', 'draft'));
    } catch {
      // Private draft may not exist on draft-only invitations
    }
    await deleteSubcollectionInBatches(slug, 'wishes');
    await deleteSubcollectionInBatches(slug, 'giftConfirmations');
    await deleteSubcollectionInBatches(slug, 'guests');

    // 2. Delete parent invitation document
    await deleteDoc(doc(db, 'invitations', slug));

    // 3. Best-effort Firebase Storage asset cleanup for this invitation folder
    try {
      const folderRef = storageRef(storage, `invitations/${user.uid}/${slug}`);
      const listing = await listAll(folderRef);
      if (listing.items.length > 0) {
        await Promise.allSettled(listing.items.map((itemRef) => deleteObject(itemRef)));
      }
    } catch {
      // Ignore when Storage bucket is unconfigured or folder is empty
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Safely migrates a cloud-synced invitation from `oldSlug` to `newSlug`:
 * 1. Verifies the target slug is not owned by another account.
 * 2. Copies root document, private draft, guests, wishes, and gift confirmations to the new slug.
 * 3. Deletes the old slug document & subcollections ONLY after the new slug is safely written.
 */
export async function migrateCloudInvitationSlug(
  rawOldSlug: string,
  updatedProject: InvitationProject
): Promise<{
  slug: string;
  syncedAt: string;
  migratedGuests: number;
  migratedWishes: number;
  migratedGifts: number;
  tierResetNotice: string | null;
}> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu untuk memindahkan tautan Cloud.');
  }

  const oldSlug = sanitizeCloudSlug(rawOldSlug);
  const newSlug = sanitizeCloudSlug(updatedProject.slug);
  if (oldSlug === newSlug) {
    return {
      slug: newSlug,
      syncedAt: updatedProject.cloudSyncedAt || new Date().toISOString(),
      migratedGuests: 0,
      migratedWishes: 0,
      migratedGifts: 0,
      tierResetNotice: null,
    };
  }

  const oldRef = doc(db, 'invitations', oldSlug);
  const newRef = doc(db, 'invitations', newSlug);
  const isAdmin = isAdminEmail(user.email, user.emailVerified);

  const newSnap = await getDoc(newRef);
  if (newSnap.exists()) {
    const existingOwner = newSnap.data()?.ownerUid;
    if (existingOwner && existingOwner !== user.uid) {
      throw new Error(
        `Slug "${newSlug}" sudah digunakan akun lain. Pilih nama tautan lain.`
      );
    }
    throw new Error(
      `Slug "${newSlug}" sudah dipakai oleh proyek Anda yang lain. Gunakan nama tautan berbeda.`
    );
  }

  const oldSnap = await getDoc(oldRef);
  if (!oldSnap.exists() || oldSnap.data()?.ownerUid !== user.uid) {
    // Old slug does not exist in cloud yet; just sync new slug cleanly
    const synced = await syncInvitationToCloud(
      updatedProject,
      updatedProject.status === 'published'
    );
    return {
      slug: synced.slug,
      syncedAt: synced.syncedAt,
      migratedGuests: 0,
      migratedWishes: 0,
      migratedGifts: 0,
      tierResetNotice: null,
    };
  }

  const oldData = oldSnap.data();
  const isPublished = oldData.status === 'published';
  const oldTier = (oldData.tier as TierId) || 'trial';
  const targetTier: TierId = isAdmin ? oldTier : 'trial';
  const tierResetNotice =
    !isAdmin && oldTier !== 'trial'
      ? `Tautan dipindahkan ke /u/${newSlug}. Hubungi pemilik untuk mengaktifkan ulang paket ${oldTier.toUpperCase()} pada tautan baru ini.`
      : null;

  const { cloudData: rootCloudData } = await prepareInvitationDataForCloud(
    isPublished ? (updatedProject.publishedJson ?? updatedProject.draftJson) : updatedProject.draftJson,
    user.uid,
    newSlug,
    targetTier
  );

  // 1. Create new root invitation doc
  await setDoc(newRef, {
    slug: newSlug,
    ownerUid: user.uid,
    status: isPublished ? 'published' : 'draft',
    tier: targetTier,
    themeId: String(oldData.themeId || updatedProject.draftJson.themeId),
    publishedVersion: Number(oldData.publishedVersion || (isPublished ? 1 : 0)),
    data: rootCloudData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...(isPublished ? { publishedAt: serverTimestamp() } : {}),
  });

  // 2. Copy private draft if published
  if (isPublished) {
    const { cloudData: draftCloudData } = await prepareInvitationDataForCloud(
      updatedProject.draftJson,
      user.uid,
      newSlug,
      targetTier
    );
    await upsertPrivateDraftDoc(newSlug, user.uid, updatedProject.draftJson.themeId, draftCloudData);
  }

  // 3. Copy guests subcollection in chunked batches
  const oldGuestsSnap = await getDocs(
    query(collection(db, 'invitations', oldSlug, 'guests'), limit(500))
  );
  for (let i = 0; i < oldGuestsSnap.docs.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
    const chunk = oldGuestsSnap.docs.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((docSnap) => {
      const d = docSnap.data();
      batch.set(doc(db, 'invitations', newSlug, 'guests', docSnap.id), {
        name: String(d.name || 'Tamu Undangan').slice(0, 100),
        group: String(d.group || 'Tamu').slice(0, 60),
        phone: String(d.phone || '').slice(0, 24),
        sent: Boolean(d.sent),
        qrToken: String(d.qrToken || generateGuestQrToken(newSlug, String(d.name || 'Tamu'))),
        checkedInAt: typeof d.checkedInAt === 'string' ? d.checkedInAt.slice(0, 40) : null,
        tableLabel: typeof d.tableLabel === 'string' ? d.tableLabel.slice(0, 40) : '',
        isVip: Boolean(d.isVip),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }

  // 4. Copy wishes & giftConfirmations (only writable when new invitation is published)
  let migratedWishes = 0;
  let migratedGifts = 0;
  if (isPublished) {
    const oldWishesSnap = await getDocs(
      query(collection(db, 'invitations', oldSlug, 'wishes'), limit(200))
    );
    for (let i = 0; i < oldWishesSnap.docs.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
      const chunk = oldWishesSnap.docs.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((docSnap) => {
        const d = docSnap.data();
        const payload: Record<string, unknown> = {
          guestName: String(d.guestName || 'Tamu').slice(0, 80),
          attendance:
            d.attendance === 'hadir' || d.attendance === 'ragu' || d.attendance === 'tidak_hadir'
              ? d.attendance
              : 'hadir',
          guestCount: Math.max(0, Math.min(10, Math.trunc(Number(d.guestCount ?? 1)))),
          message: String(d.message || 'Selamat berbahagia').slice(0, 320),
          hidden: false,
          createdAt: serverTimestamp(),
        };
        if (
          d.sessionChoice === 'akad' ||
          d.sessionChoice === 'resepsi' ||
          d.sessionChoice === 'keduanya'
        ) {
          payload.sessionChoice = d.sessionChoice;
        }
        batch.set(doc(db, 'invitations', newSlug, 'wishes', docSnap.id), payload);
      });
      await batch.commit();
      migratedWishes += chunk.length;
    }

    const oldGiftsSnap = await getDocs(
      query(collection(db, 'invitations', oldSlug, 'giftConfirmations'), limit(200))
    );
    for (let i = 0; i < oldGiftsSnap.docs.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
      const chunk = oldGiftsSnap.docs.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((docSnap) => {
        const d = docSnap.data();
        batch.set(doc(db, 'invitations', newSlug, 'giftConfirmations', docSnap.id), {
          senderName: String(d.senderName || 'Pengirim').slice(0, GIFT_CONFIRM_LIMITS.senderNameMax),
          bankOrMethod: String(d.bankOrMethod || 'Transfer').slice(0, GIFT_CONFIRM_LIMITS.bankOrMethodMax),
          amount: String(d.amount || '-').slice(0, GIFT_CONFIRM_LIMITS.amountMax),
          message: String(d.message || '-').slice(0, GIFT_CONFIRM_LIMITS.messageMax),
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
      migratedGifts += chunk.length;
    }
  }

  // 5. Cleanly delete the old slug only after new slug and subcollections are committed
  await deleteCloudInvitation(oldSlug);

  return {
    slug: newSlug,
    syncedAt: new Date().toISOString(),
    migratedGuests: oldGuestsSnap.size,
    migratedWishes,
    migratedGifts,
    tierResetNotice,
  };
}

/**
 * Real-time listener for the authoritative package tier of an owner's cloud invitation.
 * Ensures admin upgrades from the Owner Panel unlock immediately in the client's Studio.
 */
export function subscribeCloudInvitationTier(
  rawSlug: string,
  onTierChange: (tier: TierId) => void
): () => void {
  const slug = sanitizeCloudSlug(rawSlug);
  return onSnapshot(
    doc(db, 'invitations', slug),
    (snap) => {
      if (!snap.exists()) return;
      const rawTier = snap.data()?.tier;
      if (
        rawTier === 'trial' ||
        rawTier === 'basic' ||
        rawTier === 'premium' ||
        rawTier === 'exclusive'
      ) {
        onTierChange(rawTier);
      }
    },
    () => {
      // Ignore transient offline errors
    }
  );
}

/**
 * Loads a published invitation by slug from Firestore for public guests (`/u/:slug` or `?invite=slug`).
 */
export async function fetchPublicInvitationBySlug(
  rawSlug: string
): Promise<InvitationProject | null> {
  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}`;
  try {
    const snap = await getDoc(doc(db, 'invitations', slug));
    if (!snap.exists()) return null;
    const raw = snap.data();
    const normalized = normalizeInvitationData(raw.data);
    return {
      id: `cloud-${slug}`,
      slug,
      tier: raw.tier || 'premium',
      status: raw.status === 'published' ? 'published' : 'draft',
      publishedVersion: Number(raw.publishedVersion || 1),
      publishedAt: raw.publishedAt ? toIsoString(raw.publishedAt) : null,
      updatedAt: toIsoString(raw.updatedAt),
      ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : null,
      cloudSyncedAt: toIsoString(raw.updatedAt),
      draftJson: normalized,
      publishedJson: raw.status === 'published' ? normalized : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Lists all invitations owned by the currently signed-in verified Google account,
 * hydrating unpublished edits from `/invitations/{slug}/private/draft` when available.
 */
export async function listOwnedCloudInvitations(): Promise<InvitationProject[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return [];
  }
  const path = 'invitations';
  try {
    const q = query(
      collection(db, 'invitations'),
      where('ownerUid', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);

    const hydrated = await Promise.all(
      snap.docs.map(async (docSnap) => {
        const raw = docSnap.data();
        const slug = sanitizeCloudSlug(String(raw.slug || docSnap.id));
        const normalizedRoot = normalizeInvitationData(raw.data);
        const rootUpdatedAt = toIsoString(raw.updatedAt);
        const isPublished = raw.status === 'published';

        let draftJson = normalizedRoot;
        let effectiveUpdatedAt = rootUpdatedAt;

        if (isPublished) {
          try {
            const privateSnap = await getDoc(doc(db, 'invitations', slug, 'private', 'draft'));
            if (privateSnap.exists()) {
              const pData = privateSnap.data();
              draftJson = normalizeInvitationData(pData.data);
              const privateUpdatedAt = toIsoString(pData.updatedAt);
              if (privateUpdatedAt > effectiveUpdatedAt) {
                effectiveUpdatedAt = privateUpdatedAt;
              }
            }
          } catch {
            // Fall back to published root snapshot if private draft does not exist yet
          }
        }

        return {
          id: `cloud-${slug}`,
          slug,
          tier: raw.tier || 'premium',
          status: isPublished ? 'published' : 'draft',
          publishedVersion: Number(raw.publishedVersion || 1),
          publishedAt: raw.publishedAt ? toIsoString(raw.publishedAt) : null,
          updatedAt: effectiveUpdatedAt,
          ownerUid: user.uid,
          cloudSyncedAt: effectiveUpdatedAt,
          draftJson,
          publishedJson: isPublished ? normalizedRoot : null,
        } as InvitationProject;
      })
    );

    return hydrated;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function mapWishDoc(docSnap: QueryDocumentSnapshot): RsvpWish {
  const d = docSnap.data();
  const sessionChoice: RsvpSessionChoice | undefined =
    d.sessionChoice === 'akad' || d.sessionChoice === 'resepsi' || d.sessionChoice === 'keduanya'
      ? d.sessionChoice
      : undefined;
  return {
    id: docSnap.id,
    guestName: String(d.guestName || 'Tamu Undangan'),
    attendance: (d.attendance as AttendanceStatus) || 'hadir',
    guestCount: Number(d.guestCount ?? 1),
    sessionChoice,
    message: String(d.message || ''),
    hidden: Boolean(d.hidden),
    createdAt: toIsoString(d.createdAt),
  };
}

function isMissingCompositeIndexError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code || '') : '';
  const message = 'message' in error ? String((error as { message?: unknown }).message || '') : '';
  return (
    code === 'failed-precondition' ||
    message.toLowerCase().includes('requires an index') ||
    message.toLowerCase().includes('failed-precondition')
  );
}

/**
 * Subscribes to live wishes on a published or owned cloud invitation.
 * Automatically falls back to client-sorted public query if the composite index
 * (`hidden ASC, createdAt DESC`) has not been deployed yet.
 */
export function subscribeCloudWishes(
  rawSlug: string,
  includeHiddenForOwner: boolean,
  onData: (wishes: RsvpWish[]) => void,
  onError?: (err: Error) => void
): () => void {
  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}/wishes`;
  const wishesCol = collection(db, 'invitations', slug, 'wishes');

  let active = true;
  let fallbackUnsub: (() => void) | null = null;

  const q = includeHiddenForOwner
    ? query(wishesCol, orderBy('createdAt', 'desc'), limit(50))
    : query(wishesCol, where('hidden', '==', false), orderBy('createdAt', 'desc'), limit(50));

  const primaryUnsub = onSnapshot(
    q,
    (snapshot) => {
      if (!active) return;
      onData(snapshot.docs.map(mapWishDoc));
    },
    (error) => {
      if (!active) return;
      if (!includeHiddenForOwner && isMissingCompositeIndexError(error) && !fallbackUnsub) {
        const fallbackQuery = query(wishesCol, where('hidden', '==', false), limit(50));
        fallbackUnsub = onSnapshot(
          fallbackQuery,
          (fallbackSnap) => {
            if (!active) return;
            const sorted = fallbackSnap.docs
              .map(mapWishDoc)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            onData(sorted);
          },
          (fallbackError) => {
            if (!active) return;
            try {
              handleFirestoreError(fallbackError, OperationType.LIST, path);
            } catch (wrapped) {
              onError?.(wrapped as Error);
            }
          }
        );
        return;
      }

      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );

  return () => {
    active = false;
    primaryUnsub();
    if (fallbackUnsub) {
      fallbackUnsub();
    }
  };
}

/**
 * Posts a guest RSVP & blessing directly to `/invitations/{slug}/wishes/{id}`.
 */
export async function submitCloudWish(
  rawSlug: string,
  input: {
    guestName: string;
    attendance: AttendanceStatus;
    guestCount: number;
    sessionChoice?: RsvpSessionChoice;
    message: string;
    hidden?: boolean;
  }
): Promise<string> {
  const slug = sanitizeCloudSlug(rawSlug);
  const cooldownKey = `wish:${slug}`;
  const cooldown = checkPublicSubmissionCooldown(cooldownKey, WISH_COOLDOWN_MS);
  if (!cooldown.allowed) {
    throw new Error(
      `Mohon tunggu ${cooldown.retryAfterSec} detik sebelum mengirim ucapan berikutnya.`
    );
  }

  const wishId = `wsh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `invitations/${slug}/wishes/${wishId}`;

  try {
    const payload: Record<string, unknown> = {
      guestName: input.guestName.trim().slice(0, 80),
      attendance: input.attendance,
      guestCount: Math.max(0, Math.min(10, Math.trunc(input.guestCount))),
      message: input.message.trim().slice(0, 320),
      hidden: Boolean(input.hidden),
      createdAt: serverTimestamp(),
    };
    if (
      input.sessionChoice === 'akad' ||
      input.sessionChoice === 'resepsi' ||
      input.sessionChoice === 'keduanya'
    ) {
      payload.sessionChoice = input.sessionChoice;
    }
    await setDoc(doc(db, 'invitations', slug, 'wishes', wishId), payload);
    recordPublicSubmission(cooldownKey);
    return wishId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCloudWishHidden(
  rawSlug: string,
  wishId: string,
  hidden: boolean
): Promise<void> {
  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}/wishes/${wishId}`;
  try {
    await updateDoc(doc(db, 'invitations', slug, 'wishes', wishId), { hidden });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Posts a guest Gift Confirmation directly to `/invitations/{slug}/giftConfirmations/{id}`.
 */
export async function submitCloudGiftConfirmation(
  rawSlug: string,
  input: Omit<GiftConfirmation, 'id' | 'createdAt'>
): Promise<string> {
  const slug = sanitizeCloudSlug(rawSlug);
  const cooldownKey = `gift:${slug}`;
  const cooldown = checkPublicSubmissionCooldown(cooldownKey, GIFT_COOLDOWN_MS);
  if (!cooldown.allowed) {
    throw new Error(
      `Mohon tunggu ${cooldown.retryAfterSec} detik sebelum mengirim konfirmasi tanda kasih lagi.`
    );
  }

  const confirmId = `gift-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `invitations/${slug}/giftConfirmations/${confirmId}`;
  try {
    await setDoc(doc(db, 'invitations', slug, 'giftConfirmations', confirmId), {
      senderName: input.senderName.slice(0, GIFT_CONFIRM_LIMITS.senderNameMax),
      bankOrMethod: input.bankOrMethod.slice(0, GIFT_CONFIRM_LIMITS.bankOrMethodMax),
      amount: input.amount.slice(0, GIFT_CONFIRM_LIMITS.amountMax),
      message: input.message.slice(0, GIFT_CONFIRM_LIMITS.messageMax),
      createdAt: serverTimestamp(),
    });
    recordPublicSubmission(cooldownKey);
    return confirmId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Subscribes owner to incoming private Gift Confirmations.
 */
export function subscribeCloudGiftConfirmations(
  rawSlug: string,
  onData: (items: GiftConfirmation[]) => void,
  onError?: (err: Error) => void
): () => void {
  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}/giftConfirmations`;
  const q = query(
    collection(db, 'invitations', slug, 'giftConfirmations'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: GiftConfirmation[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          senderName: String(d.senderName || ''),
          bankOrMethod: String(d.bankOrMethod || ''),
          amount: String(d.amount || ''),
          message: String(d.message || ''),
          createdAt: toIsoString(d.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

/**
 * Subscribes owner to live guest roster & QR check-in updates across devices.
 */
export function subscribeCloudGuests(
  rawSlug: string,
  onData: (items: GuestItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}/guests`;
  const q = query(collection(db, 'invitations', slug, 'guests'), limit(500));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: GuestItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name || 'Tamu Undangan'),
          group: String(d.group || 'Tamu'),
          phone: String(d.phone || ''),
          sent: Boolean(d.sent),
          qrToken: typeof d.qrToken === 'string' ? d.qrToken : undefined,
          checkedInAt: typeof d.checkedInAt === 'string' ? d.checkedInAt : null,
          tableLabel: typeof d.tableLabel === 'string' ? d.tableLabel : undefined,
          isVip: Boolean(d.isVip),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

function buildGuestFirestorePayload(slug: string, guest: GuestItem) {
  const qrToken = guest.qrToken || generateGuestQrToken(slug, guest.name);
  return {
    name: guest.name.trim().slice(0, 100),
    group: (guest.group || 'Tamu').trim().slice(0, 60),
    phone: (guest.phone || '').trim().slice(0, 24),
    sent: Boolean(guest.sent),
    qrToken,
    checkedInAt: guest.checkedInAt ? guest.checkedInAt.slice(0, 40) : null,
    tableLabel: (guest.tableLabel || '').trim().slice(0, 40),
    isVip: Boolean(guest.isVip),
    updatedAt: serverTimestamp(),
  };
}

/**
 * Syncs a guest roster record (including QR check-in timestamp) to owner-only subcollection.
 */
export async function syncCloudGuestRecord(rawSlug: string, guest: GuestItem): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const slug = sanitizeCloudSlug(rawSlug);
  const safeGuestId = guest.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `gst-${Date.now()}`;
  const path = `invitations/${slug}/guests/${safeGuestId}`;

  try {
    await setDoc(
      doc(db, 'invitations', slug, 'guests', safeGuestId),
      buildGuestFirestorePayload(slug, guest)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudGuestRecord(rawSlug: string, guestId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const slug = sanitizeCloudSlug(rawSlug);
  const safeGuestId = guestId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeGuestId) return;
  const path = `invitations/${slug}/guests/${safeGuestId}`;
  try {
    await deleteDoc(doc(db, 'invitations', slug, 'guests', safeGuestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Commits multiple guest upserts and deletions atomically in chunked WriteBatches
 * (max 400 ops/batch) for fast, reliable bulk CSV/Excel imports and edits.
 */
export async function syncCloudGuestsBatch(
  rawSlug: string,
  upserts: GuestItem[],
  removedIds: string[]
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  if (upserts.length === 0 && removedIds.length === 0) return;

  const slug = sanitizeCloudSlug(rawSlug);
  const path = `invitations/${slug}/guests`;

  type BatchOp =
    | { kind: 'upsert'; id: string; guest: GuestItem }
    | { kind: 'delete'; id: string };

  const ops: BatchOp[] = [];
  for (const id of removedIds) {
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (safeId) ops.push({ kind: 'delete', id: safeId });
  }
  for (const guest of upserts) {
    const safeId = guest.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `gst-${Date.now()}`;
    ops.push({ kind: 'upsert', id: safeId, guest });
  }

  try {
    for (let i = 0; i < ops.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
      const chunk = ops.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        const guestRef = doc(db, 'invitations', slug, 'guests', op.id);
        if (op.kind === 'delete') {
          batch.delete(guestRef);
        } else {
          batch.set(guestRef, buildGuestFirestorePayload(slug, op.guest));
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Persists a promotional voucher lead to `/voucherLeads/{leadId}` (write-once PII dropbox).
 */
export async function submitCloudVoucherLead(input: {
  contact: string;
  code: string;
  discountPercent: number;
  themeId: string;
  sourceSlug?: string;
}): Promise<string | null> {
  const sanitized = sanitizeVoucherLeadForCloud(input);
  if (!sanitized) return null;

  const cooldownKey = `voucher:${sanitized.code}`;
  const cooldown = checkPublicSubmissionCooldown(cooldownKey, VOUCHER_COOLDOWN_MS);
  if (!cooldown.allowed) {
    return null;
  }

  const leadId = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `voucherLeads/${leadId}`;
  try {
    await setDoc(doc(db, 'voucherLeads', leadId), {
      contact: sanitized.contact,
      contactType: sanitized.contactType,
      code: sanitized.code,
      discountPercent: sanitized.discountPercent,
      themeId: sanitized.themeId,
      sourceSlug: sanitized.sourceSlug,
      createdAt: serverTimestamp(),
    });
    recordPublicSubmission(cooldownKey);
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function buildPublicShareUrl(
  slug: string,
  guestName?: string,
  options?: { tableLabel?: string; isVip?: boolean }
): string {
  const safeSlug = sanitizeCloudSlug(slug);
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin.replace(/\/+$/, '')
      : 'https://kalanikah.id';
  const params = new URLSearchParams();
  if (guestName && guestName.trim()) {
    params.set('to', guestName.trim());
  }
  if (options?.tableLabel?.trim()) {
    params.set('table', options.tableLabel.trim());
  }
  if (options?.isVip) {
    params.set('vip', '1');
  }
  const qs = params.toString();
  return `${origin}/u/${safeSlug}${qs ? `?${qs}` : ''}`;
}
