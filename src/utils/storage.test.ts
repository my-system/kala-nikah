import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEYS,
  createBrowserStorageAdapter,
  loadDomainMode,
  loadGiftConfirmations,
  loadGuests,
  loadProject,
  loadSession,
  loadVoucherLead,
  loadWishes,
  normalizeInvitationData,
  saveDomainMode,
  saveGiftConfirmations,
  saveGuests,
  saveSession,
  saveWishes,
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

test('normalizeInvitationData sanitizes dangerous media, mapsUrl, and videoUrl fields', () => {
  const dirty = normalizeInvitationData({
    themeId: 'minimalis-japandi',
    customAudioDataUrl: 'javascript:alert(1)',
    cover: {
      coverPhoto: 'javascript:alert(1)',
    },
    couple_profile: {
      groomPhoto: 'data:text/html,<script>alert(1)</script>',
      bridePhoto: 'vbscript:msgbox(1)',
    },
    event_schedule: {
      sessions: [
        {
          id: 'akad',
          title: 'Akad',
          date: '2026-12-19',
          startTime: '08:00',
          endTime: '10:00',
          timezone: 'WIB',
          venueName: 'Masjid',
          address: 'Jakarta',
          mapsUrl: 'https://evil.site/undangan.apk',
        },
        {
          id: 'resepsi',
          title: 'Resepsi',
          date: '2026-12-19',
          startTime: '11:00',
          endTime: '14:00',
          timezone: 'WIB',
          venueName: 'Gedung',
          address: 'Jakarta',
          mapsUrl: 'https://maps.google.com/?q=Jakarta',
        },
      ],
    },
    gallery: {
      photos: [{ id: 'g1', url: 'javascript:alert(1)', caption: 'Test' }],
      videoUrl: 'https://bit.ly/fake-zoom-apk',
    },
  });

  assert.equal(dirty.customAudioDataUrl, null);
  assert.ok(!dirty.cover.coverPhoto.startsWith('javascript:'));
  assert.ok(!dirty.couple_profile.groomPhoto.startsWith('data:text/html'));
  assert.ok(!dirty.couple_profile.bridePhoto.startsWith('vbscript:'));
  assert.equal(dirty.event_schedule.sessions[0].mapsUrl, '');
  assert.equal(dirty.event_schedule.sessions[1].mapsUrl, 'https://maps.google.com/?q=Jakarta');
  assert.ok(!dirty.gallery.photos[0].url.startsWith('javascript:'));
  assert.equal(dirty.gallery.videoUrl, '');
});

test('project-scoped guest, wish, and gift storage prevents cross-project data leakage', () => {
  const adapter = createBrowserStorageAdapter(() => null);

  saveGuests(
    [{ id: 'g1', name: 'Tamu Proyek A', group: 'VIP', phone: '628111', sent: true }],
    adapter,
    'proj-a'
  );
  saveWishes(
    [
      {
        id: 'w1',
        guestName: 'Budi A',
        attendance: 'hadir',
        guestCount: 2,
        message: 'Selamat!',
        createdAt: '2026-12-01T00:00:00.000Z',
        hidden: false,
      },
    ],
    adapter,
    'proj-a'
  );
  saveGiftConfirmations(
    [
      {
        id: 'gc1',
        senderName: 'Budi A',
        bankOrMethod: 'BCA',
        amount: 'Rp 500rb',
        message: 'Hadiah',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    adapter,
    'proj-a'
  );

  assert.equal(loadGuests(adapter, 'proj-a').length, 1);
  assert.equal(loadGuests(adapter, 'proj-b').length, 0);
  assert.equal(loadWishes(adapter, 'proj-b').length, 0);
  assert.equal(loadGiftConfirmations(adapter, 'proj-b').length, 0);
  // Default project falls back to default seed data when unscoped
  assert.ok(loadGuests(adapter, 'proj-kalanikah-1').length > 0);
});
