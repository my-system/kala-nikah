import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleCalendarUrl,
  buildGuestInviteUrl,
  buildGuestsCsv,
  buildIcsContent,
  buildWhatsAppMessage,
  computeCountdown,
  createHistory,
  formatIndonesianDate,
  isHoneypotTriggered,
  isLiveStreamingUrl,
  parseBulkGuestLines,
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
  assert.equal(trialUrl, 'https://preview.kalanikah.id/u/bagas-nadin?to=Budi+Santoso');

  const paidUrl = buildGuestInviteUrl('paid', 'bagas-nadin', 'Ibu Sari');
  assert.equal(paidUrl, 'https://kalanikah.id/u/bagas-nadin?to=Ibu+Sari');

  const waText = buildWhatsAppMessage('Halo [Nama Tamu], buka [Link Undangan]', 'Budi', paidUrl);
  assert.equal(waText, `Halo Budi, buka ${paidUrl}`);
});

test('parseBulkGuestLines parses name-only and comma/semicolon lines, strips bullets/numbers, and deduplicates case-insensitively', () => {
  const input = [
    '',
    '  - Bapak Hendra & Ibu  ',
    '• Ibu Sari, 0812-3456-7890, Keluarga',
    '1. Mas Dimas; +62 813 9988 7766; Kantor',
    '2) bapak hendra & ibu',
    '   ',
    '3. Mbak Rina, , Sahabat Lama',
    `${'A'.repeat(95)}, 08112233, ${'G'.repeat(55)}`,
  ].join('\n');

  const parsed = parseBulkGuestLines(input, 'Sahabat');
  assert.equal(parsed.length, 5);

  assert.deepEqual(parsed[0], {
    name: 'Bapak Hendra & Ibu',
    phone: '',
    group: 'Sahabat',
  });
  assert.deepEqual(parsed[1], {
    name: 'Ibu Sari',
    phone: '081234567890',
    group: 'Keluarga',
  });
  assert.deepEqual(parsed[2], {
    name: 'Mas Dimas',
    phone: '6281399887766',
    group: 'Kantor',
  });
  assert.deepEqual(parsed[3], {
    name: 'Mbak Rina',
    phone: '',
    group: 'Sahabat Lama',
  });
  assert.equal(parsed[4].name.length, 80);
  assert.equal(parsed[4].phone, '08112233');
  assert.equal(parsed[4].group.length, 40);
});

test('buildGuestsCsv includes UTF-8 BOM, matches RSVP case-insensitively, escapes quotes/commas, and blocks CSV formula injection', () => {
  const guests = [
    {
      id: 'g1',
      name: 'Ibu Sari, S.Pd',
      group: 'Keluarga',
      phone: '081234567890',
      sent: true,
      checkedInAt: '2026-12-19T02:15:00.000Z',
    },
    {
      id: 'g2',
      name: '=HYPERLINK("https://evil.site","Klik")',
      group: '@VIP',
      phone: '+62811',
      sent: false,
      checkedInAt: null,
    },
  ];

  const wishes = [
    {
      id: 'w1',
      guestName: 'ibu sari, s.pd',
      attendance: 'hadir' as const,
      guestCount: 2,
      message: 'Selamat menempuh hidup baru, "bahagia" selalu!',
      createdAt: '2026-12-10T10:00:00.000Z',
      hidden: false,
    },
    {
      id: 'w2',
      guestName: '=HYPERLINK("https://evil.site","Klik")',
      attendance: 'ragu' as const,
      guestCount: 1,
      message: '=CMD|"/C calc"!A0',
      createdAt: '2026-12-11T10:00:00.000Z',
      hidden: false,
    },
  ];

  const csv = buildGuestsCsv(guests, wishes);
  assert.equal(csv.startsWith('\uFEFF'), true);

  const lines = csv.slice(1).split('\r\n');
  assert.equal(
    lines[0],
    'Nama Tamu,Grup,Nomor WA,Status Kirim WA,Waktu QR Check-in,Status RSVP,Jumlah Tamu RSVP,Ucapan'
  );
  assert.equal(
    lines[1],
    '"Ibu Sari, S.Pd","Keluarga","081234567890","Sudah Dikirim","2026-12-19T02:15:00.000Z","Hadir","2","Selamat menempuh hidup baru, ""bahagia"" selalu!"'
  );
  // Formula-injection prefixes (=, @, +) are safely neutralized with leading single quote
  assert.equal(lines[2].startsWith('"\'=HYPERLINK(""https://evil.site"",""Klik"")","\'@VIP","\'+62811"'), true);
  assert.equal(lines[2].includes('"\'=CMD|""/C calc""!A0"'), true);
  assert.equal(lines[2].includes('"Masih Ragu","1"'), true);
});

