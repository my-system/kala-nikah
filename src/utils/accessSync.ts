import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { TierId } from '../types/invitation';
import {
  ACCESS_LIMITS,
  DEFAULT_ACCESS_CONFIG,
  emailToAccessKey,
  isAdminEmail,
  normalizeEmail,
  sanitizeAccessConfigInput,
  sanitizeAccessInviteInput,
  sanitizeAccessRequestInput,
  sanitizeDisplayName,
  type AccessControlConfig,
  type AccessInviteRecord,
  type AccessRequestRecord,
  type AccessRequestStatus,
} from './accessControl';

function timestampToIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

function mapAccessRequestDoc(id: string, raw: Record<string, unknown>): AccessRequestRecord {
  const statusRaw = String(raw.status ?? 'pending');
  const status: AccessRequestStatus =
    statusRaw === 'approved' || statusRaw === 'rejected' || statusRaw === 'revoked'
      ? statusRaw
      : 'pending';
  return {
    uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : id,
    email: typeof raw.email === 'string' ? raw.email : '',
    displayName: typeof raw.displayName === 'string' && raw.displayName ? raw.displayName : 'Pengguna',
    photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : null,
    whatsapp: typeof raw.whatsapp === 'string' ? raw.whatsapp : '',
    note: typeof raw.note === 'string' ? raw.note : '',
    status,
    adminNote: typeof raw.adminNote === 'string' ? raw.adminNote : '',
    reviewedBy: typeof raw.reviewedBy === 'string' ? raw.reviewedBy : null,
    reviewedAt: timestampToIso(raw.reviewedAt),
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

function mapAccessInviteDoc(id: string, raw: Record<string, unknown>): AccessInviteRecord {
  return {
    emailKey: typeof raw.emailKey === 'string' && raw.emailKey ? raw.emailKey : id,
    email: typeof raw.email === 'string' ? raw.email : '',
    label: typeof raw.label === 'string' ? raw.label : '',
    note: typeof raw.note === 'string' ? raw.note : '',
    grantedBy: typeof raw.grantedBy === 'string' ? raw.grantedBy : '',
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

function mapAccessConfigDoc(raw: Record<string, unknown> | undefined): AccessControlConfig {
  if (!raw) return DEFAULT_ACCESS_CONFIG;
  return {
    requireApproval: typeof raw.requireApproval === 'boolean' ? raw.requireApproval : true,
    gateMessage:
      typeof raw.gateMessage === 'string' && raw.gateMessage.trim()
        ? raw.gateMessage.trim()
        : DEFAULT_ACCESS_CONFIG.gateMessage,
    adminContactWa: typeof raw.adminContactWa === 'string' ? raw.adminContactWa : '',
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : null,
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

export function subscribeAccessConfig(
  onChange: (config: AccessControlConfig) => void
): Unsubscribe {
  const ref = doc(db, 'appConfig', 'accessControl');
  return onSnapshot(
    ref,
    (snap) => {
      onChange(snap.exists() ? mapAccessConfigDoc(snap.data() as Record<string, unknown>) : DEFAULT_ACCESS_CONFIG);
    },
    () => {
      // Fail-closed: default to locked approval mode if config cannot be loaded
      onChange(DEFAULT_ACCESS_CONFIG);
    }
  );
}

export async function updateAccessConfig(input: {
  requireApproval: boolean;
  gateMessage?: string;
  adminContactWa?: string;
}): Promise<AccessControlConfig> {
  const user = auth.currentUser;
  const email = normalizeEmail(user?.email);
  if (!user || !isAdminEmail(email, user.emailVerified)) {
    throw new Error('Hanya pemilik website yang dapat mengubah pengaturan akses.');
  }

  const clean = sanitizeAccessConfigInput(input);
  const path = 'appConfig/accessControl';
  try {
    await setDoc(doc(db, 'appConfig', 'accessControl'), {
      requireApproval: clean.requireApproval,
      gateMessage: clean.gateMessage,
      adminContactWa: clean.adminContactWa,
      updatedBy: email,
      updatedAt: serverTimestamp(),
    });
    return {
      ...clean,
      updatedBy: email,
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function claimPreApprovedEmailInvite(user: User): Promise<void> {
  const email = normalizeEmail(user.email);
  if (!email || !user.emailVerified) return;
  const ref = doc(db, 'accessRequests', user.uid);
  const photoUrl = user.photoURL ? user.photoURL.slice(0, ACCESS_LIMITS.photoUrlMax) : null;
  try {
    await setDoc(ref, {
      uid: user.uid,
      email,
      displayName: sanitizeDisplayName(user.displayName, email),
      photoUrl,
      whatsapp: '',
      note: 'Aktif otomatis dari daftar pra-akses email',
      status: 'approved',
      adminNote: '',
      reviewedBy: 'pre-approved-email',
      reviewedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal: accessInvites grant still authorizes the user directly in Firestore rules
  }
}

export interface UserAccessSnapshot {
  request: AccessRequestRecord | null;
  hasEmailInvite: boolean;
  ready: boolean;
}

export function subscribeUserAccessState(
  user: User,
  onChange: (snapshot: UserAccessSnapshot) => void
): Unsubscribe {
  const email = normalizeEmail(user.email);
  const emailKey = email ? emailToAccessKey(email) : '';

  let reqLoaded = false;
  let inviteLoaded = !emailKey;
  let currentRequest: AccessRequestRecord | null = null;
  let currentHasInvite = false;
  let autoClaimed = false;

  const emit = () => {
    const ready = reqLoaded && inviteLoaded;
    onChange({
      request: currentRequest,
      hasEmailInvite: currentHasInvite,
      ready,
    });

    if (ready && !autoClaimed && currentHasInvite && !currentRequest && !isAdminEmail(email, user.emailVerified)) {
      autoClaimed = true;
      void claimPreApprovedEmailInvite(user);
    }
  };

  const unsubReq = onSnapshot(
    doc(db, 'accessRequests', user.uid),
    (snap) => {
      reqLoaded = true;
      currentRequest = snap.exists()
        ? mapAccessRequestDoc(snap.id, snap.data() as Record<string, unknown>)
        : null;
      emit();
    },
    () => {
      reqLoaded = true;
      currentRequest = null;
      emit();
    }
  );

  let unsubInvite: Unsubscribe | null = null;
  if (emailKey) {
    unsubInvite = onSnapshot(
      doc(db, 'accessInvites', emailKey),
      (snap) => {
        inviteLoaded = true;
        currentHasInvite = snap.exists();
        emit();
      },
      () => {
        inviteLoaded = true;
        currentHasInvite = false;
        emit();
      }
    );
  }

  return () => {
    unsubReq();
    unsubInvite?.();
  };
}

export async function submitAccessRequest(input: {
  whatsapp?: string;
  note?: string;
  displayName?: string;
}): Promise<void> {
  const user = auth.currentUser;
  const email = normalizeEmail(user?.email);
  if (!user || !email || !user.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terverifikasi terlebih dahulu.');
  }

  const clean = sanitizeAccessRequestInput({
    displayName: input.displayName || user.displayName,
    email,
    whatsapp: input.whatsapp,
    note: input.note,
  });
  const photoUrl = user.photoURL ? user.photoURL.slice(0, ACCESS_LIMITS.photoUrlMax) : null;
  const path = `accessRequests/${user.uid}`;
  const ref = doc(db, 'accessRequests', user.uid);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Record<string, unknown>;
      const status = String(existingData.status ?? 'pending');
      if (status === 'approved') {
        return;
      }
      if (status === 'revoked') {
        throw new Error('Akses akun Anda telah dinonaktifkan oleh pemilik. Silakan hubungi pemilik secara langsung.');
      }
      await updateDoc(ref, {
        displayName: clean.displayName,
        photoUrl,
        whatsapp: clean.whatsapp,
        note: clean.note,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName: clean.displayName,
        photoUrl,
        whatsapp: clean.whatsapp,
        note: clean.note,
        status: 'pending',
        adminNote: '',
        reviewedBy: null,
        reviewedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('dinonaktifkan oleh pemilik')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeAdminAccessRequests(
  onChange: (requests: AccessRequestRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(
    collection(db, 'accessRequests'),
    orderBy('updatedAt', 'desc'),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapAccessRequestDoc(d.id, d.data() as Record<string, unknown>));
      onChange(items);
    },
    (err) => {
      onError?.(err.message || 'Gagal memuat daftar permintaan akses.');
    }
  );
}

export function subscribeAdminEmailInvites(
  onChange: (invites: AccessInviteRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(
    collection(db, 'accessInvites'),
    orderBy('updatedAt', 'desc'),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapAccessInviteDoc(d.id, d.data() as Record<string, unknown>));
      onChange(items);
    },
    (err) => {
      onError?.(err.message || 'Gagal memuat daftar pra-akses email.');
    }
  );
}

export async function reviewAccessRequest(
  uid: string,
  status: AccessRequestStatus,
  adminNote = '',
  userEmail?: string
): Promise<void> {
  const user = auth.currentUser;
  const adminEmail = normalizeEmail(user?.email);
  if (!user || !isAdminEmail(adminEmail, user.emailVerified)) {
    throw new Error('Hanya pemilik website yang dapat meninjau permintaan akses.');
  }

  const cleanNote = adminNote.trim().replace(/\s+/g, ' ').slice(0, ACCESS_LIMITS.adminNoteMax);
  const path = `accessRequests/${uid}`;
  try {
    await updateDoc(doc(db, 'accessRequests', uid), {
      status,
      adminNote: cleanNote,
      reviewedBy: adminEmail,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if ((status === 'revoked' || status === 'rejected') && userEmail) {
      const key = emailToAccessKey(userEmail);
      if (key) {
        try {
          await deleteDoc(doc(db, 'accessInvites', key));
        } catch {
          // Ignore if no matching pre-approval email doc exists
        }
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAccessRequest(uid: string): Promise<void> {
  const user = auth.currentUser;
  const adminEmail = normalizeEmail(user?.email);
  if (!user || !isAdminEmail(adminEmail, user.emailVerified)) {
    throw new Error('Hanya pemilik website yang dapat menghapus data permintaan akses.');
  }

  const path = `accessRequests/${uid}`;
  try {
    await deleteDoc(doc(db, 'accessRequests', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function grantEmailPreAccess(input: {
  email: string;
  label?: string;
  note?: string;
}): Promise<AccessInviteRecord> {
  const user = auth.currentUser;
  const adminEmail = normalizeEmail(user?.email);
  if (!user || !isAdminEmail(adminEmail, user.emailVerified)) {
    throw new Error('Hanya pemilik website yang dapat menambahkan pra-akses email.');
  }

  const clean = sanitizeAccessInviteInput(input);
  if (!clean) {
    throw new Error('Masukkan alamat email Google yang valid (contoh: nama@gmail.com).');
  }

  const path = `accessInvites/${clean.emailKey}`;
  const ref = doc(db, 'accessInvites', clean.emailKey);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        label: clean.label,
        note: clean.note,
        grantedBy: adminEmail,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        emailKey: clean.emailKey,
        email: clean.email,
        label: clean.label,
        note: clean.note,
        grantedBy: adminEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      emailKey: clean.emailKey,
      email: clean.email,
      label: clean.label,
      note: clean.note,
      grantedBy: adminEmail,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function revokeEmailPreAccess(emailKey: string): Promise<void> {
  const user = auth.currentUser;
  const adminEmail = normalizeEmail(user?.email);
  if (!user || !isAdminEmail(adminEmail, user.emailVerified)) {
    throw new Error('Hanya pemilik website yang dapat mencabut pra-akses email.');
  }

  const path = `accessInvites/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'accessInvites', emailKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface AdminInvitationSummary {
  slug: string;
  ownerUid: string;
  coupleTitle: string;
  status: 'draft' | 'published';
  tier: TierId;
  themeId: string;
  updatedAt: string | null;
}

const VALID_TIERS: ReadonlySet<TierId> = new Set(['trial', 'basic', 'premium', 'exclusive']);

function normalizeTier(raw: unknown): TierId {
  const val = String(raw ?? 'trial') as TierId;
  return VALID_TIERS.has(val) ? val : 'trial';
}

export function subscribeAdminInvitations(
  onChange: (items: AdminInvitationSummary[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(
    collection(db, 'invitations'),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: AdminInvitationSummary[] = snap.docs.map((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        const dataMap = (raw.data && typeof raw.data === 'object' ? raw.data : {}) as Record<
          string,
          unknown
        >;
        const cover = (dataMap.cover && typeof dataMap.cover === 'object' ? dataMap.cover : {}) as Record<
          string,
          unknown
        >;
        const groom = typeof cover.groomNickname === 'string' && cover.groomNickname.trim()
          ? cover.groomNickname.trim()
          : 'Mempelai Pria';
        const bride = typeof cover.brideNickname === 'string' && cover.brideNickname.trim()
          ? cover.brideNickname.trim()
          : 'Mempelai Wanita';
        return {
          slug: typeof raw.slug === 'string' && raw.slug ? raw.slug : docSnap.id,
          ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : '',
          coupleTitle: `${groom} & ${bride}`,
          status: raw.status === 'published' ? 'published' : 'draft',
          tier: normalizeTier(raw.tier),
          themeId: typeof raw.themeId === 'string' ? raw.themeId : 'minimalis-japandi',
          updatedAt: timestampToIso(raw.updatedAt),
        };
      });
      onChange(items);
    },
    (err) => {
      onError?.(err.message || 'Gagal memuat daftar undangan cloud.');
    }
  );
}

export async function adminUpdateInvitationTier(
  rawSlug: string,
  nextTier: TierId
): Promise<void> {
  const user = auth.currentUser;
  const adminEmail = normalizeEmail(user?.email);
  if (!user || !isAdminEmail(adminEmail, user.emailVerified)) {
    throw new Error('Hanya pemilik website yang dapat mengubah paket undangan di Cloud.');
  }
  if (!VALID_TIERS.has(nextTier)) {
    throw new Error('Paket undangan tidak valid.');
  }
  const slug = rawSlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 80);
  if (!slug || slug.length < 2) {
    throw new Error('Slug undangan tidak valid.');
  }

  const path = `invitations/${slug}`;
  try {
    await updateDoc(doc(db, 'invitations', slug), {
      tier: nextTier,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
