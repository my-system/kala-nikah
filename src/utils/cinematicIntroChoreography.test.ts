import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCinemaTimecode,
  getLayarKisahIntroTimeline,
  getPendopoIntroTimeline,
  LAYAR_KISAH_PREMIERE_DURATION_MS,
  PENDOPO_RITUAL_DURATION_MS,
} from './cinematicIntroChoreography';

test('Pendopo Cahaya and Layar Kisah timelines collapse instantly in calm/Eco mode', () => {
  const pendopoCalm = getPendopoIntroTimeline(true);
  assert.equal(pendopoCalm.skipChoreography, true);
  assert.equal(pendopoCalm.totalMs, 0);
  assert.equal(pendopoCalm.emberCount, 0);

  const layarCalm = getLayarKisahIntroTimeline(true);
  assert.equal(layarCalm.skipChoreography, true);
  assert.equal(layarCalm.totalMs, 0);
  assert.equal(layarCalm.countdownStepMs, 0);
});

test('Pendopo Cahaya active ritual timeline orders all 2.5D beats strictly before completion', () => {
  const t = getPendopoIntroTimeline(false);
  assert.equal(t.skipChoreography, false);
  assert.equal(t.totalMs, PENDOPO_RITUAL_DURATION_MS);
  assert.ok(t.godRaysDelaySec < t.jogloRiseDelaySec);
  assert.ok(t.jogloRiseDelaySec < t.gununganPartDelaySec);
  assert.ok(t.gununganPartDelaySec < t.lanternsDelaySec);
  assert.ok(t.lanternsDelaySec < t.titleSpotlightDelaySec);
  assert.ok((t.titleSpotlightDelaySec + 0.9) * 1000 < t.totalMs);
  assert.ok(t.emberCount > 0 && t.emberCount <= 14);
});

test('Layar Kisah active 35mm premiere timeline sequences Academy Leader countdown before letterbox split', () => {
  const t = getLayarKisahIntroTimeline(false);
  assert.equal(t.skipChoreography, false);
  assert.equal(t.totalMs, LAYAR_KISAH_PREMIERE_DURATION_MS);
  assert.deepEqual(t.countdownFrames, ['03', '02', '01']);
  const countdownTotalSec = (t.countdownFrames.length * t.countdownStepMs) / 1000;
  assert.ok(t.shutterFlareDelaySec >= countdownTotalSec - 0.1);
  assert.ok(t.letterboxSplitDelaySec >= t.shutterFlareDelaySec);
  assert.ok(t.titleCreditDelaySec > t.letterboxSplitDelaySec);
  assert.ok((t.titleCreditDelaySec + 0.85) * 1000 < t.totalMs);
});

test('formatCinemaTimecode accurately rolls over 24fps frames and minutes', () => {
  assert.equal(formatCinemaTimecode(0), '00:00:00:00');
  assert.equal(formatCinemaTimecode(23), '00:00:00:23');
  assert.equal(formatCinemaTimecode(24), '00:00:01:00');
  assert.equal(formatCinemaTimecode(62), '00:00:02:14');
  assert.equal(formatCinemaTimecode(24 * 65 + 7), '00:01:05:07');
  assert.equal(formatCinemaTimecode(-5), '00:00:00:00');
});
