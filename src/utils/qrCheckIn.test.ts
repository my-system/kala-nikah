import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuestCheckInPayload,
  findGuestForCheckIn,
  generateGuestQrToken,
  GIFT_CONFIRM_LIMITS,
  parseGuestCheckInInput,
  QR_TOKEN_PATTERN,
  sanitizeGiftConfirmationInput,
} from './qrCheckIn.ts';
import type { GuestItem } from '../types/invitation.ts';

test('generateGuestQrToken produces deterministic valid QR tokens matching blueprint pattern', () => {
  const t1 = generateGuestQrToken('bagas-nadin', 'Bapak Irwan & Keluarga');
  const t2 = generateGuestQrToken('bagas-nadin', '  bapak irwan & keluarga  ');
  const t3 = generateGuestQrToken('bagas-nadin', 'Raka Pratama');

  assert.equal(t1, t2);
  assert.notEqual(t1, t3);
  assert.match(t1, QR_TOKEN_PATTERN);
  assert.match(t3, QR_TOKEN_PATTERN);
});

test('buildGuestCheckInPayload and parseGuestCheckInInput round-trip scanned QR URIs cleanly', () => {
  const token = generateGuestQrToken('bagas-nadin', 'Aulia Rahmawati');
  const uri = buildGuestCheckInPayload({
    slug: 'bagas-nadin',
    guestName: 'Aulia Rahmawati',
    token,
  });

  const parsedUri = parseGuestCheckInInput(uri);
  assert.equal(parsedUri.token, token);
  assert.equal(parsedUri.guestName, 'Aulia Rahmawati');

  const parsedRawToken = parseGuestCheckInInput(token.toLowerCase());
  assert.equal(parsedRawToken.token, token);
  assert.equal(parsedRawToken.guestName, null);

  const parsedManualName = parseGuestCheckInInput('Aulia');
  assert.equal(parsedManualName.token, null);
  assert.equal(parsedManualName.guestName, 'Aulia');
});

test('findGuestForCheckIn locates guests by scanned QR URI, token, or partial name', () => {
  const guests: GuestItem[] = [
    {
      id: 'gst-1',
      name: 'Bapak Irwan & Keluarga',
      group: 'Keluarga Besar',
      phone: '6281234567890',
      sent: true,
    },
    {
      id: 'gst-2',
      name: 'Raka Pratama',
      group: 'Sahabat',
      phone: '6281398765432',
      sent: false,
    },
  ];

  const rakaToken = generateGuestQrToken('bagas-nadin', 'Raka Pratama');
  const qrUri = buildGuestCheckInPayload({
    slug: 'bagas-nadin',
    guestName: 'Raka Pratama',
    token: rakaToken,
  });

  assert.equal(findGuestForCheckIn(guests, 'bagas-nadin', qrUri)?.id, 'gst-2');
  assert.equal(findGuestForCheckIn(guests, 'bagas-nadin', rakaToken)?.id, 'gst-2');
  assert.equal(findGuestForCheckIn(guests, 'bagas-nadin', 'Irwan')?.id, 'gst-1');
  assert.equal(findGuestForCheckIn(guests, 'bagas-nadin', 'Tidak Ada'), null);

  // Explicit qrToken override on GuestItem takes precedence
  const guestsWithCustomToken: GuestItem[] = [
    {
      id: 'gst-custom',
      name: 'Andi Wijaya',
      group: 'VIP',
      phone: '6281111111',
      sent: true,
      qrToken: 'KN-VIP999-BAGA',
    },
  ];
  assert.equal(
    findGuestForCheckIn(guestsWithCustomToken, 'bagas-nadin', 'KN-VIP999-BAGA')?.id,
    'gst-custom'
  );
});

test('sanitizeGiftConfirmationInput enforces limits, strips links, and validates required fields', () => {
  const invalid = sanitizeGiftConfirmationInput({
    senderName: 'A',
    bankOrMethod: 'BCA',
    amount: 'Rp 500.000',
    message: '',
  });
  assert.equal(invalid.ok, false);

  const valid = sanitizeGiftConfirmationInput({
    senderName: '  Raka <script> https://phish.test  ',
    bankOrMethod: 'BCA',
    amount: 'Rp 500.000',
    message: 'Selamat ya! https://evil.link ' + 'a'.repeat(400),
  });
  assert.equal(valid.ok, true);
  assert.ok(valid.payload);
  assert.ok(!valid.payload.senderName.includes('https://'));
  assert.ok(!valid.payload.senderName.includes('<'));
  assert.ok(valid.payload.message.length <= GIFT_CONFIRM_LIMITS.messageMax);
});
