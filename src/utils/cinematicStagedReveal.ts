export type FlagshipRevealProfile = 'pendopo-candlelight' | 'cinema-35mm';

export type CubicBezierTuple = readonly [number, number, number, number];

export interface PhysicsSpringSpec {
  readonly type: 'spring';
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
}

export interface StagedRevealPhysicsProfile {
  readonly profile: FlagshipRevealProfile;
  readonly physicsLabel: string;
  readonly bezier: CubicBezierTuple;
  readonly spring: PhysicsSpringSpec;
  readonly stageDelayStepSec: number;
  readonly baseDurationSec: number;
}

export interface StagedRevealTierSpec {
  readonly profile: FlagshipRevealProfile;
  readonly tier: 0 | 1 | 2;
  readonly stageName: string;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly ease: CubicBezierTuple;
  readonly spring: PhysicsSpringSpec;
  readonly initial: Record<string, string | number>;
  readonly target: Record<string, string | number>;
}

export type FilmGrainIntensityLevel = 'calm' | 'idle' | 'drifting' | 'rolling' | 'surge';

export interface FilmGrainFlickerState {
  readonly opacity: number;
  readonly flickerBoost: number;
  readonly jitterPx: number;
  readonly normalizedVelocity: number;
  readonly intensityLevel: FilmGrainIntensityLevel;
}

export interface CandlelightLayerSpec {
  readonly id: string;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly minOpacity: number;
  readonly maxOpacity: number;
  readonly easingCss: string;
}

/**
 * Pendopo Cahaya physics curve:
 * Warm ceremonial buoyant lift with an extended, viscous royal settle (pendulum / Blencong flame resonance).
 * Intentionally concave-up early (`p1y = 0.94`) and gentle tail — mathematically non-overlapping with Layar Kisah.
 */
export const PENDOPO_CANDLELIGHT_EASE: CubicBezierTuple = [0.14, 0.94, 0.28, 1.0] as const;

export const PENDOPO_CANDLELIGHT_SPRING: PhysicsSpringSpec = {
  type: 'spring',
  stiffness: 128,
  damping: 21,
  mass: 1.18,
} as const;

/**
 * Layar Kisah physics curve:
 * Taut mechanical 35mm film-gate shutter snap — deliberate initial dwell (`p1x = 0.68, p1y = 0.0`)
 * followed by a crisp aperture lock-in (`p2x = 0.14, p2y = 1.0`), strictly non-overlapping with Pendopo Cahaya.
 */
export const LAYAR_KISAH_SHUTTER_EASE: CubicBezierTuple = [0.78, 0.0, 0.34, 1.0] as const;

export const LAYAR_KISAH_SHUTTER_SPRING: PhysicsSpringSpec = {
  type: 'spring',
  stiffness: 320,
  damping: 34,
  mass: 0.72,
} as const;

export const FLAGSHIP_PHYSICS_PROFILES: Record<FlagshipRevealProfile, StagedRevealPhysicsProfile> = {
  'pendopo-candlelight': {
    profile: 'pendopo-candlelight',
    physicsLabel: 'damped-pendulum-blencong',
    bezier: PENDOPO_CANDLELIGHT_EASE,
    spring: PENDOPO_CANDLELIGHT_SPRING,
    stageDelayStepSec: 0.12,
    baseDurationSec: 0.88,
  },
  'cinema-35mm': {
    profile: 'cinema-35mm',
    physicsLabel: 'mechanical-35mm-gate',
    bezier: LAYAR_KISAH_SHUTTER_EASE,
    spring: LAYAR_KISAH_SHUTTER_SPRING,
    stageDelayStepSec: 0.085,
    baseDurationSec: 0.64,
  },
};

/**
 * Evaluates a 1D cubic Bezier curve `B(u)` for control points `(0, p1, p2, 1)`.
 */
function sampleCubicAxis(u: number, p1: number, p2: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u;
}

/**
 * Evaluates `y(x)` for a standard CSS/Motion cubic-bezier `[x1, y1, x2, y2]` at progress `t in [0, 1]`.
 * Uses deterministic binary search on parametric `u` so unit tests can assert non-overlapping curves.
 */
export function evaluateCubicBezier(curve: CubicBezierTuple, t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const [x1, y1, x2, y2] = curve;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) * 0.5;
    const x = sampleCubicAxis(mid, x1, x2);
    if (x < t) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const u = (lo + hi) * 0.5;
  return sampleCubicAxis(u, y1, y2);
}

/**
 * Computes a deterministic tier specification for the 3-beat Cinematic Staged Reveal.
 */
export function getStagedRevealTierSpec(
  profile: FlagshipRevealProfile,
  tier: 0 | 1 | 2,
  isCalm: boolean
): StagedRevealTierSpec {
  const meta = FLAGSHIP_PHYSICS_PROFILES[profile];
  const delaySec = isCalm ? 0 : Number((tier * meta.stageDelayStepSec).toFixed(3));
  const durationSec = isCalm ? 0.01 : Number((meta.baseDurationSec - tier * 0.06).toFixed(3));

  if (profile === 'pendopo-candlelight') {
    const stageNames = ['atmosphere', 'pavilion-frame', 'sanctuary-subject'] as const;
    if (isCalm) {
      return {
        profile,
        tier,
        stageName: stageNames[tier],
        delaySec: 0,
        durationSec: 0.01,
        ease: meta.bezier,
        spring: meta.spring,
        initial: { opacity: 1, y: 0, scale: 1 },
        target: { opacity: 1, y: 0, scale: 1 },
      };
    }

    if (tier === 0) {
      return {
        profile,
        tier,
        stageName: stageNames[0],
        delaySec,
        durationSec,
        ease: meta.bezier,
        spring: meta.spring,
        initial: { opacity: 0, scale: 0.94, y: 18 },
        target: { opacity: 1, scale: 1, y: 0 },
      };
    }
    if (tier === 1) {
      return {
        profile,
        tier,
        stageName: stageNames[1],
        delaySec,
        durationSec,
        ease: meta.bezier,
        spring: meta.spring,
        initial: { opacity: 0, y: 26, rotateX: 8, scale: 0.975 },
        target: { opacity: 1, y: 0, rotateX: 0, scale: 1 },
      };
    }
    return {
      profile,
      tier,
      stageName: stageNames[2],
      delaySec,
      durationSec,
      ease: meta.bezier,
      spring: meta.spring,
      initial: { opacity: 0, y: 16, scale: 0.985 },
      target: { opacity: 1, y: 0, scale: 1 },
    };
  }

  // Layar Kisah — Mechanical 35mm film-gate staged reveal
  const stageNames = ['film-gate', 'aperture-frame', 'editorial-caption'] as const;
  if (isCalm) {
    return {
      profile,
      tier,
      stageName: stageNames[tier],
      delaySec: 0,
      durationSec: 0.01,
      ease: meta.bezier,
      spring: meta.spring,
      initial: { opacity: 1, y: 0, scale: 1 },
      target: { opacity: 1, y: 0, scale: 1 },
    };
  }

  if (tier === 0) {
    return {
      profile,
      tier,
      stageName: stageNames[0],
      delaySec,
      durationSec,
      ease: meta.bezier,
      spring: meta.spring,
      initial: { opacity: 0, scaleX: 0 },
      target: { opacity: 1, scaleX: 1 },
    };
  }
  if (tier === 1) {
    return {
      profile,
      tier,
      stageName: stageNames[1],
      delaySec,
      durationSec,
      ease: meta.bezier,
      spring: meta.spring,
      initial: { opacity: 0, y: 18, scale: 1.018 },
      target: { opacity: 1, y: 0, scale: 1 },
    };
  }
  return {
    profile,
    tier,
    stageName: stageNames[2],
    delaySec,
    durationSec,
    ease: meta.bezier,
    spring: meta.spring,
    initial: { opacity: 0, y: 12 },
    target: { opacity: 1, y: 0 },
  };
}

/**
 * Computes instantaneous vertical scroll velocity (`px/s`) from successive `window.scrollY`
 * (or container `scrollTop`) samples, guarding against sub-frame timestamp bursts and non-finite inputs.
 */
export function computeScrollYVelocity(
  prevScrollY: number,
  nextScrollY: number,
  deltaMs: number
): number {
  if (
    !Number.isFinite(prevScrollY) ||
    !Number.isFinite(nextScrollY) ||
    !Number.isFinite(deltaMs) ||
    deltaMs <= 0
  ) {
    return 0;
  }

  const deltaY = nextScrollY - prevScrollY;
  if (deltaY === 0) {
    return 0;
  }

  // Clamp deltaMs to >= 8ms (~120Hz) to prevent micro-burst division spikes on rapid wheel events
  const safeDeltaMs = Math.max(8, deltaMs);
  const rawVelocity = (deltaY / safeDeltaMs) * 1000;
  return Math.max(-6000, Math.min(6000, rawVelocity));
}

/**
 * Exponentially decays scroll velocity (`px/s`) toward rest when scrolling pauses,
 * snapping cleanly to `0` below perceptible motion so rAF loops can idle at zero CPU.
 */
export function decayScrollVelocity(
  currentVelocityPxPerSec: number,
  deltaMs: number,
  decayPerSecond = 7.5
): number {
  if (!Number.isFinite(currentVelocityPxPerSec) || currentVelocityPxPerSec === 0) {
    return 0;
  }
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
    return currentVelocityPxPerSec;
  }

  const factor = Math.exp(-Math.max(0.5, decayPerSecond) * (deltaMs / 1000));
  const next = currentVelocityPxPerSec * factor;
  return Math.abs(next) < 8 ? 0 : next;
}

/**
 * Pure progressive 35mm film grain flicker math driven by scroll velocity (`px/s`).
 * Smoothly ramps opacity, projector flicker boost, and micro frame jitter as the guest scrolls,
 * then settles back to a calm analog baseline when scroll stops.
 */
export function computeFilmGrainFlicker(
  velocityPxPerSec: number,
  isCalm: boolean
): FilmGrainFlickerState {
  if (isCalm || !Number.isFinite(velocityPxPerSec)) {
    return {
      opacity: 0.035,
      flickerBoost: 0,
      jitterPx: 0,
      normalizedVelocity: 0,
      intensityLevel: 'calm',
    };
  }

  const speed = Math.abs(velocityPxPerSec);
  const maxRefSpeed = 1800; // px/s corresponding to fast mobile thumb flick
  const u = Math.max(0, Math.min(1, speed / maxRefSpeed));
  // Smooth ease-out quadratic response so gentle scrolling feels alive while fast flicks stay cinematic
  const easedResponse = 1 - (1 - u) * (1 - u);

  const baseOpacity = 0.042;
  const maxExtraOpacity = 0.118; // ceiling 0.16 at peak velocity (tactile, never obscures legibility)
  const opacity = Number((baseOpacity + easedResponse * maxExtraOpacity).toFixed(4));
  const flickerBoost = Number((easedResponse * 0.28).toFixed(4));
  const jitterPx = Number((easedResponse * 4.5).toFixed(2));

  let intensityLevel: FilmGrainIntensityLevel = 'idle';
  if (u >= 0.7) {
    intensityLevel = 'surge';
  } else if (u >= 0.32) {
    intensityLevel = 'rolling';
  } else if (u >= 0.05) {
    intensityLevel = 'drifting';
  }

  return {
    opacity,
    flickerBoost,
    jitterPx,
    normalizedVelocity: Number(u.toFixed(4)),
    intensityLevel,
  };
}

/**
 * Builds the CSS custom property map injected onto the 35mm film grain overlay element.
 */
export function buildFlickerBoostCssVars(
  flicker: FilmGrainFlickerState
): Record<'--flicker-boost' | '--cinema-flicker-boost' | '--grain-opacity', string> {
  const boostStr = flicker.flickerBoost.toFixed(4);
  return {
    '--flicker-boost': boostStr,
    '--cinema-flicker-boost': boostStr,
    '--grain-opacity': flicker.opacity.toFixed(4),
  };
}

/**
 * Returns non-overlapping prime-ratio ambient candlelight pulse specs for Pendopo Cahaya's background layers.
 */
export function getPendopoCandlelightLayers(isCalm: boolean): readonly CandlelightLayerSpec[] {
  if (isCalm) {
    return [];
  }
  return [
    {
      id: 'sanctuary-crown',
      durationSec: 5.3,
      delaySec: 0,
      minOpacity: 0.24,
      maxOpacity: 0.48,
      easingCss: 'cubic-bezier(0.37, 0.08, 0.63, 0.92)',
    },
    {
      id: 'pendopo-eaves-left',
      durationSec: 6.7,
      delaySec: 1.1,
      minOpacity: 0.16,
      maxOpacity: 0.36,
      easingCss: 'cubic-bezier(0.28, 0.12, 0.72, 0.88)',
    },
    {
      id: 'hearth-glow-right',
      durationSec: 7.9,
      delaySec: 2.3,
      minOpacity: 0.18,
      maxOpacity: 0.4,
      easingCss: 'cubic-bezier(0.32, 0.06, 0.68, 0.94)',
    },
  ] as const;
}
