import type { GiftConfirmation, GuestItem } from '../types/invitation';

/**
 * Volumetric & pattern constraints kept in strict sync with firebase-blueprint.json
 * and firestore.rules.
 */
export const GIFT_CONFIRM_LIMITS = {
  senderNameMax: 80,
  bankOrMethodMax: 40,
  amountMax: 40,
  messageMax: 240,
} as const;

export const QR_TOKEN_PATTERN = /^KN-[A-Z0-9]{4,10}-[A-Z0-9]{2,8}$/;

function fnv1aHash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Generates a deterministic, URL-safe, human-readable check-in token for a guest.
 * Example: KN-7F2A9C-BAGA
 */
export function generateGuestQrToken(slug: string, guestName: string): string {
  const cleanSlug = (slug || 'kalanikah')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  const cleanName = (guestName || 'tamu').trim().toLowerCase().replace(/\s+/g, ' ');
  const digest = fnv1aHash32(`${slug.toLowerCase()}::${cleanName}`)
    .toString(36)
    .toUpperCase()
    .padStart(6, '0')
    .slice(0, 6);
  return `KN-${digest}-${cleanSlug}`;
}

export interface GuestCheckInPayloadParams {
  slug: string;
  guestName: string;
  token: string;
}

/**
 * Encodes a scannable URI string embedded in the guest QR E-Ticket.
 */
export function buildGuestCheckInPayload({
  slug,
  guestName,
  token,
}: GuestCheckInPayloadParams): string {
  const params = new URLSearchParams({
    slug: slug.slice(0, 64),
    token: token.slice(0, 32),
    name: guestName.trim().slice(0, 80),
  });
  return `kalanikah://checkin?${params.toString()}`;
}

export interface ParsedCheckInQuery {
  token: string | null;
  guestName: string | null;
  rawQuery: string;
}

/**
 * Parses scanned QR strings (kalanikah://checkin?...), raw tokens (KN-...),
 * or manual guest name searches at the reception check-in desk.
 */
export function parseGuestCheckInInput(rawInput: string): ParsedCheckInQuery {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { token: null, guestName: null, rawQuery: '' };
  }

  if (trimmed.toLowerCase().startsWith('kalanikah://checkin')) {
    try {
      const qIndex = trimmed.indexOf('?');
      const params = new URLSearchParams(qIndex >= 0 ? trimmed.slice(qIndex + 1) : '');
      const token = params.get('token')?.trim().toUpperCase() || null;
      const guestName = params.get('name')?.trim() || null;
      return { token, guestName, rawQuery: trimmed };
    } catch {
      return { token: null, guestName: null, rawQuery: trimmed };
    }
  }

  const upper = trimmed.toUpperCase();
  if (QR_TOKEN_PATTERN.test(upper)) {
    return { token: upper, guestName: null, rawQuery: trimmed };
  }

  return { token: null, guestName: trimmed, rawQuery: trimmed };
}

/**
 * Matches a parsed QR token or manual query against the studio guest list.
 */
export function findGuestForCheckIn(
  guests: GuestItem[],
  slug: string,
  rawInput: string
): GuestItem | null {
  const parsed = parseGuestCheckInInput(rawInput);
  if (!parsed.rawQuery) return null;

  if (parsed.token) {
    const byToken = guests.find((guest) => {
      const token = (guest.qrToken || generateGuestQrToken(slug, guest.name)).toUpperCase();
      return token === parsed.token;
    });
    if (byToken) return byToken;
  }

  if (parsed.guestName) {
    const needle = parsed.guestName.toLowerCase();
    const exact = guests.find((g) => g.name.trim().toLowerCase() === needle);
    if (exact) return exact;
    const partial = guests.find((g) => g.name.trim().toLowerCase().includes(needle));
    if (partial) return partial;
  }

  return null;
}

export interface SanitizedGiftConfirmResult {
  ok: boolean;
  error?: string;
  payload?: Omit<GiftConfirmation, 'id' | 'createdAt'>;
}

/**
 * Sanitizes and enforces blueprint volumetric limits for Gift Confirm submissions.
 */
export function sanitizeGiftConfirmationInput(input: {
  senderName: string;
  bankOrMethod: string;
  amount: string;
  message: string;
}): SanitizedGiftConfirmResult {
  const stripLinks = (val: string) =>
    val
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/www\.\S+/gi, '')
      .replace(/[<>]/g, '')
      .trim();

  const senderName = stripLinks(input.senderName).slice(0, GIFT_CONFIRM_LIMITS.senderNameMax);
  const bankOrMethod = stripLinks(input.bankOrMethod).slice(0, GIFT_CONFIRM_LIMITS.bankOrMethodMax);
  const amount = stripLinks(input.amount).slice(0, GIFT_CONFIRM_LIMITS.amountMax);
  const message = stripLinks(input.message).slice(0, GIFT_CONFIRM_LIMITS.messageMax);

  if (senderName.length < 2) {
    return { ok: false, error: 'Mohon isi nama pengirim minimal 2 karakter.' };
  }
  if (!bankOrMethod) {
    return { ok: false, error: 'Pilih rekening tujuan atau metode pengiriman hadiah.' };
  }

  return {
    ok: true,
    payload: {
      senderName,
      bankOrMethod,
      amount: amount || 'Kado Fisik / Tanda Kasih',
      message: message || 'Semoga menjadi keluarga sakinah, mawaddah, warahmah.',
    },
  };
}
