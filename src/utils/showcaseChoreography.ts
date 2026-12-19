import type { ThemeId } from '../types/invitation';

export type ShowcaseActId =
  | 'studio-atelier'
  | 'pendopo-cinematic'
  | 'layar-kisah-cinema'
  | 'ranah-minang-diorama'
  | 'wedding-day-ecosystem';

export interface ShowcaseActConfig {
  id: ShowcaseActId;
  chapter: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  emphasis: string;
  description: string;
  featuredThemeId: ThemeId;
  secondaryThemeIds: ThemeId[];
  coupleGroom: string;
  coupleBride: string;
  durationMs: number;
  ambientGlow: string;
  stageSurface: string;
  accentHex: string;
  metaHighlights: [string, string, string];
}

export const SHOWCASE_ACTS: ShowcaseActConfig[] = [
  {
    id: 'studio-atelier',
    chapter: '01',
    shortLabel: 'Studio Atelier',
    eyebrow: 'Pengalaman Website Studio',
    title: 'Susun undangan berkelas atelier dalam',
    emphasis: 'tiga menit.',
    description:
      'Antarmuka studio yang tenang dengan AI pencocok palet otomatis dari foto pre-wedding, penyuntingan blok langsung, dan pratinjau ponsel real-time tanpa ribet.',
    featuredThemeId: 'minimalis-japandi',
    secondaryThemeIds: ['floral-garden-25d', 'islami-syari'],
    coupleGroom: 'Bagas',
    coupleBride: 'Nadin',
    durationMs: 7000,
    ambientGlow:
      'radial-gradient(ellipse 68% 60% at 58% 42%, rgba(222, 192, 135, 0.24), rgba(9, 26, 21, 0) 72%)',
    stageSurface: 'from-[#0C261F] via-[#091D18] to-[#061410]',
    accentHex: '#DEC087',
    metaHighlights: ['AI Palet Foto', 'Editor 7 Blok Langsung', 'Sinkronisasi Cloud'],
  },
  {
    id: 'pendopo-cinematic',
    chapter: '02',
    shortLabel: 'Pendopo 2.5D',
    eyebrow: 'Panggung Sinematik Nusantara',
    title: 'Gerbang Pendopo kayu dengan cahaya',
    emphasis: 'hangat keemasan.',
    description:
      'Membuka undangan serasa memasuki pendopo keraton: ukiran gunungan emas, kedalaman paralaks 2.5D yang halus di ponsel Android, dan tipografi klasik berwibawa.',
    featuredThemeId: 'pendopo-cahaya-cinematic',
    secondaryThemeIds: ['istana-kaca-botani', 'exclusive-3d-royal'],
    coupleGroom: 'Dimas',
    coupleBride: 'Ayu',
    durationMs: 7500,
    ambientGlow:
      'radial-gradient(ellipse 65% 58% at 55% 44%, rgba(223, 193, 135, 0.30), rgba(10, 22, 18, 0) 70%)',
    stageSurface: 'from-[#132922] via-[#0C1C17] to-[#07110E]',
    accentHex: '#DFC187',
    metaHighlights: ['Pendopo Cahaya 2.5D', 'Istana Kaca 2.5D', 'Gerak Paralaks Halus'],
  },
  {
    id: 'layar-kisah-cinema',
    chapter: '03',
    shortLabel: 'Layar Kisah 35mm',
    eyebrow: 'Editorial Sinema & Preview WA',
    title: 'Estetika film 35mm yang rapi saat',
    emphasis: 'dibagikan di WhatsApp.',
    description:
      'Bingkai letterbox sinema, tekstur film organik, dan kartu tautan WhatsApp OG 1200×630 otomatis yang menampilkan nama tamu secara personal tanpa terlihat seperti spam.',
    featuredThemeId: 'layar-kisah-cinema',
    secondaryThemeIds: ['editorial-monokrom', 'minimalis-japandi'],
    coupleGroom: 'Raka',
    coupleBride: 'Clara',
    durationMs: 7500,
    ambientGlow:
      'radial-gradient(ellipse 64% 56% at 54% 46%, rgba(212, 199, 180, 0.22), rgba(14, 13, 12, 0) 72%)',
    stageSurface: 'from-[#1B1A18] via-[#121110] to-[#0A0908]',
    accentHex: '#E0D5C5',
    metaHighlights: ['Layar Kisah 35mm', 'Preview OG WhatsApp', 'Personalisasi Nama Tamu'],
  },
  {
    id: 'ranah-minang-diorama',
    chapter: '04',
    shortLabel: 'Diorama Adat',
    eyebrow: 'Kekayaan Budaya Indonesia',
    title: 'Diorama Rumah Gadang dan 13 karakter',
    emphasis: 'adat & modern autentik.',
    description:
      'Dari ilustrasi toile marun Ranah Minang hingga Adat Sunda Melati, Bali Pawiwahan, Istana Kaca 2.5D, dan Islami Syar’i tanpa foto—semua bisa berganti instan tanpa mengetik ulang data acara.',
    featuredThemeId: 'ranah-minang-diorama',
    secondaryThemeIds: ['adat-sunda-melati', 'adat-bali-pawiwahan'],
    coupleGroom: 'Farhan',
    coupleBride: 'Salsabila',
    durationMs: 7500,
    ambientGlow:
      'radial-gradient(ellipse 65% 58% at 56% 45%, rgba(201, 146, 86, 0.28), rgba(43, 15, 19, 0) 70%)',
    stageSurface: 'from-[#311217] via-[#220C10] to-[#140709]',
    accentHex: '#E8C984',
    metaHighlights: ['Ranah Minang 2.5D', 'Istana Kaca 2.5D', '13 Tema Siap Pakai'],
  },
  {
    id: 'wedding-day-ecosystem',
    chapter: '05',
    shortLabel: 'Ekosistem Hari-H',
    eyebrow: 'Siap Sampai Meja Resepsi',
    title: 'Bukan sekadar cantik, tapi siap',
    emphasis: 'mengawal hari bahagia.',
    description:
      'Dilengkapi RSVP & ucapan doa real-time, amplop digital + konfirmasi transfer, E-Ticket QR Check-in tamu, hingga Layar Sambutan VIP untuk resepsi yang berkesan.',
    featuredThemeId: 'istana-kaca-botani',
    secondaryThemeIds: ['exclusive-3d-royal', 'keraton-jawa-25d'],
    coupleGroom: 'Reza',
    coupleBride: 'Maura',
    durationMs: 7500,
    ambientGlow:
      'radial-gradient(ellipse 66% 58% at 54% 44%, rgba(212, 178, 112, 0.28), rgba(14, 17, 24, 0) 72%)',
    stageSurface: 'from-[#181D26] via-[#11151C] to-[#0A0D12]',
    accentHex: '#DFC085',
    metaHighlights: ['QR Check-in Resepsi', 'RSVP & Doa Cloud', 'Layar Sambutan VIP'],
  },
];

/**
 * Steps through showcase acts circularly (forward or backward).
 */
export function stepShowcaseAct(currentIndex: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  const normalized = ((currentIndex + delta) % total + total) % total;
  return normalized;
}

/**
 * Computes normalized [0, 1] progress for the active showcase act timeline.
 */
export function computeActProgress(elapsedMs: number, durationMs: number): number {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 0;
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return Math.min(1, Math.max(0, elapsedMs / durationMs));
}

/**
 * Computes a cinematic camera-glide scrollTop inside the live invitation phone preview.
 * Holds cleanly at the hero cover (0..0.20), glides smoothly down to showcase the couple &
 * schedule sections (0.20..0.78), then holds gracefully near the climax (0.78..1.0).
 */
export function computeShowcaseAutoScrollTop(
  progress: number,
  maxScroll: number,
  reducedMotion = false
): number {
  if (reducedMotion || !Number.isFinite(maxScroll) || maxScroll <= 0) {
    return 0;
  }

  const p = Math.min(1, Math.max(0, progress));
  const holdStart = 0.18;
  const holdEnd = 0.82;

  if (p <= holdStart) return 0;
  if (p >= holdEnd) return Math.round(maxScroll);

  const t = (p - holdStart) / (holdEnd - holdStart);
  // Smooth quintic ease-in-out for luxury cinema camera feel
  const eased =
    t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

  return Math.round(eased * maxScroll);
}
