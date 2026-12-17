import type {
  BlockConfig,
  GiftConfirmation,
  GuestItem,
  InvitationData,
  InvitationProject,
  RsvpWish,
  ThemeId,
} from '../types/invitation';
import { ASSET_IMAGES, THEME_MANIFESTS } from './themes';
import { generateGuestQrToken } from '../utils/qrCheckIn';

export const DEFAULT_BLOCKS: BlockConfig[] = [
  { id: 'cover', label: 'Sampul & Pembuka', description: 'Salam, nama pasangan, foto sampul & tombol buka', visible: true },
  { id: 'couple_profile', label: 'Profil Mempelai', description: 'Kutipan pembuka, nama lengkap & orang tua', visible: true },
  { id: 'event_schedule', label: 'Jadwal & Lokasi', description: 'Akad, resepsi, waktu & validasi Google Maps', visible: true },
  { id: 'gallery', label: 'Galeri & Video', description: 'Foto prewedding & tautan YouTube/Instagram/Zoom', visible: true },
  { id: 'love_story', label: 'Kisah Cinta', description: 'Linimasa momen spesial perjalanan pasangan', visible: true },
  { id: 'digital_envelope', label: 'Amplop Digital', description: 'Rekening bank & e-wallet sekali salin', visible: true },
  { id: 'rsvp_wishes', label: 'RSVP & Doa Restu', description: 'Konfirmasi kehadiran & buku ucapan tamu', visible: true },
];

export function createDefaultInvitationData(themeId: ThemeId = 'minimalis-japandi'): InvitationData {
  const manifest = THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
  const safeThemeId = manifest.id;
  const coverPhotoMap: Record<ThemeId, string> = {
    'minimalis-japandi': ASSET_IMAGES.coverJapandi,
    'keraton-jawa-25d': ASSET_IMAGES.coverKeraton,
    'islami-syari': ASSET_IMAGES.galleryVenue,
    'floral-garden-25d': ASSET_IMAGES.coverFloral,
    'adat-minang-emas': ASSET_IMAGES.coverMinang,
    'exclusive-3d-royal': ASSET_IMAGES.coverRoyal3d,
    'adat-sunda-melati': ASSET_IMAGES.coverFloral,
    'adat-bali-pawiwahan': ASSET_IMAGES.coverKeraton,
    'editorial-monokrom': ASSET_IMAGES.coverJapandi,
    'pendopo-cahaya-cinematic': ASSET_IMAGES.coverKeraton,
    'layar-kisah-cinema': ASSET_IMAGES.coverJapandi,
    'ranah-minang-diorama': ASSET_IMAGES.coverMinang,
    'istana-kaca-botani': ASSET_IMAGES.coverIstanaKaca,
  };
  const coverPhoto = coverPhotoMap[safeThemeId] || ASSET_IMAGES.coverJapandi;

  return {
    schemaVersion: 1,
    themeId: safeThemeId,
    paletteId: manifest.defaultPaletteId,
    customPalette: null,
    fontPairId: manifest.defaultFontPairId,
    musicTrackId: manifest.defaultMusicTrackId,
    musicEnabled: true,
    customAudioDataUrl: null,
    customAudioName: null,
    animationTempo: 'cinematic',
    staggerEnabled: true,
    language: 'id',
    hideCouplePhotos: manifest.hidePhotosByDefault,
    ecoMode3d: false,
    photoFraming: {
      cover: 'auto_face',
      groom: 'auto_face',
      bride: 'auto_face',
    },
    dressCode: {
      enabled: true,
      title: 'Panduan Busana (Dress Code)',
      note: 'Nuansa hangat & elegan — batik, kebaya, atau busana formal bernuansa warna berikut sangat dianjurkan.',
      swatches: [
        { id: 'dc-1', label: 'Gading Linen', hex: '#F3ECE0' },
        { id: 'dc-2', label: 'Hijau Sage', hex: '#4C6B5B' },
        { id: 'dc-3', label: 'Emas Sampanye', hex: '#C8A563' },
        { id: 'dc-4', label: 'Cokelat Sogan', hex: '#5E4232' },
      ],
    },
    whatsappTemplate:
      "Assalamu'alaikum Wr. Wb.\n\nKepada Yth. Bapak/Ibu/Saudara/i [Nama Tamu],\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:\n\n*Bagas & Nadin*\nSabtu, 19 Desember 2026 · Plataran Menteng, Jakarta\n\nInformasi lengkap & peta lokasi tersedia di tautan resmi berikut:\n[Link Undangan]\n\nMerupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
    blocks: DEFAULT_BLOCKS.map((b) => ({ ...b })),
    cover: {
      greeting: 'The Wedding of',
      groomNickname: 'Bagas',
      brideNickname: 'Nadin',
      eventDate: '2026-12-19',
      eventTime: '09:00',
      venueShort: 'Plataran Menteng, Jakarta Pusat',
      coverPhoto,
      ctaText: 'Buka Undangan',
    },
    couple_profile: {
      openingQuote:
        'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.',
      quoteSource: 'QS. Ar-Rum: 21',
      groomFullName: 'Bagas Pradipta Wibowo, S.T.',
      groomParents: 'Putra pertama dari Bapak Ir. Hendra Wibowo & Ibu Ratna Dewi',
      groomInstagram: '@bagaspradipta',
      groomPhoto: ASSET_IMAGES.portraitGroom,
      brideFullName: 'Nadin Kirana Putri, S.Psi.',
      brideParents: 'Putri kedua dari Bapak Drs. Bambang Santoso & Ibu Sari Kusuma',
      brideInstagram: '@nadinkirana',
      bridePhoto: ASSET_IMAGES.portraitBride,
    },
    event_schedule: {
      sectionTitle: 'Rangkaian Acara',
      sessions: [
        {
          id: 'akad',
          title: 'Akad Nikah',
          date: '2026-12-19',
          startTime: '08:00',
          endTime: '10:00',
          timezone: 'WIB',
          venueName: 'Masjid Cut Meutia',
          address: 'Jl. Taman Cut Meutia No.1, Kebon Sirih, Menteng, Jakarta Pusat',
          mapsUrl: 'https://maps.google.com/?q=Masjid+Cut+Meutia+Jakarta',
        },
        {
          id: 'resepsi',
          title: 'Resepsi Pernikahan',
          date: '2026-12-19',
          startTime: '11:30',
          endTime: '14:30',
          timezone: 'WIB',
          venueName: 'Plataran Menteng',
          address: 'Jl. HOS. Cokroaminoto No.42, Gondangdia, Menteng, Jakarta Pusat',
          mapsUrl: 'https://maps.google.com/?q=Plataran+Menteng+Jakarta',
        },
      ],
    },
    gallery: {
      sectionTitle: 'Momen Bahagia',
      photos: [
        { id: 'g1', url: ASSET_IMAGES.coverJapandi, caption: 'Sesi Pagi di Pelataran' },
        { id: 'g2', url: ASSET_IMAGES.galleryVenue, caption: 'Taman Resepsi Senja' },
        { id: 'g3', url: ASSET_IMAGES.coverKeraton, caption: 'Busana Adat Pendopo' },
        { id: 'g4', url: ASSET_IMAGES.portraitBride, caption: 'Rona Bahagia Mempelai' },
      ],
      videoUrl: '',
    },
    love_story: {
      sectionTitle: 'Kisah Kami',
      milestones: [
        {
          id: 'ms-1',
          year: '2022',
          title: 'Pertemuan Pertama di Yogyakarta',
          story:
            'Berawal dari proyek arsitektur dan diskusi singkat di kedai kopi daerah Prawirotaman yang terasa begitu akrab.',
        },
        {
          id: 'ms-2',
          year: '2024',
          title: 'Melangkah Lebih Serius',
          story:
            'Setelah dua tahun saling menguatkan dalam pekerjaan dan keluarga, kami memutuskan mempertemukan kedua orang tua.',
        },
        {
          id: 'ms-3',
          year: '2026',
          title: 'Lamaran & Hari Bahagia',
          story:
            'Dengan restu penuh dari kedua keluarga besar, kami siap mengikat janji suci dan membangun rumah tangga bersama.',
        },
      ],
    },
    digital_envelope: {
      sectionTitle: 'Tanda Kasih',
      subtitle:
        'Doa restu Bapak/Ibu/Saudara/i merupakan karunia yang sangat berarti bagi kami. Apabila berkenan memberikan tanda kasih, dapat disampaikan melalui rekening berikut:',
      accounts: [
        {
          id: 'acc-1',
          provider: 'BCA',
          accountNumber: '5240891723',
          accountHolder: 'Bagas Pradipta Wibowo',
        },
        {
          id: 'acc-2',
          provider: 'Mandiri',
          accountNumber: '1240009814521',
          accountHolder: 'Nadin Kirana Putri',
        },
        {
          id: 'acc-3',
          provider: 'GoPay',
          accountNumber: '081294827160',
          accountHolder: 'Nadin Kirana Putri',
        },
      ],
      giftAddress: 'Jl. Kemang Selatan VIII No. 14, Jakarta Selatan 12730 (a.n. Nadin Kirana)',
    },
    rsvp_wishes: {
      sectionTitle: 'Konfirmasi Kehadiran & Doa',
      subtitle: 'Mohon konfirmasi kehadiran Anda agar kami dapat menyambut dengan sebaik mungkin.',
      showAttendanceStats: true,
      moderationEnabled: false,
    },
  };
}

export function createDefaultProject(themeId: ThemeId = 'minimalis-japandi'): InvitationProject {
  const now = new Date().toISOString();
  return {
    id: 'proj-kalanikah-1',
    slug: 'bagas-nadin',
    tier: 'premium',
    status: 'draft',
    publishedVersion: 0,
    publishedAt: null,
    updatedAt: now,
    draftJson: createDefaultInvitationData(themeId),
    publishedJson: null,
  };
}

export const DEFAULT_GUESTS: GuestItem[] = [
  {
    id: 'gst-1',
    name: 'Bapak Irwan & Keluarga',
    group: 'Keluarga Besar',
    phone: '6281234567890',
    sent: true,
    qrToken: generateGuestQrToken('bagas-nadin', 'Bapak Irwan & Keluarga'),
    checkedInAt: null,
    tableLabel: 'Meja Keluarga A',
    isVip: true,
  },
  {
    id: 'gst-2',
    name: 'Raka Pratama',
    group: 'Sahabat Kuliah',
    phone: '6281398765432',
    sent: false,
    qrToken: generateGuestQrToken('bagas-nadin', 'Raka Pratama'),
    checkedInAt: null,
    tableLabel: 'Meja Sahabat 04',
    isVip: false,
  },
  {
    id: 'gst-3',
    name: 'Aulia Rahmawati',
    group: 'Rekan Kantor',
    phone: '6285711223344',
    sent: false,
    qrToken: generateGuestQrToken('bagas-nadin', 'Aulia Rahmawati'),
    checkedInAt: null,
    tableLabel: 'Meja Rekan 02',
    isVip: false,
  },
  {
    id: 'gst-4',
    name: 'Ibu Hj. Siti Aminah',
    group: 'Tamu VIP',
    phone: '6281188776655',
    sent: true,
    qrToken: generateGuestQrToken('bagas-nadin', 'Ibu Hj. Siti Aminah'),
    checkedInAt: null,
    tableLabel: 'Meja VIP 01',
    isVip: true,
  },
];

export const DEFAULT_GIFT_CONFIRMATIONS: GiftConfirmation[] = [
  {
    id: 'gift-1',
    senderName: 'Raka Pratama',
    bankOrMethod: 'BCA',
    amount: 'Rp 500.000',
    message: 'Tanda kasih untuk hari bahagia Bagas & Nadin. Semoga langgeng selalu!',
    createdAt: '2026-12-01T10:20:00.000Z',
  },
];

export const DEFAULT_WISHES: RsvpWish[] = [
  {
    id: 'wsh-1',
    guestName: 'Raka Pratama',
    attendance: 'hadir',
    guestCount: 2,
    sessionChoice: 'keduanya',
    message: 'Selamat menempuh hidup baru Bagas & Nadin! Semoga selalu rukun, penuh berkah, dan bahagia hingga menua bersama.',
    createdAt: '2026-11-28T09:15:00.000Z',
    hidden: false,
  },
  {
    id: 'wsh-2',
    guestName: 'Aulia Rahmawati',
    attendance: 'hadir',
    guestCount: 1,
    sessionChoice: 'resepsi',
    message: 'MasyaAllah akhirnya hari bahagia tiba. InsyaAllah hadir di akad dan resepsi. Lancar sampai hari H ya!',
    createdAt: '2026-11-29T14:40:00.000Z',
    hidden: false,
  },
  {
    id: 'wsh-3',
    guestName: 'Dimas Aditya',
    attendance: 'tidak_hadir',
    guestCount: 0,
    sessionChoice: 'akad',
    message: 'Mohon maaf belum bisa hadir langsung karena tugas luar kota, tapi doa terbaik selalu menyertai kalian berdua.',
    createdAt: '2026-11-30T07:22:00.000Z',
    hidden: false,
  },
];
