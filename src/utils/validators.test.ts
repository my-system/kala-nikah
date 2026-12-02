import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleCalendarUrl,
  buildGuestInviteUrl,
  buildIcsContent,
  buildWhatsAppMessage,
  computeCountdown,
  createHistory,
  formatIndonesianDate,
  isHoneypotTriggered,
  isLiveStreamingUrl,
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

test('Video & Live Streaming URL validator whitelists YouTube, Vimeo, Instagram, Zoom and rejects shorteners/.apk', () => {
  assert.equal(validateVideoUrl('').valid, true);
  assert.equal(validateVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ').valid, true);
  assert.equal(validateVideoUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ').valid, true);
  assert.equal(validateVideoUrl('https://youtu.be/dQw4w9WgXcQ').valid, true);
  assert.equal(validateVideoUrl('https://vimeo.com/123456789').valid, true);
  assert.equal(validateVideoUrl('https://player.vimeo.com/video/123456789').valid, true);
  assert.equal(validateVideoUrl('https://www.instagram.com/bagasnadin/live/').valid, true);
  assert.equal(validateVideoUrl('https://instagram.com/p/C9x12345/').valid, true);
  assert.equal(validateVideoUrl('https://zoom.us/j/98765432100').valid, true);
  assert.equal(validateVideoUrl('https://us02web.zoom.us/j/98765432100').valid, true);

  assert.equal(validateVideoUrl('https://bit.ly/live-akad-nikah').valid, false);
  assert.equal(validateVideoUrl('https://s.id/siaran-nikah').valid, false);
  assert.equal(validateVideoUrl('https://tinyurl.com/zoom-nikah').valid, false);
  assert.equal(validateVideoUrl('https://phishing.site/video.apk').valid, false);
  assert.equal(validateVideoUrl('https://zoom.us/j/download.exe').valid, false);
  assert.equal(validateVideoUrl('javascript:alert(1)').valid, false);
  assert.equal(validateVideoUrl('data:text/html,<script>alert(1)</script>').valid, false);
  assert.equal(validateVideoUrl('https://evilzoom.us/j/123').valid, false);
  assert.equal(validateVideoUrl('https://example.com/watch').valid, false);

  assert.equal(isLiveStreamingUrl('https://www.instagram.com/bagasnadin/live/'), true);
  assert.equal(isLiveStreamingUrl('https://us02web.zoom.us/j/98765432100'), true);
  assert.equal(isLiveStreamingUrl('https://youtu.be/dQw4w9WgXcQ'), false);
  assert.equal(isLiveStreamingUrl('https://vimeo.com/123456789'), false);
});

test('buildGoogleCalendarUrl and buildIcsContent convert WIB, WITA, and WIT accurately to UTC', () => {
  const wibUrl = buildGoogleCalendarUrl({
    title: 'Akad Nikah Bagas & Nadin',
    date: '2026-12-19',
    startTime: '08:00',
    endTime: '10:00',
    timezone: 'WIB',
    location: 'Masjid Cut Meutia, Jakarta Pusat',
    description: 'Mohon doa restu pada acara Akad Nikah kami.',
  });

  const parsedWib = new URL(wibUrl);
  assert.equal(parsedWib.origin + parsedWib.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(parsedWib.searchParams.get('action'), 'TEMPLATE');
  assert.equal(parsedWib.searchParams.get('text'), 'Akad Nikah Bagas & Nadin');
  assert.equal(parsedWib.searchParams.get('dates'), '20261219T010000Z/20261219T030000Z');
  assert.equal(parsedWib.searchParams.get('location'), 'Masjid Cut Meutia, Jakarta Pusat');

  const witaUrl = buildGoogleCalendarUrl({
    title: 'Resepsi Bali',
    date: '2026-12-19',
    startTime: '08:00',
    endTime: '10:00',
    timezone: 'WITA',
    location: 'Ubud, Bali',
    description: 'Resepsi WITA',
  });
  assert.equal(new URL(witaUrl).searchParams.get('dates'), '20261219T000000Z/20261219T020000Z');

  // WIT (+09:00) at 08:00 rolls cleanly back to previous UTC date 23:00Z
  const witIcs = buildIcsContent({
    title: 'Resepsi Jayapura, Papua',
    date: '2026-12-19',
    startTime: '08:00',
    endTime: '10:00',
    timezone: 'WIT',
    location: 'Hotel Horison; Jayapura, Papua',
    description: 'Acara keluarga\nMohon kehadiran.',
  });
  assert.equal(witIcs.includes('BEGIN:VCALENDAR\r\n'), true);
  assert.equal(witIcs.includes('BEGIN:VEVENT\r\n'), true);
  assert.equal(witIcs.includes('DTSTART:20261218T230000Z\r\n'), true);
  assert.equal(witIcs.includes('DTEND:20261219T010000Z\r\n'), true);
  assert.equal(witIcs.includes('SUMMARY:Resepsi Jayapura\\, Papua\r\n'), true);
  assert.equal(witIcs.includes('LOCATION:Hotel Horison\\; Jayapura\\, Papua\r\n'), true);
  assert.equal(witIcs.includes('DESCRIPTION:Acara keluarga\\nMohon kehadiran.\r\n'), true);
  assert.equal(witIcs.includes('END:VCALENDAR\r\n'), true);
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
