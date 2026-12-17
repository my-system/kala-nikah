export const PENDOPO_RITUAL_DURATION_MS = 3250;
export const LAYAR_KISAH_PREMIERE_DURATION_MS = 3250;

export interface PendopoIntroTimeline {
  skipChoreography: boolean;
  totalMs: number;
  doorDurationSec: number;
  godRaysDelaySec: number;
  jogloRiseDelaySec: number;
  gununganPartDelaySec: number;
  lanternsDelaySec: number;
  titleSpotlightDelaySec: number;
  emberCount: number;
}

export interface LayarKisahIntroTimeline {
  skipChoreography: boolean;
  totalMs: number;
  countdownFrames: readonly ['03', '02', '01'];
  countdownStepMs: number;
  shutterFlareDelaySec: number;
  letterboxSplitDelaySec: number;
  letterboxSplitDurationSec: number;
  dollyInDelaySec: number;
  titleCreditDelaySec: number;
}

/**
 * Pure deterministic timing schedule for Pendopo Cahaya's 3D Royal Ritual intro.
 * Collapses cleanly to 0ms when Eco Mode or `prefers-reduced-motion` is active.
 */
export function getPendopoIntroTimeline(isCalm: boolean): PendopoIntroTimeline {
  if (isCalm) {
    return {
      skipChoreography: true,
      totalMs: 0,
      doorDurationSec: 0,
      godRaysDelaySec: 0,
      jogloRiseDelaySec: 0,
      gununganPartDelaySec: 0,
      lanternsDelaySec: 0,
      titleSpotlightDelaySec: 0,
      emberCount: 0,
    };
  }

  return {
    skipChoreography: false,
    totalMs: PENDOPO_RITUAL_DURATION_MS,
    doorDurationSec: 1.35,
    godRaysDelaySec: 0.12,
    jogloRiseDelaySec: 0.35,
    gununganPartDelaySec: 0.52,
    lanternsDelaySec: 0.72,
    titleSpotlightDelaySec: 1.15,
    emberCount: 10,
  };
}

/**
 * Pure deterministic timing schedule for Layar Kisah's 35mm Cinema Premiere intro:
 * Academy Leader countdown (03 -> 02 -> 01) -> Projector light leak flare ->
 * Anamorphic letterbox split -> Full-bleed dolly-in & editorial credits.
 */
export function getLayarKisahIntroTimeline(isCalm: boolean): LayarKisahIntroTimeline {
  if (isCalm) {
    return {
      skipChoreography: true,
      totalMs: 0,
      countdownFrames: ['03', '02', '01'],
      countdownStepMs: 0,
      shutterFlareDelaySec: 0,
      letterboxSplitDelaySec: 0,
      letterboxSplitDurationSec: 0,
      dollyInDelaySec: 0,
      titleCreditDelaySec: 0,
    };
  }

  return {
    skipChoreography: false,
    totalMs: LAYAR_KISAH_PREMIERE_DURATION_MS,
    countdownFrames: ['03', '02', '01'],
    countdownStepMs: 360,
    shutterFlareDelaySec: 1.05,
    letterboxSplitDelaySec: 1.15,
    letterboxSplitDurationSec: 0.92,
    dollyInDelaySec: 1.18,
    titleCreditDelaySec: 1.42,
  };
}

export const ISTANA_KACA_RITUAL_DURATION_MS = 3250;

export const ISTANA_KACA_EASE: readonly [number, number, number, number] = [0.2, 0.9, 0.24, 1];

export interface IstanaKacaIntroTimeline {
  skipChoreography: boolean;
  totalMs: number;
  sealUnlockDelaySec: number;
  doorDurationSec: number;
  sunbeamDelaySec: number;
  conservatoryDollyDelaySec: number;
  orchidBloomDelaySec: number;
  lanternDropDelaySec: number;
  titleSpotlightDelaySec: number;
  petalCount: number;
}

export interface IstanaKacaSunbeamLayer {
  id: 'skylight-prism' | 'orangerie-mist' | 'orchid-glow';
  durationSec: number;
}

/**
 * Pure deterministic timing schedule for Istana Kaca's 3D Botanical Conservatory ritual intro:
 * Brass seal shimmer -> 3D beveled wrought-iron glass doors swing open ->
 * Sunlit conservatory atrium dollies forward -> Prismatic sunbeams fan across mist ->
 * Foreground orchid botanicals bloom & lanterns descend -> Couple spotlight reveal.
 * Collapses cleanly to 0ms when Eco Mode or `prefers-reduced-motion` is active.
 */
export function getIstanaKacaIntroTimeline(isCalm: boolean): IstanaKacaIntroTimeline {
  if (isCalm) {
    return {
      skipChoreography: true,
      totalMs: 0,
      sealUnlockDelaySec: 0,
      doorDurationSec: 0,
      sunbeamDelaySec: 0,
      conservatoryDollyDelaySec: 0,
      orchidBloomDelaySec: 0,
      lanternDropDelaySec: 0,
      titleSpotlightDelaySec: 0,
      petalCount: 0,
    };
  }

  return {
    skipChoreography: false,
    totalMs: ISTANA_KACA_RITUAL_DURATION_MS,
    sealUnlockDelaySec: 0.04,
    doorDurationSec: 1.38,
    sunbeamDelaySec: 0.16,
    conservatoryDollyDelaySec: 0.28,
    orchidBloomDelaySec: 0.48,
    lanternDropDelaySec: 0.68,
    titleSpotlightDelaySec: 1.12,
    petalCount: 10,
  };
}

/**
 * Pure ambient sunbeam refraction layer schedule for Istana Kaca's revealed backdrop.
 * Returns an empty array in Eco Mode / Studio Editor / reduced motion.
 */
export function getIstanaKacaSunbeamLayers(isCalm: boolean): readonly IstanaKacaSunbeamLayer[] {
  if (isCalm) return [];
  return [
    { id: 'skylight-prism', durationSec: 7.4 },
    { id: 'orangerie-mist', durationSec: 9.8 },
    { id: 'orchid-glow', durationSec: 11.6 },
  ];
}

/**
 * Formats an integer 24fps frame index into authentic cinema timecode `00:00:SS:FF`.
 */
export function formatCinemaTimecode(frameIndex: number): string {
  const safeFrame = Math.max(0, Math.floor(frameIndex));
  const fps = 24;
  const totalSeconds = Math.floor(safeFrame / fps);
  const frames = safeFrame % fps;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;

  return `00:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(
    frames
  ).padStart(2, '0')}`;
}
