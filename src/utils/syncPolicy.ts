import type { InvitationProject } from '../types/invitation';
import { slugifyCouple } from './validators';

export interface CloudAutoSyncDecisionInput {
  isCloudSignedIn: boolean;
  cloudSyncedAt: string | null;
  isOnline: boolean;
  isSyncing: boolean;
  currentFingerprint: string;
  lastSyncedFingerprint: string | null;
}

export interface SanitizedVoucherLeadPayload {
  contact: string;
  contactType: 'whatsapp' | 'email';
  code: string;
  discountPercent: number;
  themeId: string;
  sourceSlug: string;
}

export const VOUCHER_LEAD_LIMITS = {
  contactMin: 5,
  contactMax: 254,
  codeMin: 3,
  codeMax: 32,
  themeIdMin: 2,
  themeIdMax: 64,
  sourceSlugMax: 80,
} as const;

const VOUCHER_CODE_REGEX = /^[A-Z0-9-]+$/;
const SAFE_SLUG_OR_THEME_REGEX = /^[a-z0-9-]+$/;

/**
 * Preserves the active slug once an invitation has been published or synced to Cloud
 * so fixing a couple nickname typo does not silently break live URLs or orphan Firestore docs.
 */
export function resolveAutosaveSlug(
  currentSlug: string,
  nextGroom: string,
  nextBride: string,
  isSlugLocked: boolean
): string {
  const cleanCurrent = normalizeCustomSlug(currentSlug);
  if (isSlugLocked && cleanCurrent) {
    return cleanCurrent;
  }
  return slugifyCouple(nextGroom, nextBride);
}

/**
 * Normalizes a user-edited custom slug to strict Firestore-compatible format (`^[a-z0-9-]{2,64}$`).
 * Returns null if the resulting slug is shorter than 2 characters.
 */
export function normalizeCustomSlug(raw: string): string | null {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  if (cleaned.length < 2 || !SAFE_SLUG_OR_THEME_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Decides whether a debounced background Cloud Firestore sync should run,
 * avoiding no-op writes, offline errors, or overlapping requests.
 */
export function shouldTriggerDebouncedCloudSync(input: CloudAutoSyncDecisionInput): boolean {
  if (!input.isCloudSignedIn) return false;
  if (!input.cloudSyncedAt) return false;
  if (!input.isOnline) return false;
  if (input.isSyncing) return false;
  if (!input.currentFingerprint) return false;
  if (input.lastSyncedFingerprint !== null && input.currentFingerprint === input.lastSyncedFingerprint) {
    return false;
  }
  return true;
}

/**
 * Merges cloud-owned invitations with local projects without duplicating entries that share a slug.
 * Prefers the entry with the newer `updatedAt` timestamp (or cloud record when timestamps tie).
 */
export function mergeCloudProjectsWithLocal(
  localProjects: InvitationProject[],
  cloudProjects: InvitationProject[]
): InvitationProject[] {
  const bySlug = new Map<string, InvitationProject>();

  for (const local of localProjects) {
    const key = local.slug || local.id;
    bySlug.set(key, local);
  }

  for (const cloud of cloudProjects) {
    const key = cloud.slug || cloud.id;
    const existing = bySlug.get(key);
    if (!existing) {
      bySlug.set(key, cloud);
      continue;
    }

    const existingTs = Date.parse(existing.updatedAt || '') || 0;
    const cloudTs = Date.parse(cloud.updatedAt || '') || 0;
    if (cloudTs >= existingTs || !existing.cloudSyncedAt) {
      bySlug.set(key, {
        ...cloud,
        // Preserve local project ID if this is the exact local slot so scoped caches remain aligned
        id: existing.id.startsWith('cloud-') ? cloud.id : existing.id,
      });
    } else {
      bySlug.set(key, {
        ...existing,
        ownerUid: existing.ownerUid || cloud.ownerUid,
        cloudSyncedAt: existing.cloudSyncedAt || cloud.cloudSyncedAt,
      });
    }
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );
}

/**
 * Validates and constrains a voucher lead payload to exact `firebase-blueprint.json` limits
 * before writing to `/voucherLeads/{leadId}`.
 */
export function sanitizeVoucherLeadForCloud(input: {
  contact: string;
  code: string;
  discountPercent: number;
  themeId: string;
  sourceSlug?: string;
}): SanitizedVoucherLeadPayload | null {
  const cleanContact = input.contact.trim().slice(0, VOUCHER_LEAD_LIMITS.contactMax);
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact);
  const digits = cleanContact.replace(/\D/g, '');
  const looksLikeWa = digits.length >= 9 && digits.length <= 15;

  if (cleanContact.length < VOUCHER_LEAD_LIMITS.contactMin || (!looksLikeEmail && !looksLikeWa)) {
    return null;
  }

  const contactType: 'email' | 'whatsapp' = looksLikeEmail ? 'email' : 'whatsapp';
  const cleanCode = input.code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, VOUCHER_LEAD_LIMITS.codeMax);

  if (cleanCode.length < VOUCHER_LEAD_LIMITS.codeMin || !VOUCHER_CODE_REGEX.test(cleanCode)) {
    return null;
  }

  const discountPercent = Math.max(1, Math.min(50, Math.trunc(Number(input.discountPercent) || 20)));

  const cleanThemeId = input.themeId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, VOUCHER_LEAD_LIMITS.themeIdMax);

  if (
    cleanThemeId.length < VOUCHER_LEAD_LIMITS.themeIdMin ||
    !SAFE_SLUG_OR_THEME_REGEX.test(cleanThemeId)
  ) {
    return null;
  }

  const cleanSourceSlug = (input.sourceSlug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, VOUCHER_LEAD_LIMITS.sourceSlugMax);

  return {
    contact: cleanContact,
    contactType,
    code: cleanCode,
    discountPercent,
    themeId: cleanThemeId,
    sourceSlug: cleanSourceSlug,
  };
}
