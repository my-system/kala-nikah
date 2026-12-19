import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENCY_BRAND,
  buildAgencyConsultationWaUrl,
  formatDisplayInvitationPath,
  normalizeWhatsAppDigits,
  resolveActiveDisplayHost,
} from './brandLinks.ts';

test('normalizeWhatsAppDigits converts Indonesian local numbers and falls back cleanly', () => {
  assert.equal(normalizeWhatsAppDigits('0822-5970-9316'), '6282259709316');
  assert.equal(normalizeWhatsAppDigits('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWhatsAppDigits(''), AGENCY_BRAND.defaultWhatsappNumber);
  assert.equal(normalizeWhatsAppDigits('123'), AGENCY_BRAND.defaultWhatsappNumber);
});

test('buildAgencyConsultationWaUrl includes selected theme and routes to The Rocket Design WA', () => {
  const themeUrl = buildAgencyConsultationWaUrl({
    themeName: 'Istana Kaca Botani',
    coupleLabel: 'Bagas & Nadin',
    source: 'landing',
  });
  assert.ok(themeUrl.startsWith(`https://wa.me/${AGENCY_BRAND.defaultWhatsappNumber}?text=`));
  const decoded = decodeURIComponent(themeUrl.split('?text=')[1]);
  assert.match(decoded, /The Rocket Design/);
  assert.match(decoded, /Istana Kaca Botani/);
  assert.match(decoded, /Bagas & Nadin/);

  const guestUrl = buildAgencyConsultationWaUrl({
    adminContactWa: '0811-2233-4455',
    themeName: 'Adat Sunda Melati',
    source: 'guest-footer',
  });
  assert.ok(guestUrl.startsWith('https://wa.me/6281122334455?text='));
  const decodedGuest = decodeURIComponent(guestUrl.split('?text=')[1]);
  assert.match(decodedGuest, /undangan serupa/i);
  assert.match(decodedGuest, /Adat Sunda Melati/);
});

test('resolveActiveDisplayHost prefers custom production domains and cleans localhost/run.app', () => {
  assert.equal(resolveActiveDisplayHost('localhost:3000'), AGENCY_BRAND.fallbackInvitationHost);
  assert.equal(
    resolveActiveDisplayHost('ais-dev-abc.asia-northeast1.run.app'),
    AGENCY_BRAND.fallbackInvitationHost
  );
  assert.equal(resolveActiveDisplayHost('undangan.aicreates.my.id'), 'undangan.aicreates.my.id');
  assert.equal(resolveActiveDisplayHost('aicreates.my.id'), 'aicreates.my.id');
  assert.equal(
    formatDisplayInvitationPath('Bagas-Nadin', 'undangan.aicreates.my.id'),
    'undangan.aicreates.my.id/u/bagas-nadin'
  );
});
