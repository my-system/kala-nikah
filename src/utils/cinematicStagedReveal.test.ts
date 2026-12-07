import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLAGSHIP_PHYSICS_PROFILES,
  LAYAR_KISAH_SHUTTER_EASE,
  LAYAR_KISAH_SHUTTER_SPRING,
  PENDOPO_CANDLELIGHT_EASE,
  PENDOPO_CANDLELIGHT_SPRING,
  computeFilmGrainFlicker,
  evaluateCubicBezier,
  getPendopoCandlelightLayers,
  getStagedRevealTierSpec,
} from './cinematicStagedReveal';

test('Pendopo Cahaya and Layar Kisah use strictly non-overlapping physics easing curves and springs', () => {
  // Bezier control points must differ clearly
  assert.notDeepEqual(PENDOPO_CANDLELIGHT_EASE, LAYAR_KISAH_SHUTTER_EASE);

  // Sample across interior domain t in [0.15, 0.75]: curves must remain cleanly separated (non-overlapping)
  const samplePoints = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65];
  for (const t of samplePoints) {
    const pendopoY = evaluateCubicBezier(PENDOPO_CANDLELIGHT_EASE, t);
    const layarY = evaluateCubicBezier(LAYAR_KISAH_SHUTTER_EASE, t);
    assert.ok(
      Math.abs(pendopoY - layarY) > 0.08,
      `Expected non-overlapping curve gap > 0.08 at t=${t}, got pendopo=${pendopoY.toFixed(3)}, layar=${layarY.toFixed(3)}`
    );
  }

  // Spring physics parameters must be completely distinct in stiffness, damping, and mass
  assert.notEqual(PENDOPO_CANDLELIGHT_SPRING.stiffness, LAYAR_KISAH_SHUTTER_SPRING.stiffness);
  assert.notEqual(PENDOPO_CANDLELIGHT_SPRING.damping, LAYAR_KISAH_SHUTTER_SPRING.damping);
  assert.notEqual(PENDOPO_CANDLELIGHT_SPRING.mass, LAYAR_KISAH_SHUTTER_SPRING.mass);
  assert.ok(
    LAYAR_KISAH_SHUTTER_SPRING.stiffness > PENDOPO_CANDLELIGHT_SPRING.stiffness * 2,
    'Layar Kisah mechanical gate spring should be significantly snappier than Pendopo pendulum spring'
  );
  assert.notEqual(
    FLAGSHIP_PHYSICS_PROFILES['pendopo-candlelight'].physicsLabel,
    FLAGSHIP_PHYSICS_PROFILES['cinema-35mm'].physicsLabel
  );
});

test('Cinematic Staged Reveal orders 3 tiers monotonically and collapses cleanly in calm/Eco mode', () => {
  for (const profile of ['pendopo-candlelight', 'cinema-35mm'] as const) {
    const t0 = getStagedRevealTierSpec(profile, 0, false);
    const t1 = getStagedRevealTierSpec(profile, 1, false);
    const t2 = getStagedRevealTierSpec(profile, 2, false);

    assert.equal(t0.delaySec, 0);
    assert.ok(t0.delaySec < t1.delaySec && t1.delaySec < t2.delaySec);
    assert.equal(t0.target.opacity, 1);
    assert.equal(t1.target.opacity, 1);
    assert.equal(t2.target.opacity, 1);

    const calmTier = getStagedRevealTierSpec(profile, 2, true);
    assert.equal(calmTier.delaySec, 0);
    assert.equal(calmTier.initial.opacity, 1);
  }
});

test('Layar Kisah 35mm film grain flicker reacts progressively and monotonically to scroll velocity', () => {
  const calm = computeFilmGrainFlicker(1200, true);
  assert.equal(calm.intensityLevel, 'calm');
  assert.equal(calm.flickerBoost, 0);
  assert.equal(calm.jitterPx, 0);

  const idle = computeFilmGrainFlicker(0, false);
  const drifting = computeFilmGrainFlicker(240, false);
  const rolling = computeFilmGrainFlicker(850, false);
  const surge = computeFilmGrainFlicker(1700, false);
  const negativeFast = computeFilmGrainFlicker(-1700, false);

  assert.equal(idle.intensityLevel, 'idle');
  assert.equal(drifting.intensityLevel, 'drifting');
  assert.equal(rolling.intensityLevel, 'rolling');
  assert.equal(surge.intensityLevel, 'surge');

  // Monotonic progression of grain opacity, flicker boost, and frame jitter
  assert.ok(idle.opacity < drifting.opacity);
  assert.ok(drifting.opacity < rolling.opacity);
  assert.ok(rolling.opacity < surge.opacity);
  assert.ok(surge.opacity <= 0.165, 'Grain opacity must remain bounded to preserve readability');

  assert.ok(idle.flickerBoost < drifting.flickerBoost);
  assert.ok(drifting.flickerBoost < rolling.flickerBoost);
  assert.ok(rolling.flickerBoost < surge.flickerBoost);

  // Upward and downward scroll velocities produce symmetric intensity
  assert.deepEqual(surge, negativeFast);
});

test('Pendopo Cahaya candlelight ambient layers use non-overlapping organic cadences and disable in calm mode', () => {
  const calmLayers = getPendopoCandlelightLayers(true);
  assert.equal(calmLayers.length, 0);

  const activeLayers = getPendopoCandlelightLayers(false);
  assert.equal(activeLayers.length, 3);
  const uniqueDurations = new Set(activeLayers.map((l) => l.durationSec));
  assert.equal(uniqueDurations.size, activeLayers.length);
  for (const layer of activeLayers) {
    assert.ok(layer.minOpacity > 0 && layer.maxOpacity <= 0.55);
    assert.ok(layer.maxOpacity > layer.minOpacity);
  }
});
