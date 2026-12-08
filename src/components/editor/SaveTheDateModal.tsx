import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Instagram, MessageCircle, Sparkles, X } from 'lucide-react';
import type { InvitationProject } from '../../types/invitation';
import { ASSET_IMAGES, THEME_MANIFESTS } from '../../data/themes';
import { formatIndonesianDate } from '../../utils/validators';
import { useModalA11y } from '../../hooks/useModalA11y';

interface SaveTheDateModalProps {
  open: boolean;
  project: InvitationProject;
  onClose: () => void;
}

type PosterFormat = 'story-9-16' | 'portrait-4-5';
type PosterStyle = 'emerald-gold' | 'ivory-editorial' | 'midnight-royal';

const FORMAT_DIMENSIONS: Record<
  PosterFormat,
  { width: number; height: number; label: string; badge: string }
> = {
  'story-9-16': {
    width: 1080,
    height: 1920,
    label: 'IG Story / Reels (9:16)',
    badge: '1080 × 1920 px',
  },
  'portrait-4-5': {
    width: 1080,
    height: 1350,
    label: 'WhatsApp Status / Feed (4:5)',
    badge: '1080 × 1350 px',
  },
};

const POSTER_THEMES: Record<
  PosterStyle,
  {
    name: string;
    bgTop: string;
    bgBottom: string;
    frame: string;
    ink: string;
    inkMuted: string;
    accent: string;
    pillBg: string;
  }
> = {
  'emerald-gold': {
    name: 'Zamrud & Emas',
    bgTop: '#103A2E',
    bgBottom: '#061B15',
    frame: '#C8A252',
    ink: '#FAF6EE',
    inkMuted: '#D6CEBE',
    accent: '#E5C882',
    pillBg: 'rgba(200, 162, 82, 0.16)',
  },
  'ivory-editorial': {
    name: 'Gading Editorial',
    bgTop: '#FAF6EE',
    bgBottom: '#EFE6D5',
    frame: '#A88237',
    ink: '#1E1A15',
    inkMuted: '#5D5447',
    accent: '#8D6726',
    pillBg: 'rgba(168, 130, 55, 0.12)',
  },
  'midnight-royal': {
    name: 'Malam Keraton',
    bgTop: '#1A1614',
    bgBottom: '#0B0908',
    frame: '#D4B06A',
    ink: '#FBF7F0',
    inkMuted: '#C7BDB0',
    accent: '#E7C884',
    pillBg: 'rgba(212, 176, 106, 0.15)',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const radius = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.arc(x + radius, y + radius, radius, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = (img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth || img.width;
  let sh = img.naturalHeight || img.height;

  if (imgRatio > boxRatio) {
    sw = sh * boxRatio;
    sx = ((img.naturalWidth || img.width) - sw) / 2;
  } else {
    sh = sw / boxRatio;
    sy = ((img.naturalHeight || img.height) - sh) * 0.22; // bias slightly upward to keep faces visible
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export const SaveTheDateModal: React.FC<SaveTheDateModalProps> = ({ open, project, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<PosterFormat>('story-9-16');
  const [styleKey, setStyleKey] = useState<PosterStyle>('emerald-gold');
  const [subtitleText, setSubtitleText] = useState('Save The Date');
  const [rendering, setRendering] = useState(false);

  useModalA11y(open, onClose);

  const data = project.draftJson;
  const manifest = THEME_MANIFESTS[data.themeId];
  const formattedDate = formatIndonesianDate(data.cover.eventDate);
  const activeHost =
    typeof window !== 'undefined' && window.location.host ? window.location.host : 'kalanikah.id';
  const activeShortUrl = `${activeHost}/u/${project.slug}`;

  const renderPoster = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setRendering(true);

    const dims = FORMAT_DIMENSIONS[format];
    const palette = POSTER_THEMES[styleKey];
    canvas.width = dims.width;
    canvas.height = dims.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setRendering(false);
      return;
    }

    const { width, height } = dims;
    const isStory = format === 'story-9-16';

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, palette.bgTop);
    bgGrad.addColorStop(1, palette.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle radial glow
    const glow = ctx.createRadialGradient(
      width / 2,
      height * 0.38,
      40,
      width / 2,
      height * 0.38,
      width * 0.72
    );
    glow.addColorStop(0, 'rgba(229, 200, 130, 0.18)');
    glow.addColorStop(1, 'rgba(229, 200, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Double editorial border frame
    ctx.strokeStyle = palette.frame;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 54, 54, width - 108, height - 108, 36);
    ctx.stroke();

    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 74, 74, width - 148, height - 148, 28);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Top eyebrow
    ctx.fillStyle = palette.accent;
    ctx.textAlign = 'center';
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitleText.toUpperCase(), width / 2, isStory ? 172 : 142);

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `THE WEDDING OF · ${(manifest?.shortName || 'KALANIKAH').toUpperCase()}`,
      width / 2,
      isStory ? 216 : 182
    );

    // Arched photo frame
    const photoW = isStory ? 660 : 540;
    const photoH = isStory ? 840 : 560;
    const photoX = (width - photoW) / 2;
    const photoY = isStory ? 280 : 225;

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = data.cover.coverPhoto || ASSET_IMAGES.coverJapandi;
      });

      ctx.save();
      drawArchPath(ctx, photoX, photoY, photoW, photoH);
      ctx.clip();
      drawCoverImage(ctx, img, photoX, photoY, photoW, photoH);
      ctx.restore();
    } catch {
      ctx.save();
      drawArchPath(ctx, photoX, photoY, photoW, photoH);
      ctx.fillStyle = palette.pillBg;
      ctx.fill();
      ctx.restore();
    }

    // Gold stroke around arch
    ctx.strokeStyle = palette.frame;
    ctx.lineWidth = 4;
    drawArchPath(ctx, photoX, photoY, photoW, photoH);
    ctx.stroke();

    // Couple Display Title
    const nameY = photoY + photoH + (isStory ? 128 : 96);
    ctx.fillStyle = palette.ink;
    ctx.font = '600 94px Georgia, "Times New Roman", serif';
    ctx.fillText(
      `${data.cover.groomNickname} & ${data.cover.brideNickname}`,
      width / 2,
      nameY
    );

    // Decorative gold divider
    const divY = nameY + 46;
    ctx.strokeStyle = palette.frame;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 140, divY);
    ctx.lineTo(width / 2 + 140, divY);
    ctx.stroke();

    // Event Date & Time
    ctx.fillStyle = palette.accent;
    ctx.font = '600 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(formattedDate, width / 2, divY + 72);

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '400 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `${data.cover.eventTime} WIB · ${data.cover.venueShort}`.slice(0, 52),
      width / 2,
      divY + 118
    );

    // Bottom Link Pill
    const pillW = 680;
    const pillH = 74;
    const pillX = (width - pillW) / 2;
    const pillY = height - (isStory ? 225 : 168);

    ctx.fillStyle = palette.pillBg;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 37);
    ctx.fill();
    ctx.strokeStyle = palette.frame;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(activeShortUrl, width / 2, pillY + 46);

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Buka tautan untuk RSVP, Peta & E-Ticket QR', width / 2, pillY + 108);

    setRendering(false);
  }, [
    data.cover.brideNickname,
    data.cover.coverPhoto,
    data.cover.eventTime,
    data.cover.groomNickname,
    data.cover.venueShort,
    format,
    formattedDate,
    manifest?.shortName,
    activeShortUrl,
    styleKey,
    subtitleText,
  ]);

  useEffect(() => {
    if (!open) return;
    void renderPoster();
  }, [open, renderPoster]);

  if (!open) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `save-the-date-${project.slug}-${format}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Generator Poster Save-the-Date"
      data-testid="save-the-date-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#DFD7C8] bg-[#FAF8F3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5DEC9] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0C3227] text-[#E5C882]">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8C7A5B] uppercase">
                Aset Promosi Hari Bahagia
              </p>
              <h2 className="font-serif text-lg font-semibold text-[#1A1815]">
                Generator Poster Save-the-Date (IG Story &amp; WA Status)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#6B6358] transition hover:bg-[#F2EDE2]"
            aria-label="Tutup generator poster"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-[1fr_320px]">
          {/* Live Canvas Preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6DFD1] bg-[#EFECE4] p-4">
            <canvas
              ref={canvasRef}
              data-testid="save-the-date-canvas"
              className="max-h-[58vh] w-auto max-w-full rounded-xl shadow-2xl"
            />
            <p className="mt-3 text-xs text-[#6B6358]">
              Resolusi ekspor penuh: <strong>{FORMAT_DIMENSIONS[format].badge}</strong> (siap unggah tanpa buram)
            </p>
          </div>

          {/* Controls */}
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#5F564A] uppercase">
                1. Pilih Format Rasio
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2">
                <button
                  type="button"
                  data-testid="poster-format-story"
                  onClick={() => setFormat('story-9-16')}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    format === 'story-9-16'
                      ? 'border-[#0C3227] bg-[#0C3227] text-[#FAF6EE]'
                      : 'border-[#DFD7C8] bg-white text-[#2B2620] hover:border-[#0C3227]/40'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Instagram className="h-4 w-4" />
                    IG Story / Reels (9:16)
                  </span>
                  <span className="opacity-75">1080×1920</span>
                </button>
                <button
                  type="button"
                  data-testid="poster-format-portrait"
                  onClick={() => setFormat('portrait-4-5')}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    format === 'portrait-4-5'
                      ? 'border-[#0C3227] bg-[#0C3227] text-[#FAF6EE]'
                      : 'border-[#DFD7C8] bg-white text-[#2B2620] hover:border-[#0C3227]/40'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <MessageCircle className="h-4 w-4" />
                    WA Status / Feed (4:5)
                  </span>
                  <span className="opacity-75">1080×1350</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider text-[#5F564A] uppercase">
                2. Nuansa Warna Poster
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2">
                {(Object.keys(POSTER_THEMES) as PosterStyle[]).map((key) => {
                  const t = POSTER_THEMES[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStyleKey(key)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                        styleKey === key
                          ? 'border-[#0C3227] bg-[#0C3227]/10 text-[#0C3227] font-semibold'
                          : 'border-[#DFD7C8] bg-white text-[#2B2620]'
                      }`}
                    >
                      <span>{t.name}</span>
                      <span className="flex items-center gap-1">
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ background: t.bgTop }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ background: t.frame }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="poster-eyebrow-input"
                className="text-xs font-semibold tracking-wider text-[#5F564A] uppercase"
              >
                3. Judul Atas Poster
              </label>
              <input
                id="poster-eyebrow-input"
                type="text"
                value={subtitleText}
                onChange={(e) => setSubtitleText(e.target.value)}
                maxLength={32}
                className="mt-2 w-full rounded-xl border border-[#DFD7C8] bg-white px-3.5 py-2.5 text-sm text-[#1A1815] outline-none focus:border-[#0C3227]"
              />
            </div>

            <button
              type="button"
              data-testid="poster-download-btn"
              onClick={handleDownloadPng}
              disabled={rendering}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0C3227] px-4 py-3 text-sm font-semibold text-[#FAF6EE] shadow-md transition hover:bg-[#144738] disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {rendering ? 'Merender Poster...' : 'Unduh Poster PNG HD'}
            </button>

            <div className="rounded-xl border border-[#E5DEC9] bg-white p-3 text-xs text-[#6B6358]">
              <div className="flex items-center gap-1.5 font-semibold text-[#0C3227]">
                <Sparkles className="h-3.5 w-3.5 text-[#C8A252]" />
                Tips Distribusi Cepat
              </div>
              <p className="mt-1 leading-relaxed">
                Unggah poster ini ke Instagram Story lalu tempel stiker tautan ke{' '}
                <strong>{activeShortUrl}</strong> agar sahabat mudah RSVP.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
