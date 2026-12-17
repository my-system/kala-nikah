export type ShowcaseVideoPresetId = 'landscape-hd' | 'portrait-reels' | 'landscape-fhd';

export type ShowcaseVideoDurationId = 'ringkas' | 'lengkap';

export interface ShowcaseVideoPreset {
  id: ShowcaseVideoPresetId;
  label: string;
  aspectLabel: string;
  subtitle: string;
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  orientation: 'landscape' | 'portrait';
}

export interface ShowcaseVideoDurationOption {
  id: ShowcaseVideoDurationId;
  label: string;
  secondsPerAct: number;
  totalSeconds: number;
  description: string;
}

export const SHOWCASE_VIDEO_PRESETS: Record<ShowcaseVideoPresetId, ShowcaseVideoPreset> = {
  'landscape-hd': {
    id: 'landscape-hd',
    label: '16:9 HD Landscape',
    aspectLabel: '16:9',
    subtitle: '1280×720 · Presentasi, YouTube & Website',
    width: 1280,
    height: 720,
    fps: 24,
    bitrate: 4_200_000,
    orientation: 'landscape',
  },
  'portrait-reels': {
    id: 'portrait-reels',
    label: '9:16 Vertikal Reels',
    aspectLabel: '9:16',
    subtitle: '720×1280 · IG Reels, TikTok & Status WA',
    width: 720,
    height: 1280,
    fps: 24,
    bitrate: 4_200_000,
    orientation: 'portrait',
  },
  'landscape-fhd': {
    id: 'landscape-fhd',
    label: '16:9 Full HD 1080p',
    aspectLabel: '16:9',
    subtitle: '1920×1080 · Kualitas Tajam untuk Layar Besar',
    width: 1920,
    height: 1080,
    fps: 24,
    bitrate: 7_000_000,
    orientation: 'landscape',
  },
};

export const SHOWCASE_VIDEO_DURATIONS: Record<
  ShowcaseVideoDurationId,
  ShowcaseVideoDurationOption
> = {
  ringkas: {
    id: 'ringkas',
    label: '15 Detik (Cepat)',
    secondsPerAct: 3,
    totalSeconds: 15,
    description: '3 detik per babak · ideal untuk Reels & Status WA',
  },
  lengkap: {
    id: 'lengkap',
    label: '25 Detik (Lengkap)',
    secondsPerAct: 5,
    totalSeconds: 25,
    description: '5 detik per babak · gerak kamera lebih santai',
  },
};

export interface VideoCodecCandidate {
  encoderCodec: string;
  muxerCodec: 'avc' | 'vp9' | 'av1';
  label: string;
  avcFormat?: 'avc';
}

export const VIDEO_CODEC_CANDIDATES: VideoCodecCandidate[] = [
  {
    encoderCodec: 'avc1.640028',
    muxerCodec: 'avc',
    label: 'H.264 High (MP4)',
    avcFormat: 'avc',
  },
  {
    encoderCodec: 'avc1.4d002a',
    muxerCodec: 'avc',
    label: 'H.264 Main (MP4)',
    avcFormat: 'avc',
  },
  {
    encoderCodec: 'avc1.420028',
    muxerCodec: 'avc',
    label: 'H.264 Baseline (MP4)',
    avcFormat: 'avc',
  },
  {
    encoderCodec: 'vp09.00.10.08',
    muxerCodec: 'vp9',
    label: 'VP9 (MP4)',
  },
  {
    encoderCodec: 'av01.0.04M.08',
    muxerCodec: 'av1',
    label: 'AV1 (MP4)',
  },
];

export interface ResolvedVideoFrame {
  actIndex: number;
  localProgress: number;
  globalProgress: number;
  sceneOpacity: number;
  enterOffsetY: number;
}

/**
 * Maps a discrete video frame index into the active showcase act index,
 * normalized act progress [0..1], global progress [0..1], and smooth fade/slide transition.
 */
export function resolveVideoFrameAct(
  frameIndex: number,
  totalFrames: number,
  actCount: number
): ResolvedVideoFrame {
  if (actCount <= 0 || totalFrames <= 0) {
    return {
      actIndex: 0,
      localProgress: 0,
      globalProgress: 0,
      sceneOpacity: 1,
      enterOffsetY: 0,
    };
  }

  const clampedFrame = Math.min(Math.max(0, frameIndex), totalFrames - 1);
  const globalProgress = totalFrames <= 1 ? 1 : clampedFrame / (totalFrames - 1);
  const framesPerAct = totalFrames / actCount;
  const rawAct = Math.floor(clampedFrame / framesPerAct);
  const actIndex = Math.min(actCount - 1, Math.max(0, rawAct));
  const actStartFrame = actIndex * framesPerAct;
  const localProgress = Math.min(
    1,
    Math.max(0, framesPerAct <= 1 ? 1 : (clampedFrame - actStartFrame) / (framesPerAct - 1))
  );

  // Smooth fade-in (first 12%) and gentle fade-out (last 10%, except very last frame stays crisp)
  let sceneOpacity = 1;
  let enterOffsetY = 0;

  if (localProgress < 0.12) {
    const t = localProgress / 0.12;
    const eased = 1 - Math.pow(1 - t, 3);
    sceneOpacity = eased;
    enterOffsetY = (1 - eased) * 18;
  } else if (localProgress > 0.9 && actIndex < actCount - 1) {
    const t = (localProgress - 0.9) / 0.1;
    sceneOpacity = Math.max(0, 1 - t * 0.85);
  }

  return {
    actIndex,
    localProgress,
    globalProgress,
    sceneOpacity,
    enterOffsetY,
  };
}

/**
 * Selects the highest-priority WebCodecs video codec supported by the current browser.
 */
export async function selectSupportedVideoCodec(
  checkSupported: (candidate: VideoCodecCandidate) => Promise<boolean>
): Promise<VideoCodecCandidate | null> {
  for (const candidate of VIDEO_CODEC_CANDIDATES) {
    try {
      const ok = await checkSupported(candidate);
      if (ok) return candidate;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

/**
 * Generates a clean, descriptive MP4 export filename for KalaNikah Showcase reels.
 */
export function buildShowcaseExportFilename(
  presetId: ShowcaseVideoPresetId,
  durationId: ShowcaseVideoDurationId,
  extension: 'mp4' | 'webm' = 'mp4'
): string {
  const preset = SHOWCASE_VIDEO_PRESETS[presetId];
  const duration = SHOWCASE_VIDEO_DURATIONS[durationId];
  const ratioSlug = preset.aspectLabel.replace(':', 'x');
  return `kalanikah-showcase-${ratioSlug}-${preset.height}p-${duration.totalSeconds}s.${extension}`;
}
