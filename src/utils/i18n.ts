import type { InvitationLanguage, RsvpSessionChoice } from '../types/invitation';

export interface GuestCopyDictionary {
  lang: InvitationLanguage;
  toggleLabel: string;
  dearGuest: string;
  openInvitationDefault: string;
  replayIntro: string;
  countdown: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    celebrationToday: string;
  };
  couple: {
    eyebrow: string;
    groomLabel: string;
    brideLabel: string;
  };
  schedule: {
    eyebrow: string;
    sectionFallbackTitle: string;
    openMaps: string;
    saveCalendar: string;
    dressCodeEyebrow: string;
    dressCodeTitleFallback: string;
  };
  gallery: {
    eyebrow: string;
    sectionFallbackTitle: string;
    watchVideo: string;
  };
  story: {
    eyebrow: string;
    sectionFallbackTitle: string;
  };
  envelope: {
    eyebrow: string;
    sectionFallbackTitle: string;
    copyNumber: string;
    copied: string;
    physicalGiftTitle: string;
    copyAddress: string;
    confirmCta: string;
    confirmTitle: string;
    confirmSubtitle: string;
    senderNamePlaceholder: string;
    amountPlaceholder: string;
    notePlaceholder: string;
    sendConfirm: string;
    confirmSuccess: string;
  };
  rsvp: {
    eyebrow: string;
    sectionFallbackTitle: string;
    attendingStat: string;
    totalGuestsStat: string;
    wishesStat: string;
    nameLabel: string;
    namePlaceholder: string;
    attendanceLabel: string;
    attending: string;
    maybe: string;
    declined: string;
    sessionLabel: string;
    sessionAkad: string;
    sessionResepsi: string;
    sessionBoth: string;
    guestCountLabel: string;
    paxUnit: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitButton: string;
    submittingButton: string;
    thankYouToast: string;
    emptyWishes: string;
    badgeAttending: string;
    badgeMaybe: string;
    badgeDeclined: string;
    viewQrPass: string;
  };
  dock: {
    cover: string;
    couple: string;
    schedule: string;
    gallery: string;
    gift: string;
    rsvp: string;
    qrPass: string;
  };
  qrPass: {
    eyebrow: string;
    subtitle: string;
    guestLabel: string;
    vipBadge: string;
    tableLabel: string;
    eventLabel: string;
    venueLabel: string;
    tokenLabel: string;
    downloadButton: string;
    downloadingButton: string;
    instruction: string;
    close: string;
  };
  footer: {
    closingNote: string;
    madeWith: string;
  };
}

const ID_COPY: GuestCopyDictionary = {
  lang: 'id',
  toggleLabel: 'ID',
  dearGuest: 'Kepada Yth. Bapak/Ibu/Saudara/i',
  openInvitationDefault: 'Buka Undangan',
  replayIntro: 'Putar Ulang Intro',
  countdown: {
    days: 'Hari',
    hours: 'Jam',
    minutes: 'Menit',
    seconds: 'Detik',
    celebrationToday: 'Hari Bahagia Telah Tiba',
  },
  couple: {
    eyebrow: 'Mempelai Berbahagia',
    groomLabel: 'Mempelai Pria',
    brideLabel: 'Mempelai Wanita',
  },
  schedule: {
    eyebrow: 'Jadwal & Lokasi',
    sectionFallbackTitle: 'Rangkaian Acara',
    openMaps: 'Buka Google Maps',
    saveCalendar: 'Simpan ke Kalender',
    dressCodeEyebrow: 'Panduan Busana',
    dressCodeTitleFallback: 'Panduan Busana (Dress Code)',
  },
  gallery: {
    eyebrow: 'Galeri Foto',
    sectionFallbackTitle: 'Momen Bahagia',
    watchVideo: 'Tonton Video / Live Stream',
  },
  story: {
    eyebrow: 'Perjalanan Cinta',
    sectionFallbackTitle: 'Kisah Kami',
  },
  envelope: {
    eyebrow: 'Tanda Kasih',
    sectionFallbackTitle: 'Amplop Digital',
    copyNumber: 'Salin Nomor',
    copied: 'Tersalin',
    physicalGiftTitle: 'Kirim Hadiah Fisik',
    copyAddress: 'Salin Alamat',
    confirmCta: 'Konfirmasi Kiriman Tanda Kasih',
    confirmTitle: 'Konfirmasi Tanda Kasih',
    confirmSubtitle: 'Catat nama & metode pengiriman agar mempelai dapat menyampaikan terima kasih secara pribadi.',
    senderNamePlaceholder: 'Nama pengirim',
    amountPlaceholder: 'Nominal (opsional, mis. Rp 500.000)',
    notePlaceholder: 'Pesan singkat untuk mempelai (opsional)',
    sendConfirm: 'Kirim Konfirmasi',
    confirmSuccess: 'Terima kasih, konfirmasi tanda kasih telah dicatat untuk mempelai.',
  },
  rsvp: {
    eyebrow: 'Kehadiran & Ucapan',
    sectionFallbackTitle: 'Konfirmasi Kehadiran & Doa',
    attendingStat: 'Hadir',
    totalGuestsStat: 'Total Tamu',
    wishesStat: 'Ucapan',
    nameLabel: 'Nama Lengkap',
    namePlaceholder: 'Tulis nama Anda',
    attendanceLabel: 'Konfirmasi Kehadiran',
    attending: 'Hadir',
    maybe: 'Masih Ragu',
    declined: 'Berhalangan',
    sessionLabel: 'Sesi yang Dihadiri',
    sessionAkad: 'Akad Nikah',
    sessionResepsi: 'Resepsi',
    sessionBoth: 'Akad & Resepsi',
    guestCountLabel: 'Jumlah Tamu',
    paxUnit: 'Orang',
    messageLabel: 'Doa & Ucapan Restu',
    messagePlaceholder: 'Tuliskan doa terbaik untuk kedua mempelai...',
    submitButton: 'Kirim Konfirmasi & Doa',
    submittingButton: 'Mengirim...',
    thankYouToast: 'Terima kasih atas konfirmasi & doa restu Anda.',
    emptyWishes: 'Belum ada ucapan. Jadilah yang pertama mendoakan kedua mempelai.',
    badgeAttending: 'Hadir',
    badgeMaybe: 'Ragu',
    badgeDeclined: 'Berhalangan',
    viewQrPass: 'Buka E-Ticket QR Check-in',
  },
  dock: {
    cover: 'Sampul',
    couple: 'Mempelai',
    schedule: 'Acara',
    gallery: 'Galeri',
    gift: 'Hadiah',
    rsvp: 'RSVP',
    qrPass: 'QR Pass',
  },
  qrPass: {
    eyebrow: 'E-Ticket Check-in Resmi',
    subtitle: 'Tunjukkan QR ini di meja penerima tamu saat hari resepsi.',
    guestLabel: 'Nama Tamu',
    vipBadge: 'TAMU VIP',
    tableLabel: 'Nomor Meja',
    eventLabel: 'Tanggal Acara',
    venueLabel: 'Lokasi Utama',
    tokenLabel: 'Kode Check-in',
    downloadButton: 'Unduh E-Ticket (PNG)',
    downloadingButton: 'Menyiapkan PNG...',
    instruction: 'Simpan ke galeri ponsel Anda agar tetap dapat dipindai meski tanpa sinyal internet.',
    close: 'Tutup',
  },
  footer: {
    closingNote: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    madeWith: 'Undangan Digital oleh KalaNikah',
  },
};

const EN_COPY: GuestCopyDictionary = {
  lang: 'en',
  toggleLabel: 'EN',
  dearGuest: 'Dear Honored Guest',
  openInvitationDefault: 'Open Invitation',
  replayIntro: 'Replay Intro',
  countdown: {
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    celebrationToday: 'Our Celebration Day Has Arrived',
  },
  couple: {
    eyebrow: 'The Happy Couple',
    groomLabel: 'The Groom',
    brideLabel: 'The Bride',
  },
  schedule: {
    eyebrow: 'Schedule & Venue',
    sectionFallbackTitle: 'Wedding Events',
    openMaps: 'Open Google Maps',
    saveCalendar: 'Save to Calendar',
    dressCodeEyebrow: 'Attire Guide',
    dressCodeTitleFallback: 'Dress Code',
  },
  gallery: {
    eyebrow: 'Photo Gallery',
    sectionFallbackTitle: 'Captured Moments',
    watchVideo: 'Watch Video / Live Stream',
  },
  story: {
    eyebrow: 'Our Journey',
    sectionFallbackTitle: 'Love Story',
  },
  envelope: {
    eyebrow: 'Wedding Gift',
    sectionFallbackTitle: 'Digital Gift',
    copyNumber: 'Copy Number',
    copied: 'Copied',
    physicalGiftTitle: 'Send a Physical Gift',
    copyAddress: 'Copy Address',
    confirmCta: 'Confirm Wedding Gift',
    confirmTitle: 'Gift Confirmation',
    confirmSubtitle: 'Leave your name and transfer details so the couple can personally thank you.',
    senderNamePlaceholder: 'Sender name',
    amountPlaceholder: 'Amount (optional, e.g. IDR 500,000)',
    notePlaceholder: 'Short note for the couple (optional)',
    sendConfirm: 'Send Confirmation',
    confirmSuccess: 'Thank you! Your gift confirmation has been recorded for the couple.',
  },
  rsvp: {
    eyebrow: 'RSVP & Wishes',
    sectionFallbackTitle: 'Confirm Attendance & Wishes',
    attendingStat: 'Attending',
    totalGuestsStat: 'Total Pax',
    wishesStat: 'Wishes',
    nameLabel: 'Full Name',
    namePlaceholder: 'Enter your name',
    attendanceLabel: 'Will you attend?',
    attending: 'Attending',
    maybe: 'Undecided',
    declined: 'Unable to Attend',
    sessionLabel: 'Attending Session',
    sessionAkad: 'Ceremony (Akad)',
    sessionResepsi: 'Reception',
    sessionBoth: 'Both Sessions',
    guestCountLabel: 'Party Size',
    paxUnit: 'Guest(s)',
    messageLabel: 'Warm Wishes & Blessings',
    messagePlaceholder: 'Write your heartfelt wishes for the couple...',
    submitButton: 'Submit RSVP & Wishes',
    submittingButton: 'Submitting...',
    thankYouToast: 'Thank you for your RSVP and warm wishes.',
    emptyWishes: 'No wishes yet. Be the first to bless the couple.',
    badgeAttending: 'Attending',
    badgeMaybe: 'Maybe',
    badgeDeclined: 'Declined',
    viewQrPass: 'Open QR Check-in Pass',
  },
  dock: {
    cover: 'Cover',
    couple: 'Couple',
    schedule: 'Events',
    gallery: 'Gallery',
    gift: 'Gift',
    rsvp: 'RSVP',
    qrPass: 'QR Pass',
  },
  qrPass: {
    eyebrow: 'Official Check-in E-Ticket',
    subtitle: 'Present this QR code at the reception welcome desk.',
    guestLabel: 'Guest Name',
    vipBadge: 'VIP GUEST',
    tableLabel: 'Table Assignment',
    eventLabel: 'Event Date',
    venueLabel: 'Main Venue',
    tokenLabel: 'Check-in Code',
    downloadButton: 'Download E-Ticket (PNG)',
    downloadingButton: 'Preparing PNG...',
    instruction: 'Save this pass to your phone gallery so it can be scanned smoothly even offline.',
    close: 'Close',
  },
  footer: {
    closingNote: 'It is our greatest honor and joy to welcome you and receive your warm blessings on our special day.',
    madeWith: 'Digital Invitation by KalaNikah',
  },
};

export function normalizeLanguage(lang?: string | null): InvitationLanguage {
  return lang === 'en' ? 'en' : 'id';
}

export function getGuestCopy(lang?: InvitationLanguage | null): GuestCopyDictionary {
  return lang === 'en' ? EN_COPY : ID_COPY;
}

export function formatSessionChoiceLabel(
  choice: RsvpSessionChoice | undefined,
  lang: InvitationLanguage = 'id'
): string {
  const copy = getGuestCopy(lang).rsvp;
  if (choice === 'akad') return copy.sessionAkad;
  if (choice === 'resepsi') return copy.sessionResepsi;
  return copy.sessionBoth;
}
