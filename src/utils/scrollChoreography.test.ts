import test from 'node:test';
import assert from 'node:assert/strict';
import type { ThemeId } from '../types/invitation';
import {
  getConceptDisplayMeta,
  getScrollMotionSpec,
  resolveThemeScrollConcept,
  type ScrollObjectRole,
  type ThemeScrollConcept,
} from './scrollChoreography';

const ALL_THEME_IDS: ThemeId[] = [
  'minimalis-japandi',
  'keraton-jawa-25d',
  'islami-syari',
  'floral-garden-25d',
  'adat-minang-emas',
  'exclusive-3d-royal',
  'adat-sunda-melati',
  'adat-bali-pawiwahan',
  'editorial-monokrom',
  'pendopo-cahaya-cinematic',
  'layar-kisah-cinema',
  'ranah-minang-diorama',
  'istana-kaca-botani',
];

const ALL_ROLES: ScrollObjectRole[] = [
  'heading',
  'quote',
  'portrait-left',
  'portrait-right',
  'ampersand',
  'card',
  'photo',
  'timeline-node',
  'stat',
  'cta',
  'divider',
  'closing',
];

test('every theme resolves to a curated scroll concept across 8 distinct concepts', () => {
  const concepts = new Set<ThemeScrollConcept>();
  for (const id of ALL_THEME_IDS) {
    const c = resolveThemeScrollConcept(id);
    concepts.add(c);
    const meta = getConceptDisplayMeta(c);
    assert.ok(meta.closingEyebrow.length > 0);
    assert.ok(meta.closingNote.length > 10);
  }
  assert.equal(concepts.size, 8);
  assert.equal(resolveThemeScrollConcept('minimalis-japandi'), 'shoji-zen');
  assert.equal(resolveThemeScrollConcept('keraton-jawa-25d'), 'gunungan-wayang');
  assert.equal(resolveThemeScrollConcept('floral-garden-25d'), 'floral-breeze');
  assert.equal(resolveThemeScrollConcept('adat-bali-pawiwahan'), 'candi-carving');
  assert.equal(resolveThemeScrollConcept('islami-syari'), 'kubah-lentera');
  assert.equal(resolveThemeScrollConcept('editorial-monokrom'), 'editorial-shutter');
  assert.equal(resolveThemeScrollConcept('exclusive-3d-royal'), 'ballroom-prism');
  assert.equal(resolveThemeScrollConcept('ranah-minang-diorama'), 'minang-diorama');
  assert.equal(resolveThemeScrollConcept('istana-kaca-botani'), 'ballroom-prism');
});

test('getConceptDisplayMeta returns culturally authentic closing copy per themeId', () => {
  assert.equal(
    getConceptDisplayMeta('candi-carving', 'adat-bali-pawiwahan').closingEyebrow,
    'OM SHANTI · SUKSMA'
  );
  assert.equal(
    getConceptDisplayMeta('candi-carving', 'adat-minang-emas').closingEyebrow,
    'TARIMO KASIAH'
  );
  assert.equal(
    getConceptDisplayMeta('floral-breeze', 'adat-sunda-melati').closingEyebrow,
    'HATUR NUHUN · WILUJENG'
  );
  assert.equal(
    getConceptDisplayMeta('ballroom-prism', 'istana-kaca-botani').closingEyebrow,
    'BOTANICAL GRATITUDE'
  );
});

test('each of the 7 non-minang scroll concepts has a genuinely distinct photo/card motion signature', () => {
  const shoji = getScrollMotionSpec('shoji-zen', 'photo', 0);
  const wayang = getScrollMotionSpec('gunungan-wayang', 'photo', 0);
  const floral = getScrollMotionSpec('floral-breeze', 'photo', 0);
  const candi = getScrollMotionSpec('candi-carving', 'photo', 0);
  const lantern = getScrollMotionSpec('kubah-lentera', 'photo', 0);
  const shutter = getScrollMotionSpec('editorial-shutter', 'photo', 0);
  const prism = getScrollMotionSpec('ballroom-prism', 'photo', 0);

  // Shoji uses vertical curtain clipPath
  assert.equal(shoji.initial.clipPath, 'inset(100% 0% 0% 0%)');
  // Wayang uses 3D rotateX tilt-up with perspective
  assert.ok(Number(wayang.initial.rotateX) > 0 && (wayang.perspectivePx ?? 0) >= 800);
  // Floral uses organic spring + subtle rotation
  assert.equal(floral.transition.type, 'spring');
  assert.notEqual(Number(floral.initial.rotate), 0);
  // Candi uses symmetric horizontal center-split clipPath
  assert.equal(candi.initial.clipPath, 'inset(0% 18% 0% 18%)');
  // Kubah Lentera uses blur-to-sharp atmospheric dissolve
  assert.ok(String(lantern.initial.filter).includes('blur('));
  // Editorial Shutter uses full-edge camera shutter horizontal clipPath
  assert.equal(shutter.initial.clipPath, 'inset(0% 100% 0% 0%)');
  // Ballroom Prism uses 3D rotateY depth
  assert.notEqual(Number(prism.initial.rotateY), 0);
  assert.ok((prism.perspectivePx ?? 0) >= 900);

  // Ensure all 7 initial signatures serialize uniquely
  const uniqueSignatures = new Set(
    [shoji, wayang, floral, candi, lantern, shutter, prism].map((s) =>
      JSON.stringify({ initial: s.initial, type: s.transition.type ?? 'tween' })
    )
  );
  assert.equal(uniqueSignatures.size, 7);
});

test('all concepts and roles produce bounded durations, valid opacity targets, and safe once flags', () => {
  const concepts: ThemeScrollConcept[] = [
    'shoji-zen',
    'gunungan-wayang',
    'floral-breeze',
    'candi-carving',
    'kubah-lentera',
    'editorial-shutter',
    'ballroom-prism',
  ];

  for (const concept of concepts) {
    for (const role of ALL_ROLES) {
      const spec = getScrollMotionSpec(concept, role, 10);
      assert.equal(spec.whileInView.opacity, 1);
      assert.ok(spec.transition.duration > 0.3 && spec.transition.duration <= 0.95);
      // Delay capped at index 6 -> max 0.45s so items never stall
      assert.ok(spec.transition.delay <= 0.46);
      // Tall containers (card & closing) stay visible once revealed
      if (role === 'card' || role === 'closing') {
        assert.equal(spec.once, true);
      } else {
        assert.equal(spec.once, false);
      }
    }
  }
});
