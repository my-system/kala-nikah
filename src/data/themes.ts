import type { FontPairId, MusicTrackId, ThemeId, ThemeManifest, TierId } from '../types/invitation';

export const ASSET_IMAGES = {
  coverJapandi: '/src/assets/images/wedding_cover_japandi_1796117123138.jpg',
  coverKeraton: '/src/assets/images/wedding_cover_keraton_1796117122754.jpg',
  coverFloral: '/src/assets/images/wedding_cover_floral_1796140937055.jpg',
  coverMinang: '/src/assets/images/wedding_cover_minang_1796140934726.jpg',
  coverRoyal3d: '/src/assets/images/wedding_cover_royal3d_1796140936938.jpg',
  editorialFlatlay: '/src/assets/images/wedding_editorial_flatlay_1796140938917.jpg',
  portraitGroom: '/src/assets/images/wedding_portrait_groom_1796117123961.jpg',
  portraitBride: '/src/assets/images/wedding_portrait_bride_1796117124054.jpg',
  galleryVenue: '/src/assets/images/wedding_gallery_venue_1796117124813.jpg',
} as const;

export const THEME_MANIFESTS: Record<ThemeId, ThemeManifest> = {
  'minimalis-japandi': {
    id: 'minimalis-japandi',
    name: 'Minimalis Japandi',
    shortName: 'Japandi',
    tagline: 'Gading hangat · Arsitektural · Tenang',
    description:
      'Kanvas gading hangat berpadu tinta arang lembut, bingkai foto lengkung arch editorial, dan ritme ruang lapang yang ringan di semua ponsel.',
    motionProfile: 'fade-calm',
    archShape: 'soft-arch',
    patternType: 'linen-botanical',
    particlesType: 'none',
    showBismillahHeader: false,
    hidePhotosByDefault: false,
    defaultPaletteId: 'sage-ivory',
    defaultFontPairId: 'editorial-serif',
    defaultMusicTrackId: 'piano-senja',
    previewImage: ASSET_IMAGES.coverJapandi,
    palettes: [
      { id: 'sage-ivory', name: 'Gading & Sage', swatches: ['#F8F5EE', '#3B6251', '#2B2926'] },
      { id: 'warm-oat', name: 'Oat & Kayu', swatches: ['#F6F1E7', '#845D3A', '#312A24'] },
      { id: 'charcoal-linen', name: 'Linen & Arang', swatches: ['#F5F5F3', '#2E2D2B', '#1F1F1E'] },
      { id: 'mist-slate', name: 'Kabut & Sabak', swatches: ['#F2F5F8', '#3B536D', '#232C36'] },
    ],
  },
  'keraton-jawa-25d': {
    id: 'keraton-jawa-25d',
    name: 'Keraton Jawa 2.5D',
    shortName: 'Keraton 2.5D',
    tagline: 'Cokelat Sogan · Emas Antik · Gerbang 2.5D',
    description:
      'Nuansa agung pendopo Jawa dengan motif batik parang halus, bingkai gunungan, debu emas lembut, dan efek gerbang 2.5D berlapis.',
    motionProfile: 'gate-open',
    archShape: 'gunungan-arch',
    patternType: 'batik-parang',
    particlesType: 'gold-dust',
    showBismillahHeader: false,
    hidePhotosByDefault: false,
    defaultPaletteId: 'sogan-emas',
    defaultFontPairId: 'keraton-classic',
    defaultMusicTrackId: 'gamelan-lembut',
    previewImage: ASSET_IMAGES.coverKeraton,
    palettes: [
      { id: 'sogan-emas', name: 'Sogan & Emas', swatches: ['#261C15', '#C9A25B', '#F3E9D8'] },
      { id: 'kraton-ivory', name: 'Gading Keraton', swatches: ['#F5EDE0', '#876331', '#2E2116'] },
      { id: 'jati-tembaga', name: 'Jati & Tembaga', swatches: ['#2E1F19', '#C08A54', '#F5E8DC'] },
      { id: 'malam-solo', name: 'Malam Solo', swatches: ['#1A2420', '#CCA85E', '#F2ECDF'] },
    ],
  },
  'islami-syari': {
    id: 'islami-syari',
    name: "Islami Syar'i Elegan",
    shortName: "Islami Syar'i",
    tagline: 'Zamrud Dalam · Pasir Hangat · Tanpa Foto',
    description:
      'Bingkai kubah Islami dan kaligrafi Bismillah elegan yang menjaga kesantunan dengan menyembunyikan foto pasangan secara bawaan.',
    motionProfile: 'fade-calm',
    archShape: 'islamic-dome',
    patternType: 'arabesque-grid',
    particlesType: 'none',
    showBismillahHeader: true,
    hidePhotosByDefault: true,
    defaultPaletteId: 'zamrud-pasir',
    defaultFontPairId: 'syari-serif',
    defaultMusicTrackId: 'dawai-akustik',
    previewImage: ASSET_IMAGES.galleryVenue,
    palettes: [
      { id: 'zamrud-pasir', name: 'Zamrud & Pasir', swatches: ['#F6F4EC', '#1D5E4A', '#1B342C'] },
      { id: 'madinah-malam', name: 'Madinah Malam', swatches: ['#18312A', '#C8A963', '#F4EFE4'] },
      { id: 'zaitun-lembut', name: 'Zaitun & Krem', swatches: ['#F5F5EB', '#4B633B', '#283322'] },
      { id: 'pasir-emas', name: 'Pasir & Emas', swatches: ['#F6EFE3', '#8E6D3B', '#33281A'] },
    ],
  },
  'floral-garden-25d': {
    id: 'floral-garden-25d',
    name: 'Floral Garden 2.5D',
    shortName: 'Floral 2.5D',
    tagline: 'Taman Tropis · Kelopak Melayang · Romantis',
    description:
      'Atmosfer resepsi kebun hangat dengan ornamen sulur botani, kelopak bunga melayang halus, dan palet hijau eukaliptus serta mawar pucat.',
    motionProfile: 'fade-calm',
    archShape: 'botanical-arch',
    patternType: 'floral-vine',
    particlesType: 'petals',
    showBismillahHeader: false,
    hidePhotosByDefault: false,
    defaultPaletteId: 'eucalyptus-blush',
    defaultFontPairId: 'romantic-script',
    defaultMusicTrackId: 'dawai-akustik',
    previewImage: ASSET_IMAGES.coverFloral,
    palettes: [
      { id: 'eucalyptus-blush', name: 'Eukaliptus & Mawar', swatches: ['#F7F8F4', '#3C6A54', '#23332B'] },
      { id: 'garden-terracotta', name: 'Taman & Senja', swatches: ['#FAF5F0', '#965A42', '#35251E'] },
      { id: 'orchid-cream', name: 'Anggrek & Krem', swatches: ['#FAF7F9', '#754F6B', '#2D222B'] },
      { id: 'botanical-moss', name: 'Lumut & Gading', swatches: ['#F3F6F1', '#455F3A', '#1F2B1B'] },
    ],
  },
  'adat-minang-emas': {
    id: 'adat-minang-emas',
    name: 'Adat Minang Songket',
    shortName: 'Adat Minang',
    tagline: 'Merah Marun · Tenun Songket · Gonjong Emas',
    description:
      'Terinspirasi dari kemegahan Rumah Gadang dan tenun songket Pandai Sikek dengan bingkai gonjong serta aksen emas antik yang berwibawa.',
    motionProfile: 'gate-open',
    archShape: 'gonjong-arch',
    patternType: 'songket-diamond',
    particlesType: 'gold-dust',
    showBismillahHeader: false,
    hidePhotosByDefault: false,
    defaultPaletteId: 'marun-songket',
    defaultFontPairId: 'keraton-classic',
    defaultMusicTrackId: 'gamelan-lembut',
    previewImage: ASSET_IMAGES.coverMinang,
    palettes: [
      { id: 'marun-songket', name: 'Marun & Songket', swatches: ['#2E1216', '#D4AA56', '#F8EFE3'] },
      { id: 'padang-gading', name: 'Gading Minang', swatches: ['#FAF3EB', '#8A2431', '#311519'] },
      { id: 'emas-hitam', name: 'Hitam & Emas', swatches: ['#1C1917', '#D9B15F', '#F5EFE6'] },
      { id: 'nilam-tembaga', name: 'Nilam & Tembaga', swatches: ['#1B2230', '#CFA45A', '#F3EFE8'] },
    ],
  },
  'exclusive-3d-royal': {
    id: 'exclusive-3d-royal',
    name: 'Exclusive 3D Royal',
    shortName: '3D Royal',
    tagline: 'Ballroom 3D · Kilau Emas · Mode Hemat HP',
    description:
      'Kartu gerbang Ballroom 3D berlapis dengan parallax interaktif, kilau logam emas halus, dan tombol Auto-Fallback Mode Hemat HP untuk perangkat ringan.',
    motionProfile: 'gate-open',
    archShape: 'royal-arch',
    patternType: 'royal-filigree',
    particlesType: 'gold-dust',
    supports3dRoyal: true,
    showBismillahHeader: false,
    hidePhotosByDefault: false,
    defaultPaletteId: 'champagne-noir',
    defaultFontPairId: 'keraton-classic',
    defaultMusicTrackId: 'piano-senja',
    previewImage: ASSET_IMAGES.coverRoyal3d,
    palettes: [
      { id: 'champagne-noir', name: 'Champagne & Noir', swatches: ['#17191C', '#D4B270', '#F5F0E6'] },
      { id: 'royal-pearl', name: 'Mutiara & Emas', swatches: ['#F8F5EE', '#8C6B32', '#231F1A'] },
      { id: 'emerald-ballroom', name: 'Zamrud Ballroom', swatches: ['#13241F', '#D4B270', '#F4F1E8'] },
      { id: 'midnight-velvet', name: 'Beludru Malam', swatches: ['#171B2A', '#D6B676', '#F3F2EC'] },
    ],
  },
};

export const THEME_LIST: ThemeManifest[] = [
  THEME_MANIFESTS['minimalis-japandi'],
  THEME_MANIFESTS['keraton-jawa-25d'],
  THEME_MANIFESTS['islami-syari'],
  THEME_MANIFESTS['floral-garden-25d'],
  THEME_MANIFESTS['adat-minang-emas'],
  THEME_MANIFESTS['exclusive-3d-royal'],
];

export const FONT_PAIRINGS: { id: FontPairId; name: string; sample: string; displayLabel: string }[] = [
  {
    id: 'editorial-serif',
    name: 'Editorial Japandi',
    sample: 'Instrument Serif + Plus Jakarta Sans',
    displayLabel: 'Bagas & Nadin',
  },
  {
    id: 'keraton-classic',
    name: 'Klasik Keraton',
    sample: 'Cinzel + DM Sans',
    displayLabel: 'Bagas & Nadin',
  },
  {
    id: 'syari-serif',
    name: 'Serif Anggun',
    sample: 'DM Serif Display + Plus Jakarta Sans',
    displayLabel: 'Bagas & Nadin',
  },
  {
    id: 'romantic-script',
    name: 'Kaligrafi Romantis',
    sample: 'Great Vibes + DM Sans',
    displayLabel: 'Bagas & Nadin',
  },
];

export const MUSIC_TRACKS: { id: MusicTrackId; name: string; mood: string }[] = [
  { id: 'piano-senja', name: 'Alunan Piano Senja', mood: 'Lembut · Minimalis' },
  { id: 'gamelan-lembut', name: 'Saron & Lonceng Jawa', mood: 'Khidmat · Tradisional' },
  { id: 'dawai-akustik', name: 'Dawai Akustik Hangat', mood: 'Tenteram · Syahdu' },
];

export interface PricingPlan {
  id: TierId;
  name: string;
  priceAmount: number;
  priceLabel: string;
  period: string;
  audience: string;
  highlight?: boolean;
  photoLimit: number;
  domain: string;
  features: string[];
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'trial',
    name: 'Gratis Trial',
    priceAmount: 0,
    priceLabel: 'Rp0',
    period: 'Aktif 14 hari',
    audience: 'Coba langsung sebelum bayar',
    photoLimit: 4,
    domain: 'cobaundang.site',
    features: [
      'Akses penuh editor 7 blok konten',
      'Maksimal 4 foto galeri & 1 musik latar',
      'Subdomain uji coba cobaundang.site (ber-watermark)',
      'Simulator pratinjau tautan WhatsApp',
    ],
  },
  {
    id: 'basic',
    name: 'Basic',
    priceAmount: 79000,
    priceLabel: 'Rp79.000',
    period: 'Sekali bayar · Aktif 6 bulan',
    audience: 'Acara akad intim & keluarga',
    photoLimit: 8,
    domain: 'undangnikah.app',
    features: [
      'Domain bersih undangnikah.app tanpa watermark',
      'Maksimal 8 foto galeri + 1 video YouTube/Vimeo',
      'Personalisasi nama tamu tak terbatas (?to=)',
      'Amplop digital & buku ucapan anti-spam',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    priceAmount: 149000,
    priceLabel: 'Rp149.000',
    period: 'Sekali bayar · Aktif 1 tahun',
    audience: 'Paling banyak dipilih pasangan',
    highlight: true,
    photoLimit: 16,
    domain: 'undangnikah.app',
    features: [
      'Semua fitur Basic + semua 6 tema & AI Matcher',
      'Maksimal 16 foto galeri HD otomatis kompresi',
      'Bantu Tulis AI (6 adat & budaya Indonesia)',
      'RSVP lengkap dengan QR Check-in & moderasi',
    ],
  },
  {
    id: 'exclusive',
    name: 'Exclusive 3D',
    priceAmount: 299000,
    priceLabel: 'Rp299.000',
    period: 'Sekali bayar · Aktif selamanya',
    audience: 'Resepsi besar & Ballroom 3D Royal',
    photoLimit: 30,
    domain: 'Domain kustom (.id / .com)',
    features: [
      'Tema Exclusive 3D Royal + Mode Hemat HP otomatis',
      'Hingga 30 foto galeri + dukungan domain pribadi',
      'Prioritas impor daftar tamu WA & QR Check-in',
      'Arsip kenangan undangan aktif selamanya',
    ],
  },
];

export const TIER_PHOTO_LIMITS: Record<TierId, number> = {
  trial: 4,
  basic: 8,
  premium: 16,
  exclusive: 30,
};
