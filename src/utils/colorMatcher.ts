import type { CustomColorPalette, ThemeId } from '../types/invitation';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ThemeMatchRecommendation {
  themeId: ThemeId;
  reason: string;
  score: number;
}

export interface ThemeMatchResult {
  detectedVibe: string;
  summary: string;
  recommendations: [ThemeMatchRecommendation, ThemeMatchRecommendation];
  customPalette: CustomColorPalette;
  source: 'gemini' | 'local';
}

export interface SavingsCalculation {
  guestCount: number;
  printUnitCost: number;
  printTotalCost: number;
  kalanikahCost: number;
  savingsAmount: number;
  savingsPercent: number;
  paperSheetsSaved: number;
}

export function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsl({ r, g, b }: RgbColor): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s, l };
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(1, s));
  const ln = Math.max(0, Math.min(1, l));

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function relativeLuminance(rgb: RgbColor): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0).
 */
export function computeContrastRatio(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return 1;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Ensures any accent color achieves >= 4.5:1 contrast with either crisp white or deep ink.
 */
function ensureAccessibleAccent(hex: string, preferDarkCanvas: boolean): {
  accent: string;
  accentContrast: string;
} {
  const rgb = hexToRgb(hex) || { r: 30, g: 94, b: 74 };
  const hsl = rgbToHsl(rgb);

  if (preferDarkCanvas) {
    // Rich warm metallic/pastel accent on dark background with dark button ink
    let l = Math.max(0.64, Math.min(0.76, hsl.l < 0.5 ? 0.7 : hsl.l));
    const s = Math.max(0.28, Math.min(0.62, hsl.s || 0.42));
    let candidate = rgbToHex(hslToRgb(hsl.h, s, l));
    const darkInk = '#1A1714';
    while (computeContrastRatio(candidate, darkInk) < 5.5 && l < 0.88) {
      l += 0.04;
      candidate = rgbToHex(hslToRgb(hsl.h, s, l));
    }
    return { accent: candidate, accentContrast: darkInk };
  }

  // Deep refined accent on light background with crisp white button ink
  let l = Math.min(0.36, Math.max(0.22, hsl.l > 0.4 ? 0.31 : hsl.l));
  const s = Math.max(0.24, Math.min(0.62, hsl.s || 0.35));
  let candidate = rgbToHex(hslToRgb(hsl.h, s, l));
  const lightInk = '#FAF8F5';
  while (computeContrastRatio(candidate, lightInk) < 5.2 && l > 0.14) {
    l -= 0.03;
    candidate = rgbToHex(hslToRgb(hsl.h, s, l));
  }
  return { accent: candidate, accentContrast: lightInk };
}

/**
 * Builds a complete WCAG AA (>= 4.5:1) color token palette from extracted photo swatches.
 */
export function buildWcagPaletteFromSwatches(
  swatches: string[],
  paletteName = 'Palet Harmoni Foto Anda',
  preferDark = false
): CustomColorPalette {
  const validHexes = swatches
    .map((s) => s.trim().toUpperCase())
    .filter((s) => hexToRgb(s) !== null);
  const safeSwatches =
    validHexes.length > 0
      ? validHexes.slice(0, 5)
      : ['#F4EFE6', '#3A5E4E', '#B48A4E', '#2A2622', '#D8CEC0'];

  // Pick the most chromatic swatch as primary accent seed
  const sortedByChroma = [...safeSwatches].sort((a, b) => {
    const ha = rgbToHsl(hexToRgb(a)!);
    const hb = rgbToHsl(hexToRgb(b)!);
    const scoreA = ha.s * (1 - Math.abs(ha.l - 0.45));
    const scoreB = hb.s * (1 - Math.abs(hb.l - 0.45));
    return scoreB - scoreA;
  });

  const seedHex = sortedByChroma[0];
  const seedHsl = rgbToHsl(hexToRgb(seedHex)!);

  const { accent, accentContrast } = ensureAccessibleAccent(seedHex, preferDark);

  if (preferDark) {
    const canvas = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.22, seedHsl.s * 0.45), 0.13));
    const surface = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.2, seedHsl.s * 0.4), 0.18));
    const ink = '#F5F0E6';
    const inkMuted = '#C9C0B3';
    const border = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.28, seedHsl.s * 0.5), 0.32));
    return {
      name: paletteName,
      canvas,
      surface,
      ink,
      inkMuted,
      accent,
      accentContrast,
      border,
      extractedSwatches: safeSwatches,
    };
  }

  // Light editorial canvas tinted gently (< 4% saturation feel) with photo hue
  const canvas = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.18, seedHsl.s * 0.35), 0.965));
  const surface = '#FFFFFF';
  const ink = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.18, seedHsl.s * 0.3), 0.16));
  const inkMuted = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.14, seedHsl.s * 0.25), 0.38));
  const border = rgbToHex(hslToRgb(seedHsl.h, Math.min(0.2, seedHsl.s * 0.35), 0.85));

  return {
    name: paletteName,
    canvas,
    surface,
    ink,
    inkMuted,
    accent,
    accentContrast,
    border,
    extractedSwatches: safeSwatches,
  };
}

/**
 * Pure local color-harmony fallback matcher (zero API cost).
 * Maps extracted photo hex swatches into Top 2 Indonesian themes + WCAG palette.
 */
export function matchThemeLocallyFromColors(swatches: string[]): ThemeMatchResult {
  const parsed = swatches
    .map((hex) => ({ hex, rgb: hexToRgb(hex) }))
    .filter((item): item is { hex: string; rgb: RgbColor } => item.rgb !== null)
    .map((item) => ({ ...item, hsl: rgbToHsl(item.rgb) }));

  if (parsed.length === 0) {
    return {
      detectedVibe: 'Minimalis Studio Editorial',
      summary: 'Nuansa foto terlihat bersih dan hangat, sangat selaras dengan tipografi editorial yang lapang.',
      recommendations: [
        {
          themeId: 'minimalis-japandi',
          reason: 'Kanvas gading bersih menonjolkan tone warna busana dan pencahayaan alami.',
          score: 94,
        },
        {
          themeId: 'exclusive-3d-royal',
          reason: 'Memberikan sentuhan mewah ballroom untuk foto berformat potret formal.',
          score: 86,
        },
      ],
      customPalette: buildWcagPaletteFromSwatches(swatches, 'Gading Editorial Foto', false),
      source: 'local',
    };
  }

  const avgL = parsed.reduce((acc, c) => acc + c.hsl.l, 0) / parsed.length;
  const avgS = parsed.reduce((acc, c) => acc + c.hsl.s, 0) / parsed.length;

  const hasGreen = parsed.some((c) => c.hsl.h >= 75 && c.hsl.h <= 175 && c.hsl.s > 0.16);
  const hasWarmBrownGold = parsed.some(
    (c) => c.hsl.h >= 20 && c.hsl.h <= 55 && c.hsl.s > 0.22 && c.hsl.l < 0.65
  );
  const hasDeepRedMaroon = parsed.some(
    (c) => (c.hsl.h <= 18 || c.hsl.h >= 335) && c.hsl.s > 0.28 && c.hsl.l < 0.52
  );
  const isVeryDarkFormal = avgL < 0.34;

  if (hasDeepRedMaroon) {
    return {
      detectedVibe: 'Adat Minang & Busana Songket Mewah',
      summary: 'Dominasi merah marun dan aksen hangat berpadu serasi dengan ornamen tenun songket dan emas.',
      recommendations: [
        {
          themeId: 'adat-minang-emas',
          reason: 'Motif songket dan bingkai gonjong mengangkat wibawa warna marun & emas dari foto Anda.',
          score: 96,
        },
        {
          themeId: 'exclusive-3d-royal',
          reason: 'Alternatif elegan bergaya ballroom 3D dengan aksen logam keemasan.',
          score: 88,
        },
      ],
      customPalette: buildWcagPaletteFromSwatches(swatches, 'Harmoni Songket Foto', true),
      source: 'local',
    };
  }

  if (hasWarmBrownGold && avgL < 0.54) {
    return {
      detectedVibe: 'Kebaya Jawa & Nuansa Pendopo Hangat',
      summary: 'Tone cokelat sogan, kayu jati, dan kilau keemasan memancarkan kesan adat Jawa yang khidmat.',
      recommendations: [
        {
          themeId: 'keraton-jawa-25d',
          reason: 'Bingkai gunungan dan batik parang menyatu alami dengan nuansa sogan dan emas foto.',
          score: 96,
        },
        {
          themeId: 'exclusive-3d-royal',
          reason: 'Cocok bila menginginkan efek gerbang 3D royal dengan sentuhan champagne.',
          score: 89,
        },
      ],
      customPalette: buildWcagPaletteFromSwatches(swatches, 'Sogan Hangat Foto', true),
      source: 'local',
    };
  }

  if (hasGreen && avgS > 0.2) {
    return {
      detectedVibe: 'Outdoor Garden & Botani Tropis',
      summary: 'Rona dedaunan hijau alami dan cahaya lembut terasa segar untuk resepsi kebun maupun akad Islami.',
      recommendations: [
        {
          themeId: 'floral-garden-25d',
          reason: 'Kelopak bunga melayang dan bingkai botani melengkapi latar taman hijau foto Anda.',
          score: 95,
        },
        {
          themeId: 'islami-syari',
          reason: 'Nuansa zamrud dan pasir hangat cocok bila ingin tampil lebih syar’i dan teduh.',
          score: 87,
        },
      ],
      customPalette: buildWcagPaletteFromSwatches(swatches, 'Harmoni Taman Foto', false),
      source: 'local',
    };
  }

  if (isVeryDarkFormal) {
    return {
      detectedVibe: 'Ballroom Formal & Malam Elegan',
      summary: 'Pencahayaan kontras gelap dan siluet formal sangat memukau pada kanvas malam beraksen emas.',
      recommendations: [
        {
          themeId: 'exclusive-3d-royal',
          reason: 'Efek kedalaman 3D ballroom dan kilau emas menonjolkan nuansa malam yang megah.',
          score: 95,
        },
        {
          themeId: 'keraton-jawa-25d',
          reason: 'Pilihan hangat bernuansa heritage dengan gerbang 2.5D berlapis.',
          score: 86,
        },
      ],
      customPalette: buildWcagPaletteFromSwatches(swatches, 'Malam Royal Foto', true),
      source: 'local',
    };
  }

  return {
    detectedVibe: 'Minimalis Studio & Editorial Hangat',
    summary: 'Warna netral cerah dan pencahayaan lembut sangat cocok dengan estetika Japandi modern.',
    recommendations: [
      {
        themeId: 'minimalis-japandi',
        reason: 'Bingkai arch lembut dan ruang napas editorial menjaga foto tetap menjadi pusat perhatian.',
        score: 96,
      },
      {
        themeId: 'floral-garden-25d',
        reason: 'Menambahkan sentuhan romantis halus tanpa menutupi kelembutan tone foto.',
        score: 88,
      },
    ],
    customPalette: buildWcagPaletteFromSwatches(swatches, 'Editorial Lembut Foto', false),
    source: 'local',
  };
}

/**
 * Extracts 5 dominant hex colors locally on client canvas (zero API cost)
 * and prepares a lightweight <=512px JPEG copy for optional Gemini Vision matching.
 */
export async function analyzePreweddingPhotoOnClient(
  source: File | string
): Promise<{ swatches: string[]; resizedDataUrl: string }> {
  let objectUrl: string | null = null;
  const imgSrc =
    typeof source === 'string'
      ? source
      : (() => {
          objectUrl = URL.createObjectURL(source);
          return objectUrl;
        })();

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat foto untuk analisis warna.'));
      el.src = imgSrc;
    });

    // Step 1: Sample 48x48 grid to extract 5 distinct dominant colors
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 48;
    sampleCanvas.height = 48;
    const sCtx = sampleCanvas.getContext('2d');
    if (!sCtx) throw new Error('Kanvas warna tidak tersedia di peramban.');
    sCtx.drawImage(img, 0, 0, 48, 48);

    const pixels = sCtx.getImageData(0, 0, 48, 48).data;
    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

    for (let i = 0; i < pixels.length; i += 4) {
      const a = pixels[i + 3];
      if (a < 128) continue;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      // Quantize to 24-step buckets
      const qr = Math.round(r / 24) * 24;
      const qg = Math.round(g / 24) * 24;
      const qb = Math.round(b / 24) * 24;
      const key = `${qr},${qg},${qb}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.r += r;
        existing.g += g;
        existing.b += b;
        existing.count += 1;
      } else {
        buckets.set(key, { r, g, b, count: 1 });
      }
    }

    // Immediate iOS Safari memory release
    sCtx.clearRect(0, 0, 48, 48);
    sampleCanvas.width = 1;
    sampleCanvas.height = 1;

    const ranked = Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .map((b) => ({
        r: Math.round(b.r / b.count),
        g: Math.round(b.g / b.count),
        b: Math.round(b.b / b.count),
      }));

    // Pick 5 visually separated colors
    const picked: RgbColor[] = [];
    for (const c of ranked) {
      if (picked.length >= 5) break;
      const isTooClose = picked.some((p) => {
        const dr = p.r - c.r;
        const dg = p.g - c.g;
        const db = p.b - c.b;
        return Math.sqrt(dr * dr + dg * dg + db * db) < 42;
      });
      if (!isTooClose) picked.push(c);
    }
    while (picked.length < 5 && ranked.length > 0) {
      picked.push(ranked[picked.length % ranked.length]);
    }

    const swatches = picked.map(rgbToHex);

    // Step 2: Create lightweight <= 512px JPEG copy for Gemini Vision
    const maxDim = 512;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(natW, natH, 1));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetW;
    outCanvas.height = targetH;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) throw new Error('Kanvas gambar tidak tersedia.');
    oCtx.fillStyle = '#FFFFFF';
    oCtx.fillRect(0, 0, targetW, targetH);
    oCtx.drawImage(img, 0, 0, targetW, targetH);
    const resizedDataUrl = outCanvas.toDataURL('image/jpeg', 0.76);

    oCtx.clearRect(0, 0, targetW, targetH);
    outCanvas.width = 1;
    outCanvas.height = 1;

    return { swatches, resizedDataUrl };
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Pure calculator for Landing Page "Kalkulator Hemat Undangan" (100 - 1000 guests).
 */
export function calculateInvitationSavings(
  guestCount: number,
  kalanikahCost = 149000,
  printUnitCost = 12500
): SavingsCalculation {
  const safeGuests = Math.max(100, Math.min(1000, Math.round(guestCount)));
  const printTotalCost = safeGuests * printUnitCost;
  const savingsAmount = Math.max(0, printTotalCost - kalanikahCost);
  const savingsPercent =
    printTotalCost > 0 ? Math.round((savingsAmount / printTotalCost) * 100) : 0;
  // Each printed wedding card averages ~3 sheets (envelope + main card + thank-you/map insert)
  const paperSheetsSaved = safeGuests * 3;

  return {
    guestCount: safeGuests,
    printUnitCost,
    printTotalCost,
    kalanikahCost,
    savingsAmount,
    savingsPercent,
    paperSheetsSaved,
  };
}

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}
