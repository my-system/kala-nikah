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
  type Timestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  AttendanceStatus,
  GiftConfirmation,
  GuestItem,
  InvitationData,
  InvitationProject,
  RsvpSessionChoice,
  RsvpWish,
  UserSession,
} from '../types/invitation';
import { normalizeInvitationData } from './storage';
import { generateGuestQrToken, GIFT_CONFIRM_LIMITS } from './qrCheckIn';
import { compressDataUrlForCloud } from './imageResize';

const SAFE_SLUG_REGEX = /^[a-z0-9-]+$/;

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

/**
 * Smartly compresses user-uploaded data URL photos into compact cloud-safe JPEGs
 * (~45–65KB each) so real uploaded photos sync to Firestore and render on `?invite={slug}`
 * while keeping total document size safely well below Firestore's 1MB limit.
 */
async function prepareInvitationDataForCloud(data: InvitationData): Promise<Record<string, unknown>> {
  const clone = JSON.parse(JSON.stringify(data)) as InvitationData;
  if (clone.customAudioDataUrl && clone.customAudioDataUrl.length > 140_000) {
    clone.customAudioDataUrl = null;
  }

  if (clone.cover.coverPhoto.startsWith('data:image/')) {
    const compressed = await compressDataUrlForCloud(clone.cover.coverPhoto, 640, 68_000);
    clone.cover.coverPhoto = compressed.length <= 95_000 ? compressed : '/assets/cover-japandi.jpg';
  }
  if (clone.couple_profile.groomPhoto.startsWith('data:image/')) {
    const compressed = await compressDataUrlForCloud(clone.couple_profile.groomPhoto, 560, 58_000);
    clone.couple_profile.groomPhoto =
      compressed.length <= 85_000 ? compressed : '/assets/portrait-groom.jpg';
  }
  if (clone.couple_profile.bridePhoto.startsWith('data:image/')) {
    const compressed = await compressDataUrlForCloud(clone.couple_profile.bridePhoto, 560, 58_000);
    clone.couple_profile.bridePhoto =
      compressed.length <= 85_000 ? compressed : '/assets/portrait-bride.jpg';
  }

  const processedGallery = [];
  for (const photo of clone.gallery.photos.slice(0, 8)) {
    let url = photo.url;
    if (url.startsWith('data:image/')) {
      const compressed = await compressDataUrlForCloud(url, 520, 48_000);
      url = compressed.length <= 68_000 ? compressed : '/assets/gallery-venue.jpg';
    }
    processedGallery.push({ ...photo, url });
  }
  clone.gallery.photos = processedGallery;

  return clone as unknown as Record<string, unknown>;
}

export function buildUserSessionFromFirebaseUser(user: User): UserSession {
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Pemilik Studio').trim();
  const initials = displayName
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

  // Sync user profile document in /users/{uid}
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
 * Publishes or updates the studio invitation in `/invitations/{slug}`.
 */
export async function syncInvitationToCloud(
  project: InvitationProject,
  publish: boolean
): Promise<{ slug: string; syncedAt: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu untuk sinkronisasi cloud.');
  }

  const slug = sanitizeCloudSlug(project.slug);
  const path = `invitations/${slug}`;
  const ref = doc(db, 'invitations', slug);
  const sourceData = publish ? (project.publishedJson ?? project.draftJson) : project.draftJson;
  const cloudData = await prepareInvitationDataForCloud(sourceData);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        slug,
        ownerUid: user.uid,
        status: publish ? 'published' : 'draft',
        tier: project.tier,
        themeId: sourceData.themeId,
        publishedVersion: publish ? Math.max(1, project.publishedVersion) : project.publishedVersion,
        data: cloudData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        ...(publish ? { publishedAt: serverTimestamp() } : {}),
      });
    } else {
      const existingOwner = existingSnap.data()?.ownerUid;
      if (existingOwner && existingOwner !== user.uid) {
        throw new Error(
          `Slug "${slug}" sudah digunakan akun lain. Ubah tautan slug undangan Anda terlebih dahulu.`
        );
      }

      if (publish) {
        await updateDoc(ref, {
          status: 'published',
          tier: project.tier,
          themeId: sourceData.themeId,
          publishedVersion: Math.max(
            Number(existingSnap.data()?.publishedVersion || 0),
            Math.max(1, project.publishedVersion)
          ),
          publishedAt: serverTimestamp(),
          data: cloudData,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          tier: project.tier,
          themeId: sourceData.themeId,
          data: cloudData,
          updatedAt: serverTimestamp(),
        });
      }
    }

    return { slug, syncedAt: new Date().toISOString() };
  } catch (error) {
    if (error instanceof Error && error.message.includes('Slug "')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Loads a published invitation by slug from Firestore for public guests (`?invite=slug`).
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
 * Lists all invitations owned by the currently signed-in verified Google account.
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
    return snap.docs.map((docSnap) => {
      const raw = docSnap.data();
      const slug = sanitizeCloudSlug(String(raw.slug || docSnap.id));
      const normalized = normalizeInvitationData(raw.data);
      return {
        id: `cloud-${slug}`,
        slug,
        tier: raw.tier || 'premium',
        status: raw.status === 'published' ? 'published' : 'draft',
        publishedVersion: Number(raw.publishedVersion || 1),
        publishedAt: raw.publishedAt ? toIsoString(raw.publishedAt) : null,
        updatedAt: toIsoString(raw.updatedAt),
        ownerUid: user.uid,
        cloudSyncedAt: toIsoString(raw.updatedAt),
        draftJson: normalized,
        publishedJson: raw.status === 'published' ? normalized : null,
      } as InvitationProject;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Subscribes to live wishes on a published or owned cloud invitation.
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

  const q = includeHiddenForOwner
    ? query(wishesCol, orderBy('createdAt', 'desc'), limit(50))
    : query(wishesCol, where('hidden', '==', false), orderBy('createdAt', 'desc'), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: RsvpWish[] = snapshot.docs.map((docSnap) => {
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
  }
): Promise<string> {
  const slug = sanitizeCloudSlug(rawSlug);
  const wishId = `wsh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `invitations/${slug}/wishes/${wishId}`;

  try {
    const payload: Record<string, unknown> = {
      guestName: input.guestName.trim().slice(0, 80),
      attendance: input.attendance,
      guestCount: Math.max(0, Math.min(10, Math.trunc(input.guestCount))),
      message: input.message.trim().slice(0, 320),
      hidden: false,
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
 * Syncs a guest roster record (including QR check-in timestamp) to owner-only subcollection.
 */
export async function syncCloudGuestRecord(rawSlug: string, guest: GuestItem): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const slug = sanitizeCloudSlug(rawSlug);
  const safeGuestId = guest.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `gst-${Date.now()}`;
  const path = `invitations/${slug}/guests/${safeGuestId}`;
  const qrToken = guest.qrToken || generateGuestQrToken(slug, guest.name);

  try {
    await setDoc(doc(db, 'invitations', slug, 'guests', safeGuestId), {
      name: guest.name.trim().slice(0, 100),
      group: (guest.group || 'Tamu').trim().slice(0, 60),
      phone: (guest.phone || '').trim().slice(0, 24),
      sent: Boolean(guest.sent),
      qrToken,
      checkedInAt: guest.checkedInAt ? guest.checkedInAt.slice(0, 40) : null,
      tableLabel: (guest.tableLabel || '').trim().slice(0, 40),
      isVip: Boolean(guest.isVip),
      updatedAt: serverTimestamp(),
    });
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

export function buildPublicShareUrl(
  slug: string,
  guestName?: string,
  options?: { tableLabel?: string; isVip?: boolean }
): string {
  const safeSlug = sanitizeCloudSlug(slug);
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://undangnikah.app/';
  const params = new URLSearchParams({ invite: safeSlug });
  if (guestName && guestName.trim()) {
    params.set('to', guestName.trim());
  }
  if (options?.tableLabel?.trim()) {
    params.set('table', options.tableLabel.trim());
  }
  if (options?.isVip) {
    params.set('vip', '1');
  }
  return `${origin}?${params.toString()}#/preview`;
}
