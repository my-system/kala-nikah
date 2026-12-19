import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultInvitationData, createDefaultProject } from '../data/defaultInvitation';
import type { GuestItem } from '../types/invitation';
import {
  checkPublicSubmissionCooldown,
  enforceFirestorePayloadBudget,
  estimateCloudPayloadBytes,
  findChangedGuests,
  mergeCloudProjectsWithLocal,
  normalizeCustomSlug,
  recordPublicSubmission,
  resetPublicSubmissionCooldowns,
  resolveAutosaveSlug,
  resolveCloudSyncTarget,
  sanitizeVoucherLeadForCloud,
  shouldTriggerDebouncedCloudSync,
} from './syncPolicy';

test('resolveAutosaveSlug preserves locked slug on published/cloud-synced invitations', () => {
  assert.equal(resolveAutosaveSlug('bagas-nadin', 'Bagas Pratama', 'Nadin Putri', true), 'bagas-nadin');
  assert.equal(
    resolveAutosaveSlug('bagas-nadin', 'Raka', 'Sinta', false),
    'raka-sinta'
  );
});

test('resolveCloudSyncTarget isolates draft saves on published invitations to private/draft', () => {
  assert.equal(resolveCloudSyncTarget('none', false), 'create_root');
  assert.equal(resolveCloudSyncTarget('none', true), 'create_root');
  assert.equal(resolveCloudSyncTarget('draft', false), 'update_root_draft');
  assert.equal(resolveCloudSyncTarget('draft', true), 'publish_root_and_sync_private_draft');
  assert.equal(resolveCloudSyncTarget('published', false), 'upsert_private_draft');
  assert.equal(resolveCloudSyncTarget('published', true), 'publish_root_and_sync_private_draft');
});

test('findChangedGuests detects phone, group, table, VIP, check-in, additions, and deletions', () => {
  const prev: GuestItem[] = [
    {
      id: 'g-1',
      name: 'Bapak Irwan',
      group: 'Keluarga',
      phone: '081200001111',
      sent: false,
      qrToken: 'KN-BAGAS-0001',
      checkedInAt: null,
      tableLabel: 'A1',
      isVip: true,
    },
    {
      id: 'g-2',
      name: 'Ibu Sari',
      group: 'Kantor',
      phone: '081200002222',
      sent: true,
      qrToken: 'KN-BAGAS-0002',
      checkedInAt: null,
      tableLabel: 'B2',
      isVip: false,
    },
    {
      id: 'g-3',
      name: 'Raka',
      group: 'Teman',
      phone: '',
      sent: false,
      qrToken: 'KN-BAGAS-0003',
      checkedInAt: null,
    },
  ];

  const next: GuestItem[] = [
    // Unchanged
    { ...prev[0] },
    // Updated phone + group only (previously missed!)
    { ...prev[1], phone: '081299998888', group: 'VIP Kantor' },
    // Newly added guest (g-3 removed)
    {
      id: 'g-4',
      name: 'Dina',
      group: 'Kampus',
      phone: '085612345678',
      sent: false,
      qrToken: 'KN-BAGAS-0004',
      checkedInAt: null,
    },
  ];

  const diff = findChangedGuests(prev, next);
  assert.deepEqual(diff.removedIds, ['g-3']);
  assert.deepEqual(
    diff.upserts.map((g) => g.id),
    ['g-2', 'g-4']
  );
  assert.equal(diff.upserts[0].phone, '081299998888');
  assert.equal(diff.upserts[0].group, 'VIP Kantor');
});

test('enforceFirestorePayloadBudget trims inline base64 media cleanly when document exceeds budget', () => {
  const data = createDefaultInvitationData('minimalis-japandi');
  const bigChunk = `data:image/jpeg;base64,${'A'.repeat(220_000)}`;
  data.customAudioDataUrl = `data:audio/mpeg;base64,${'B'.repeat(160_000)}`;
  data.cover.coverPhoto = bigChunk;
  data.couple_profile.groomPhoto = bigChunk;
  data.couple_profile.bridePhoto = bigChunk;
  data.gallery.photos = [
    { id: 'p1', url: bigChunk, caption: 'Satu' },
    { id: 'p2', url: bigChunk, caption: 'Dua' },
  ];

  const initialBytes = estimateCloudPayloadBytes(data);
  assert.ok(initialBytes > 850_000, 'test fixture should exceed 850KB');

  const result = enforceFirestorePayloadBudget(
    data,
    {
      cover: '/fallback-cover.jpg',
      groom: '/fallback-groom.jpg',
      bride: '/fallback-bride.jpg',
      gallery: '/fallback-gallery.jpg',
    },
    500_000
  );

  assert.ok(result.finalBytes <= 500_000, `expected <= 500KB, got ${result.finalBytes}`);
  assert.ok(result.trimmedCount >= 3);
  assert.ok(result.warning && result.warning.includes('1 MB'));
  assert.equal(result.data.customAudioDataUrl, null);
  assert.equal(result.data.gallery.photos[1].url, '/fallback-gallery.jpg');
});

test('checkPublicSubmissionCooldown rate-limits rapid duplicate submissions and unlocks after window', () => {
  resetPublicSubmissionCooldowns();
  const key = 'wish:bagas-nadin';

  assert.deepEqual(checkPublicSubmissionCooldown(key, 15_000, 100_000), {
    allowed: true,
    retryAfterSec: 0,
  });

  recordPublicSubmission(key, 100_000);

  const blocked = checkPublicSubmissionCooldown(key, 15_000, 104_200);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec, 11);

  const allowedAgain = checkPublicSubmissionCooldown(key, 15_000, 115_000);
  assert.deepEqual(allowedAgain, { allowed: true, retryAfterSec: 0 });
  resetPublicSubmissionCooldowns();
});

test('normalizeCustomSlug sanitizes invalid characters and rejects slugs under 2 chars', () => {
  assert.equal(normalizeCustomSlug('  Bagas & Nadin 2026! '), 'bagas-nadin-2026');
  assert.equal(normalizeCustomSlug('---a---'), null);
  assert.equal(normalizeCustomSlug(''), null);
  assert.equal(normalizeCustomSlug('ok'), 'ok');
});

test('shouldTriggerDebouncedCloudSync guards auth, online status, in-flight sync, and no-op writes', () => {
  const base = {
    isCloudSignedIn: true,
    cloudSyncedAt: '2026-12-07T00:00:00.000Z',
    isOnline: true,
    isSyncing: false,
    currentFingerprint: 'hash-v2',
    lastSyncedFingerprint: 'hash-v1',
  };

  assert.equal(shouldTriggerDebouncedCloudSync(base), true);
  assert.equal(shouldTriggerDebouncedCloudSync({ ...base, lastSyncedFingerprint: 'hash-v2' }), false);
  assert.equal(shouldTriggerDebouncedCloudSync({ ...base, isCloudSignedIn: false }), false);
  assert.equal(shouldTriggerDebouncedCloudSync({ ...base, cloudSyncedAt: null }), false);
  assert.equal(shouldTriggerDebouncedCloudSync({ ...base, isOnline: false }), false);
  assert.equal(shouldTriggerDebouncedCloudSync({ ...base, isSyncing: true }), false);
});

test('mergeCloudProjectsWithLocal deduplicates matching slugs and keeps newest snapshot', () => {
  const localOlder = {
    ...createDefaultProject(),
    id: 'proj-local-1',
    slug: 'bagas-nadin',
    updatedAt: '2026-12-01T10:00:00.000Z',
    cloudSyncedAt: null,
  };
  const cloudNewer = {
    ...createDefaultProject(),
    id: 'cloud-bagas-nadin',
    slug: 'bagas-nadin',
    status: 'published' as const,
    publishedVersion: 2,
    ownerUid: 'uid-123',
    updatedAt: '2026-12-05T10:00:00.000Z',
    cloudSyncedAt: '2026-12-05T10:00:00.000Z',
  };
  const cloudSecond = {
    ...createDefaultProject(),
    id: 'cloud-dimas-kirana',
    slug: 'dimas-kirana',
    ownerUid: 'uid-123',
    updatedAt: '2026-12-06T10:00:00.000Z',
    cloudSyncedAt: '2026-12-06T10:00:00.000Z',
  };

  const merged = mergeCloudProjectsWithLocal([localOlder], [cloudNewer, cloudSecond]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].slug, 'dimas-kirana');
  assert.equal(merged[1].slug, 'bagas-nadin');
  assert.equal(merged[1].publishedVersion, 2);
  assert.equal(merged[1].id, 'proj-local-1');
});

test('mergeCloudProjectsWithLocal keeps server-side cloud tier authoritative even when local edit is newer', () => {
  const localNewer = {
    ...createDefaultProject(),
    id: 'proj-local-2',
    slug: 'bagas-nadin',
    tier: 'trial' as const,
    updatedAt: '2026-12-10T10:00:00.000Z',
    cloudSyncedAt: '2026-12-05T10:00:00.000Z',
  };
  const cloudUpgraded = {
    ...createDefaultProject(),
    id: 'cloud-bagas-nadin',
    slug: 'bagas-nadin',
    tier: 'exclusive' as const,
    ownerUid: 'uid-123',
    updatedAt: '2026-12-08T10:00:00.000Z',
    cloudSyncedAt: '2026-12-08T10:00:00.000Z',
  };

  const merged = mergeCloudProjectsWithLocal([localNewer], [cloudUpgraded]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].tier, 'exclusive');
  assert.equal(merged[0].updatedAt, '2026-12-10T10:00:00.000Z');
});

test('sanitizeVoucherLeadForCloud enforces blueprint constraints for email and WhatsApp leads', () => {
  const emailLead = sanitizeVoucherLeadForCloud({
    contact: '  nadin@example.com  ',
    code: 'kalanikah20',
    discountPercent: 20,
    themeId: 'layar-kisah-cinema',
    sourceSlug: 'bagas-nadin',
  });
  assert.deepEqual(emailLead, {
    contact: 'nadin@example.com',
    contactType: 'email',
    code: 'KALANIKAH20',
    discountPercent: 20,
    themeId: 'layar-kisah-cinema',
    sourceSlug: 'bagas-nadin',
  });

  const waLead = sanitizeVoucherLeadForCloud({
    contact: '0812-3456-7890',
    code: 'KALANIKAH20',
    discountPercent: 99,
    themeId: 'minimalis-japandi',
  });
  assert.equal(waLead?.contactType, 'whatsapp');
  assert.equal(waLead?.discountPercent, 50);

  assert.equal(
    sanitizeVoucherLeadForCloud({
      contact: 'invalid',
      code: 'KALANIKAH20',
      discountPercent: 20,
      themeId: 'minimalis-japandi',
    }),
    null
  );
});
