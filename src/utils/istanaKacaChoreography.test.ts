import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ISTANA_KACA_RITUAL_DURATION_MS,
  getIstanaKacaIntroTimeline,
  getIstanaKacaSunbeamLayers,
} from './cinematicIntroChoreography';
import { THEME_LIST, THEME_MANIFESTS } from '../data/themes';
import { createDefaultInvitationData } from '../data/defaultInvitation';
import { ALL_THEME_IDS } from './ogMeta';
import { resolveThemeStaggerPreset } from './staggerChoreography';
import { resolveThemeScrollConcept } from './scrollChoreography';

test('Istana Kaca intro timeline produces ordered multi-beat schedule in full motion mode', () => {
  const tl = getIstanaKacaIntroTimeline(false);
  assert.equal(tl.skipChoreography, false);
  assert.equal(tl.totalMs, ISTANA_KACA_RITUAL_DURATION_MS);
  assert.ok(tl.doorDurationSec > 1.0);
  assert.ok(tl.sealUnlockDelaySec < tl.sunbeamDelaySec);
  assert.ok(tl.sunbeamDelaySec < tl.conservatoryDollyDelaySec);
  assert.ok(tl.conservatoryDollyDelaySec < tl.orchidBloomDelaySec);
  assert.ok(tl.orchidBloomDelaySec < tl.lanternDropDelaySec);
  assert.ok(tl.lanternDropDelaySec < tl.titleSpotlightDelaySec);
  assert.equal(tl.petalCount, 10);
});

test('Istana Kaca intro timeline & sunbeam layers collapse cleanly in calm / Eco mode', () => {
  const calm = getIstanaKacaIntroTimeline(true);
  assert.equal(calm.skipChoreography, true);
  assert.equal(calm.totalMs, 0);
  assert.equal(calm.doorDurationSec, 0);
  assert.equal(calm.petalCount, 0);

  assert.equal(getIstanaKacaSunbeamLayers(true).length, 0);
  const activeLayers = getIstanaKacaSunbeamLayers(false);
  assert.equal(activeLayers.length, 3);
  assert.deepEqual(
    activeLayers.map((l) => l.id),
    ['skylight-prism', 'orangerie-mist', 'orchid-glow']
  );
});

test('Istana Kaca is registered across THEME_MANIFESTS, THEME_LIST, ALL_THEME_IDS, default data, and motion presets', () => {
  const manifest = THEME_MANIFESTS['istana-kaca-botani'];
  assert.ok(manifest);
  assert.equal(manifest.cinematicProfile, 'glasshouse-botani');
  assert.equal(manifest.palettes.length, 4);
  assert.equal(manifest.defaultPaletteId, 'embun-kaca');
  assert.ok(THEME_LIST.some((t) => t.id === 'istana-kaca-botani'));
  assert.ok(ALL_THEME_IDS.includes('istana-kaca-botani'));

  const inv = createDefaultInvitationData('istana-kaca-botani');
  assert.equal(inv.themeId, 'istana-kaca-botani');
  assert.equal(inv.paletteId, 'embun-kaca');
  assert.ok(inv.cover.coverPhoto.includes('istana_kaca_couple'));

  assert.equal(resolveThemeStaggerPreset('istana-kaca-botani'), 'ceremonial');
  assert.equal(resolveThemeScrollConcept('istana-kaca-botani'), 'ballroom-prism');
});
