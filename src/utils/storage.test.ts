import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEYS,
  createBrowserStorageAdapter,
  loadDomainMode,
  loadGuests,
  loadProject,
  loadSession,
  loadVoucherLead,
  loadWishes,
  normalizeInvitationData,
  saveDomainMode,
  saveSession,
} from './storage';

test('createBrowserStorageAdapter falls back to in-memory Map when localStorage throws SecurityError', () => {
  const blockedAdapter = createBrowserStorageAdapter(() => {
    const err = new Error('The operation is insecure.');
    err.name = 'SecurityError';
    throw err;
  });

  assert.equal(blockedAdapter.getItem('kalanikah_test'), null);

  const writeRes = blockedAdapter.setItem('kalanikah_test', 'hello');
  assert.equal(writeRes.ok, true);
  assert.equal(blockedAdapter.getItem('kalanikah_test'), 'hello');

  const removeRes = blockedAdapter.removeItem('kalanikah_test');
  assert.equal(removeRes.ok, true);
  assert.equal(blockedAdapter.getItem('kalanikah_test'), null);
});

test('createBrowserStorageAdapter surfaces QuotaExceededError gracefully without throwing', () => {
  const quotaAdapter = createBrowserStorageAdapter(() => ({
    getItem: () => null,
    removeItem: () => undefined,
    setItem: () => {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    },
  }));

  const res = quotaAdapter.setItem(STORAGE_KEYS.project, 'big-payload');
  assert.equal(res.ok, false);
  assert.ok(res.error && res.error.includes('Penyimpanan lokal'));
});

test('loadProject migrates legacy/corrupted drafts safely to schemaVersion 1 and valid themeId', () => {
  const memoryAdapter = createBrowserStorageAdapter(() => null);
  const legacyPayload = {
    id: 'proj-legacy',
    slug: 'rama-shinta',
    tier: 'basic',
    status: 'published',
    publishedVersion: 2,
    draftJson: {
      themeId: 'tema-yang-sudah-dihapus',
      cover: {
        groomNickname: 'Rama',
        brideNickname: 'Shinta',
      },
      // Missing schemaVersion, blocks, couple_profile, event_schedule, gallery, love_story, digital_envelope, rsvp_wishes, photoFraming
    },
    publishedJson: {
      themeId: 'invalid-published-theme',
      cover: {
        groomNickname: 'RamaPub',
      },
    },
  };

  memoryAdapter.setItem(STORAGE_KEYS.project, JSON.stringify(legacyPayload));
  const project = loadProject(memoryAdapter);

  assert.equal(project.id, 'proj-legacy');
  assert.equal(project.slug, 'rama-shinta');
  assert.equal(project.draftJson.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(project.draftJson.themeId, 'minimalis-japandi');
  assert.equal(project.draftJson.cover.groomNickname, 'Rama');
  assert.equal(project.draftJson.cover.brideNickname, 'Shinta');
  assert.ok(Array.isArray(project.draftJson.blocks) && project.draftJson.blocks.length === 7);
  assert.ok(project.draftJson.couple_profile.groomFullName.length > 0);
  assert.ok(project.draftJson.event_schedule.sessions.length > 0);
  assert.ok(project.draftJson.gallery.photos.length > 0);
  assert.ok(project.draftJson.love_story.milestones.length > 0);
  assert.ok(project.draftJson.digital_envelope.accounts.length > 0);
  assert.ok(project.draftJson.rsvp_wishes.sectionTitle.length > 0);
  assert.equal(project.draftJson.photoFraming?.cover, 'auto_face');

  assert.ok(project.publishedJson !== null);
  assert.equal(project.publishedJson?.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(project.publishedJson?.themeId, 'minimalis-japandi');
  assert.equal(project.publishedJson?.cover.groomNickname, 'RamaPub');
});

test('normalizeInvitationData handles null or malformed JSON gracefully', () => {
  const normalized = normalizeInvitationData(null);
  assert.equal(normalized.schemaVersion, 1);
  assert.equal(normalized.themeId, 'minimalis-japandi');
  assert.equal(normalized.blocks.length, 7);
});

test('all load/save helpers operate through storageAdapter without crashing when native storage is blocked', () => {
  const blockedAdapter = createBrowserStorageAdapter(() => {
    const err = new Error('Blocked');
    err.name = 'SecurityError';
    throw err;
  });

  assert.ok(loadGuests(blockedAdapter).length > 0);
  assert.ok(loadWishes(blockedAdapter).length > 0);
  assert.equal(loadSession(blockedAdapter), null);
  assert.equal(loadDomainMode(blockedAdapter), 'trial');
  assert.equal(loadVoucherLead(blockedAdapter), null);

  saveDomainMode('paid', blockedAdapter);
  assert.equal(loadDomainMode(blockedAdapter), 'paid');

  saveSession(
    {
      email: 'nadin@contoh.id',
      name: 'Nadin',
      avatarInitials: 'ND',
      signedInAt: '2026-12-01T00:00:00.000Z',
    },
    blockedAdapter
  );
  assert.equal(loadSession(blockedAdapter)?.email, 'nadin@contoh.id');
  saveSession(null, blockedAdapter);
  assert.equal(loadSession(blockedAdapter), null);
});
