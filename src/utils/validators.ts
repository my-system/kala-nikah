import type { DomainMode, GuestItem, RsvpWish } from '../types/invitation';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  normalizedUrl?: string;
}

const BLOCKED_EXTENSIONS = /\.(apk|exe|zip|rar|7z|msi|dmg|bat|cmd|scr|sh|jar)(\?|#|$)/i;

const BLOCKED_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  's.id',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'ow.ly',
  'shorturl.at',
  'linktr.ee',
]);

const ALLOWED_MAPS_HOSTS = new Set([
  'maps.google.com',
  'maps.google.co.id',
  'maps.app.goo.gl',
]);

/**
 * Anti-Phishing URL Validator for Indonesian digital wedding invitations.
 * Strictly blocks .apk/.exe/.zip downloads, URL shorteners (bit.ly etc.),
 * dangerous schemes, and any link outside official Google Maps endpoints.
 */
export function validateMapsUrl(rawUrl: string): ValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Tautan Google Maps wajib diisi agar tamu mudah menemukan lokasi.' };
  }

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      reason: 'Tautan berbahaya ditolak. Gunakan hanya tautan resmi https://maps.google.com.',
    };
  }

  if (BLOCKED_EXTENSIONS.test(trimmed)) {
    return {
      valid: false,
      reason:
        'Peringatan Keamanan: Tautan file unduhan (.apk, .exe, .zip) diblokir demi melindungi tamu dari modus phishing undangan.',
    };
  }

  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      reason: 'Format tautan tidak valid. Tempel tautan langsung dari aplikasi Google Maps.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      reason: 'Hanya protokol HTTPS resmi dari Google Maps yang diperbolehkan.',
    };
  }

  const host = parsed.hostname.toLowerCase();

  if (BLOCKED_SHORTENERS.has(host) || host.endsWith('.bit.ly')) {
    return {
      valid: false,
      reason: `Pemendek tautan (${host}) dilarang karena sering disalahgunakan untuk penipuan. Gunakan tautan Google Maps asli.`,
    };
  }

  if (BLOCKED_EXTENSIONS.test(parsed.pathname) || BLOCKED_EXTENSIONS.test(parsed.search)) {
    return {
      valid: false,
      reason: 'Tautan mengandung ekstensi berkas berbahaya (.apk/.exe/.zip) dan tidak dapat disimpan.',
    };
  }

  const isGoogleMapsPath =
    (host === 'google.com' ||
      host === 'www.google.com' ||
      host === 'google.co.id' ||
      host === 'www.google.co.id') &&
    parsed.pathname.toLowerCase().startsWith('/maps');

  const isGooGlMaps = host === 'goo.gl' && parsed.pathname.toLowerCase().startsWith('/maps');

  if (!ALLOWED_MAPS_HOSTS.has(host) && !isGoogleMapsPath && !isGooGlMaps) {
    return {
      valid: false,
      reason:
        'Hanya tautan resmi Google Maps (maps.google.com, google.com/maps, atau maps.app.goo.gl) yang diizinkan.',
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
  };
}

/**
 * Validates optional gallery video & live streaming links against official
 * YouTube, Vimeo, Instagram, and Zoom whitelists while strictly rejecting
 * dangerous file extensions, URL shorteners, and non-http(s) protocols.
 */
export function validateVideoUrl(rawUrl: string): ValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: '' };
  }

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      reason:
        'Tautan berbahaya ditolak. Gunakan tautan resmi YouTube, Vimeo, Instagram, atau Zoom.',
    };
  }

  if (BLOCKED_EXTENSIONS.test(trimmed)) {
    return {
      valid: false,
      reason:
        'Peringatan Keamanan: Tautan berkas unduhan (.apk, .exe, .zip) diblokir demi keamanan tamu.',
    };
  }

  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      reason: 'Format tautan video atau live streaming tidak valid.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      reason: 'Hanya protokol HTTPS/HTTP resmi yang diperbolehkan.',
    };
  }

  const host = parsed.hostname.toLowerCase();

  if (BLOCKED_SHORTENERS.has(host) || host.endsWith('.bit.ly')) {
    return {
      valid: false,
      reason: `Pemendek tautan (${host}) diblokir demi keamanan tamu. Gunakan tautan asli YouTube, Vimeo, Instagram, atau Zoom.`,
    };
  }

  if (BLOCKED_EXTENSIONS.test(parsed.pathname) || BLOCKED_EXTENSIONS.test(parsed.search)) {
    return {
      valid: false,
      reason:
        'Tautan mengandung ekstensi berkas berbahaya (.apk/.exe/.zip) dan tidak dapat disimpan.',
    };
  }

  const isYoutube =
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtu.be';
  const isVimeo =
    host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com';
  const isInstagram = host === 'instagram.com' || host === 'www.instagram.com';
  const isZoom = host === 'zoom.us' || host.endsWith('.zoom.us');

  if (!isYoutube && !isVimeo && !isInstagram && !isZoom) {
    return {
      valid: false,
      reason:
        'Hanya tautan resmi YouTube, Vimeo, Instagram, atau Zoom yang diperbolehkan.',
    };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

/**
 * Returns true if the URL points to an official Instagram or Zoom live streaming host.
 */
export function isLiveStreamingUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const host = new URL(withProtocol).hostname.toLowerCase();
    return (
      host === 'instagram.com' ||
      host === 'www.instagram.com' ||
      host === 'zoom.us' ||
      host.endsWith('.zoom.us')
    );
  } catch {
    return false;
  }
}

/**
 * Strips any URLs or suspicious domain links from guestbook wishes to prevent spam/phishing.
 */
export function sanitizeWishMessage(raw: string): { sanitized: string; strippedUrlCount: number } {
  let count = 0;
  const urlPattern =
    /\b(?:https?:\/\/|www\.)[^\s]+|\b[a-z0-9-]+\.(?:com|net|org|id|co\.id|xyz|site|online|app|ly|apk|exe|zip)(?:\/[^\s]*)?/gi;

  const cleaned = raw
    .replace(urlPattern, () => {
      count += 1;
      return '';
    })
    .replace(/\s{2,}/g, ' ')
    .trim();

  return { sanitized: cleaned, strippedUrlCount: count };
}

export function isHoneypotTriggered(honeypotValue: string): boolean {
  return honeypotValue.trim().length > 0;
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return { past: [], present: initial, future: [] };
}

export function pushHistory<T>(
  history: HistoryState<T>,
  nextPresent: T,
  maxSteps = 30
): HistoryState<T> {
  const nextPast = [...history.past, history.present];
  const boundedPast = nextPast.length > maxSteps ? nextPast.slice(nextPast.length - maxSteps) : nextPast;
  return {
    past: boundedPast,
    present: nextPresent,
    future: [],
  };
}

export function undoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function computeCountdown(eventDate: string, eventTime = '09:00', nowMs = Date.now()): CountdownParts {
  const safeTime = /^\d{2}:\d{2}$/.test(eventTime) ? eventTime : '09:00';
  const targetMs = new Date(`${eventDate}T${safeTime}:00+07:00`).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isPast: false };
}

const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatIndonesianDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const dayName = ID_DAYS[dateObj.getUTCDay()];
  const monthName = ID_MONTHS[m - 1] || '';
  return `${dayName}, ${d} ${monthName} ${y}`;
}

export function formatShortIndonesianDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const monthName = ID_MONTHS[m - 1] || '';
  return `${d} ${monthName} ${y}`;
}

export function slugifyCouple(groom: string, bride: string): string {
  const clean = `${groom}-${bride}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'undangan-kami';
}

export function buildGuestInviteUrl(domainMode: DomainMode, slug: string, guestName: string): string {
  const host = domainMode === 'trial' ? 'https://preview.kalanikah.id' : 'https://kalanikah.id';
  const encodedGuest = encodeURIComponent(guestName.trim() || 'Tamu Undangan').replace(/%20/g, '+');
  return `${host}/u/${slug || 'undangan-kami'}?to=${encodedGuest}`;
}

export function buildWhatsAppMessage(
  template: string,
  guestName: string,
  inviteUrl: string
): string {
  return template
    .replace(/\[Nama Tamu\]/gi, guestName.trim() || 'Bapak/Ibu/Saudara/i')
    .replace(/\[Link Undangan\]/gi, inviteUrl);
}

export function buildWhatsAppShareUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const normalizedPhone = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const encoded = encodeURIComponent(message);
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export interface CalendarEventParams {
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone: 'WIB' | 'WITA' | 'WIT';
  location: string;
  description: string;
}

const INDONESIAN_TZ_OFFSETS: Record<CalendarEventParams['timezone'], number> = {
  WIB: 7,
  WITA: 8,
  WIT: 9,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatUtcCalendarStamp(dateObj: Date): string {
  return (
    `${dateObj.getUTCFullYear()}${pad2(dateObj.getUTCMonth() + 1)}${pad2(dateObj.getUTCDate())}` +
    `T${pad2(dateObj.getUTCHours())}${pad2(dateObj.getUTCMinutes())}${pad2(dateObj.getUTCSeconds())}Z`
  );
}

function resolveCalendarUtcRange(params: CalendarEventParams): { startUtc: string; endUtc: string } {
  const dateParts = params.date.split('-').map(Number);
  const hasValidDate =
    dateParts.length === 3 &&
    dateParts.every((n) => Number.isFinite(n)) &&
    dateParts[1] >= 1 &&
    dateParts[1] <= 12 &&
    dateParts[2] >= 1 &&
    dateParts[2] <= 31;

  const year = hasValidDate ? dateParts[0] : 2026;
  const month = hasValidDate ? dateParts[1] : 12;
  const day = hasValidDate ? dateParts[2] : 19;

  const parseClock = (raw: string, fallbackH: number, fallbackM: number): [number, number] => {
    const match = /^(\d{1,2}):(\d{2})$/.exec((raw || '').trim());
    if (!match) return [fallbackH, fallbackM];
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    return [h, m];
  };

  const [startH, startM] = parseClock(params.startTime, 9, 0);
  const [endH, endM] = parseClock(params.endTime, Math.min(23, startH + 2), startM);
  const offsetHours = INDONESIAN_TZ_OFFSETS[params.timezone] ?? 7;

  const startMs = Date.UTC(year, month - 1, day, startH - offsetHours, startM, 0);
  let endMs = Date.UTC(year, month - 1, day, endH - offsetHours, endM, 0);
  if (endMs <= startMs) {
    endMs = startMs + 2 * 60 * 60 * 1000;
  }

  return {
    startUtc: formatUtcCalendarStamp(new Date(startMs)),
    endUtc: formatUtcCalendarStamp(new Date(endMs)),
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Builds an official Google Calendar template URL converting WIB/WITA/WIT into UTC timestamps.
 */
export function buildGoogleCalendarUrl(params: CalendarEventParams): string {
  const { startUtc, endUtc } = resolveCalendarUtcRange(params);
  const search = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title.trim() || 'Acara Pernikahan',
    dates: `${startUtc}/${endUtc}`,
    location: params.location.trim(),
    details: params.description.trim(),
  });
  return `https://calendar.google.com/calendar/render?${search.toString()}`;
}

/**
 * Builds an RFC 5545 .ics calendar payload for Apple Calendar and mobile calendar apps.
 */
export function buildIcsContent(params: CalendarEventParams): string {
  const { startUtc, endUtc } = resolveCalendarUtcRange(params);
  const uidSlug = (params.title || 'acara')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'acara';
  const uid = `${uidSlug}-${startUtc}@kalanikah.id`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KalaNikah//Undangan Pernikahan Digital//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${startUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(params.title.trim() || 'Acara Pernikahan')}`,
    `LOCATION:${escapeIcsText(params.location.trim())}`,
    `DESCRIPTION:${escapeIcsText(params.description.trim())}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export interface ParsedBulkGuest {
  name: string;
  phone: string;
  group: string;
}

/**
 * Parses multi-line pasted guest lists into structured guest records.
 * Supports either one name per line ("Bapak Hendra & Ibu") or comma/semicolon-separated
 * values ("Nama, Nomor WA (opsional), Grup (opsional)"). Strips light bullets/numbering,
 * enforces length caps, cleans phone numbers to digits, and deduplicates names case-insensitively.
 */
export function parseBulkGuestLines(
  rawText: string,
  defaultGroup = 'Tamu Undangan'
): ParsedBulkGuest[] {
  const safeDefaultGroup = (defaultGroup.trim() || 'Tamu Undangan').slice(0, 40);
  const lines = rawText.split(/\r?\n/);
  const seenNames = new Set<string>();
  const results: ParsedBulkGuest[] = [];

  for (const rawLine of lines) {
    // Remove leading whitespace and lightweight bullets or list numbers (e.g. "- ", "• ", "1. ", "2) ")
    const stripped = rawLine
      .trim()
      .replace(/^(?:[-*•▪◦–—]+|\d+[.)])\s+/, '')
      .trim();

    if (!stripped) continue;

    const parts = stripped.split(/[;,]/).map((part) => part.trim());
    const name = (parts[0] || '').slice(0, 80).trim();
    if (!name) continue;

    const dedupeKey = name.toLowerCase();
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    const phone = (parts[1] || '').replace(/\D/g, '');
    const parsedGroup = (parts[2] || '').trim();
    const group = (parsedGroup || safeDefaultGroup).slice(0, 40);

    results.push({ name, phone, group });
  }

  return results;
}

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes CSV Formula Injection
 * by prefixing cells beginning with =, +, -, or @ with a single quote.
 */
function escapeCsvCell(rawValue: string): string {
  const normalized = rawValue.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const safeValue = /^[=+\-@]/.test(normalized) ? `'${normalized}` : normalized;
  const escaped = safeValue.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Generates an Excel-ready UTF-8 BOM CSV export combining the guest list with
 * case-insensitive matched RSVP status, guest count, and wish messages.
 */
export function buildGuestsCsv(guests: GuestItem[], wishes: RsvpWish[]): string {
  const wishByName = new Map<string, RsvpWish>();
  for (const wish of wishes) {
    const key = wish.guestName.trim().toLowerCase();
    if (key && !wishByName.has(key)) {
      wishByName.set(key, wish);
    }
  }

  const header = [
    'Nama Tamu',
    'Grup',
    'Nomor WA',
    'Status Kirim WA',
    'Waktu QR Check-in',
    'Status RSVP',
    'Jumlah Tamu RSVP',
    'Ucapan',
  ].join(',');

  const rows = guests.map((guest) => {
    const matchedWish = wishByName.get(guest.name.trim().toLowerCase());
    const attendanceLabel = matchedWish
      ? matchedWish.attendance === 'hadir'
        ? 'Hadir'
        : matchedWish.attendance === 'ragu'
        ? 'Masih Ragu'
        : 'Berhalangan'
      : 'Belum Konfirmasi';

    const cells = [
      guest.name,
      guest.group,
      guest.phone,
      guest.sent ? 'Sudah Dikirim' : 'Belum Dikirim',
      guest.checkedInAt ?? '',
      attendanceLabel,
      matchedWish ? String(matchedWish.guestCount) : '',
      matchedWish ? matchedWish.message : '',
    ];

    return cells.map(escapeCsvCell).join(',');
  });

  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

