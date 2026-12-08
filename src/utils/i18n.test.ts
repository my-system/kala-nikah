import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatSessionChoiceLabel, getGuestCopy, normalizeLanguage } from './i18n';

describe('i18n bilingual guest copy', () => {
  it('defaults unknown language codes to Indonesian', () => {
    assert.equal(normalizeLanguage(undefined), 'id');
    assert.equal(normalizeLanguage('fr'), 'id');
    assert.equal(normalizeLanguage('en'), 'en');
  });

  it('returns distinct localized copy for ID and EN', () => {
    const idCopy = getGuestCopy('id');
    const enCopy = getGuestCopy('en');
    assert.equal(idCopy.rsvp.submitButton, 'Kirim Konfirmasi & Doa');
    assert.equal(enCopy.rsvp.submitButton, 'Submit RSVP & Wishes');
    assert.equal(idCopy.qrPass.vipBadge, 'TAMU VIP');
    assert.equal(enCopy.qrPass.vipBadge, 'VIP GUEST');
  });

  it('formats RSVP session choices accurately in both languages', () => {
    assert.equal(formatSessionChoiceLabel('akad', 'id'), 'Akad Nikah');
    assert.equal(formatSessionChoiceLabel('resepsi', 'en'), 'Reception');
    assert.equal(formatSessionChoiceLabel('keduanya', 'en'), 'Both Sessions');
    assert.equal(formatSessionChoiceLabel(undefined, 'id'), 'Akad & Resepsi');
  });
});
