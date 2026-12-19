import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME_MANIFESTS } from '../data/themes';
import {
  SHOWCASE_ACTS,
  computeActProgress,
  computeShowcaseAutoScrollTop,
  stepShowcaseAct,
} from './showcaseChoreography';

test('SHOWCASE_ACTS defines 5 distinct acts referencing valid registered KalaNikah themes', () => {
  assert.equal(SHOWCASE_ACTS.length, 5);
  const ids = new Set<string>();
  for (const act of SHOWCASE_ACTS) {
    assert.ok(!ids.has(act.id), `duplicate act id: ${act.id}`);
    ids.add(act.id);
    assert.ok(
      Object.prototype.hasOwnProperty.call(THEME_MANIFESTS, act.featuredThemeId),
      `invalid featuredThemeId: ${act.featuredThemeId}`
    );
    for (const secondary of act.secondaryThemeIds) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(THEME_MANIFESTS, secondary),
        `invalid secondaryThemeId: ${secondary}`
      );
    }
    assert.ok(act.durationMs >= 4000 && act.durationMs <= 12000);
    assert.equal(act.metaHighlights.length, 3);
    assert.ok(!act.title.includes('12 karakter'), 'stale 12-theme count found in showcase title');
  }
  assert.ok(
    SHOWCASE_ACTS.some((a) => a.featuredThemeId === 'istana-kaca-botani'),
    'expected istana-kaca-botani to be spotlighted in SHOWCASE_ACTS'
  );
});

test('stepShowcaseAct wraps cleanly forward and backward across act boundaries', () => {
  assert.equal(stepShowcaseAct(0, 1, 5), 1);
  assert.equal(stepShowcaseAct(4, 1, 5), 0);
  assert.equal(stepShowcaseAct(0, -1, 5), 4);
  assert.equal(stepShowcaseAct(2, -7, 5), 0);
  assert.equal(stepShowcaseAct(0, 1, 0), 0);
});

test('computeActProgress clamps elapsed time cleanly between 0 and 1', () => {
  assert.equal(computeActProgress(-200, 7000), 0);
  assert.equal(computeActProgress(0, 7000), 0);
  assert.equal(computeActProgress(3500, 7000), 0.5);
  assert.equal(computeActProgress(9000, 7000), 1);
  assert.equal(computeActProgress(500, 0), 0);
});

test('computeShowcaseAutoScrollTop holds on cover, eases smoothly mid-act, and respects reducedMotion', () => {
  assert.equal(computeShowcaseAutoScrollTop(0.05, 600, false), 0);
  assert.equal(computeShowcaseAutoScrollTop(0.18, 600, false), 0);

  const mid = computeShowcaseAutoScrollTop(0.5, 600, false);
  assert.equal(mid, 300);

  const early = computeShowcaseAutoScrollTop(0.3, 600, false);
  const late = computeShowcaseAutoScrollTop(0.7, 600, false);
  assert.ok(early > 0 && early < mid, `expected early (${early}) between 0 and ${mid}`);
  assert.ok(late > mid && late < 600, `expected late (${late}) between ${mid} and 600`);

  assert.equal(computeShowcaseAutoScrollTop(0.85, 600, false), 600);
  assert.equal(computeShowcaseAutoScrollTop(1, 600, false), 600);

  // Reduced motion must always remain stationary at top
  assert.equal(computeShowcaseAutoScrollTop(0.5, 600, true), 0);
  assert.equal(computeShowcaseAutoScrollTop(0.95, 600, true), 0);
});
