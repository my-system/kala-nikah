import type { GuestItem, InvitationData, InvitationProject } from '../types/invitation';
import { slugifyCouple } from './validators';

export type CloudSyncTarget =
  | 'create_root'
  | 'update_root_draft'
  | 'publish_root_and_sync_private_draft'
  | 'upsert_private_draft';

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

export interface GuestDiffResult {
  upserts: GuestItem[];
  removedIds: string[];
}

export interface PayloadBudgetFallbacks {
  cover: string;
  groom: string;
  bride: string;
  gallery: string;
}

export interface PayloadBudgetResult {
  data: InvitationData;
  trimmedCount: number;
  finalBytes: number;
  warning: string | null;
}

export interface CooldownCheckResult {
  allowed: boolean;
  retryAfterSec: number;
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

export const FIRESTORE_SAFE_PAYLOAD_BYTES = 850_000;

const VOUCHER_CODE_REGEX = /^[A-Z0-9-]+$/;
const SAFE_SLUG_OR_THEME_REGEX = /^[a-z0-9-]+$/;

const submissionTimestamps = new Map<string, number>();
const COOLDOWN_STORAGE_PREFIX = 'kn_cd_v1_';

/**
 * Decides where a cloud save should write so background draft saves NEVER overwrite
 * an already-published public invitation document.
 */
export function resolveCloudSyncTarget(
  existingStatus: 'none' | 'draft' | 'published',
  publish: boolean
): CloudSyncTarget {
  if (existingStatus === 'none') {
    return 'create_root';
  }
  if (publish) {
    return 'publish_root_and_sync_private_draft';
  }
  if (existingStatus === 'published') {
    return 'upsert_private_draft';
  }
  return 'update_root_draft';
}

/**
 * Computes exact guest upserts and deletions across all persisted Firestore fields,
 * including phone numbers and group tags that were previously skipped.
 */
export function findChangedGuests(
  prevGuests: GuestItem[],
  nextGuests: GuestItem[]
): GuestDiffResult {
  const prevMap = new Map(prevGuests.map((g) => [g.id, g]));
  const nextIds = new Set(nextGuests.map((g) => g.id));

  const removedIds: string[] = [];
  for (const oldGuest of prevGuests) {
    if (!nextIds.has(oldGuest.id)) {
      removedIds.push(oldGuest.id);
    }
  }

  const upserts: GuestItem[] = [];
  for (const item of nextGuests) {
    const prev = prevMap.get(item.id);
    if (
      !prev ||
      prev.name !== item.name ||
      prev.group !== item.group ||
      prev.phone !== item.phone ||
      Boolean(prev.sent) !== Boolean(item.sent) ||
      (prev.qrToken || '') !== (item.qrToken || '') ||
      (prev.checkedInAt || null) !== (item.checkedInAt || null) ||
      (prev.tableLabel || '') !== (item.tableLabel || '') ||
      Boolean(prev.isVip) !== Boolean(item.isVip)
    ) {
      upserts.push(item);
    }
  }

  return { upserts, removedIds };
}

/**
 * Estimates UTF-8 serialized byte size of a Firestore document payload.
 */
export function estimateCloudPayloadBytes(payload: unknown): number {
  const json = JSON.stringify(payload);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(json).length;
  }
  return json.length * 2;
}

/**
 * Guarantees an InvitationData object stays safely below Firestore's 1 MiB document cap
 * even when Firebase Storage is unavailable and multiple inline base64 assets exist.
 * Replaces inline data URLs progressively (custom audio -> gallery from end -> portraits -> cover).
 */
export function enforceFirestorePayloadBudget(
  input: InvitationData,
  fallbacks: PayloadBudgetFallbacks,
  maxBytes = FIRESTORE_SAFE_PAYLOAD_BYTES
): PayloadBudgetResult {
  const clone = JSON.parse(JSON.stringify(input)) as InvitationData;
  let trimmedCount = 0;

  let currentBytes = estimateCloudPayloadBytes(clone);
  if (currentBytes <= maxBytes) {
    return { data: clone, trimmedCount: 0, finalBytes: currentBytes, warning: null };
  }

  if (clone.customAudioDataUrl && clone.customAudioDataUrl.startsWith('data:')) {
    clone.customAudioDataUrl = null;
    trimmedCount += 1;
    currentBytes = estimateCloudPayloadBytes(clone);
  }

  if (currentBytes > maxBytes && Array.isArray(clone.gallery?.photos)) {
    for (let i = clone.gallery.photos.length - 1; i >= 0 && currentBytes > maxBytes; i -= 1) {
      const photo = clone.gallery.photos[i];
      if (photo && typeof photo.url === 'string' && photo.url.startsWith('data:')) {
        clone.gallery.photos[i] = { ...photo, url: fallbacks.gallery };
        trimmedCount += 1;
        currentBytes = estimateCloudPayloadBytes(clone);
      }
    }
  }

  if (currentBytes > maxBytes && clone.couple_profile?.bridePhoto?.startsWith('data:')) {
    clone.couple_profile.bridePhoto = fallbacks.bride;
    trimmedCount += 1;
    currentBytes = estimateCloudPayloadBytes(clone);
  }

  if (currentBytes > maxBytes && clone.couple_profile?.groomPhoto?.startsWith('data:')) {
    clone.couple_profile.groomPhoto = fallbacks.groom;
    trimmedCount += 1;
    currentBytes = estimateCloudPayloadBytes(clone);
  }

  if (currentBytes > maxBytes && clone.cover?.coverPhoto?.startsWith('data:')) {
    clone.cover.coverPhoto = fallbacks.cover;
    trimmedCount += 1;
    currentBytes = estimateCloudPayloadBytes(clone);
  }

  const warning =
    trimmedCount > 0
      ? `${trimmedCount} media inline otomatis disesuaikan agar ukuran dokumen tetap aman di bawah batas 1 MB Cloud Firestore.`
      : null;

  return {
    data: clone,
    trimmedCount,
    finalBytes: currentBytes,
    warning,
  };
}

function readCooldownTimestamp(key: string): number {
  const inMemory = submissionTimestamps.get(key) ?? 0;
  let stored = 0;
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(`${COOLDOWN_STORAGE_PREFIX}${key}`);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > 0) stored = parsed;
      }
    }
  } catch {
    // Ignore restricted storage contexts
  }
  return Math.max(inMemory, stored);
}

/**
 * Polite client-side rate limiter for public write-open endpoints (wishes, gift confirmations, vouchers).
 */
export function checkPublicSubmissionCooldown(
  key: string,
  cooldownMs: number,
  nowMs = Date.now()
): CooldownCheckResult {
  if (cooldownMs <= 0) return { allowed: true, retryAfterSec: 0 };
  const lastTs = readCooldownTimestamp(key);
  if (!lastTs) return { allowed: true, retryAfterSec: 0 };
  const elapsed = nowMs - lastTs;
  if (elapsed >= cooldownMs) {
    return { allowed: true, retryAfterSec: 0 };
  }
  return {
    allowed: false,
    retryAfterSec: Math.max(1, Math.ceil((cooldownMs - elapsed) / 1000)),
  };
}

export function recordPublicSubmission(key: string, nowMs = Date.now()): void {
  submissionTimestamps.set(key, nowMs);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`${COOLDOWN_STORAGE_PREFIX}${key}`, String(nowMs));
    }
  } catch {
    // Ignore restricted storage contexts
  }
}

export function resetPublicSubmissionCooldowns(): void {
  submissionTimestamps.clear();
  try {
    if (typeof sessionStorage !== 'undefined') {
      const toRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith(COOLDOWN_STORAGE_PREFIX)) toRemove.push(k);
      }
      for (const k of toRemove) sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore restricted storage contexts
  }
}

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
        tier: cloud.tier,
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
