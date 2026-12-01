import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWcagPaletteFromSwatches,
  calculateInvitationSavings,
  computeContrastRatio,
  formatRupiah,
  matchThemeLocallyFromColors,
} from './colorMatcher';

test('WCAG contrast ratio math is accurate for high and low contrast pairs', () => {
  const bw = computeContrastRatio('#000000', '#FFFFFF');
  assert.ok(bw >= 20.9 && bw <= 21.1);
  assert.equal(computeContrastRatio('#445566', '#445566'), 1);
});

test('buildWcagPaletteFromSwatches always guarantees WCAG AA (>= 4.5:1) readability', () => {
  const lightPalette = buildWcagPaletteFromSwatches(
    ['#EAE2D3', '#96B59E', '#D4A853', '#667766', '#F8F4EE'],
    'Test Light',
    false
  );
  assert.ok(computeContrastRatio(lightPalette.ink, lightPalette.canvas) >= 4.5);
  assert.ok(computeContrastRatio(lightPalette.accent, lightPalette.accentContrast) >= 4.5);

  const darkPalette = buildWcagPaletteFromSwatches(
    ['#2A1C15', '#B88940', '#5E3D28', '#14100E', '#D4B270'],
    'Test Dark',
    true
  );
  assert.ok(computeContrastRatio(darkPalette.ink, darkPalette.canvas) >= 4.5);
  assert.ok(computeContrastRatio(darkPalette.accent, darkPalette.accentContrast) >= 4.5);
});

test('matchThemeLocallyFromColors returns 2 distinct culturally aligned themes', () => {
  const javanese = matchThemeLocallyFromColors(['#2B1B12', '#C59A4B', '#52341F', '#E2C99A', '#1A120D']);
  assert.equal(javanese.recommendations.length, 2);
  assert.equal(javanese.recommendations[0].themeId, 'keraton-jawa-25d');
  assert.notEqual(javanese.recommendations[0].themeId, javanese.recommendations[1].themeId);

  const minang = matchThemeLocallyFromColors(['#6B121D', '#D9AE57', '#2E0A0F', '#F4E7D5', '#8E202B']);
  assert.equal(minang.recommendations[0].themeId, 'adat-minang-emas');

  const garden = matchThemeLocallyFromColors(['#4D7C5B', '#E9EFE6', '#94B38E', '#F7F5F0', '#2E4F38']);
  assert.equal(garden.recommendations[0].themeId, 'floral-garden-25d');
});

test('calculateInvitationSavings computes Rupiah savings accurately across 100-1000 guests', () => {
  const s100 = calculateInvitationSavings(100);
  assert.equal(s100.printTotalCost, 1250000);
  assert.equal(s100.savingsAmount, 1101000);
  assert.equal(s100.paperSheetsSaved, 300);

  const s500 = calculateInvitationSavings(500);
  assert.equal(s500.printTotalCost, 6250000);
  assert.equal(s500.savingsAmount, 6101000);
  assert.equal(s500.savingsPercent, 98);
  assert.equal(formatRupiah(6101000), 'Rp6.101.000');
});
