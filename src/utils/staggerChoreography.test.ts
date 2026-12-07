import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStaggerChildDelay,
  getStaggerChildProps,
  getStaggerContainerClasses,
  getStaggerContainerStyleVars,
  resolveStaggerConfig,
  resolveThemeStaggerPreset,
} from './staggerChoreography';

test('resolveThemeStaggerPreset maps each flagship and cultural theme to an intentional rhythm', () => {
  assert.equal(resolveThemeStaggerPreset('pendopo-cahaya-cinematic'), 'ceremonial');
  assert.equal(resolveThemeStaggerPreset('layar-kisah-cinema'), 'cinema');
  assert.equal(resolveThemeStaggerPreset('ranah-minang-diorama'), 'cascade');
  assert.equal(resolveThemeStaggerPreset('minimalis-japandi'), 'editorial');
});

test('resolveStaggerConfig supports boolean, numeric shorthand, full options, and calm collapse', () => {
  const disabled = resolveStaggerConfig(false, { themeId: 'pendopo-cahaya-cinematic' });
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.preset, 'calm');
  assert.equal(disabled.staggerChildren, 0);

  const calm = resolveStaggerConfig(true, {
    themeId: 'layar-kisah-cinema',
    isCalm: true,
  });
  assert.equal(calm.enabled, false);
  assert.equal(calm.preset, 'calm');

  const numeric = resolveStaggerConfig(0.11, { themeId: 'minimalis-japandi' });
  assert.equal(numeric.enabled, true);
  assert.equal(numeric.staggerChildren, 0.11);
  assert.equal(numeric.preset, 'editorial');

  const custom = resolveStaggerConfig(
    {
      staggerChildren: 0.08,
      delayChildren: 0.12,
      staggerDirection: -1,
      maxSteps: 4,
      preset: 'cinema',
    },
    { themeId: 'minimalis-japandi', blockId: 'event_schedule' }
  );
  assert.equal(custom.enabled, true);
  assert.equal(custom.preset, 'cinema');
  assert.equal(custom.staggerDirection, -1);
  assert.equal(custom.delayChildren, 0.12);
  assert.equal(custom.maxSteps, 4);
});

test('computeStaggerChildDelay sequences forward and reverse directions and caps at maxSteps', () => {
  const forward = resolveStaggerConfig({
    staggerChildren: 0.08,
    delayChildren: 0.05,
    staggerDirection: 1,
    maxSteps: 3,
  });

  const d0 = computeStaggerChildDelay(0, 6, forward);
  const d1 = computeStaggerChildDelay(1, 6, forward);
  const d2 = computeStaggerChildDelay(2, 6, forward);
  const d3 = computeStaggerChildDelay(3, 6, forward);
  const d5 = computeStaggerChildDelay(5, 6, forward);

  assert.equal(d0, 0.05);
  assert.equal(d1, 0.13);
  assert.equal(d2, 0.21);
  assert.equal(d3, 0.29);
  assert.equal(d5, d3, 'children beyond maxSteps cap cleanly to avoid sluggish scroll reveals');

  const reverse = resolveStaggerConfig({
    staggerChildren: 0.1,
    delayChildren: 0.04,
    staggerDirection: -1,
    maxSteps: 6,
  });

  assert.equal(computeStaggerChildDelay(0, 4, reverse), 0.34);
  assert.equal(computeStaggerChildDelay(1, 4, reverse), 0.24);
  assert.equal(computeStaggerChildDelay(2, 4, reverse), 0.14);
  assert.equal(computeStaggerChildDelay(3, 4, reverse), 0.04);
});

test('getStaggerContainerClasses and getStaggerChildProps emit Framer-Motion-style CSS classes and vars', () => {
  const config = resolveStaggerConfig(true, {
    themeId: 'pendopo-cahaya-cinematic',
    blockId: 'event_schedule',
  });

  const hiddenClasses = getStaggerContainerClasses(config, false, true);
  assert.match(hiddenClasses, /\bfm-stagger-container\b/);
  assert.match(hiddenClasses, /\bfm-stagger-preset-ceremonial\b/);
  assert.match(hiddenClasses, /\bfm-stagger-hidden\b/);
  assert.match(hiddenClasses, /\bfm-stagger-auto-children\b/);

  const visibleClasses = getStaggerContainerClasses(config, true, false);
  assert.match(visibleClasses, /\bfm-stagger-visible\b/);
  assert.doesNotMatch(visibleClasses, /\bfm-stagger-hidden\b/);

  const containerVars = getStaggerContainerStyleVars(config);
  assert.ok(containerVars['--fm-stagger-step'].endsWith('ms'));
  assert.ok(containerVars['--fm-stagger-ease'].startsWith('cubic-bezier('));

  const child0 = getStaggerChildProps(0, 4, config);
  const child2 = getStaggerChildProps(2, 4, config);
  assert.equal(child0.className, 'fm-stagger-item');
  assert.ok(child2.delaySec > child0.delaySec);
  assert.equal(child2.dataAttributes['data-stagger-index'], 2);
  assert.equal(child2.styleVars['--fm-stagger-delay'], `${child2.dataAttributes['data-stagger-delay-ms']}ms`);
});
