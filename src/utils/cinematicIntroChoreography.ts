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
