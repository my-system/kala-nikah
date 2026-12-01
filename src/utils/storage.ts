import type {
  DomainMode,
  GuestItem,
  InvitationProject,
  RsvpWish,
  UserSession,
  VoucherLead,
} from '../types/invitation';
import {
  createDefaultProject,
  DEFAULT_GUESTS,
  DEFAULT_WISHES,
} from '../data/defaultInvitation';

const KEYS = {
  project: 'kalanikah_project_v1',
  guests: 'kalanikah_guests_v1',
  wishes: 'kalanikah_wishes_v1',
  session: 'kalanikah_session_v1',
  domainMode: 'kalanikah_domain_mode_v1',
  voucher: 'kalanikah_voucher_v1',
} as const;

export interface StorageResult {
  ok: boolean;
  error?: string;
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): StorageResult {
  try {
    localStorage.setItem(key, value);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Penyimpanan lokal peramban penuh. Hapus beberapa foto galeri atau gunakan foto berukuran lebih ringan.',
    };
  }
}

export function loadProject(): InvitationProject {
  const stored = safeParse<InvitationProject>(localStorage.getItem(KEYS.project));
  if (stored && stored.draftJson && Array.isArray(stored.draftJson.blocks)) {
    return {
      ...stored,
      draftJson: {
        ...stored.draftJson,
        photoFraming: stored.draftJson.photoFraming || {
          cover: 'auto_face',
          groom: 'auto_face',
          bride: 'auto_face',
        },
      },
    };
  }
  return createDefaultProject();
}

export function saveProject(project: InvitationProject): StorageResult {
  return safeWrite(KEYS.project, JSON.stringify(project));
}

export function loadGuests(): GuestItem[] {
  const stored = safeParse<GuestItem[]>(localStorage.getItem(KEYS.guests));
  if (Array.isArray(stored)) return stored;
  return DEFAULT_GUESTS;
}

export function saveGuests(guests: GuestItem[]): StorageResult {
  return safeWrite(KEYS.guests, JSON.stringify(guests));
}

export function loadWishes(): RsvpWish[] {
  const stored = safeParse<RsvpWish[]>(localStorage.getItem(KEYS.wishes));
  if (Array.isArray(stored)) return stored;
  return DEFAULT_WISHES;
}

export function saveWishes(wishes: RsvpWish[]): StorageResult {
  return safeWrite(KEYS.wishes, JSON.stringify(wishes));
}

export function loadSession(): UserSession | null {
  return safeParse<UserSession>(localStorage.getItem(KEYS.session));
}

export function saveSession(session: UserSession | null): StorageResult {
  if (!session) {
    try {
      localStorage.removeItem(KEYS.session);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal memperbarui sesi lokal.' };
    }
  }
  return safeWrite(KEYS.session, JSON.stringify(session));
}

export function loadDomainMode(): DomainMode {
  try {
    const raw = localStorage.getItem(KEYS.domainMode);
    return raw === 'paid' ? 'paid' : 'trial';
  } catch {
    return 'trial';
  }
}

export function saveDomainMode(mode: DomainMode): StorageResult {
  return safeWrite(KEYS.domainMode, mode);
}

export function loadVoucherLead(): VoucherLead | null {
  try {
    return safeParse<VoucherLead>(localStorage.getItem(KEYS.voucher));
  } catch {
    return null;
  }
}

export function saveVoucherLead(lead: VoucherLead): StorageResult {
  return safeWrite(KEYS.voucher, JSON.stringify(lead));
}
