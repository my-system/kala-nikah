import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_THEME_IDS,
  parseFirestoreRestAccessConfig,
  parseFirestoreRestAccessRequestStatus,
  verifyStudioAiAccess,
} from './aiServerCore';

test('ALLOWED_THEME_IDS includes all 13 curated themes including istana-kaca-botani', () => {
  assert.equal(ALLOWED_THEME_IDS.size, 13);
  assert.equal(ALLOWED_THEME_IDS.has('istana-kaca-botani'), true);
  assert.equal(ALLOWED_THEME_IDS.has('ranah-minang-diorama'), true);
});

test('parseFirestoreRestAccessConfig fails closed by default and respects explicit false', () => {
  assert.deepEqual(parseFirestoreRestAccessConfig(null), { requireApproval: true });
  assert.deepEqual(parseFirestoreRestAccessConfig({}), { requireApproval: true });
  assert.deepEqual(
    parseFirestoreRestAccessConfig({
      fields: { requireApproval: { booleanValue: true } },
    }),
    { requireApproval: true }
  );
  assert.deepEqual(
    parseFirestoreRestAccessConfig({
      fields: { requireApproval: { booleanValue: false } },
    }),
    { requireApproval: false }
  );
});

test('parseFirestoreRestAccessRequestStatus parses valid statuses and ignores unknown values', () => {
  assert.equal(
    parseFirestoreRestAccessRequestStatus({ fields: { status: { stringValue: 'approved' } } }),
    'approved'
  );
  assert.equal(
    parseFirestoreRestAccessRequestStatus({ fields: { status: { stringValue: 'pending' } } }),
    'pending'
  );
  assert.equal(
    parseFirestoreRestAccessRequestStatus({ fields: { status: { stringValue: 'revoked' } } }),
    'revoked'
  );
  assert.equal(
    parseFirestoreRestAccessRequestStatus({ fields: { status: { stringValue: 'unknown' } } }),
    null
  );
  assert.equal(parseFirestoreRestAccessRequestStatus(null), null);
});

test('verifyStudioAiAccess enforces Bearer token when requireAuth is true or Studio is locked', async () => {
  const bypass = await verifyStudioAiAccess(undefined, {}, false);
  assert.equal(bypass.ok, true);

  const missingToken = await verifyStudioAiAccess(undefined, {}, true);
  assert.equal(missingToken.ok, false);
  if (!missingToken.ok) {
    assert.equal(missingToken.status, 401);
  }

  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: { code: 404, status: 'NOT_FOUND' } }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;
  try {
    const lockedDespiteEnv = await verifyStudioAiAccess(
      undefined,
      { projectId: 'test-project', apiKey: 'test-key' },
      false
    );
    assert.equal(lockedDespiteEnv.ok, false);
    if (!lockedDespiteEnv.ok) {
      assert.equal(lockedDespiteEnv.status, 401);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
