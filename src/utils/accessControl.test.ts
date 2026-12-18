import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL,
  ACCESS_LIMITS,
  buildOwnerWhatsAppUrl,
  emailToAccessKey,
  isAdminEmail,
  isValidEmailAddress,
  normalizeEmail,
  resolveAccessDecision,
  sanitizeAccessConfigInput,
  sanitizeAccessInviteInput,
  sanitizeAccessRequestInput,
} from './accessControl';

test('normalizeEmail and emailToAccessKey match deterministic Firestore key encoding', () => {
  assert.equal(normalizeEmail('  YusufDarwis440@GMAIL.com  '), ADMIN_EMAIL);
  assert.equal(emailToAccessKey('YusufDarwis440@gmail.com'), 'yusufdarwis440-at-gmail-dot-com');
  assert.equal(
    emailToAccessKey('budi.santoso+vip@sub.domain.id'),
    'budi-dot-santoso_vip-at-sub-dot-domain-dot-id'
  );
  assert.match(emailToAccessKey('user.name+1@gmail.com'), /^[a-z0-9_-]+$/);
});

test('isAdminEmail requires exact owner email AND verified email flag', () => {
  assert.equal(isAdminEmail(ADMIN_EMAIL, true), true);
  assert.equal(isAdminEmail('YUSUFDARWIS440@GMAIL.COM', true), true);
  assert.equal(isAdminEmail(ADMIN_EMAIL, false), false);
  assert.equal(isAdminEmail('other@gmail.com', true), false);
  assert.equal(isAdminEmail(null, true), false);
});

test('resolveAccessDecision strictly blocks unauthenticated and unapproved users when locked', () => {
  const guest = resolveAccessDecision({
    isSignedIn: false,
    email: null,
    emailVerified: false,
    request: null,
    hasEmailInvite: false,
    config: { requireApproval: true },
  });
  assert.equal(guest.allowed, false);
  assert.equal(guest.state, 'unauthenticated');

  const signedInNoRequest = resolveAccessDecision({
    isSignedIn: true,
    email: 'calon@gmail.com',
    emailVerified: true,
    request: null,
    hasEmailInvite: false,
    config: { requireApproval: true },
  });
  assert.equal(signedInNoRequest.allowed, false);
  assert.equal(signedInNoRequest.state, 'needs_request');
  assert.equal(signedInNoRequest.canSubmitRequest, true);

  const pendingUser = resolveAccessDecision({
    isSignedIn: true,
    email: 'calon@gmail.com',
    emailVerified: true,
    request: { status: 'pending' },
    hasEmailInvite: false,
    config: { requireApproval: true },
  });
  assert.equal(pendingUser.allowed, false);
  assert.equal(pendingUser.state, 'pending');
  assert.equal(pendingUser.canSubmitRequest, false);
});

test('resolveAccessDecision allows admin, approved users, pre-approved email invites, and open mode', () => {
  const admin = resolveAccessDecision({
    isSignedIn: true,
    email: ADMIN_EMAIL,
    emailVerified: true,
    request: null,
    hasEmailInvite: false,
    config: { requireApproval: true },
  });
  assert.equal(admin.allowed, true);
  assert.equal(admin.isAdmin, true);
  assert.equal(admin.state, 'admin');

  const approved = resolveAccessDecision({
    isSignedIn: true,
    email: 'buyer@gmail.com',
    emailVerified: true,
    request: { status: 'approved' },
    hasEmailInvite: false,
    config: { requireApproval: true },
  });
  assert.equal(approved.allowed, true);
  assert.equal(approved.state, 'approved');

  const preApproved = resolveAccessDecision({
    isSignedIn: true,
    email: 'vip@gmail.com',
    emailVerified: true,
    request: null,
    hasEmailInvite: true,
    config: { requireApproval: true },
  });
  assert.equal(preApproved.allowed, true);
  assert.equal(preApproved.state, 'pre_approved');

  const openMode = resolveAccessDecision({
    isSignedIn: false,
    email: null,
    emailVerified: false,
    request: null,
    hasEmailInvite: false,
    config: { requireApproval: false },
  });
  assert.equal(openMode.allowed, true);
  assert.equal(openMode.state, 'open');
});

test('revoked and rejected statuses take precedence over stale email invites', () => {
  const revoked = resolveAccessDecision({
    isSignedIn: true,
    email: 'revoked@gmail.com',
    emailVerified: true,
    request: { status: 'revoked', adminNote: 'Masa aktif selesai' },
    hasEmailInvite: true,
    config: { requireApproval: true },
  });
  assert.equal(revoked.allowed, false);
  assert.equal(revoked.state, 'revoked');
  assert.equal(revoked.canResubmitRequest, false);

  const rejected = resolveAccessDecision({
    isSignedIn: true,
    email: 'rejected@gmail.com',
    emailVerified: true,
    request: { status: 'rejected' },
    hasEmailInvite: true,
    config: { requireApproval: true },
  });
  assert.equal(rejected.allowed, false);
  assert.equal(rejected.state, 'rejected');
  assert.equal(rejected.canResubmitRequest, true);
});

test('sanitizers enforce blueprint field lengths and reject invalid emails', () => {
  assert.equal(isValidEmailAddress('not-an-email'), false);
  assert.equal(isValidEmailAddress('ok@example.com'), true);
  assert.equal(sanitizeAccessInviteInput({ email: 'bad-email', label: 'A', note: 'B' }), null);

  const validInvite = sanitizeAccessInviteInput({
    email: '  Client.One@Gmail.com ',
    label: 'A'.repeat(200),
    note: 'B'.repeat(400),
  });
  assert.ok(validInvite);
  assert.equal(validInvite.email, 'client.one@gmail.com');
  assert.equal(validInvite.emailKey, 'client-dot-one-at-gmail-dot-com');
  assert.equal(validInvite.label.length, ACCESS_LIMITS.labelMax);
  assert.equal(validInvite.note.length, ACCESS_LIMITS.noteMax);

  const req = sanitizeAccessRequestInput({
    displayName: '   ',
    email: 'dimas@gmail.com',
    whatsapp: '+62 812-3456-7890 abc',
    note: '  Mohon   aktifkan  ',
  });
  assert.equal(req.displayName, 'dimas');
  assert.equal(req.whatsapp, '+62 812-3456-7890');
  assert.equal(req.note, 'Mohon aktifkan');

  const cfg = sanitizeAccessConfigInput({
    requireApproval: true,
    gateMessage: '  ',
    adminContactWa: '0812-9999-8888',
  });
  assert.equal(cfg.requireApproval, true);
  assert.ok(cfg.gateMessage.length > 10);
  assert.equal(cfg.adminContactWa, '0812-9999-8888');
});

test('buildOwnerWhatsAppUrl formats Indonesian numbers cleanly and skips invalid numbers', () => {
  assert.equal(buildOwnerWhatsAppUrl('1234', 'a@b.com', 'A'), null);
  const url = buildOwnerWhatsAppUrl('0812-3456-7890', 'nadin@gmail.com', 'Nadin');
  assert.ok(url?.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(url?.includes('nadin%40gmail.com'));
});
