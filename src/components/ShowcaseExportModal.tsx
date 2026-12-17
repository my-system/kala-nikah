import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Monitor,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';
import { SHOWCASE_ACTS } from '../utils/showcaseChoreography';
import {
  exportShowcaseToMp4,
  triggerVideoDownload,
  type ShowcaseExportProgress,
  type ShowcaseExportResult,
} from '../utils/showcaseVideoExporter';
import {
  SHOWCASE_VIDEO_DURATIONS,
  SHOWCASE_VIDEO_PRESETS,
  type ShowcaseVideoDurationId,
  type ShowcaseVideoPresetId,
} from '../utils/showcaseVideoSpec';

interface ShowcaseExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_ORDER: ShowcaseVideoPresetId[] = [
  'landscape-hd',
  'portrait-reels',
  'landscape-fhd',
];

const DURATION_ORDER: ShowcaseVideoDurationId[] = ['ringkas', 'lengkap'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ShowcaseExportModal: React.FC<ShowcaseExportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [presetId, setPresetId] = useState<ShowcaseVideoPresetId>('landscape-hd');
  const [durationId, setDurationId] = useState<ShowcaseVideoDurationId>('ringkas');
  const [status, setStatus] = useState<'idle' | 'exporting' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState<ShowcaseExportProgress | null>(null);
  const [result, setResult] = useState<ShowcaseExportResult | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleClose = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    onClose();
  }, [onClose]);

  useModalA11y(isOpen, handleClose);

  // Clean up object URLs on replacement or unmount
  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  // Reset error when modal re-opens
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
    } else {
      abortRef.current?.abort();
      abortRef.current = null;
    }
  }, [isOpen]);

  const handleStartExport = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }
    setResult(null);
    setErrorMessage(null);
    setStatus('exporting');
    setProgress({
      stage: 'preparing',
      percent: 2,
      currentFrame: 0,
      totalFrames:
        SHOWCASE_VIDEO_PRESETS[presetId].fps * SHOWCASE_VIDEO_DURATIONS[durationId].totalSeconds,
      actIndex: 0,
      actLabel: SHOWCASE_ACTS[0].shortLabel,
    });

    try {
      const exported = await exportShowcaseToMp4({
        presetId,
        durationId,
        signal: controller.signal,
        previewCanvas: previewCanvasRef.current,
        onProgress: (next) => {
          setProgress(next);
        },
      });

      if (controller.signal.aborted) return;

      const nextUrl = URL.createObjectURL(exported.blob);
      setResult(exported);
      setVideoUrl(nextUrl);
      setStatus('done');
      setProgress({
        stage: 'finalizing',
        percent: 100,
        currentFrame: exported.durationSec * SHOWCASE_VIDEO_PRESETS[presetId].fps,
        totalFrames: exported.durationSec * SHOWCASE_VIDEO_PRESETS[presetId].fps,
        actIndex: SHOWCASE_ACTS.length - 1,
        actLabel: SHOWCASE_ACTS[SHOWCASE_ACTS.length - 1].shortLabel,
      });

      // Automatically save the exported MP4 file to the user's device
      triggerVideoDownload(exported.blob, exported.filename);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStatus('idle');
        setProgress(null);
        return;
      }
      setStatus('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal mengekspor video MP4 di browser ini. Coba lagi dengan preset HD 720p.'
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [presetId, durationId, videoUrl]);

  const handleCancelExport = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus('idle');
    setProgress(null);
  }, []);

  if (!isOpen) return null;

  const activePreset = SHOWCASE_VIDEO_PRESETS[presetId];
  const isPortrait = activePreset.orientation === 'portrait';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ekspor Video Showcase ke MP4"
      data-testid="showcase-export-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && status !== 'exporting') {
          handleClose();
        }
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border border-[#DEC087]/25 bg-gradient-to-br from-[#0D261F] via-[#091B16] to-[#06120E] text-[#F7F3EB] shadow-[0_36px_90px_-24px_rgba(0,0,0,0.85)]">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#DEC087]">
              <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>EKSPOR VIDEO SHOWCASE MP4</span>
            </div>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#F7F3EB] sm:text-3xl">
              Unduh video promosi <em className="font-normal italic text-[#DEC087]">KalaNikah.</em>
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            data-testid="showcase-export-close-btn"
            aria-label="Tutup jendela ekspor MP4"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#F7F3EB] transition-colors hover:bg-white/12"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 sm:p-7 lg:grid-cols-12">
          {/* Left 5 cols: Export Configuration */}
          <div className="space-y-5 lg:col-span-5">
            <div>
              <p className="text-xs font-medium text-[#CBD5D0]">Pilih Rasio &amp; Resolusi</p>
              <div className="mt-2.5 space-y-2">
                {PRESET_ORDER.map((id) => {
                  const item = SHOWCASE_VIDEO_PRESETS[id];
                  const selected = presetId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={status === 'exporting'}
                      data-testid={`showcase-preset-${id}`}
                      onClick={() => setPresetId(id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors disabled:opacity-55 ${
                        selected
                          ? 'border-[#DEC087] bg-[#16382E] text-[#F7F3EB]'
                          : 'border-white/10 bg-white/[0.03] text-[#C6D1CC] hover:bg-white/[0.06]'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          selected
                            ? 'bg-[#DEC087]/20 text-[#DEC087]'
                            : 'bg-white/5 text-[#9CB3AA]'
                        }`}
                      >
                        {item.orientation === 'portrait' ? (
                          <Smartphone className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Monitor className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold">{item.label}</p>
                        <p className="mt-0.5 truncate text-[11px] text-[#9EB2AA]">
                          {item.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#CBD5D0]">Durasi Video (5 Bab Lengkap)</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {DURATION_ORDER.map((id) => {
                  const dur = SHOWCASE_VIDEO_DURATIONS[id];
                  const selected = durationId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={status === 'exporting'}
                      data-testid={`showcase-duration-${id}`}
                      onClick={() => setDurationId(id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-55 ${
                        selected
                          ? 'border-[#DEC087] bg-[#16382E] text-[#F7F3EB]'
                          : 'border-white/10 bg-white/[0.03] text-[#C6D1CC] hover:bg-white/[0.06]'
                      }`}
                    >
                      <p className="text-xs font-semibold">{dur.label}</p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#9EB2AA]">
                        {dur.secondsPerAct} dtk / babak
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200"
              >
                {errorMessage}
              </div>
            )}

            {/* Primary Export Action */}
            <div className="pt-1">
              {status === 'exporting' ? (
                <button
                  type="button"
                  onClick={handleCancelExport}
                  data-testid="showcase-cancel-export-btn"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/8 px-4 text-xs font-semibold text-[#F7F3EB] transition-colors hover:bg-white/14"
                >
                  <X className="h-4 w-4 text-[#DEC087]" aria-hidden="true" />
                  <span>Batalkan Render</span>
                </button>
              ) : status === 'done' && result ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    data-testid="showcase-redownload-btn"
                    onClick={() => triggerVideoDownload(result.blob, result.filename)}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#DEC087] px-4 text-xs font-semibold text-[#0C261F] transition-colors hover:bg-[#EAD1A1]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Unduh File {result.extension.toUpperCase()} Lagi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('idle');
                      setProgress(null);
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-[#E5E0D4] transition-colors hover:bg-white/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Render dengan Ukuran Lain</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="showcase-start-export-btn"
                  onClick={handleStartExport}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#DEC087] px-5 text-xs font-semibold text-[#0C261F] transition-colors hover:bg-[#EAD1A1]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Render &amp; Ekspor MP4</span>
                </button>
              )}
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#9EB2AA]">
                Video dirender langsung di perangkat Anda pada {activePreset.fps} FPS dengan semua
                5 babak animasi, bingkai ponsel titanium, dan foto asli tanpa watermark tambahan.
              </p>
            </div>
          </div>

          {/* Right 7 cols: Live Render Monitor / Exported MP4 Video Player */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#06120E]/85 p-4 sm:p-5 lg:col-span-7">
            {/* Live Preview Canvas (mounted during exporting so frames paint live) */}
            <div className="flex flex-1 flex-col items-center justify-center">
              {status === 'done' && videoUrl && result ? (
                <div className="w-full space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#DEC087]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Video Siap &amp; Terunduh</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#A8BBB3] tabular-nums">
                      {result.width}×{result.height} · {formatFileSize(result.sizeBytes)}
                    </span>
                  </div>

                  <div className="flex justify-center overflow-hidden rounded-xl border border-white/12 bg-black">
                    <video
                      src={videoUrl}
                      controls
                      autoPlay
                      loop
                      muted
                      playsInline
                      data-testid="showcase-exported-video"
                      className={
                        result.height > result.width
                          ? 'max-h-[380px] w-auto object-contain'
                          : 'aspect-video w-full object-contain'
                      }
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8BBB3]">
                    <span className="truncate font-mono text-[#E7E2D6]">{result.filename}</span>
                    <span>
                      {result.codecLabel} · {result.durationSec} detik · {activePreset.fps} FPS
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-full">
                  <div
                    className={`relative mx-auto flex items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-[#0A1E18] ${
                      isPortrait ? 'aspect-[9/16] max-h-[360px]' : 'aspect-video w-full'
                    }`}
                  >
                    <canvas
                      ref={previewCanvasRef}
                      className={`h-full w-full object-contain ${
                        status === 'exporting' ? 'block' : 'hidden'
                      }`}
                    />

                    {status !== 'exporting' && (
                      <div className="flex flex-col items-center justify-center p-6 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DEC087]/35 bg-[#DEC087]/12 text-[#DEC087]">
                          <Sparkles className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <p className="mt-4 font-editorial text-2xl text-[#F7F3EB]">
                          5 Babak Showcase Siap Dirender
                        </p>
                        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#A8BBB3]">
                          {activePreset.label} ({activePreset.width}×{activePreset.height}) ·{' '}
                          {SHOWCASE_VIDEO_DURATIONS[durationId].totalSeconds} detik ·{' '}
                          {activePreset.fps} FPS
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[11px] text-[#DEC087]/90">
                          {SHOWCASE_ACTS.map((act, idx) => (
                            <React.Fragment key={act.id}>
                              {idx > 0 && (
                                <span aria-hidden="true" className="text-white/25">
                                  ·
                                </span>
                              )}
                              <span>
                                {act.chapter} {act.shortLabel}
                              </span>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Live Render Progress Bar */}
                  {status === 'exporting' && progress && (
                    <div className="mt-4 space-y-2" data-testid="showcase-export-progress">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 font-medium text-[#F7F3EB]">
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-[#DEC087]"
                            aria-hidden="true"
                          />
                          <span>
                            {progress.stage === 'preparing'
                              ? 'Menyiapkan aset & tipografi…'
                              : progress.stage === 'finalizing'
                                ? 'Menyusun file MP4 akhir…'
                                : `Bab 0${progress.actIndex + 1}/05 — ${progress.actLabel}`}
                          </span>
                        </span>
                        <span className="font-mono text-[#DEC087] tabular-nums">
                          {progress.percent}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/12">
                        <div
                          className="h-full origin-left rounded-full bg-[#DEC087] transition-transform duration-150"
                          style={{ transform: `scaleX(${Math.max(0.02, progress.percent / 100)})` }}
                        />
                      </div>
                      <p className="text-right font-mono text-[10px] text-[#9EB2AA] tabular-nums">
                        Frame {progress.currentFrame} / {progress.totalFrames}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
