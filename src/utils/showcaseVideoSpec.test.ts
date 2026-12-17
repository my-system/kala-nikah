import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOWCASE_VIDEO_DURATIONS,
  SHOWCASE_VIDEO_PRESETS,
  VIDEO_CODEC_CANDIDATES,
  buildShowcaseExportFilename,
  resolveVideoFrameAct,
  selectSupportedVideoCodec,
} from './showcaseVideoSpec';

test('SHOWCASE_VIDEO_PRESETS expose even H.264-compatible dimensions and valid frame rates', () => {
  for (const preset of Object.values(SHOWCASE_VIDEO_PRESETS)) {
    assert.equal(preset.width % 2, 0, `${preset.id} width must be divisible by 2 for H.264`);
    assert.equal(preset.height % 2, 0, `${preset.id} height must be divisible by 2 for H.264`);
    assert.ok(preset.fps >= 24 && preset.fps <= 60);
    assert.ok(preset.bitrate >= 2_000_000);
  }
});

test('resolveVideoFrameAct maps frames cleanly across all 5 acts with smooth fade envelopes', () => {
  const totalFrames = 450; // 15s @ 30fps
  const actCount = 5;

  const first = resolveVideoFrameAct(0, totalFrames, actCount);
  assert.equal(first.actIndex, 0);
  assert.equal(first.localProgress, 0);
  assert.equal(first.globalProgress, 0);
  assert.equal(first.sceneOpacity, 0);
  assert.ok(first.enterOffsetY > 0);

  const midAct3 = resolveVideoFrameAct(225, totalFrames, actCount);
  assert.equal(midAct3.actIndex, 2);
  assert.ok(midAct3.localProgress >= 0.45 && midAct3.localProgress <= 0.55);
  assert.equal(midAct3.sceneOpacity, 1);
  assert.equal(midAct3.enterOffsetY, 0);

  const last = resolveVideoFrameAct(totalFrames - 1, totalFrames, actCount);
  assert.equal(last.actIndex, 4);
  assert.equal(last.globalProgress, 1);
  assert.equal(last.sceneOpacity, 1);
});

test('selectSupportedVideoCodec prefers H.264 AVC first and falls back to VP9 when AVC unavailable', async () => {
  const preferH264 = await selectSupportedVideoCodec(async (c) => c.muxerCodec === 'avc');
  assert.ok(preferH264);
  assert.equal(preferH264.encoderCodec, VIDEO_CODEC_CANDIDATES[0].encoderCodec);
  assert.equal(preferH264.muxerCodec, 'avc');

  const fallbackVp9 = await selectSupportedVideoCodec(async (c) => c.muxerCodec === 'vp9');
  assert.ok(fallbackVp9);
  assert.equal(fallbackVp9.muxerCodec, 'vp9');

  const none = await selectSupportedVideoCodec(async () => false);
  assert.equal(none, null);
});

test('buildShowcaseExportFilename produces predictable clean filenames for landscape and portrait presets', () => {
  assert.equal(
    buildShowcaseExportFilename('landscape-hd', 'ringkas'),
    'kalanikah-showcase-16x9-720p-15s.mp4'
  );
  assert.equal(
    buildShowcaseExportFilename('portrait-reels', 'lengkap'),
    'kalanikah-showcase-9x16-1280p-25s.mp4'
  );
  assert.equal(
    buildShowcaseExportFilename('landscape-fhd', 'ringkas', 'webm'),
    'kalanikah-showcase-16x9-1080p-15s.webm'
  );
  assert.equal(SHOWCASE_VIDEO_DURATIONS.ringkas.totalSeconds, 15);
  assert.equal(SHOWCASE_VIDEO_DURATIONS.lengkap.totalSeconds, 25);
});
