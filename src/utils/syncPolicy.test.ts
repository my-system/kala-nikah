import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultProject } from '../data/defaultInvitation';
import {
  mergeCloudProjectsWithLocal,
  normalizeCustomSlug,
  resolveAutosaveSlug,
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
