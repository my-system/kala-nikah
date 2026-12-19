export const AGENCY_BRAND = {
  name: 'The Rocket Design',
  websiteUrl: 'https://aicreates.my.id/',
  websiteHost: 'aicreates.my.id',
  fallbackInvitationHost: 'kalanikah.aicreates.my.id',
  instagramHandle: '@rocket_design.ofc',
  instagramUrl: 'https://www.instagram.com/rocket_design.ofc/',
  defaultWhatsappNumber: '6282259709316',
  defaultWhatsappDisplay: '0822-5970-9316',
  email: 'hello@therocketdesign.com',
} as const;

export type ConsultationSource = 'landing' | 'theme-card' | 'guest-footer' | 'footer';

export interface ConsultationWaOptions {
  adminContactWa?: string | null;
  themeName?: string | null;
  coupleLabel?: string | null;
  source?: ConsultationSource;
}

/**
 * Normalizes an Indonesian or international phone number into WhatsApp wa.me digits,
 * falling back to The Rocket Design's official WhatsApp number if omitted or invalid.
 */
export function normalizeWhatsAppDigits(raw?: string | null): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length < 8) {
    return AGENCY_BRAND.defaultWhatsappNumber;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Builds a pre-filled WhatsApp consultation link pointing to The Rocket Design
 * (or the owner-configured WhatsApp number in Admin Access settings),
 * carrying the selected theme name when available.
 */
export function buildAgencyConsultationWaUrl(options: ConsultationWaOptions = {}): string {
  const phone = normalizeWhatsAppDigits(options.adminContactWa);
  const cleanTheme = (options.themeName ?? '').trim();
  const cleanCouple = (options.coupleLabel ?? '').trim();

  let message: string;
  if (options.source === 'guest-footer') {
    if (cleanTheme) {
      message = `Halo tim ${AGENCY_BRAND.name}, saya baru melihat undangan digital KalaNikah dengan tema ${cleanTheme} dan tertarik memesan undangan serupa. Boleh konsultasi detailnya?`;
    } else {
      message = `Halo tim ${AGENCY_BRAND.name}, saya baru melihat undangan digital KalaNikah dan tertarik memesan undangan serupa. Boleh konsultasi detailnya?`;
    }
  } else if (cleanTheme) {
    const coupleSuffix = cleanCouple ? ` untuk ${cleanCouple}` : '';
    message = `Halo tim ${AGENCY_BRAND.name}, saya tertarik membuat undangan digital KalaNikah dengan tema ${cleanTheme}${coupleSuffix}. Boleh konsultasi detail dan proses pemesanannya?`;
  } else {
    message = `Halo tim ${AGENCY_BRAND.name}, saya ingin konsultasi mengenai pembuatan undangan pernikahan digital KalaNikah. Boleh dibantu informasi detailnya?`;
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Resolves the cleanest host string to display inside invitation address bars and
 * preview simulators: uses the real custom deployment domain when hosted on one,
 * and falls back to the branded subdomain during local dev or ephemeral preview URLs.
 */
export function resolveActiveDisplayHost(runtimeHost?: string | null): string {
  const host = (
    runtimeHost !== undefined
      ? runtimeHost
      : typeof window !== 'undefined'
        ? window.location.host
        : ''
  )
    ?.trim()
    .toLowerCase();

  if (!host) {
    return AGENCY_BRAND.fallbackInvitationHost;
  }

  const isLocalOrEphemeral =
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('0.0.0.0') ||
    host.endsWith('.run.app') ||
    host.endsWith('.webcontainer.io');

  if (isLocalOrEphemeral) {
    return AGENCY_BRAND.fallbackInvitationHost;
  }

  return host;
}

/**
 * Formats a clean invitation preview path without protocol prefix for UI address bars.
 */
export function formatDisplayInvitationPath(slug: string, runtimeHost?: string | null): string {
  const cleanSlug = (slug || 'bagas-nadin').trim().toLowerCase();
  return `${resolveActiveDisplayHost(runtimeHost)}/u/${cleanSlug}`;
}
