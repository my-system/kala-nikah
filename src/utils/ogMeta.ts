import type { ThemeId } from '../types/invitation';

export const ALL_THEME_IDS: readonly ThemeId[] = [
  'minimalis-japandi',
  'keraton-jawa-25d',
  'islami-syari',
  'floral-garden-25d',
  'adat-minang-emas',
  'exclusive-3d-royal',
  'adat-sunda-melati',
  'adat-bali-pawiwahan',
  'editorial-monokrom',
  'pendopo-cahaya-cinematic',
  'layar-kisah-cinema',
  'ranah-minang-diorama',
  'istana-kaca-botani',
] as const;

export interface InvitationOgMetaInput {
  origin: string;
  slug?: string;
  guestName?: string;
  groomNickname?: string;
  brideNickname?: string;
  eventDate?: string;
  venueShort?: string;
  coverPhoto?: string;
  requestUrl?: string;
}

export interface ComputedOgTags {
  title: string;
  description: string;
  image: string;
  url: string;
}

export interface ParsedFirestoreRestInvitation {
  status: 'draft' | 'published';
  groomNickname: string;
  brideNickname: string;
  eventDate: string;
  venueShort: string;
  coverPhoto: string;
}

export function escapeHtmlAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanSingleLine(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, maxLen);
}

function formatReadableDateId(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const months = [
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
  const monthName = months[(m || 1) - 1];
  if (!monthName || !y || !d) return isoDate;
  return `${d} ${monthName} ${y}`;
}

export function resolveSafeOgImageUrl(coverPhoto: unknown, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '') || 'https://kalanikah.id';
  const fallback = `${cleanOrigin}/pwa-512x512.png`;
  if (typeof coverPhoto !== 'string') return fallback;
  const trimmed = coverPhoto.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return fallback;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.slice(0, 1024);
  }
  if (trimmed.startsWith('/')) {
    return `${cleanOrigin}${trimmed.slice(0, 512)}`;
  }
  return fallback;
}

export function buildInvitationOgTags(input: InvitationOgMetaInput): ComputedOgTags {
  const cleanOrigin = (input.origin || 'https://kalanikah.id').replace(/\/+$/, '');
  const slug = cleanSingleLine(input.slug, 80).toLowerCase();
  const guest = cleanSingleLine(input.guestName, 80);
  const groom = cleanSingleLine(input.groomNickname, 50);
  const bride = cleanSingleLine(input.brideNickname, 50);
  const dateStr = formatReadableDateId(cleanSingleLine(input.eventDate, 40));
  const venue = cleanSingleLine(input.venueShort, 100);
  const image = resolveSafeOgImageUrl(input.coverPhoto, cleanOrigin);

  const defaultUrl = input.requestUrl || `${cleanOrigin}/`;

  if (!slug) {
    return {
      title: 'KalaNikah — Studio Undangan Pernikahan Digital Indonesia',
      description:
        'Buat undangan pernikahan digital elegan dalam 3 menit. Muat cepat di Android, pratinjau tautan WhatsApp rapi, dan aman bukan file APK.',
      image,
      url: defaultUrl,
    };
  }

  const coupleTitle =
    groom && bride
      ? `${groom} & ${bride}`
      : groom || bride || 'Undangan Pernikahan';

  const detailsParts = [dateStr, venue].filter(Boolean);
  const detailsSuffix = detailsParts.length > 0 ? ` (${detailsParts.join(' · ')})` : '';

  const title = guest
    ? `Undangan untuk ${guest} — ${coupleTitle}`
    : coupleTitle === 'Undangan Pernikahan'
    ? 'Undangan Pernikahan Digital · KalaNikah'
    : `Undangan Pernikahan ${coupleTitle} · KalaNikah`;

  const description = guest
    ? `Kepada Yth. ${guest}, kami mengundang Anda menghadiri pernikahan ${coupleTitle}${detailsSuffix}. Buka detail acara, peta lokasi, dan konfirmasi kehadiran.`
    : `Dengan penuh kebahagiaan, kami mengundang Anda untuk menghadiri dan memberikan doa restu pada pernikahan ${coupleTitle}${detailsSuffix}.`;

  const resolvedUrl =
    input.requestUrl ||
    `${cleanOrigin}/u/${encodeURIComponent(slug)}${guest ? `?to=${encodeURIComponent(guest)}` : ''}`;

  return {
    title,
    description,
    image,
    url: resolvedUrl,
  };
}

function upsertMetaTag(
  html: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): string {
  const escapedAttr = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedContent = escapeHtmlAttr(content);
  const regex = new RegExp(
    `<meta\\b[^>]*\\b${attrName}=["']${escapedAttr}["'][^>]*\\/?>`,
    'i'
  );
  const replacement = `<meta ${attrName}="${attrValue}" content="${escapedContent}" />`;
  if (regex.test(html)) {
    return html.replace(regex, replacement);
  }
  return html.replace(/<\/head>/i, `    ${replacement}\n  </head>`);
}

export function injectOgTagsIntoHtml(html: string, tags: ComputedOgTags): string {
  let out = html;
  const safeTitle = escapeHtmlText(tags.title);

  if (/<title>[\s\S]*?<\/title>/i.test(out)) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  } else {
    out = out.replace(/<\/head>/i, `    <title>${safeTitle}</title>\n  </head>`);
  }

  out = upsertMetaTag(out, 'name', 'description', tags.description);
  out = upsertMetaTag(out, 'property', 'og:title', tags.title);
  out = upsertMetaTag(out, 'property', 'og:description', tags.description);
  out = upsertMetaTag(out, 'property', 'og:image', tags.image);
  out = upsertMetaTag(out, 'property', 'og:url', tags.url);
  out = upsertMetaTag(out, 'name', 'twitter:title', tags.title);
  out = upsertMetaTag(out, 'name', 'twitter:description', tags.description);
  out = upsertMetaTag(out, 'name', 'twitter:image', tags.image);

  return out;
}

interface FirestoreRestValue {
  stringValue?: string;
  mapValue?: {
    fields?: Record<string, FirestoreRestValue>;
  };
}

export function parseFirestoreRestInvitation(
  docJson: unknown
): ParsedFirestoreRestInvitation | null {
  if (!docJson || typeof docJson !== 'object') return null;
  const fields = (docJson as { fields?: Record<string, FirestoreRestValue> }).fields;
  if (!fields || typeof fields !== 'object') return null;

  const status = fields.status?.stringValue === 'published' ? 'published' : 'draft';
  if (status !== 'published') return null;

  const dataFields = fields.data?.mapValue?.fields;
  const coverFields = dataFields?.cover?.mapValue?.fields;

  return {
    status,
    groomNickname: cleanSingleLine(coverFields?.groomNickname?.stringValue, 50),
    brideNickname: cleanSingleLine(coverFields?.brideNickname?.stringValue, 50),
    eventDate: cleanSingleLine(coverFields?.eventDate?.stringValue, 40),
    venueShort: cleanSingleLine(coverFields?.venueShort?.stringValue, 100),
    coverPhoto: cleanSingleLine(coverFields?.coverPhoto?.stringValue, 1024),
  };
}
