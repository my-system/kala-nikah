import React, { useState } from 'react';
import {
  Check,
  Loader2,
  Palette,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { CustomColorPalette, ThemeId } from '../../types/invitation';
import { THEME_MANIFESTS } from '../../data/themes';
import {
  analyzePreweddingPhotoOnClient,
  buildWcagPaletteFromSwatches,
  computeContrastRatio,
  matchThemeLocallyFromColors,
  type ThemeMatchRecommendation,
} from '../../utils/colorMatcher';
import { getCurrentAuthIdToken } from '../../utils/cloudSync';
import { useModalA11y } from '../../hooks/useModalA11y';
import coverJapandiImg from '../../assets/images/wedding_cover_japandi_1796117123138.jpg';
import coverKeratonImg from '../../assets/images/wedding_cover_keraton_1796117122754.jpg';
import coverFloralImg from '../../assets/images/wedding_cover_floral_1796140937055.jpg';

interface AiThemeMatcherModalProps {
  open: boolean;
  onClose: () => void;
  onApplyMatch: (result: {
    themeId: ThemeId;
    customPalette: CustomColorPalette;
    previewPhoto?: string;
  }) => void;
}

interface MatcherResultState {
  previewDataUrl: string;
  swatches: string[];
  detectedVibe: string;
  summary: string;
  sourceLabel: string;
  recommendations: ThemeMatchRecommendation[];
  customPalette: CustomColorPalette;
  contrastRatio: number;
}

const QUICK_SAMPLE_PHOTOS = [
  { id: 'japandi', label: 'Minimalis', src: coverJapandiImg },
  { id: 'keraton', label: 'Kebaya Jawa', src: coverKeratonImg },
  { id: 'garden', label: 'Taman Asri', src: coverFloralImg },
];

export const AiThemeMatcherModal: React.FC<AiThemeMatcherModalProps> = ({
  open,
  onClose,
  onApplyMatch,
}) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatcherResultState | null>(null);
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId | null>(null);

  useModalA11y(open, onClose);

  if (!open) return null;

  const processFile = async (file: File) => {
    setAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      // 1. Local canvas extraction (5 dominant hex colors + <=512px JPEG copy, zero API cost)
      const { swatches, resizedDataUrl } = await analyzePreweddingPhotoOnClient(file);

      // 2. Try server-side Gemini multimodal theme matcher; fall back gracefully to local color harmony
      let detectedVibe = '';
      let summary = '';
      let paletteName = 'Palet Foto Pre-wedding';
      let preferDark = false;
      let recommendations: ThemeMatchRecommendation[] = [];
      let sourceLabel = 'Analisis AI Visual + Harmoni Warna';

      try {
        const idToken = await getCurrentAuthIdToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (idToken) {
          headers.Authorization = `Bearer ${idToken}`;
        }
        const resp = await fetch('/api/ai-theme-matcher', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            imageBase64: resizedDataUrl,
            mimeType: 'image/jpeg',
            extractedHexColors: swatches,
          }),
        });

        const payload = (await resp.json()) as {
          source?: 'gemini' | 'local';
          detectedVibe?: string;
          summary?: string;
          paletteName?: string;
          preferDark?: boolean;
          recommendations?: ThemeMatchRecommendation[];
        };

        const DARK_DEFAULT_THEMES = new Set<ThemeId>([
          'keraton-jawa-25d',
          'adat-minang-emas',
          'exclusive-3d-royal',
          'adat-bali-pawiwahan',
          'editorial-monokrom',
          'pendopo-cahaya-cinematic',
          'layar-kisah-cinema',
          'istana-kaca-botani',
        ]);

        if (
          resp.ok &&
          payload.source === 'gemini' &&
          payload.recommendations &&
          payload.recommendations.length >= 2
        ) {
          detectedVibe = payload.detectedVibe || 'Nuansa Foto Pre-wedding';
          summary =
            payload.summary ||
            'AI telah memetakan busana, pencahayaan, dan warna dominan foto Anda.';
          paletteName = payload.paletteName || 'Palet Kustom Foto AI';
          preferDark = Boolean(payload.preferDark);
          recommendations = payload.recommendations.slice(0, 2);
          sourceLabel = 'Analisis AI Gemini · Terkalibrasi WCAG';
        } else {
          const fallback = matchThemeLocallyFromColors(swatches);
          detectedVibe = fallback.detectedVibe;
          summary = fallback.summary;
          paletteName = fallback.customPalette.name;
          preferDark = Boolean(
            fallback.recommendations[0]?.themeId &&
              DARK_DEFAULT_THEMES.has(fallback.recommendations[0].themeId)
          );
          recommendations = fallback.recommendations;
          sourceLabel = 'Mode Harmoni Warna Lokal · Terkalibrasi WCAG';
        }
      } catch {
        const fallback = matchThemeLocallyFromColors(swatches);
        const darkFallbackThemes = new Set<ThemeId>([
          'keraton-jawa-25d',
          'adat-minang-emas',
          'exclusive-3d-royal',
          'adat-bali-pawiwahan',
          'editorial-monokrom',
          'pendopo-cahaya-cinematic',
          'layar-kisah-cinema',
          'istana-kaca-botani',
        ]);
        detectedVibe = fallback.detectedVibe;
        summary = fallback.summary;
        paletteName = fallback.customPalette.name;
        preferDark = Boolean(
          fallback.recommendations[0]?.themeId &&
            darkFallbackThemes.has(fallback.recommendations[0].themeId)
        );
        recommendations = fallback.recommendations;
        sourceLabel = 'Mode Harmoni Warna Lokal · Terkalibrasi WCAG';
      }

      const customPalette = buildWcagPaletteFromSwatches(swatches, paletteName, preferDark);
      const contrastRatio = computeContrastRatio(customPalette.ink, customPalette.canvas);

      setResult({
        previewDataUrl: resizedDataUrl,
        swatches,
        detectedVibe,
        summary,
        sourceLabel,
        recommendations,
        customPalette,
        contrastRatio,
      });
      setSelectedThemeId(recommendations[0]?.themeId ?? 'minimalis-japandi');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menganalisis foto. Pastikan berkas berupa gambar JPG/PNG.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSampleClick = async (sampleSrc: string, label: string) => {
    setAnalyzing(true);
    setError(null);
    try {
      const response = await fetch(sampleSrc);
      const blob = await response.blob();
      const file = new File([blob], `${label.toLowerCase().replace(/\s+/g, '-')}.jpg`, {
        type: blob.type || 'image/jpeg',
      });
      await processFile(file);
    } catch {
      setAnalyzing(false);
      setError('Gagal memuat foto contoh. Silakan unggah foto dari perangkat Anda.');
    }
  };

  const handleApply = () => {
    if (!result || !selectedThemeId) return;
    onApplyMatch({
      themeId: selectedThemeId,
      customPalette: result.customPalette,
      previewPhoto: result.previewDataUrl,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-matcher-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-neutral-200 bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="ai-matcher-title" className="truncate text-sm font-semibold text-neutral-950">
                AI Pencocok Tema &amp; Palet Foto
              </h2>
              <p className="truncate text-[11px] text-neutral-500">
                Ekstrak 5 warna dominan lokal + rekomendasi 2 tema terbaik
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup AI pencocok tema"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Upload Dropzone */}
          <label className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-800/35 bg-emerald-50/35 px-4 py-4 text-center transition-colors hover:border-emerald-800 hover:bg-emerald-50/70">
            <Upload className="h-5 w-5 text-emerald-800" aria-hidden="true" />
            <div>
              <span className="block text-xs font-semibold text-neutral-900">
                Unggah Foto Pre-wedding Anda
              </span>
              <span className="mt-0.5 block text-[11px] text-neutral-500">
                Otomatis dikecilkan &le;512px di perangkat sebelum dicocokkan
              </span>
            </div>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processFile(f);
              }}
            />
          </label>

          {/* 1-Click Sample Pre-wedding Photos */}
          <div>
            <span className="mb-2 block text-[11px] font-medium text-neutral-600">
              Atau coba instan dengan foto contoh pre-wedding:
            </span>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_SAMPLE_PHOTOS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={analyzing}
                  onClick={() => void handleSampleClick(sample.src, sample.label)}
                  className="group overflow-hidden rounded-xl border border-neutral-200 bg-white text-left transition-colors hover:border-emerald-800 disabled:opacity-50"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                    <img
                      src={sample.src}
                      alt={sample.label}
                      className="h-full w-full object-cover object-top transition-transform group-hover:scale-105"
                    />
                  </div>
                  <span className="block truncate px-2 py-1.5 text-[11px] font-medium text-neutral-800">
                    {sample.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {analyzing && (
            <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-neutral-200 bg-[#FAFAFA] px-4 py-6 text-xs font-medium text-emerald-900">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Mengekstrak 5 warna dominan &amp; mencocokkan nuansa busana...</span>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          {result && !analyzing && (
            <div className="space-y-4">
              {/* Extracted Swatches & Detected Vibe */}
              <div className="rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-4">
                <div className="flex items-start gap-3">
                  <img
                    src={result.previewDataUrl}
                    alt="Foto pre-wedding yang dianalisis"
                    className="h-16 w-16 shrink-0 rounded-xl border border-neutral-200 object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-emerald-800">{result.sourceLabel}</p>
                    <h3 className="mt-0.5 text-sm font-semibold text-neutral-950">
                      Nuansa Terdeteksi: {result.detectedVibe}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                      {result.summary}
                    </p>
                  </div>
                </div>

                {/* 5 Dominant Swatches */}
                <div className="mt-3.5 border-t border-neutral-200 pt-3">
                  <div className="flex items-center justify-between text-[11px] text-neutral-600">
                    <span>5 Warna Dominan Foto (Ekstraksi Lokal)</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-800 tabular-nums">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Kontras {result.contrastRatio.toFixed(1)}:1 (WCAG AA)
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-5 gap-1.5">
                    {result.swatches.map((hex) => (
                      <div key={hex} className="text-center">
                        <div
                          className="h-8 w-full rounded-lg border border-black/10"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="mt-1 block font-mono text-[10px] text-neutral-500">
                          {hex}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Generated WCAG Custom Palette Preview */}
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5">
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                      <Palette className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                      <span className="truncate">{result.customPalette.name}</span>
                    </span>
                    <span className="block text-[11px] text-neutral-500">
                      Kanvas, kartu, aksen &amp; teks otomatis nyaman dibaca
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {[
                      result.customPalette.canvas,
                      result.customPalette.surface,
                      result.customPalette.accent,
                      result.customPalette.ink,
                    ].map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        className="h-5 w-5 rounded-full border border-neutral-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Top 2 Recommended Themes */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-neutral-900">
                  2 Rekomendasi Tema Terbaik untuk Foto Anda
                </span>
                {result.recommendations.map((rec, idx) => {
                  const manifest = THEME_MANIFESTS[rec.themeId];
                  const isChosen = selectedThemeId === rec.themeId;
                  return (
                    <button
                      key={rec.themeId}
                      type="button"
                      aria-pressed={isChosen}
                      onClick={() => setSelectedThemeId(rec.themeId)}
                      className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        isChosen
                          ? 'border-emerald-800 bg-emerald-50/55 ring-1 ring-emerald-800/20'
                          : 'border-neutral-200 bg-white hover:border-neutral-300'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-emerald-900 tabular-nums">
                            #{idx + 1} · Cocok {rec.score}%
                          </span>
                          <span className="text-neutral-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="truncate font-semibold text-neutral-950">
                            {manifest.name}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                          {rec.reason}
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          isChosen
                            ? 'border-emerald-900 bg-emerald-900 text-white'
                            : 'border-neutral-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="border-t border-neutral-200 px-5 py-3.5">
          {result ? (
            <button
              type="button"
              onClick={handleApply}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Terapkan Tema &amp; Palet Ini</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Batal
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
