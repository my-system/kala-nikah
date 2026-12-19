export const ADMIN_EMAIL = 'yusufdarwis440@gmail.com';

export const ACCESS_LIMITS = {
  emailMin: 3,
  emailMax: 254,
  displayNameMax: 120,
  photoUrlMax: 512,
  whatsappMax: 24,
  noteMax: 240,
  adminNoteMax: 240,
  labelMax: 120,
  gateMessageMax: 280,
  adminContactWaMax: 32,
  emailKeyMax: 128,
} as const;

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export interface AccessRequestRecord {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string | null;
  whatsapp: string;
  note: string;
  status: AccessRequestStatus;
  adminNote?: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AccessInviteRecord {
  emailKey: string;
  email: string;
  label: string;
  note: string;
  grantedBy: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AccessControlConfig {
  requireApproval: boolean;
  gateMessage: string;
  adminContactWa: string;
  updatedBy?: string | null;
  updatedAt?: string | null;
}

export const DEFAULT_ACCESS_CONFIG: AccessControlConfig = {
  requireApproval: true,
  gateMessage:
    'Akses penuh Studio KalaNikah saat ini bersifat terbatas. Ajukan permintaan akses agar pemilik dapat mengaktifkan akun Anda.',
  adminContactWa: '0822-5970-9316',
  updatedBy: null,
  updatedAt: null,
};

export type AccessGateState =
  | 'admin'
  | 'open'
  | 'approved'
  | 'pre_approved'
  | 'unauthenticated'
  | 'needs_request'
  | 'pending'
  | 'rejected'
  | 'revoked';

export interface AccessDecision {
  allowed: boolean;
  isAdmin: boolean;
  state: AccessGateState;
  canSubmitRequest: boolean;
  canResubmitRequest: boolean;
  reasonLabel: string;
}

export interface ResolveAccessInput {
  isSignedIn: boolean;
  email?: string | null;
  emailVerified?: boolean;
  request?: Pick<AccessRequestRecord, 'status' | 'adminNote'> | null;
  hasEmailInvite: boolean;
  config?: Pick<AccessControlConfig, 'requireApproval'> | null;
}

export function normalizeEmail(email?: string | null): string {
  return (email ?? '').trim().toLowerCase();
}

export function isValidEmailAddress(email: string): boolean {
  const normalized = normalizeEmail(email);
  if (normalized.length < ACCESS_LIMITS.emailMin || normalized.length > ACCESS_LIMITS.emailMax) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
}

/**
 * Deterministic Firestore-safe document ID derived from an email address.
 * Mirrors the exact regex replacement chain in firestore.rules:
 * email.lower().replace('@', '-at-').replace('\\.', '-dot-').replace('[^a-z0-9\\-]', '_')
 */
export function emailToAccessKey(email: string): string {
  return normalizeEmail(email)
    .replace(/@/g, '-at-')
    .replace(/\./g, '-dot-')
    .replace(/[^a-z0-9-]/g, '_')
    .slice(0, ACCESS_LIMITS.emailKeyMax);
}

export function isAdminEmail(email?: string | null, emailVerified = true): boolean {
  if (!emailVerified) return false;
  return normalizeEmail(email) === ADMIN_EMAIL;
}

export function resolveAccessDecision(input: ResolveAccessInput): AccessDecision {
  const requireApproval = input.config?.requireApproval ?? true;
  const isAdmin = input.isSignedIn && isAdminEmail(input.email, input.emailVerified !== false);

  if (isAdmin) {
    return {
      allowed: true,
      isAdmin: true,
      state: 'admin',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Pemilik & Admin',
    };
  }

  if (!requireApproval) {
    return {
      allowed: true,
      isAdmin: false,
      state: 'open',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Akses Terbuka',
    };
  }

  if (!input.isSignedIn || !normalizeEmail(input.email)) {
    return {
      allowed: false,
      isAdmin: false,
      state: 'unauthenticated',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Perlu Masuk Akun Google',
    };
  }

  const reqStatus = input.request?.status;

  if (reqStatus === 'approved') {
    return {
      allowed: true,
      isAdmin: false,
      state: 'approved',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Akses Disetujui',
    };
  }

  if (reqStatus === 'revoked') {
    return {
      allowed: false,
      isAdmin: false,
      state: 'revoked',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Akses Dicabut',
    };
  }

  if (reqStatus === 'rejected') {
    return {
      allowed: false,
      isAdmin: false,
      state: 'rejected',
      canSubmitRequest: false,
      canResubmitRequest: true,
      reasonLabel: 'Permintaan Ditolak',
    };
  }

  if (input.hasEmailInvite) {
    return {
      allowed: true,
      isAdmin: false,
      state: 'pre_approved',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Akses Undangan Email Aktif',
    };
  }

  if (reqStatus === 'pending') {
    return {
      allowed: false,
      isAdmin: false,
      state: 'pending',
      canSubmitRequest: false,
      canResubmitRequest: false,
      reasonLabel: 'Menunggu Persetujuan Pemilik',
    };
  }

  return {
    allowed: false,
    isAdmin: false,
    state: 'needs_request',
    canSubmitRequest: true,
    canResubmitRequest: false,
    reasonLabel: 'Belum Mengajukan Akses',
  };
}

export function sanitizeDisplayName(name?: string | null, fallbackEmail?: string | null): string {
  const cleaned = (name ?? '').trim().replace(/\s+/g, ' ');
  if (cleaned.length >= 1) {
    return cleaned.slice(0, ACCESS_LIMITS.displayNameMax);
  }
  const emailPrefix = normalizeEmail(fallbackEmail).split('@')[0] || 'Pengguna';
  return emailPrefix.slice(0, ACCESS_LIMITS.displayNameMax);
}

export function sanitizeWhatsapp(raw?: string | null, maxLen: number = ACCESS_LIMITS.whatsappMax): string {
  return (raw ?? '')
    .trim()
    .replace(/[^\d+\-\s()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeAccessRequestInput(input: {
  displayName?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  note?: string | null;
}): {
  displayName: string;
  whatsapp: string;
  note: string;
} {
  return {
    displayName: sanitizeDisplayName(input.displayName, input.email),
    whatsapp: sanitizeWhatsapp(input.whatsapp, ACCESS_LIMITS.whatsappMax),
    note: (input.note ?? '').trim().replace(/\s+/g, ' ').slice(0, ACCESS_LIMITS.noteMax),
  };
}

export function sanitizeAccessInviteInput(input: {
  email: string;
  label?: string | null;
  note?: string | null;
}): {
  email: string;
  emailKey: string;
  label: string;
  note: string;
} | null {
  const email = normalizeEmail(input.email);
  if (!isValidEmailAddress(email)) {
    return null;
  }
  const emailKey = emailToAccessKey(email);
  if (!emailKey || !/^[a-z0-9_-]+$/.test(emailKey)) {
    return null;
  }
  return {
    email,
    emailKey,
    label: (input.label ?? '').trim().replace(/\s+/g, ' ').slice(0, ACCESS_LIMITS.labelMax),
    note: (input.note ?? '').trim().replace(/\s+/g, ' ').slice(0, ACCESS_LIMITS.noteMax),
  };
}

export function sanitizeAccessConfigInput(input: {
  requireApproval: boolean;
  gateMessage?: string | null;
  adminContactWa?: string | null;
}): {
  requireApproval: boolean;
  gateMessage: string;
  adminContactWa: string;
} {
  const gateMessage = (input.gateMessage ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, ACCESS_LIMITS.gateMessageMax);
  return {
    requireApproval: Boolean(input.requireApproval),
    gateMessage: gateMessage || DEFAULT_ACCESS_CONFIG.gateMessage,
    adminContactWa: sanitizeWhatsapp(input.adminContactWa, ACCESS_LIMITS.adminContactWaMax),
  };
}

export function buildOwnerWhatsAppUrl(
  adminContactWa?: string | null,
  userEmail?: string | null,
  displayName?: string | null
): string | null {
  const rawDigits = (adminContactWa ?? '').replace(/\D/g, '');
  if (rawDigits.length < 8) return null;
  const intl = rawDigits.startsWith('0') ? `62${rawDigits.slice(1)}` : rawDigits;
  const who = [displayName?.trim(), normalizeEmail(userEmail)].filter(Boolean).join(' - ');
  const text = who
    ? `Halo admin KalaNikah, saya sudah mengajukan akses Studio penuh atas nama ${who}. Mohon bantuannya untuk persetujuan.`
    : 'Halo admin KalaNikah, saya ingin mengajukan akses penuh untuk membuat undangan di Studio.';
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

export function formatAccessStatusLabel(status: AccessRequestStatus): string {
  switch (status) {
    case 'pending':
      return 'Menunggu';
    case 'approved':
      return 'Disetujui';
    case 'rejected':
      return 'Ditolak';
    case 'revoked':
      return 'Dicabut';
  }
}
