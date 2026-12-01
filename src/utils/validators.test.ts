import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuestInviteUrl,
  buildWhatsAppMessage,
  computeCountdown,
  createHistory,
  formatIndonesianDate,
  isHoneypotTriggered,
  pushHistory,
  redoHistory,
  sanitizeWishMessage,
  slugifyCouple,
  undoHistory,
  validateMapsUrl,
  validateVideoUrl,
} from './validators';

test('Anti-Phishing URL Validator strictly rejects .apk, .exe, .zip, shorteners, and non-Maps domains', () => {
  assert.equal(validateMapsUrl('https://undangan-resmi.site/Undangan_Pernikahan.apk').valid, false);
  assert.equal(validateMapsUrl('https://maps.google.com/file.exe').valid, false);
  assert.equal(validateMapsUrl('https://maps.google.com/archive.zip').valid, false);
  assert.equal(validateMapsUrl('https://bit.ly/lokasi-nikah').valid, false);
  assert.equal(validateMapsUrl('https://tinyurl.com/peta-acara').valid, false);
  assert.equal(validateMapsUrl('https://evil-site.com/maps').valid, false);
  assert.equal(validateMapsUrl('javascript:alert(1)').valid, false);
  assert.equal(validateMapsUrl('').valid, false);
});

test('Anti-Phishing URL Validator accepts official Google Maps URLs', () => {
  assert.equal(validateMapsUrl('https://maps.google.com/?q=Plataran+Menteng').valid, true);
  assert.equal(validateMapsUrl('https://www.google.com/maps/place/Jakarta').valid, true);
  assert.equal(validateMapsUrl('https://maps.app.goo.gl/abc123XYZ').valid, true);
  assert.equal(validateMapsUrl('https://goo.gl/maps/xyz789').valid, true);
});

test('Video URL validator whitelists YouTube and Vimeo only', () => {
  assert.equal(validateVideoUrl('').valid, true);
  assert.equal(validateVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ').valid, true);
  assert.equal(validateVideoUrl('https://youtu.be/dQw4w9WgXcQ').valid, true);
  assert.equal(validateVideoUrl('https://vimeo.com/123456789').valid, true);
  assert.equal(validateVideoUrl('https://phishing.site/video.apk').valid, false);
  assert.equal(validateVideoUrl('https://example.com/watch').valid, false);
});

test('Guestbook wish sanitizer strips URLs and detects honeypot', () => {
  const result = sanitizeWishMessage(
    'Selamat menempuh hidup baru! Cek hadiah di https://promo-palsu.xyz/hadiah.apk dan www.spam.com ya'
  );
  assert.equal(result.strippedUrlCount, 2);
  assert.equal(result.sanitized.includes('http'), false);
  assert.equal(result.sanitized.includes('spam.com'), false);
  assert.equal(result.sanitized.includes('Selamat menempuh hidup baru!'), true);

  assert.equal(isHoneypotTriggered(''), false);
  assert.equal(isHoneypotTriggered('bot-filled'), true);
});

test('30-step Undo/Redo history stack preserves cap and transitions cleanly', () => {
  let state = createHistory(0);
  for (let i = 1; i <= 35; i += 1) {
    state = pushHistory(state, i, 30);
  }
  assert.equal(state.present, 35);
  assert.equal(state.past.length, 30);
  assert.equal(state.past[0], 5);

  state = undoHistory(state);
  assert.equal(state.present, 34);
  assert.equal(state.future[0], 35);

  state = redoHistory(state);
  assert.equal(state.present, 35);
  assert.equal(state.future.length, 0);
});

test('Countdown, Indonesian date formatter, and WhatsApp invite link builder', () => {
  const now = new Date('2026-12-18T09:00:00+07:00').getTime();
  const cd = computeCountdown('2026-12-19', '09:00', now);
  assert.equal(cd.isPast, false);
  assert.equal(cd.days, 1);
  assert.equal(cd.hours, 0);

  assert.equal(formatIndonesianDate('2026-12-19'), 'Sabtu, 19 Desember 2026');
  assert.equal(slugifyCouple('Bagas', 'Nadin'), 'bagas-nadin');

  const trialUrl = buildGuestInviteUrl('trial', 'bagas-nadin', 'Budi Santoso');
  assert.equal(trialUrl, 'https://cobaundang.site/bagas-nadin?to=Budi+Santoso');

  const paidUrl = buildGuestInviteUrl('paid', 'bagas-nadin', 'Ibu Sari');
  assert.equal(paidUrl, 'https://undangnikah.app/bagas-nadin?to=Ibu+Sari');

  const waText = buildWhatsAppMessage('Halo [Nama Tamu], buka [Link Undangan]', 'Budi', paidUrl);
  assert.equal(waText, `Halo Budi, buka ${paidUrl}`);
});
