import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { ASSET_IMAGES, THEME_MANIFESTS } from '../data/themes';
import { SHOWCASE_ACTS, computeShowcaseAutoScrollTop, type ShowcaseActConfig } from './showcaseChoreography';
import {
  SHOWCASE_VIDEO_DURATIONS,
  SHOWCASE_VIDEO_PRESETS,
  buildShowcaseExportFilename,
  resolveVideoFrameAct,
  selectSupportedVideoCodec,
  type ShowcaseVideoDurationId,
  type ShowcaseVideoPresetId,
} from './showcaseVideoSpec';

export interface ShowcaseExportProgress {
  stage: 'preparing' | 'rendering' | 'finalizing';
  percent: number;
  currentFrame: number;
  totalFrames: number;
  actIndex: number;
  actLabel: string;
}

export interface ShowcaseExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  codecLabel: string;
  width: number;
  height: number;
  durationSec: number;
  sizeBytes: number;
}

export interface ExportShowcaseVideoOptions {
  presetId: ShowcaseVideoPresetId;
  durationId: ShowcaseVideoDurationId;
  signal?: AbortSignal;
  previewCanvas?: HTMLCanvasElement | null;
  onProgress?: (progress: ShowcaseExportProgress) => void;
}

type DrawableAsset = HTMLCanvasElement | HTMLImageElement | null;

interface LoadedShowcaseAssets {
  coverJapandi: DrawableAsset;
  coverKeraton: DrawableAsset;
  coverFloral: DrawableAsset;
  coverRoyal3d: DrawableAsset;
  coverMinang: DrawableAsset;
  dioramaRumahGadang: DrawableAsset;
}

const STUDIO_AI_SWATCHES = ['#F6F1E7', '#0C261F', '#C9A25B', '#7C6346', '#211B16'];
const STUDIO_EDITOR_BLOCKS = [
  'Sampul & Pembuka',
  'Profil Mempelai',
  'Jadwal & Peta Resmi',
  'Galeri Pre-wedding',
  'RSVP & Amplop Digital',
];

const SERIF_FONT = '"Cormorant Garamond", "Instrument Serif", Georgia, serif';
const SANS_FONT = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

const ACT_BG_COLORS: Record<ShowcaseActConfig['id'], [string, string, string]> = {
  'studio-atelier': ['#0C261F', '#091D18', '#061410'],
  'pendopo-cinematic': ['#132922', '#0C1C17', '#07110E'],
  'layar-kisah-cinema': ['#1B1A18', '#121110', '#0A0908'],
  'ranah-minang-diorama': ['#311217', '#220C10', '#140709'],
  'wedding-day-ecosystem': ['#181D26', '#11151C', '#0A0D12'],
};

const ACT_GLOW_RGBA: Record<ShowcaseActConfig['id'], string> = {
  'studio-atelier': 'rgba(222, 192, 135, 0.22)',
  'pendopo-cinematic': 'rgba(223, 193, 135, 0.28)',
  'layar-kisah-cinema': 'rgba(212, 199, 180, 0.20)',
  'ranah-minang-diorama': 'rgba(201, 146, 86, 0.26)',
  'wedding-day-ecosystem': 'rgba(212, 178, 112, 0.26)',
};

function prescaleImage(img: HTMLImageElement | null, maxDim = 600): DrawableAsset {
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;
  const largest = Math.max(img.naturalWidth, img.naturalHeight);
  if (largest <= maxDim) return img;
  const ratio = maxDim / largest;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * ratio));
  c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
  const cCtx = c.getContext('2d');
  if (!cCtx) return img;
  cCtx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function loadImage(src: string): Promise<DrawableAsset> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(prescaleImage(img, 600));
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function preloadShowcaseAssets(): Promise<LoadedShowcaseAssets> {
  const [
    coverJapandi,
    coverKeraton,
    coverFloral,
    coverRoyal3d,
    coverMinang,
    dioramaRumahGadang,
  ] = await Promise.all([
    loadImage(ASSET_IMAGES.coverJapandi),
    loadImage(ASSET_IMAGES.coverKeraton),
    loadImage(ASSET_IMAGES.coverFloral),
    loadImage(ASSET_IMAGES.coverRoyal3d),
    loadImage(ASSET_IMAGES.coverMinang),
    loadImage(ASSET_IMAGES.dioramaMinangRumahGadang),
  ]);

  return {
    coverJapandi,
    coverKeraton,
    coverFloral,
    coverRoyal3d,
    coverMinang,
    dioramaRumahGadang,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number]
): void {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  const maxR = Math.min(w / 2, h / 2);
  const rtl = Math.min(tl, maxR);
  const rtr = Math.min(tr, maxR);
  const rbr = Math.min(br, maxR);
  const rbl = Math.min(bl, maxR);

  ctx.beginPath();
  ctx.moveTo(x + rtl, y);
  ctx.lineTo(x + w - rtr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rtr);
  ctx.lineTo(x + w, y + h - rbr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rbr, y + h);
  ctx.lineTo(x + rbl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rbl);
  ctx.lineTo(x, y + rtl);
  ctx.quadraticCurveTo(x, y, x + rtl, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: DrawableAsset,
  x: number,
  y: number,
  w: number,
  h: number,
  focusY = 0.25
): void {
  const natW = img ? (img instanceof HTMLCanvasElement ? img.width : img.naturalWidth) : 0;
  const natH = img ? (img instanceof HTMLCanvasElement ? img.height : img.naturalHeight) : 0;
  if (!img || !natW || !natH) {
    ctx.fillStyle = '#1E2A24';
    ctx.fillRect(x, y, w, h);
    return;
  }

  const imgRatio = natW / natH;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = natW;
  let sh = natH;

  if (imgRatio > boxRatio) {
    sw = natH * boxRatio;
    sx = (natW - sw) / 2;
  } else {
    sh = natW / boxRatio;
    sy = Math.max(0, Math.min(natH - sh, (natH - sh) * focusY));
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) {
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function getActCoverImage(act: ShowcaseActConfig, assets: LoadedShowcaseAssets): DrawableAsset {
  switch (act.id) {
    case 'studio-atelier':
      return assets.coverJapandi;
    case 'pendopo-cinematic':
      return assets.coverKeraton;
    case 'layar-kisah-cinema':
      return assets.coverJapandi;
    case 'ranah-minang-diorama':
      return assets.coverMinang;
    case 'wedding-day-ecosystem':
      return assets.coverRoyal3d;
  }
}

function drawTitaniumPhone(
  ctx: CanvasRenderingContext2D,
  act: ShowcaseActConfig,
  assets: LoadedShowcaseAssets,
  localProgress: number,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const slug = `${act.coupleGroom.toLowerCase()}-${act.coupleBride.toLowerCase()}`;
  const coverImg = getActCoverImage(act, assets);

  ctx.save();

  // Lightweight layered soft drop shadow (10x faster than Gaussian shadowBlur on software canvas)
  drawRoundedRectPath(ctx, x + 4, y + 18, w, h, 38);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fill();
  drawRoundedRectPath(ctx, x + 2, y + 9, w, h, 37);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fill();

  // Metallic Titanium outer rim
  const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
  rimGrad.addColorStop(0, '#515652');
  rimGrad.addColorStop(0.5, '#1D201F');
  rimGrad.addColorStop(1, '#363A38');
  drawRoundedRectPath(ctx, x, y, w, h, 36);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // Side hardware buttons
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x - 2.5, y + h * 0.2, 2.5, 24);
  ctx.fillRect(x - 2.5, y + h * 0.3, 2.5, 36);
  ctx.fillStyle = 'rgba(222,192,135,0.38)';
  ctx.fillRect(x + w, y + h * 0.26, 2.5, 42);

  // Matte obsidian inner bezel
  drawRoundedRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 34);
  ctx.fillStyle = '#0B0D0C';
  ctx.fill();

  // Screen clip area
  const sx = x + 9;
  const sy = y + 9;
  const sw = w - 18;
  const sh = h - 18;

  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, sw, sh, 28);
  ctx.clip();

  // Base screen fill
  ctx.fillStyle = '#0B0F0E';
  ctx.fillRect(sx, sy, sw, sh);

  // Status bar + Dynamic Island
  const statusH = 26;
  ctx.fillStyle = '#0F1211';
  ctx.fillRect(sx, sy, sw, statusH);
  ctx.fillStyle = '#E8E6E0';
  ctx.font = `600 9.5px ${SANS_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('09:41', sx + 14, sy + 14);

  // Dynamic Island pill
  const islandW = 58;
  const islandH = 14;
  drawRoundedRectPath(ctx, sx + (sw - islandW) / 2, sy + 7, islandW, islandH, 7);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Battery icon right
  drawRoundedRectPath(ctx, sx + sw - 28, sy + 10, 15, 8, 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.stroke();
  ctx.fillStyle = '#DEC087';
  ctx.fillRect(sx + sw - 26, sy + 12, 10, 4);

  // Browser URL bar
  const urlH = 24;
  const urlY = sy + statusH;
  ctx.fillStyle = '#141716';
  ctx.fillRect(sx, urlY, sw, urlH);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(sx, urlY + urlH - 1, sw, 1);

  ctx.fillStyle = '#C8CBC7';
  ctx.font = `500 9.5px ${MONO_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`kalanikah.id/u/${slug}`, sx + 14, urlY + urlH / 2);
  ctx.fillStyle = '#DEC087';
  ctx.font = `600 8.5px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('LIVE', sx + sw - 12, urlY + urlH / 2);

  // Live invitation viewport with smooth automated camera glide
  const vpY = urlY + urlH;
  const vpH = sh - statusH - urlH;
  const scrollTravel = 148;
  const scrollY = computeShowcaseAutoScrollTop(localProgress, scrollTravel, false);

  ctx.save();
  ctx.beginPath();
  ctx.rect(sx, vpY, sw, vpH);
  ctx.clip();

  const isLightTheme = act.id === 'studio-atelier' || act.id === 'ranah-minang-diorama';
  const canvasBg =
    act.id === 'studio-atelier'
      ? '#F7F4ED'
      : act.id === 'pendopo-cinematic'
        ? '#091A15'
        : act.id === 'layar-kisah-cinema'
          ? '#151413'
          : act.id === 'ranah-minang-diorama'
            ? '#F8F1E7'
            : '#0E121B';

  const inkPrimary = isLightTheme ? '#181E1A' : '#F7F3EB';
  const inkMuted = isLightTheme ? '#5A615B' : '#BFCAC4';
  const accent = act.accentHex;

  ctx.fillStyle = canvasBg;
  ctx.fillRect(sx, vpY, sw, vpH);

  // Translate vertically for automated invitation camera glide
  ctx.translate(0, -scrollY);

  // Theme-specific cover ornaments inside phone
  const cx = sx + sw / 2;

  if (act.id === 'pendopo-cinematic') {
    // Hanging warm lantern glow circles
    const glowL = ctx.createRadialGradient(sx + 38, vpY + 34, 2, sx + 38, vpY + 34, 28);
    glowL.addColorStop(0, 'rgba(235, 200, 128, 0.55)');
    glowL.addColorStop(1, 'rgba(235, 200, 128, 0)');
    ctx.fillStyle = glowL;
    ctx.fillRect(sx, vpY, 80, 70);

    const glowR = ctx.createRadialGradient(sx + sw - 38, vpY + 34, 2, sx + sw - 38, vpY + 34, 28);
    glowR.addColorStop(0, 'rgba(235, 200, 128, 0.55)');
    glowR.addColorStop(1, 'rgba(235, 200, 128, 0)');
    ctx.fillStyle = glowR;
    ctx.fillRect(sx + sw - 80, vpY, 80, 70);

    // Subtle golden gunungan crest
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, vpY + 18);
    ctx.quadraticCurveTo(cx + 15, vpY + 36, cx + 11, vpY + 48);
    ctx.lineTo(cx - 11, vpY + 48);
    ctx.quadraticCurveTo(cx - 15, vpY + 36, cx, vpY + 18);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = `600 8.5px ${SANS_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PENDOPO CAHAYA · ROYAL 2.5D', cx, vpY + 66);
  } else if (act.id === 'layar-kisah-cinema') {
    ctx.fillStyle = '#B8B0A3';
    ctx.font = `500 8px ${MONO_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('ISSUE 01 · R & C', sx + 16, vpY + 18);
    ctx.textAlign = 'right';
    ctx.fillText('35MM · 24 FPS', sx + sw - 16, vpY + 18);
  } else if (act.id === 'ranah-minang-diorama') {
    // Maroon toile border frame
    ctx.strokeStyle = 'rgba(138, 36, 49, 0.35)';
    ctx.lineWidth = 1.2;
    drawRoundedRectPath(ctx, sx + 12, vpY + 12, sw - 24, vpH + 120, 18);
    ctx.stroke();
  }

  // Hero invitation header typography
  const topHeaderY = act.id === 'pendopo-cinematic' ? vpY + 86 : vpY + 40;
  ctx.fillStyle = inkMuted;
  ctx.font = `500 8.5px ${SANS_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('THE WEDDING OF', cx, topHeaderY);

  ctx.fillStyle = inkPrimary;
  ctx.font = `500 30px ${SERIF_FONT}`;
  ctx.fillText(`${act.coupleGroom} & ${act.coupleBride}`, cx, topHeaderY + 30);

  ctx.fillStyle = inkMuted;
  ctx.font = `400 10px ${SANS_FONT}`;
  ctx.fillText('Sabtu, 19 Desember 2026', cx, topHeaderY + 52);

  // Arched couple photo frame
  const photoW = sw - 38;
  const photoH = act.id === 'pendopo-cinematic' ? 210 : 225;
  const photoX = sx + 19;
  const photoY = topHeaderY + 70;

  ctx.save();
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, [photoW / 2, photoW / 2, 14, 14]);
  ctx.clip();
  drawCoverImage(ctx, coverImg, photoX, photoY, photoW, photoH, 0.22);

  // Cinema viewfinder brackets for Layar Kisah
  if (act.id === 'layar-kisah-cinema') {
    const grd = ctx.createLinearGradient(0, photoY + photoH - 70, 0, photoY + photoH);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = grd;
    ctx.fillRect(photoX, photoY + photoH - 70, photoW, 70);

    ctx.fillStyle = '#E5484D';
    ctx.beginPath();
    ctx.arc(photoX + 16, photoY + 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7F3EB';
    ctx.font = `600 8px ${MONO_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('SCENE 01', photoX + 24, photoY + 19);
  }
  ctx.restore();

  // Arched gold border accent
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, [photoW / 2, photoW / 2, 14, 14]);
  ctx.strokeStyle = isLightTheme ? 'rgba(138, 108, 62, 0.35)' : 'rgba(222, 192, 135, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Below-the-fold invitation schedule card (revealed smoothly during camera glide)
  const cardY = photoY + photoH + 18;
  drawRoundedRectPath(ctx, sx + 18, cardY, sw - 36, 98, 14);
  ctx.fillStyle = isLightTheme ? '#FFFFFF' : 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = isLightTheme ? 'rgba(16,24,20,0.08)' : 'rgba(222,192,135,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = `600 8.5px ${SANS_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('AKAD NIKAH & RESEPSI', cx, cardY + 22);

  ctx.fillStyle = inkPrimary;
  ctx.font = `600 13px ${SERIF_FONT}`;
  ctx.fillText('Plataran Menteng, Jakarta Pusat', cx, cardY + 46);

  ctx.fillStyle = inkMuted;
  ctx.font = `400 9.5px ${SANS_FONT}`;
  ctx.fillText('08.00 – 13.00 WIB · Khusus Bapak Irwan', cx, cardY + 66);

  // Subtle gold CTA pill inside invitation card
  drawRoundedRectPath(ctx, cx - 54, cardY + 75, 108, 16, 8);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#0C261F';
  ctx.font = `600 8px ${SANS_FONT}`;
  ctx.fillText('Konfirmasi RSVP', cx, cardY + 83);

  ctx.restore(); // end viewport clip

  // Bottom glass vignette + iOS Home Indicator
  const botGrad = ctx.createLinearGradient(0, sy + sh - 26, 0, sy + sh);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(sx, sy + sh - 26, sw, 26);

  drawRoundedRectPath(ctx, sx + (sw - 78) / 2, sy + sh - 9, 78, 3.5, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.fill();

  ctx.restore(); // end screen clip
  ctx.restore(); // end phone
}

function drawActCompanionVisuals(
  ctx: CanvasRenderingContext2D,
  act: ShowcaseActConfig,
  assets: LoadedShowcaseAssets,
  localProgress: number,
  stageX: number,
  stageY: number,
  stageW: number,
  stageH: number,
  isPortrait: boolean
): void {
  const floatWave = Math.sin(localProgress * Math.PI * 2) * 5;

  if (act.id === 'studio-atelier') {
    const phoneW = isPortrait ? 276 : 254;
    const phoneH = isPortrait ? 520 : 472;

    if (isPortrait) {
      // Compact Studio bar above phone in portrait 9:16
      const cardW = 580;
      const cardH = 122;
      const cardX = stageX + (stageW - cardW) / 2;
      const cardY = stageY + 6;
      drawStudioMiniPanel(ctx, assets.coverJapandi, localProgress, cardX, cardY, cardW, cardH, true);
      drawTitaniumPhone(
        ctx,
        act,
        assets,
        localProgress,
        stageX + (stageW - phoneW) / 2,
        cardY + cardH + 26,
        phoneW,
        phoneH
      );
      return;
    }

    const panelW = 290;
    const panelH = 382;
    const gap = 22;
    const totalW = panelW + gap + phoneW;
    const startX = stageX + (stageW - totalW) / 2;
    const panelY = stageY + (stageH - panelH) / 2;
    const phoneY = stageY + (stageH - phoneH) / 2;

    drawStudioMiniPanel(ctx, assets.coverJapandi, localProgress, startX, panelY, panelW, panelH, false);
    drawTitaniumPhone(ctx, act, assets, localProgress, startX + panelW + gap, phoneY, phoneW, phoneH);
    return;
  }

  if (act.id === 'pendopo-cinematic') {
    const phoneW = isPortrait ? 278 : 256;
    const phoneH = isPortrait ? 530 : 476;
    const cardW = isPortrait ? 156 : 162;
    const cardH = isPortrait ? 274 : 300;
    const phoneX = stageX + (stageW - phoneW) / 2;
    const phoneY = stageY + (stageH - phoneH) / 2;

    // Left Floral Garden card
    drawFloatingPhotoCard(
      ctx,
      assets.coverFloral,
      THEME_MANIFESTS['floral-garden-25d'].name,
      'Lihat contoh',
      phoneX - cardW - 14,
      phoneY + (phoneH - cardH) / 2 - floatWave,
      cardW,
      cardH,
      -0.07,
      'left'
    );

    // Right Exclusive 3D Royal card
    drawFloatingPhotoCard(
      ctx,
      assets.coverRoyal3d,
      THEME_MANIFESTS['exclusive-3d-royal'].name,
      'Lihat contoh',
      phoneX + phoneW + 14,
      phoneY + (phoneH - cardH) / 2 + floatWave,
      cardW,
      cardH,
      0.07,
      'right'
    );

    drawTitaniumPhone(ctx, act, assets, localProgress, phoneX, phoneY, phoneW, phoneH);
    return;
  }

  if (act.id === 'layar-kisah-cinema') {
    const phoneW = isPortrait ? 268 : 252;
    const phoneH = isPortrait ? 506 : 472;
    const waW = isPortrait ? 330 : 284;
    const waH = isPortrait ? 262 : 292;

    if (isPortrait) {
      const phoneX = stageX + (stageW - phoneW) / 2 - 58;
      const phoneY = stageY + 18;
      drawTitaniumPhone(ctx, act, assets, localProgress, phoneX, phoneY, phoneW, phoneH);
      drawWhatsappOgCard(
        ctx,
        act,
        assets.coverJapandi,
        stageX + stageW - waW - 22,
        phoneY + phoneH - waH + 20 - floatWave * 0.6,
        waW,
        waH
      );
      return;
    }

    const gap = 22;
    const startX = stageX + (stageW - (phoneW + gap + waW)) / 2;
    const phoneY = stageY + (stageH - phoneH) / 2;
    const waY = stageY + (stageH - waH) / 2 - floatWave * 0.7;

    drawTitaniumPhone(ctx, act, assets, localProgress, startX, phoneY, phoneW, phoneH);
    drawWhatsappOgCard(ctx, act, assets.coverJapandi, startX + phoneW + gap, waY, waW, waH);
    return;
  }

  if (act.id === 'ranah-minang-diorama') {
    const phoneW = isPortrait ? 276 : 256;
    const phoneH = isPortrait ? 526 : 476;
    const cardW = isPortrait ? 156 : 162;
    const cardH = isPortrait ? 270 : 296;
    const phoneX = stageX + (stageW - phoneW) / 2;
    const phoneY = stageY + (stageH - phoneH) / 2;

    // Left Rumah Gadang architectural card
    drawFloatingPhotoCard(
      ctx,
      assets.dioramaRumahGadang,
      'Adat Sunda Melati',
      'Ronce Melati & Siger',
      phoneX - cardW - 14,
      phoneY + (phoneH - cardH) / 2 - floatWave,
      cardW,
      cardH,
      -0.065,
      'left'
    );

    // Right Islami Syar'i calligraphy dome card
    drawIslamiDomeCard(
      ctx,
      phoneX + phoneW + 14,
      phoneY + (phoneH - cardH) / 2 + floatWave,
      cardW,
      cardH,
      0.065
    );

    drawTitaniumPhone(ctx, act, assets, localProgress, phoneX, phoneY, phoneW, phoneH);
    return;
  }

  // Act 05: wedding-day-ecosystem
  const phoneW = isPortrait ? 266 : 252;
  const phoneH = isPortrait ? 506 : 472;
  const cardW = isPortrait ? 310 : 284;

  if (isPortrait) {
    const phoneX = stageX + (stageW - phoneW) / 2 - 58;
    const phoneY = stageY + 14;
    drawTitaniumPhone(ctx, act, assets, localProgress, phoneX, phoneY, phoneW, phoneH);
    drawEcosystemCards(
      ctx,
      stageX + stageW - cardW - 22,
      phoneY + 230,
      cardW,
      floatWave * 0.6
    );
    return;
  }

  const gap = 22;
  const startX = stageX + (stageW - (phoneW + gap + cardW)) / 2;
  const phoneY = stageY + (stageH - phoneH) / 2;
  drawTitaniumPhone(ctx, act, assets, localProgress, startX, phoneY, phoneW, phoneH);
  drawEcosystemCards(ctx, startX + phoneW + gap, stageY + (stageH - 280) / 2, cardW, floatWave * 0.7);
}

function drawStudioMiniPanel(
  ctx: CanvasRenderingContext2D,
  thumb: DrawableAsset,
  localProgress: number,
  x: number,
  y: number,
  w: number,
  h: number,
  compactHorizontal: boolean
): void {
  const activeStep = Math.min(4, Math.floor(localProgress * 5));

  ctx.save();
  drawRoundedRectPath(ctx, x + 2, y + 10, w, h, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fill();

  drawRoundedRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(15, 36, 30, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Header
  ctx.fillStyle = '#F7F3EB';
  ctx.font = `600 14px ${SERIF_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('KalaNikah', x + 16, y + 22);
  ctx.fillStyle = '#9CB3AA';
  ctx.font = `400 11px ${SANS_FONT}`;
  ctx.fillText('· Studio', x + 82, y + 22);
  ctx.fillStyle = '#DEC087';
  ctx.font = `500 10px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('Tersimpan ✓', x + w - 16, y + 22);

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x + 16, y + 36, w - 32, 1);

  if (compactHorizontal) {
    // Horizontal layout for portrait 9:16 video
    const boxX = x + 16;
    const boxY = y + 48;
    ctx.save();
    drawRoundedRectPath(ctx, boxX, boxY, 54, 54, 10);
    ctx.clip();
    drawCoverImage(ctx, thumb, boxX, boxY, 54, 54, 0.25);
    ctx.restore();

    ctx.fillStyle = '#F7F3EB';
    ctx.font = `600 12px ${SANS_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('AI Palet Foto · 5 Warna Otomatis', boxX + 68, boxY + 12);

    const swStart = boxX + 68;
    STUDIO_AI_SWATCHES.forEach((hex, idx) => {
      const isHot = idx === activeStep;
      const sx = swStart + idx * 46;
      const sy = boxY + 26 + (isHot ? -2 : 0);
      drawRoundedRectPath(ctx, sx, sy, 38, 28, 7);
      ctx.fillStyle = hex;
      ctx.fill();
      ctx.strokeStyle = isHot ? '#DEC087' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = isHot ? 2 : 1;
      ctx.stroke();
    });

    // Right status indicator
    ctx.fillStyle = '#DEC087';
    ctx.font = `500 11px ${SANS_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`0${activeStep + 1}. ${STUDIO_EDITOR_BLOCKS[activeStep]}`, x + w - 16, boxY + 38);
    ctx.restore();
    return;
  }

  // AI Palette Card
  const aiX = x + 16;
  const aiY = y + 48;
  const aiW = w - 32;
  const aiH = 88;
  drawRoundedRectPath(ctx, aiX, aiY, aiW, aiH, 12);
  ctx.fillStyle = 'rgba(9, 24, 20, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.stroke();

  ctx.fillStyle = '#F7F3EB';
  ctx.font = `500 11px ${SANS_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('✦ AI Palet Foto', aiX + 12, aiY + 18);
  ctx.fillStyle = '#9CB3AA';
  ctx.font = `500 10px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('5 Warna', aiX + aiW - 12, aiY + 18);

  ctx.save();
  drawRoundedRectPath(ctx, aiX + 12, aiY + 32, 42, 42, 8);
  ctx.clip();
  drawCoverImage(ctx, thumb, aiX + 12, aiY + 32, 42, 42, 0.25);
  ctx.restore();

  const swGap = 6;
  const swAreaW = aiW - 76;
  const swW = (swAreaW - swGap * 4) / 5;
  STUDIO_AI_SWATCHES.forEach((hex, idx) => {
    const isHot = idx === activeStep;
    const sx = aiX + 64 + idx * (swW + swGap);
    const sy = aiY + 37 + (isHot ? -3 : 0);
    drawRoundedRectPath(ctx, sx, sy, swW, 32, 6);
    ctx.fillStyle = hex;
    ctx.fill();
    ctx.strokeStyle = isHot ? '#DEC087' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = isHot ? 2 : 1;
    ctx.stroke();
  });

  // Editor blocks list
  ctx.fillStyle = '#9CB3AA';
  ctx.font = `500 11px ${SANS_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Susunan Blok Undangan', aiX, aiY + aiH + 20);

  STUDIO_EDITOR_BLOCKS.forEach((label, idx) => {
    const rowY = aiY + aiH + 34 + idx * 38;
    const isHot = idx === activeStep;
    drawRoundedRectPath(ctx, aiX, rowY, aiW, 31, 9);
    ctx.fillStyle = isHot ? '#16382E' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = isHot ? 'rgba(222,192,135,0.5)' : 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = isHot ? '#F7F3EB' : '#B7C7C0';
    ctx.font = `500 11px ${SANS_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`0${idx + 1}. ${label}`, aiX + 12, rowY + 16);

    ctx.fillStyle = '#DEC087';
    ctx.font = `500 10px ${MONO_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(isHot ? 'Aktif' : 'Siap', aiX + aiW - 12, rowY + 16);
  });

  ctx.restore();
}

function drawFloatingPhotoCard(
  ctx: CanvasRenderingContext2D,
  img: DrawableAsset,
  title: string,
  subtitle: string,
  x: number,
  y: number,
  w: number,
  h: number,
  rotationRad: number,
  align: 'left' | 'right'
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rotationRad);

  drawRoundedRectPath(ctx, -w / 2 + 2, -h / 2 + 10, w, h, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fill();

  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.fillStyle = '#1B140E';
  ctx.fill();

  ctx.save();
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.clip();
  drawCoverImage(ctx, img, -w / 2, -h / 2, w, h, 0.25);

  const grad = ctx.createLinearGradient(0, 0, 0, h / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(-w / 2, 0, w, h / 2);

  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  const tx = align === 'left' ? -w / 2 + 14 : w / 2 - 14;
  ctx.fillStyle = '#F7F3EB';
  ctx.font = `500 16px ${SERIF_FONT}`;
  ctx.fillText(title, tx, h / 2 - 26);

  ctx.fillStyle = '#DEC087';
  ctx.font = `500 10px ${SANS_FONT}`;
  ctx.fillText(subtitle, tx, h / 2 - 11);
  ctx.restore();

  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.strokeStyle = 'rgba(222,192,135,0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

function drawIslamiDomeCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rotationRad: number
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rotationRad);

  drawRoundedRectPath(ctx, -w / 2 + 2, -h / 2 + 10, w, h, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fill();

  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#132E26');
  grad.addColorStop(0.55, '#0F2620');
  grad.addColorStop(1, '#0A1A15');
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(222,192,135,0.38)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Inner Islamic dome frame
  drawRoundedRectPath(ctx, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, [60, 60, 12, 12]);
  ctx.strokeStyle = 'rgba(222,192,135,0.35)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#DEC087';
  ctx.font = `500 15px ${SERIF_FONT}`;
  ctx.fillText('بِسْمِ اللَّهِ', 0, -40);

  ctx.fillStyle = '#F5EFE3';
  ctx.font = `italic 21px ${SERIF_FONT}`;
  ctx.fillText('Farhan &', 0, -6);
  ctx.fillText('Salsabila', 0, 20);

  ctx.fillStyle = 'rgba(214,224,218,0.82)';
  ctx.font = `400 10px ${SANS_FONT}`;
  ctx.fillText("Islami Syar'i", 0, 56);
  ctx.fillText('Santun tanpa foto', 0, 71);

  ctx.restore();
}

function drawWhatsappOgCard(
  ctx: CanvasRenderingContext2D,
  act: ShowcaseActConfig,
  thumb: DrawableAsset,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x + 2, y + 10, w, h, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();

  drawRoundedRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(23, 22, 20, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F5F2EB';
  ctx.font = `500 11px ${SANS_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Preview Tautan WhatsApp', x + 14, y + 20);
  ctx.fillStyle = '#BDB4A6';
  ctx.font = `500 10px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('OG 1200×630', x + w - 14, y + 20);

  // WhatsApp canvas box
  const boxX = x + 14;
  const boxY = y + 34;
  const boxW = w - 28;
  const boxH = h - 78;
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fillStyle = '#ECE5DD';
  ctx.fill();

  // Green sent bubble
  const bubX = boxX + 8;
  const bubY = boxY + 8;
  const bubW = boxW - 16;
  const bubH = boxH - 16;
  drawRoundedRectPath(ctx, bubX, bubY, bubW, bubH, 9);
  ctx.fillStyle = '#DCF8C6';
  ctx.fill();

  // Inner white OG link card
  const ogX = bubX + 6;
  const ogY = bubY + 6;
  const ogW = bubW - 12;
  const ogImgH = Math.round(ogW * 0.48);
  const ogH = ogImgH + 54;
  drawRoundedRectPath(ctx, ogX, ogY, ogW, ogH, 7);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.save();
  drawRoundedRectPath(ctx, ogX, ogY, ogW, ogImgH, [7, 7, 0, 0]);
  ctx.clip();
  drawCoverImage(ctx, thumb, ogX, ogY, ogW, ogImgH, 0.28);
  const ogGrad = ctx.createLinearGradient(0, ogY + ogImgH - 44, 0, ogY + ogImgH);
  ogGrad.addColorStop(0, 'rgba(0,0,0,0)');
  ogGrad.addColorStop(1, 'rgba(0,0,0,0.75)');
  ctx.fillStyle = ogGrad;
  ctx.fillRect(ogX, ogY + ogImgH - 44, ogW, 44);
  ctx.fillStyle = '#F8F5EE';
  ctx.font = `500 16px ${SERIF_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${act.coupleGroom} & ${act.coupleBride}`, ogX + 10, ogY + ogImgH - 14);
  ctx.restore();

  ctx.fillStyle = '#171717';
  ctx.font = `600 10.5px ${SANS_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Undangan Pernikahan ${act.coupleGroom} & ${act.coupleBride}`, ogX + 9, ogY + ogImgH + 15);

  ctx.fillStyle = '#525252';
  ctx.font = `400 9.5px ${SANS_FONT}`;
  ctx.fillText('Khusus untuk Yth. Bapak Irwan & Keluarga', ogX + 9, ogY + ogImgH + 31);

  ctx.fillStyle = '#A3A3A3';
  ctx.font = `400 8.5px ${MONO_FONT}`;
  ctx.fillText('kalanikah.id', ogX + 9, ogY + ogImgH + 44);

  // Green link text
  ctx.fillStyle = '#065F46';
  ctx.font = `500 9.5px ${MONO_FONT}`;
  ctx.fillText('kalanikah.id/u/raka-clara?to=Bapak+Irwan', ogX + 2, bubY + bubH - 10);

  // Caption footer
  ctx.fillStyle = '#B8B0A3';
  ctx.font = `400 10px ${SANS_FONT}`;
  ctx.fillText('Terverifikasi aman bukan file .APK — nama tamu otomatis.', x + 14, y + h - 18);

  ctx.restore();
}

function drawEcosystemCards(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  floatY: number
): void {
  ctx.save();

  // Card 1: E-Ticket QR Check-in
  const c1H = 124;
  drawRoundedRectPath(ctx, x + 2, y + 9, w, c1H, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();

  drawRoundedRectPath(ctx, x, y, w, c1H, 16);
  ctx.fillStyle = 'rgba(20, 25, 35, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(223,192,133,0.34)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#DFC085';
  ctx.font = `600 11px ${SANS_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('E-Ticket QR Check-in', x + 16, y + 22);
  ctx.fillStyle = '#9AA6B8';
  ctx.font = `500 10px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('Meja VIP 01', x + w - 16, y + 22);

  // Vector QR code box
  const qrX = x + 16;
  const qrY = y + 40;
  const qrS = 66;
  drawRoundedRectPath(ctx, qrX, qrY, qrS, qrS, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.fillStyle = '#11151C';
  // 3 QR finder squares
  const drawFinder = (fx: number, fy: number) => {
    ctx.strokeStyle = '#11151C';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(fx, fy, 16, 16);
    ctx.fillRect(fx + 5, fy + 5, 6, 6);
  };
  drawFinder(qrX + 8, qrY + 8);
  drawFinder(qrX + qrS - 24, qrY + 8);
  drawFinder(qrX + 8, qrY + qrS - 24);
  // Crisp QR data modules
  const dots: [number, number][] = [
    [29, 10], [35, 10], [29, 18], [35, 24], [28, 30], [36, 30],
    [44, 30], [52, 30], [28, 38], [42, 38], [50, 38], [32, 46],
    [40, 46], [50, 46], [28, 52], [38, 52], [48, 52],
  ];
  for (const [dx, dy] of dots) {
    ctx.fillRect(qrX + dx, qrY + dy, 5, 5);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F7F3EB';
  ctx.font = `600 13.5px ${SANS_FONT}`;
  ctx.fillText('Bapak Irwan & Ibu', qrX + qrS + 14, qrY + 16);
  ctx.fillStyle = '#DFC085';
  ctx.font = `500 11px ${MONO_FONT}`;
  ctx.fillText('KN-REZA-VIP01', qrX + qrS + 14, qrY + 36);
  ctx.fillStyle = '#9AA6B8';
  ctx.font = `400 10px ${SANS_FONT}`;
  ctx.fillText('Tamu VIP · 2 Kursi Dipesan', qrX + qrS + 14, qrY + 54);

  // Card 2: Layar Sambutan VIP
  const c2Y = y + c1H + 14 - floatY;
  const c2H = 136;
  drawRoundedRectPath(ctx, x + 2, c2Y + 9, w, c2H, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fill();

  const c2Grad = ctx.createLinearGradient(x, c2Y, x + w, c2Y + c2H);
  c2Grad.addColorStop(0, '#1C2330');
  c2Grad.addColorStop(1, '#11151E');
  drawRoundedRectPath(ctx, x, c2Y, w, c2H, 16);
  ctx.fillStyle = c2Grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.stroke();

  ctx.fillStyle = '#DFC085';
  ctx.font = `600 9.5px ${SANS_FONT}`;
  ctx.fillText('LAYAR SAMBUTAN RESEPSI', x + 16, c2Y + 24);

  ctx.fillStyle = '#F7F3EB';
  ctx.font = `500 20px ${SERIF_FONT}`;
  ctx.fillText('Selamat Datang,', x + 16, c2Y + 52);
  ctx.fillText('Bapak Irwan & Ibu', x + 16, c2Y + 76);

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x + 16, c2Y + 96, w - 32, 1);

  ctx.fillStyle = '#BAC4D4';
  ctx.font = `500 11px ${SANS_FONT}`;
  ctx.fillText('248 Hadir  ·  42 Ucapan Doa', x + 16, c2Y + 115);

  ctx.restore();
}

function drawShowcaseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  orientation: 'landscape' | 'portrait',
  frameIndex: number,
  totalFrames: number,
  assets: LoadedShowcaseAssets
): { actIndex: number; actLabel: string } {
  const frameInfo = resolveVideoFrameAct(frameIndex, totalFrames, SHOWCASE_ACTS.length);
  const act = SHOWCASE_ACTS[frameInfo.actIndex] ?? SHOWCASE_ACTS[0];
  const isPortrait = orientation === 'portrait';

  // Use normalized design canvas coordinates so 720p & 1080p stay mathematically identical
  const designW = isPortrait ? 720 : 1280;
  const designH = isPortrait ? 1280 : 720;
  const scaleX = width / designW;
  const scaleY = height / designH;

  ctx.save();
  ctx.scale(scaleX, scaleY);

  // 1. Dynamic Per-Act Luxury Background Gradient
  const [c0, c1, c2] = ACT_BG_COLORS[act.id];
  const bgGrad = ctx.createLinearGradient(0, 0, designW, designH);
  bgGrad.addColorStop(0, c0);
  bgGrad.addColorStop(0.55, c1);
  bgGrad.addColorStop(1, c2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, designW, designH);

  // Ambient spotlight glow
  const glowX = isPortrait ? designW * 0.5 : designW * 0.62;
  const glowY = isPortrait ? designH * 0.52 : designH * 0.44;
  const glowR = isPortrait ? 440 : 480;
  const glow = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, glowR);
  glow.addColorStop(0, ACT_GLOW_RGBA[act.id]);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, designW, designH);

  // 2. Top Stage Header Bar
  const padX = isPortrait ? 44 : 56;
  const topY = isPortrait ? 44 : 36;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#DEC087';
  ctx.font = `600 13px ${MONO_FONT}`;
  ctx.fillText(`${act.chapter} / 0${SHOWCASE_ACTS.length}`, padX, topY);

  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillText('·', padX + 66, topY);

  ctx.fillStyle = '#F7F3EB';
  ctx.font = `500 13.5px ${SANS_FONT}`;
  ctx.fillText(`Showcase KalaNikah — ${act.shortLabel}`, padX + 82, topY);

  // Brand watermark right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#DEC087';
  ctx.font = `500 14px ${SERIF_FONT}`;
  ctx.fillText('kalanikah.id', designW - padX, topY);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(padX, topY + 22, designW - padX * 2, 1);

  // 3. Choreographed Scene Content (with smooth entrance fade & slide)
  ctx.save();
  ctx.globalAlpha = frameInfo.sceneOpacity;
  ctx.translate(0, frameInfo.enterOffsetY);

  if (isPortrait) {
    // Portrait 9:16 Reels Layout: Narrative top -> Live Visual Stage middle
    const textMaxW = designW - padX * 2;
    let cursorY = topY + 56;

    ctx.textAlign = 'left';
    ctx.fillStyle = act.accentHex;
    ctx.font = `600 13px ${SANS_FONT}`;
    ctx.fillText(act.eyebrow.toUpperCase(), padX, cursorY);
    cursorY += 42;

    ctx.fillStyle = '#F7F3EB';
    ctx.font = `500 44px ${SERIF_FONT}`;
    const titleLines = wrapLines(ctx, `${act.title} ${act.emphasis}`, textMaxW, 3);
    titleLines.forEach((line, i) => {
      const isLast = i === titleLines.length - 1;
      if (isLast && line.includes(act.emphasis)) {
        const prefix = line.replace(act.emphasis, '').trim();
        let lx = padX;
        if (prefix) {
          ctx.fillStyle = '#F7F3EB';
          ctx.font = `500 44px ${SERIF_FONT}`;
          ctx.fillText(`${prefix} `, lx, cursorY);
          lx += ctx.measureText(`${prefix} `).width;
        }
        ctx.fillStyle = act.accentHex;
        ctx.font = `italic 44px ${SERIF_FONT}`;
        ctx.fillText(act.emphasis, lx, cursorY);
      } else {
        ctx.fillStyle = '#F7F3EB';
        ctx.font = `500 44px ${SERIF_FONT}`;
        ctx.fillText(line, padX, cursorY);
      }
      cursorY += 48;
    });

    cursorY += 6;
    ctx.fillStyle = '#CBD5D0';
    ctx.font = `400 15px ${SANS_FONT}`;
    const descLines = wrapLines(ctx, act.description, textMaxW, 3);
    descLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY);
      cursorY += 23;
    });

    // Metadata highlight row
    cursorY += 12;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(padX, cursorY, textMaxW, 1);
    cursorY += 22;
    ctx.fillStyle = '#E4DFD4';
    ctx.font = `500 13px ${SANS_FONT}`;
    ctx.fillText(act.metaHighlights.join('   ·   '), padX, cursorY);
    cursorY += 20;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(padX, cursorY, textMaxW, 1);

    // Visual Stage Area
    const stageTop = cursorY + 28;
    const stageBottom = designH - 120;
    drawActCompanionVisuals(
      ctx,
      act,
      assets,
      frameInfo.localProgress,
      padX,
      stageTop,
      designW - padX * 2,
      stageBottom - stageTop,
      true
    );
  } else {
    // Landscape 16:9 Cinema Split: Left Narrative (460px) + Right Stage (690px)
    const leftW = 452;
    let cursorY = 166;

    ctx.textAlign = 'left';
    ctx.fillStyle = act.accentHex;
    ctx.font = `600 12.5px ${SANS_FONT}`;
    ctx.fillText(act.eyebrow.toUpperCase(), padX, cursorY);
    cursorY += 44;

    ctx.font = `500 44px ${SERIF_FONT}`;
    const titleLines = wrapLines(ctx, `${act.title} ${act.emphasis}`, leftW, 3);
    titleLines.forEach((line, i) => {
      const isLast = i === titleLines.length - 1;
      if (isLast && line.includes(act.emphasis)) {
        const prefix = line.replace(act.emphasis, '').trim();
        let lx = padX;
        if (prefix) {
          ctx.fillStyle = '#F7F3EB';
          ctx.font = `500 44px ${SERIF_FONT}`;
          ctx.fillText(`${prefix} `, lx, cursorY);
          lx += ctx.measureText(`${prefix} `).width;
        }
        ctx.fillStyle = act.accentHex;
        ctx.font = `italic 44px ${SERIF_FONT}`;
        ctx.fillText(act.emphasis, lx, cursorY);
      } else {
        ctx.fillStyle = '#F7F3EB';
        ctx.font = `500 44px ${SERIF_FONT}`;
        ctx.fillText(line, padX, cursorY);
      }
      cursorY += 48;
    });

    cursorY += 12;
    ctx.fillStyle = '#CBD5D0';
    ctx.font = `400 15px ${SANS_FONT}`;
    const descLines = wrapLines(ctx, act.description, leftW, 4);
    descLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY);
      cursorY += 24;
    });

    cursorY += 14;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(padX, cursorY, leftW, 1);
    cursorY += 22;
    ctx.fillStyle = '#E4DFD4';
    ctx.font = `500 12.5px ${SANS_FONT}`;
    ctx.fillText(act.metaHighlights.join('  ·  '), padX, cursorY);
    cursorY += 20;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(padX, cursorY, leftW, 1);

    // Subtle branded CTA showcase tag
    cursorY += 22;
    drawRoundedRectPath(ctx, padX, cursorY, 224, 42, 11);
    ctx.fillStyle = '#DEC087';
    ctx.fill();
    ctx.fillStyle = '#0C261F';
    ctx.font = `600 12.5px ${SANS_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `Tema ${THEME_MANIFESTS[act.featuredThemeId].shortName}  →`,
      padX + 112,
      cursorY + 21
    );

    // Right Choreographed Stage
    const stageX = padX + leftW + 30;
    const stageW = designW - stageX - padX;
    drawActCompanionVisuals(
      ctx,
      act,
      assets,
      frameInfo.localProgress,
      stageX,
      78,
      stageW,
      designH - 178,
      false
    );
  }

  ctx.restore(); // end scene transition alpha/slide

  // 4. Bottom 5-Act Chapter Timeline
  const tabY = designH - (isPortrait ? 86 : 74);
  const tabH = 44;
  const tabGap = 10;
  const totalTabW = designW - padX * 2;
  const tabW = (totalTabW - tabGap * (SHOWCASE_ACTS.length - 1)) / SHOWCASE_ACTS.length;

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(padX, tabY - 14, totalTabW, 1);

  SHOWCASE_ACTS.forEach((chapterAct, idx) => {
    const tx = padX + idx * (tabW + tabGap);
    const isActive = idx === frameInfo.actIndex;
    const isDone = idx < frameInfo.actIndex;
    const fillRatio = isActive ? frameInfo.localProgress : isDone ? 1 : 0;

    drawRoundedRectPath(ctx, tx, tabY, tabW, tabH, 10);
    ctx.fillStyle = isActive ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.03)';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isActive ? '#DEC087' : 'rgba(255,255,255,0.42)';
    ctx.font = `600 10px ${MONO_FONT}`;
    ctx.fillText(chapterAct.chapter, tx + 10, tabY + 16);

    ctx.fillStyle = isActive ? '#F7F3EB' : '#9FB1AA';
    ctx.font = `500 ${isPortrait ? 9.5 : 11}px ${SANS_FONT}`;
    const label = isPortrait ? chapterAct.shortLabel.split(' ')[0] : chapterAct.shortLabel;
    ctx.fillText(label, tx + 28, tabY + 16);

    // Hairline progress track
    const barX = tx + 10;
    const barY = tabY + tabH - 11;
    const barW = tabW - 20;
    drawRoundedRectPath(ctx, barX, barY, barW, 2.5, 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();

    if (fillRatio > 0) {
      drawRoundedRectPath(ctx, barX, barY, Math.max(3, barW * fillRatio), 2.5, 1.5);
      ctx.fillStyle = '#DEC087';
      ctx.fill();
    }
  });

  ctx.restore();
  return { actIndex: frameInfo.actIndex, actLabel: act.shortLabel };
}

function mirrorToPreviewCanvas(
  source: HTMLCanvasElement,
  preview?: HTMLCanvasElement | null
): void {
  if (!preview) return;
  const pCtx = preview.getContext('2d');
  if (!pCtx) return;
  if (preview.width !== source.width || preview.height !== source.height) {
    preview.width = source.width;
    preview.height = source.height;
  }
  pCtx.drawImage(source, 0, 0);
}

async function exportWithMediaRecorderFallback(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  presetId: ShowcaseVideoPresetId,
  durationId: ShowcaseVideoDurationId,
  assets: LoadedShowcaseAssets,
  options: ExportShowcaseVideoOptions
): Promise<ShowcaseExportResult> {
  const preset = SHOWCASE_VIDEO_PRESETS[presetId];
  const duration = SHOWCASE_VIDEO_DURATIONS[durationId];
  const totalFrames = preset.fps * duration.totalSeconds;

  const mp4Mime = ['video/mp4;codecs=avc1.42E01E', 'video/mp4'].find(
    (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
  );
  const webmMime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(
    (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
  );
  const chosenMime = mp4Mime || webmMime;
  if (!chosenMime) {
    throw new Error('Browser ini belum mendukung perekaman video secara langsung.');
  }

  const stream = canvas.captureStream(preset.fps);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: preset.bitrate,
  });

  const stopped = new Promise<void>((resolve, reject) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => reject(new Error('Gagal merekam frame video di browser.'));
    recorder.onstop = () => resolve();
  });

  recorder.start(250);
  const frameIntervalMs = 1000 / preset.fps;
  const startTime = performance.now();

  for (let i = 0; i < totalFrames; i++) {
    if (options.signal?.aborted) {
      recorder.stop();
      throw new DOMException('Ekspor video dibatalkan.', 'AbortError');
    }

    const meta = drawShowcaseFrame(
      ctx,
      preset.width,
      preset.height,
      preset.orientation,
      i,
      totalFrames,
      assets
    );
    mirrorToPreviewCanvas(canvas, options.previewCanvas);

    options.onProgress?.({
      stage: 'rendering',
      percent: Math.round(((i + 1) / totalFrames) * 95),
      currentFrame: i + 1,
      totalFrames,
      actIndex: meta.actIndex,
      actLabel: meta.actLabel,
    });

    const targetTime = startTime + (i + 1) * frameIntervalMs;
    const waitMs = Math.max(0, targetTime - performance.now());
    await new Promise((r) => setTimeout(r, waitMs));
  }

  options.onProgress?.({
    stage: 'finalizing',
    percent: 98,
    currentFrame: totalFrames,
    totalFrames,
    actIndex: SHOWCASE_ACTS.length - 1,
    actLabel: SHOWCASE_ACTS[SHOWCASE_ACTS.length - 1].shortLabel,
  });

  recorder.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());

  const ext: 'mp4' | 'webm' = chosenMime.includes('mp4') ? 'mp4' : 'webm';
  const blob = new Blob(chunks, { type: ext === 'mp4' ? 'video/mp4' : 'video/webm' });

  return {
    blob,
    filename: buildShowcaseExportFilename(presetId, durationId, ext),
    mimeType: blob.type,
    extension: ext,
    codecLabel: ext === 'mp4' ? 'MP4 (MediaRecorder)' : 'WebM Fallback',
    width: preset.width,
    height: preset.height,
    durationSec: duration.totalSeconds,
    sizeBytes: blob.size,
  };
}

/**
 * Exports the 5-Act KalaNikah Showcase Animation directly to a genuine `.mp4` video file
 * using deterministic offscreen canvas rendering + WebCodecs VideoEncoder + mp4-muxer,
 * with graceful MediaRecorder fallback on older browsers.
 */
export async function exportShowcaseToMp4(
  options: ExportShowcaseVideoOptions
): Promise<ShowcaseExportResult> {
  const preset = SHOWCASE_VIDEO_PRESETS[options.presetId];
  const duration = SHOWCASE_VIDEO_DURATIONS[options.durationId];
  const totalFrames = preset.fps * duration.totalSeconds;

  options.onProgress?.({
    stage: 'preparing',
    percent: 2,
    currentFrame: 0,
    totalFrames,
    actIndex: 0,
    actLabel: SHOWCASE_ACTS[0].shortLabel,
  });

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font readiness fails
    }
  }

  const assets = await preloadShowcaseAssets();

  if (options.signal?.aborted) {
    throw new DOMException('Ekspor video dibatalkan.', 'AbortError');
  }

  const canvas = document.createElement('canvas');
  canvas.width = preset.width;
  canvas.height = preset.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Kanvas 2D tidak tersedia pada perangkat ini.');
  }

  // Try deterministic WebCodecs + mp4-muxer first (fastest & guaranteed real ISO BMFF .mp4)
  const hasWebCodecs =
    typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

  let selectedCodec = null;
  if (hasWebCodecs) {
    selectedCodec = await selectSupportedVideoCodec(async (candidate) => {
      const support = await VideoEncoder.isConfigSupported({
        codec: candidate.encoderCodec,
        width: preset.width,
        height: preset.height,
        bitrate: preset.bitrate,
        framerate: preset.fps,
        latencyMode: 'realtime',
      });
      return Boolean(support.supported);
    });
  }

  if (!selectedCodec) {
    return exportWithMediaRecorderFallback(
      canvas,
      ctx,
      options.presetId,
      options.durationId,
      assets,
      options
    );
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: selectedCodec.muxerCodec,
      width: preset.width,
      height: preset.height,
      frameRate: preset.fps,
    },
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        muxer.addVideoChunk(chunk, meta);
      } catch (err) {
        encoderError = err instanceof Error ? err : new Error(String(err));
      }
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  const encoderConfig: VideoEncoderConfig = {
    codec: selectedCodec.encoderCodec,
    width: preset.width,
    height: preset.height,
    bitrate: preset.bitrate,
    framerate: preset.fps,
    latencyMode: 'realtime',
    ...(selectedCodec.avcFormat ? { avc: { format: selectedCodec.avcFormat } } : {}),
  };

  encoder.configure(encoderConfig);

  const frameDurationUs = Math.round(1_000_000 / preset.fps);

  try {
    for (let i = 0; i < totalFrames; i++) {
      if (options.signal?.aborted) {
        throw new DOMException('Ekspor video dibatalkan.', 'AbortError');
      }
      if (encoderError) {
        throw encoderError;
      }

      const meta = drawShowcaseFrame(
        ctx,
        preset.width,
        preset.height,
        preset.orientation,
        i,
        totalFrames,
        assets
      );

      // Update visible live preview every 12 frames to keep canvas readback overhead minimal
      if (i % 12 === 0 || i === totalFrames - 1) {
        mirrorToPreviewCanvas(canvas, options.previewCanvas);
      }

      const videoFrame = new VideoFrame(canvas, {
        timestamp: i * frameDurationUs,
        duration: frameDurationUs,
      });

      const isKeyFrame = i === 0 || i % (preset.fps * 2) === 0;
      encoder.encode(videoFrame, { keyFrame: isKeyFrame });
      videoFrame.close();

      // Backpressure guard above H.264 High Profile lookahead window (~16-24 frames)
      while (encoder.encodeQueueSize > 36 && !options.signal?.aborted && !encoderError) {
        await new Promise((r) => setTimeout(r, 8));
      }

      if (i % 12 === 0 || i === totalFrames - 1) {
        options.onProgress?.({
          stage: 'rendering',
          percent: Math.min(94, Math.round(((i + 1) / totalFrames) * 94)),
          currentFrame: i + 1,
          totalFrames,
          actIndex: meta.actIndex,
          actLabel: meta.actLabel,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    options.onProgress?.({
      stage: 'finalizing',
      percent: 97,
      currentFrame: totalFrames,
      totalFrames,
      actIndex: SHOWCASE_ACTS.length - 1,
      actLabel: SHOWCASE_ACTS[SHOWCASE_ACTS.length - 1].shortLabel,
    });

    await encoder.flush();
    if (encoderError) {
      throw encoderError;
    }

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });

    return {
      blob,
      filename: buildShowcaseExportFilename(options.presetId, options.durationId, 'mp4'),
      mimeType: 'video/mp4',
      extension: 'mp4',
      codecLabel: selectedCodec.label,
      width: preset.width,
      height: preset.height,
      durationSec: duration.totalSeconds,
      sizeBytes: blob.size,
    };
  } finally {
    try {
      if (encoder.state !== 'closed') {
        encoder.close();
      }
    } catch {
      // Ignore cleanup errors on already-closed encoder
    }
  }
}

/**
 * Triggers a clean browser file download for the exported MP4 video blob.
 */
export function triggerVideoDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}
