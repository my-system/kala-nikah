import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Gift,
  Heart,
  ImageOff,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Pencil,
  Play,
  QrCode,
  Radio,
  RotateCw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AttendanceStatus,
  BlockType,
  DomainMode,
  EventSession,
  GiftConfirmation,
  InvitationData,
  InvitationLanguage,
  RsvpSessionChoice,
  RsvpWish,
  ThemeId,
  TierId,
} from '../../types/invitation';
import { formatSessionChoiceLabel, getGuestCopy } from '../../utils/i18n';
import { THEME_MANIFESTS } from '../../data/themes';
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  computeCountdown,
  formatIndonesianDate,
  formatShortIndonesianDate,
  isHoneypotTriggered,
  isLiveStreamingUrl,
  sanitizeWishMessage,
  validateMapsUrl,
  validateVideoUrl,
} from '../../utils/validators';
import { weddingAudio } from '../../utils/audioEngine';
import { sanitizeGiftConfirmationInput } from '../../utils/qrCheckIn';
import {
  BismillahHeaderSvg,
  getPhotoCropObjectClass,
  ThemeArchPhoto,
  ThemeBackgroundPattern,
  ThemeCornerFrame,
  ThemeFloatingParticles,
  ThemeSectionDivider,
} from './ThemeOrnaments';
import {
  AmbientGoldDust,
  CinemaChapterIndicator,
  CinematicMaskReveal,
  CinematicQuoteCurtain,
  CinematicScrollSection,
  CinematicStagedReveal,
  FilmGrainOverlay,
  GoldFoilCard,
  HorizontalFilmstripGallery,
  KenBurnsCoverFrame,
  type CinemaChapterInfo,
} from './CinematicStage';
import {
  PendopoCandlelightBackdrop,
  PendopoRevealedHero,
  RoyalGateCover,
} from './PendopoCahayaStage';
import { EditorialCinemaCover, EditorialCinemaRevealedHero } from './LayarKisahStage';
import {
  DioramaObjectReveal,
  MinangClosingScene,
  MinangDioramaCover,
  MinangGoldCrest,
  MinangLoveStoryStage,
  MinangParallaxArchWindow,
  MinangRevealedHero,
} from './MinangDioramaStage';
import { BaliCandiGateCover, BaliRevealedHero } from './BaliCandiStage';
import { SundaMelatiVeilCover, SundaRevealedHero } from './SundaMelatiStage';
import {
  IstanaKacaClosingStage,
  IstanaKacaCover,
  IstanaKacaRevealedHero,
  IstanaKacaSunbeamBackdrop,
} from './IstanaKacaStage';
import {
  ThemeClosingStage,
  ThemeObjectReveal,
  ThemeScrollTimelineSpine,
} from './ThemeScrollReveal';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { GuestBottomDock } from './GuestBottomDock';

const GuestQrPassModal = lazy(() =>
  import('./GuestQrPassModal').then((m) => ({ default: m.GuestQrPassModal }))
);

function getSafeMapsHref(rawUrl: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const check = validateMapsUrl(rawUrl);
  return check.valid ? check.normalizedUrl || rawUrl.trim() : null;
}

function getSafeVideoHref(rawUrl: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const check = validateVideoUrl(rawUrl);
  return check.valid ? check.normalizedUrl || rawUrl.trim() : null;
}

function extractYoutubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) return vParam;
      const segs = parsed.pathname.split('/').filter(Boolean);
      if ((segs[0] === 'shorts' || segs[0] === 'live' || segs[0] === 'embed') && segs[1]) {
        return /^[a-zA-Z0-9_-]{6,20}$/.test(segs[1]) ? segs[1] : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export interface InvitationRendererProps {
  data: InvitationData;
  mode: 'sandbox' | 'editor' | 'guest';
  slug?: string;
  tier?: TierId;
  guestName?: string;
  guestTableLabel?: string;
  guestIsVip?: boolean;
  language?: InvitationLanguage;
  domainMode?: DomainMode;
  activeBlockId?: BlockType | null;
  onSelectBlock?: (blockId: BlockType) => void;
  wishes?: RsvpWish[];
  onSubmitWish?: (
    wish: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'> & { hidden?: boolean }
  ) => void;
  onSubmitGiftConfirmation?: (
    confirmation: Omit<GiftConfirmation, 'id' | 'createdAt'>
  ) => void;
  onOpenVoucherModal?: (themeId: ThemeId) => void;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  /** Incremented by Studio Editor "Putar Ulang Intro" to replay opening ceremony */
  replayIntroNonce?: number;
  /** Framer-Motion-inspired stagger animation prop sequenced via CSS classes across section children */
  stagger?: StaggerProp;
  /** Optional per-section stagger overrides */
  sectionStagger?: Partial<Record<BlockType, StaggerProp>>;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const GATE_DOOR_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

export const InvitationRenderer: React.FC<InvitationRendererProps> = ({
  data,
  mode,
  slug = 'bagas-nadin',
  tier = 'trial',
  guestName = 'Bapak/Ibu Tamu Undangan',
  guestTableLabel,
  guestIsVip = false,
  language,
  domainMode = 'paid',
  activeBlockId = null,
  onSelectBlock,
  wishes = [],
  onSubmitWish,
  onSubmitGiftConfirmation,
  onOpenVoucherModal,
  scrollContainerRef,
  replayIntroNonce = 0,
  stagger = true,
  sectionStagger,
}) => {
  const theme = THEME_MANIFESTS[data.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
  const activeLanguage: InvitationLanguage = language ?? data.language ?? 'id';
  const copy = getGuestCopy(activeLanguage);
  const isGuestMode = mode === 'guest';
  const isEditorMode = mode === 'editor';
  const framing = data.photoFraming ?? {
    cover: 'auto_face',
    groom: 'auto_face',
    bride: 'auto_face',
  };

  const [gateOpened, setGateOpened] = useState(!isGuestMode);
  const [qrPassOpen, setQrPassOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const lightboxTouchStartX = useRef<number | null>(null);
  const [lightboxImageStatus, setLightboxImageStatus] = useState<'loading' | 'loaded' | 'error'>(
    'loading'
  );
  const [lightboxRetryCount, setLightboxRetryCount] = useState(0);
  const lightboxImgRef = useRef<HTMLImageElement | null>(null);
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(data.cover.eventDate, data.cover.eventTime)
  );

  // Gift Confirmation form state
  const [giftFormOpen, setGiftFormOpen] = useState(false);
  const [giftSender, setGiftSender] = useState(
    guestName === 'Bapak/Ibu Tamu Undangan' ? '' : guestName
  );
  const [giftMethod, setGiftMethod] = useState<string>(
    data.digital_envelope.accounts[0]?.provider || 'Transfer Bank'
  );
  const [giftAmount, setGiftAmount] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [giftFeedback, setGiftFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Interactive 3D Ballroom tilt state for exclusive-3d-royal
  const [royalTilt, setRoyalTilt] = useState({ rx: 0, ry: 0 });
  const isEcoMode = Boolean(data.ecoMode3d);
  const isRoyal3dActive = theme.supports3dRoyal && !isEcoMode;
  const isRoyalGateCinematic = theme.cinematicProfile === 'royal-gate';
  const isEditorialCinema = theme.cinematicProfile === 'editorial-cinema';
  const isMinangDiorama = theme.cinematicProfile === 'minang-diorama';
  const isBaliCandiGate = theme.cinematicProfile === 'bali-candi-gate';
  const isSundaMelatiVeil = theme.cinematicProfile === 'sunda-melati-veil';
  const isGlasshouseBotani = theme.cinematicProfile === 'glasshouse-botani';
  const enableDioramaObjects = !isEditorMode && !isEcoMode;
  const enableThemeScrollMotion = !isEditorMode && !isEcoMode && !isMinangDiorama;
  const enableMotionReveal = isGuestMode && !isEcoMode;
  const enableParallax = isGuestMode && !isEcoMode;
  const coverObjectPosition =
    framing.cover === 'top' ? '50% 10%' : framing.cover === 'center' ? '50% 50%' : '50% 22%';
  const rendererRootRef = useRef<HTMLDivElement>(null);
  const [activeCinemaChapterIdx, setActiveCinemaChapterIdx] = useState(0);

  // Allow Studio Editor or Guest Preview to replay the intro cover ceremony on demand
  useEffect(() => {
    if (replayIntroNonce > 0) {
      setGateOpened(false);
    }
  }, [replayIntroNonce]);

  // Keep custom uploaded audio URL synced with audio engine
  useEffect(() => {
    weddingAudio.setCustomAudioUrl(data.customAudioDataUrl ?? null);
  }, [data.customAudioDataUrl]);

  // Reset lightbox zoom on photo change
  useEffect(() => {
    setLightboxZoomed(false);
  }, [lightboxIndex]);

  // RSVP Form state
  const [rsvpName, setRsvpName] = useState(
    guestName === 'Bapak/Ibu Tamu Undangan' ? '' : guestName
  );
  const [rsvpAttendance, setRsvpAttendance] = useState<AttendanceStatus>('hadir');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpSessionChoice, setRsvpSessionChoice] = useState<RsvpSessionChoice>('keduanya');
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [wishesLimit, setWishesLimit] = useState(8);
  const [ytEmbedActive, setYtEmbedActive] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setWishesLimit(8);
    setYtEmbedActive(false);
  }, [slug]);

  useEffect(() => {
    setGateOpened(!isGuestMode);
  }, [isGuestMode]);

  useEffect(() => {
    if (guestName && guestName !== 'Bapak/Ibu Tamu Undangan') {
      setRsvpName(guestName);
    }
  }, [guestName]);

  useEffect(() => {
    const update = () => setCountdown(computeCountdown(data.cover.eventDate, data.cover.eventTime));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [data.cover.eventDate, data.cover.eventTime]);

  useEffect(() => {
    setMusicPlaying(weddingAudio.isPlaying());
    return weddingAudio.subscribe(setMusicPlaying);
  }, []);

  useEffect(() => {
    return () => {
      if (isGuestMode) {
        weddingAudio.stop();
      }
    };
  }, [isGuestMode]);

  // Subtle scroll-driven tilt fallback for mobile touch devices on exclusive-3d-royal
  useEffect(() => {
    if (!isRoyal3dActive || !isGuestMode) {
      setRoyalTilt({ rx: 0, ry: 0 });
      return;
    }
    const onScroll = () => {
      const y = Math.min(window.scrollY, 320);
      const rx = Number(((y / 320) * 5 - 2.5).toFixed(2));
      setRoyalTilt((prev) => ({ rx, ry: prev.ry }));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isRoyal3dActive, isGuestMode]);

  const handleRoyalPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isRoyal3dActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setRoyalTilt({
      rx: Number((-py * 11).toFixed(2)),
      ry: Number((px * 13).toFixed(2)),
    });
  };

  const handleRoyalPointerLeave = () => {
    if (!isRoyal3dActive) return;
    setRoyalTilt({ rx: 0, ry: 0 });
  };

  const coupleTitle = `${data.cover.groomNickname || 'Mempelai Pria'} & ${
    data.cover.brideNickname || 'Mempelai Wanita'
  }`;
  const monogram = `${(data.cover.groomNickname || 'B').charAt(0).toUpperCase()} & ${(
    data.cover.brideNickname || 'N'
  )
    .charAt(0)
    .toUpperCase()}`;

  const visibleBlocks = useMemo(() => data.blocks.filter((b) => b.visible), [data.blocks]);
  const cinemaChapters = useMemo<CinemaChapterInfo[]>(() => {
    const labelMap: Record<BlockType, { code: string; label: string }> = {
      cover: { code: 'PROLOGUE', label: 'PEMBUKA' },
      couple_profile: { code: 'THE UNION', label: 'MEMPELAI' },
      event_schedule: { code: 'THE CEREMONY', label: 'ACARA' },
      gallery: { code: 'CONTACT SHEET', label: 'GALERI' },
      love_story: { code: 'THE STORY', label: 'KISAH' },
      digital_envelope: { code: 'WEDDING GIFT', label: 'AMPLOP' },
      rsvp_wishes: { code: 'GUESTBOOK', label: 'UCAPAN' },
    };
    return visibleBlocks.map((b, idx) => ({
      index: idx,
      code: labelMap[b.id].code,
      label: labelMap[b.id].label,
    }));
  }, [visibleBlocks]);

  const activeCinemaChapter: CinemaChapterInfo =
    cinemaChapters[activeCinemaChapterIdx] ??
    cinemaChapters[0] ?? { index: 0, code: 'PROLOGUE', label: 'PEMBUKA' };

  useEffect(() => {
    if (!isEditorialCinema || !isGuestMode || !gateOpened) {
      setActiveCinemaChapterIdx(0);
      return;
    }
    const rootEl = rendererRootRef.current;
    if (!rootEl || typeof IntersectionObserver === 'undefined') return;
    const sections = Array.from(rootEl.querySelectorAll<HTMLElement>('section[data-block-id]'));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const blockId = entry.target.getAttribute('data-block-id');
            const foundIdx = visibleBlocks.findIndex((b) => b.id === blockId);
            if (foundIdx >= 0) {
              bestRatio = entry.intersectionRatio;
              bestIdx = foundIdx;
            }
          }
        });
        if (bestIdx >= 0) {
          setActiveCinemaChapterIdx(bestIdx);
        }
      },
      {
        root: scrollContainerRef?.current ?? null,
        rootMargin: '-22% 0px -48% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [isEditorialCinema, isGuestMode, gateOpened, visibleBlocks, scrollContainerRef]);

  const visibleWishes = useMemo(() => wishes.filter((w) => !w.hidden), [wishes]);

  const attendanceStats = useMemo(() => {
    const hadir = visibleWishes.filter((w) => w.attendance === 'hadir').length;
    const ragu = visibleWishes.filter((w) => w.attendance === 'ragu').length;
    const tidak = visibleWishes.filter((w) => w.attendance === 'tidak_hadir').length;
    return { hadir, ragu, tidak };
  }, [visibleWishes]);

  const customPaletteStyle = useMemo<React.CSSProperties>(() => {
    const baseStyle: React.CSSProperties = { fontFamily: 'var(--inv-font-body)' };
    if (!data.customPalette) return baseStyle;
    return {
      ...baseStyle,
      ['--inv-canvas' as string]: data.customPalette.canvas,
      ['--inv-surface' as string]: data.customPalette.surface,
      ['--inv-ink' as string]: data.customPalette.ink,
      ['--inv-ink-muted' as string]: data.customPalette.inkMuted,
      ['--inv-accent' as string]: data.customPalette.accent,
      ['--inv-accent-contrast' as string]: data.customPalette.accentContrast,
      ['--inv-border' as string]: data.customPalette.border,
    };
  }, [data.customPalette]);

  const startAudioSync = () => {
    const started = data.musicEnabled
      ? weddingAudio.start(data.musicTrackId, data.customAudioDataUrl ?? null)
      : false;
    if (data.musicEnabled) {
      setMusicPlaying(started);
    }
  };

  const handleOpenInvitation = () => {
    startAudioSync();
    setGateOpened(true);
  };

  const handleToggleMusic = () => {
    weddingAudio.setCustomAudioUrl(data.customAudioDataUrl ?? null);
    const next = weddingAudio.toggle(data.musicTrackId);
    setMusicPlaying(next);
  };

  const handleGiftConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = sanitizeGiftConfirmationInput({
      senderName: giftSender,
      bankOrMethod: giftMethod,
      amount: giftAmount,
      message: giftMessage,
    });
    if (!res.ok || !res.payload) {
      setGiftFeedback({ type: 'error', text: res.error || 'Periksa kembali data konfirmasi hadiah.' });
      return;
    }
    onSubmitGiftConfirmation?.(res.payload);
    setGiftAmount('');
    setGiftMessage('');
    setGiftFeedback({
      type: 'success',
      text: 'Terima kasih! Konfirmasi tanda kasih Anda telah dicatat untuk kedua mempelai.',
    });
  };

  const handleNavigateBlockFromDock = (blockId: BlockType) => {
    const root = rendererRootRef.current ?? document;
    const el = root.querySelector<HTMLElement>(`[data-block-id="${blockId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyAccount = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = text;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        // Safely ignore clipboard failure in restricted browsers
      }
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
  };

  const galleryPhotos = data.gallery.photos;
  const activeLightboxPhoto =
    lightboxIndex !== null && galleryPhotos[lightboxIndex] ? galleryPhotos[lightboxIndex] : null;

  useEffect(() => {
    if (!isGuestMode || data.hideCouplePhotos || galleryPhotos.length === 0) {
      setLightboxIndex(null);
      return;
    }
    setLightboxIndex((curr) => (curr !== null && curr >= galleryPhotos.length ? 0 : curr));
  }, [isGuestMode, data.hideCouplePhotos, galleryPhotos.length]);

  // Synchronize skeleton loader state whenever active lightbox photo changes (handles cached images instantly)
  useEffect(() => {
    if (!activeLightboxPhoto) {
      setLightboxImageStatus('loading');
      return;
    }
    const imgEl = lightboxImgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setLightboxImageStatus('loaded');
    } else {
      setLightboxImageStatus('loading');
    }
  }, [activeLightboxPhoto?.id, activeLightboxPhoto?.url, lightboxRetryCount]);

  // Gently preload adjacent gallery photos while Lightbox is open for seamless prev/next transitions
  useEffect(() => {
    if (lightboxIndex === null || galleryPhotos.length <= 1 || typeof Image === 'undefined') {
      return;
    }
    const nextPhoto = galleryPhotos[(lightboxIndex + 1) % galleryPhotos.length];
    const prevPhoto = galleryPhotos[(lightboxIndex - 1 + galleryPhotos.length) % galleryPhotos.length];
    const preloaded: HTMLImageElement[] = [];

    for (const candidate of [nextPhoto, prevPhoto]) {
      if (!candidate?.url) continue;
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = candidate.url;
      preloaded.push(img);
    }

    return () => {
      preloaded.length = 0;
    };
  }, [lightboxIndex, galleryPhotos]);

  useEffect(() => {
    if (lightboxIndex === null || galleryPhotos.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((curr) =>
          curr === null ? null : (curr - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((curr) => (curr === null ? null : (curr + 1) % galleryPhotos.length));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, galleryPhotos.length]);

  const buildCalendarParams = (session: EventSession) => {
    const fullLocation = [session.venueName, session.address].filter(Boolean).join(', ');
    const descriptionParts = [
      `Undangan pernikahan ${coupleTitle}.`,
      session.venueName ? `Lokasi: ${session.venueName}` : '',
      session.address ? session.address : '',
      session.mapsUrl ? `Peta: ${session.mapsUrl}` : '',
    ].filter(Boolean);

    return {
      title: `${session.title} — ${coupleTitle}`,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      timezone: session.timezone,
      location: fullLocation,
      description: descriptionParts.join('\n'),
    };
  };

  const handleDownloadIcs = (session: EventSession) => {
    const icsContent = buildIcsContent(buildCalendarParams(session));
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'acara-pernikahan.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  };

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpFeedback(null);

    if (isHoneypotTriggered(honeypot)) {
      setRsvpFeedback({ type: 'success', text: 'Terima kasih atas ucapan dan doa restu Anda.' });
      setRsvpMessage('');
      return;
    }

    const cleanName = rsvpName.trim();
    if (!cleanName) {
      setRsvpFeedback({ type: 'error', text: 'Mohon isi nama lengkap Anda terlebih dahulu.' });
      return;
    }

    const { sanitized, strippedUrlCount } = sanitizeWishMessage(rsvpMessage);
    if (!sanitized) {
      setRsvpFeedback({
        type: 'error',
        text:
          strippedUrlCount > 0
            ? 'Tautan tidak diizinkan dalam buku ucapan. Mohon tulis ucapan tanpa tautan.'
            : 'Mohon tulis ucapan atau doa restu untuk kedua mempelai.',
      });
      return;
    }

    const requiresModeration = Boolean(data.rsvp_wishes.moderationEnabled);

    if (onSubmitWish) {
      onSubmitWish({
        guestName: cleanName,
        attendance: rsvpAttendance,
        guestCount: rsvpAttendance === 'hadir' ? rsvpCount : 0,
        sessionChoice: rsvpAttendance === 'hadir' ? rsvpSessionChoice : undefined,
        message: sanitized,
        hidden: requiresModeration,
      });
    }

    setRsvpMessage('');
    const successMessage = requiresModeration
      ? strippedUrlCount > 0
        ? 'Terima kasih! Ucapan Anda telah diterima dan menunggu persetujuan mempelai. Tautan otomatis dihapus demi keamanan buku tamu.'
        : 'Terima kasih! Ucapan Anda telah diterima dan menunggu persetujuan mempelai.'
      : strippedUrlCount > 0
      ? 'Ucapan tersimpan! Tautan otomatis dihapus demi keamanan buku tamu.'
      : 'Terima kasih! Konfirmasi kehadiran dan doa restu Anda telah tercatat.';

    setRsvpFeedback({
      type: 'success',
      text: successMessage,
    });
  };

  const resolveBlockStagger = (blockId: BlockType): StaggerProp => {
    if (data.staggerEnabled === false) return false;
    const base = sectionStagger?.[blockId] ?? stagger;
    if (base === false) return false;

    const tempo = data.animationTempo ?? 'cinematic';
    if (tempo === 'cinematic') return base;

    const tempoConfig =
      tempo === 'brisk'
        ? { staggerChildren: 0.045, delayChildren: 0.02, duration: 0.42 }
        : { staggerChildren: 0.115, delayChildren: 0.08, duration: 0.84 };

    if (typeof base === 'object' && base !== null) {
      return { ...tempoConfig, ...base };
    }
    return tempoConfig;
  };

  const wrapBlock = (blockId: BlockType, blockLabel: string, children: React.ReactNode) => {
    const isActive = isEditorMode && activeBlockId === blockId;
    const isFullBleedStage =
      isMinangDiorama ||
      ((isRoyalGateCinematic ||
        isEditorialCinema ||
        isBaliCandiGate ||
        isSundaMelatiVeil ||
        isGlasshouseBotani) &&
        blockId === 'cover');
    const blockStagger = resolveBlockStagger(blockId);

    if (!isEditorMode) {
      const useFlagshipStagedReveal =
        (isRoyalGateCinematic || isEditorialCinema || isGlasshouseBotani) && blockId !== 'cover';

      return (
        <section
          key={blockId}
          data-block-id={blockId}
          className={
            isFullBleedStage
              ? 'relative px-0 py-0'
              : 'relative px-4 py-7 sm:px-5 sm:py-8'
          }
        >
          {useFlagshipStagedReveal ? (
            <CinematicStagedReveal
              profile={
                isRoyalGateCinematic || isGlasshouseBotani ? 'pendopo-candlelight' : 'cinema-35mm'
              }
              enabled={!isEcoMode}
              stagger={blockStagger}
              themeId={data.themeId}
              blockId={blockId}
              scrollContainerRef={scrollContainerRef}
            >
              {children}
            </CinematicStagedReveal>
          ) : blockId === 'cover' ? (
            children
          ) : (
            <SectionStaggerContainer
              stagger={blockStagger}
              themeId={data.themeId}
              blockId={blockId}
              disabled={isEcoMode}
              scrollContainerRef={scrollContainerRef}
            >
              {children}
            </SectionStaggerContainer>
          )}
        </section>
      );
    }

    return (
      <section
        key={blockId}
        data-block-id={blockId}
        className={`group relative px-4 py-6 transition-colors sm:px-5 sm:py-7 ${
          isActive
            ? 'ring-2 ring-inset ring-emerald-700 bg-emerald-950/[0.03]'
            : 'hover:ring-1 hover:ring-inset hover:ring-emerald-700/40'
        }`}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--inv-ink-muted)]">{blockLabel}</span>
          <button
            type="button"
            onClick={() => onSelectBlock?.(blockId)}
            aria-label={`Ubah blok ${blockLabel}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-800/20 bg-white/95 px-3 py-1 text-xs font-medium text-emerald-900 shadow-xs transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ubah</span>
          </button>
        </div>
        {children}
      </section>
    );
  };

  const renderCoverCard = (isGate: boolean) => {
    const coverArchPhoto = (
      <ThemeArchPhoto
        theme={theme}
        src={data.cover.coverPhoto}
        alt={`Foto sampul pernikahan ${coupleTitle}`}
        hidePhoto={data.hideCouplePhotos}
        monogram={monogram}
        cropMode={framing.cover}
        animated={enableMotionReveal && !isRoyalGateCinematic}
      />
    );

    const coverContent = (
      <>
        {/* Layered 3D Royal Ballroom Inner Arch Depth */}
        {theme.supports3dRoyal && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-[calc(var(--inv-radius-card)-6px)] border border-[var(--inv-accent)]/30"
            style={isRoyal3dActive ? { transform: 'translateZ(12px)' } : undefined}
          />
        )}

        {!isRoyalGateCinematic && (
          <ThemeCornerFrame
            theme={theme}
            animated={enableMotionReveal}
            enableParallax={enableParallax && !isGate}
          />
        )}

        {theme.supports3dRoyal && (
          <div
            className="mb-2 flex items-center justify-center gap-1.5 text-[10px] tracking-[0.16em] text-[var(--inv-accent)]"
            style={isRoyal3dActive ? { transform: 'translateZ(20px)' } : undefined}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{isRoyal3dActive ? 'ROYAL 3D BALLROOM' : 'MODE HEMAT HP · 2.5D'}</span>
          </div>
        )}

        {isRoyalGateCinematic && !isGate && (
          <div className="mb-2 flex items-center justify-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--inv-accent)] uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{isEcoMode ? 'MODE HEMAT HP · 2.5D' : 'PENDOPO CAHAYA · ROYAL 2.5D'}</span>
          </div>
        )}

        {isEditorialCinema && !isGate && (
          <div className="mb-3 flex items-center justify-between border-b border-[var(--inv-border)] pb-2 font-mono text-[9px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
            <span>ISSUE NO. 01</span>
            <span>35MM EDITORIAL</span>
          </div>
        )}

        {theme.showBismillahHeader && <BismillahHeaderSvg />}

        <p
          className={
            isEditorialCinema
              ? 'text-[10px] tracking-[0.26em] text-[var(--inv-ink-muted)] uppercase'
              : 'text-xs tracking-[0.18em] text-[var(--inv-ink-muted)]'
          }
          style={isRoyal3dActive ? { transform: 'translateZ(18px)' } : undefined}
        >
          {data.cover.greeting || 'Undangan Pernikahan'}
        </p>

        {isRoyalGateCinematic && !isGate ? (
          <CinematicMaskReveal enabled={enableMotionReveal} immediate delay={0.18} className="mt-2">
            <h1
              className="text-4xl leading-tight text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {coupleTitle}
            </h1>
          </CinematicMaskReveal>
        ) : isEditorialCinema && !isGate ? (
          <CinematicMaskReveal enabled={enableMotionReveal} immediate delay={0.14} className="mt-2">
            <h1
              className="text-[44px] leading-[1.03] tracking-[-0.03em] text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {coupleTitle}
            </h1>
          </CinematicMaskReveal>
        ) : (
          <h1
            className="mt-2 text-4xl leading-tight text-[var(--inv-ink)]"
            style={{
              fontFamily: 'var(--inv-font-display)',
              ...(isRoyal3dActive ? { transform: 'translateZ(30px)' } : {}),
            }}
          >
            {coupleTitle}
          </h1>
        )}

        {!isGate && (
          <p className="mt-2 text-xs text-[var(--inv-ink-muted)]">
            {formatIndonesianDate(data.cover.eventDate)}
          </p>
        )}

        <div
          className="my-5"
          style={isRoyal3dActive ? { transform: 'translateZ(38px)' } : undefined}
        >
          {isRoyalGateCinematic && !isGate ? (
            <CinematicScrollSection
              enabled={enableParallax}
              scrollContainerRef={scrollContainerRef}
              depthPx={12}
            >
              <ThemeObjectReveal
                themeId={data.themeId}
                role="photo"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <KenBurnsCoverFrame enabled={enableMotionReveal}>
                  {coverArchPhoto}
                </KenBurnsCoverFrame>
              </ThemeObjectReveal>
            </CinematicScrollSection>
          ) : !isGate ? (
            <ThemeObjectReveal
              themeId={data.themeId}
              role="photo"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              {coverArchPhoto}
            </ThemeObjectReveal>
          ) : (
            coverArchPhoto
          )}
        </div>

        {isGate ? (
          <>
            <p className="text-xs text-[var(--inv-ink-muted)]">
              {formatShortIndonesianDate(data.cover.eventDate)} · {data.cover.venueShort}
            </p>
            <div
              className="mt-5 border-t border-[var(--inv-border)] pt-5"
              style={isRoyal3dActive ? { transform: 'translateZ(24px)' } : undefined}
            >
              <p className="text-[11px] text-[var(--inv-ink-muted)]">
                {copy.dearGuest}
              </p>
              <p className="mt-1 text-base font-semibold text-[var(--inv-ink)]">{guestName}</p>
              {(guestIsVip || guestTableLabel) && (
                <p className="mt-1 text-[11px] font-semibold text-[var(--inv-accent)]">
                  {guestIsVip ? `${copy.qrPass.vipBadge}` : ''}
                  {guestIsVip && guestTableLabel ? ' · ' : ''}
                  {guestTableLabel || ''}
                </p>
              )}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleOpenInvitation}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-6 py-3 text-sm font-semibold text-[var(--inv-accent-contrast)] shadow-sm transition-opacity hover:opacity-95"
              >
                <span>
                  {activeLanguage === 'en'
                    ? copy.openInvitationDefault
                    : data.cover.ctaText || copy.openInvitationDefault}
                </span>
              </motion.button>
            </div>
          </>
        ) : (
          <>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="cta"
              index={0}
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <p className="text-xs font-medium text-[var(--inv-ink)]">{data.cover.venueShort}</p>
            </ThemeObjectReveal>
            <SectionStaggerContainer
              stagger={resolveBlockStagger('cover')}
              themeId={data.themeId}
              blockId="cover"
              disabled={!enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
              className="mt-5 grid grid-cols-4 gap-2 border-t border-[var(--inv-border)] pt-4 tabular-nums"
              aria-label="Hitung mundur hari pernikahan"
            >
              {[
                { label: copy.countdown.days, value: countdown.days },
                { label: copy.countdown.hours, value: countdown.hours },
                { label: copy.countdown.minutes, value: countdown.minutes },
                { label: copy.countdown.seconds, value: countdown.seconds },
              ].map((item, idx) => (
                <StaggerItem key={item.label} index={idx} total={4}>
                  <ThemeObjectReveal
                    themeId={data.themeId}
                    role="stat"
                    index={idx}
                    enabled={enableThemeScrollMotion}
                    scrollContainerRef={scrollContainerRef}
                    className="rounded-lg border border-[var(--inv-border)]/70 bg-[var(--inv-canvas)] px-1.5 py-2 text-center shadow-[0_2px_8px_-6px_rgba(0,0,0,0.22)]"
                  >
                    <motion.div
                      key={`${item.label}-${item.value}`}
                      initial={enableMotionReveal ? { opacity: 0.65, y: -3 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                      className="text-lg font-semibold leading-none text-[var(--inv-accent)]"
                      style={{ fontFamily: 'var(--inv-font-display)' }}
                    >
                      {String(item.value).padStart(2, '0')}
                    </motion.div>
                    <div className="mt-1 text-[10px] text-[var(--inv-ink-muted)]">{item.label}</div>
                  </ThemeObjectReveal>
                </StaggerItem>
              ))}
            </SectionStaggerContainer>
          </>
        )}
      </>
    );

    if (isRoyalGateCinematic && !isGate) {
      return (
        <GoldFoilCard
          enabled={!isEcoMode}
          className="px-6 py-9 text-center"
          cornerOverlay={
            <ThemeCornerFrame
              theme={theme}
              animated={enableMotionReveal}
              enableParallax={enableParallax}
            />
          }
        >
          {coverContent}
        </GoldFoilCard>
      );
    }

    const cardInner = (
      <div
        data-testid={theme.supports3dRoyal ? 'royal-3d-hero-card' : undefined}
        data-royal-mode={theme.supports3dRoyal ? (isRoyal3dActive ? '3d' : '2.5d-eco') : undefined}
        onPointerMove={handleRoyalPointerMove}
        onPointerLeave={handleRoyalPointerLeave}
        style={
          isRoyal3dActive
            ? {
                transform: `rotateX(${royalTilt.rx}deg) rotateY(${royalTilt.ry}deg)`,
              }
            : undefined
        }
        className={`inv-editorial-card relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] px-5 py-8 text-center ${
          isRoyal3dActive
            ? 'royal-3d-card royal-gold-shimmer shadow-2xl'
            : 'inv-foil-sheen transition-transform duration-300'
        }`}
      >
        {coverContent}
      </div>
    );

    if (theme.supports3dRoyal) {
      return <div className="royal-3d-stage w-full">{cardInner}</div>;
    }
    return cardInner;
  };

  const renderBlock = (blockId: BlockType) => {
    switch (blockId) {
      case 'cover':
        if (isMinangDiorama) {
          return (
            <MinangRevealedHero
              greeting={data.cover.greeting || 'The Wedding of'}
              groomNickname={data.cover.groomNickname || 'Bagas'}
              brideNickname={data.cover.brideNickname || 'Nadin'}
              eventDateFormatted={formatIndonesianDate(data.cover.eventDate)}
              venueShort={data.cover.venueShort}
              coverPhoto={data.cover.coverPhoto}
              coverObjectPos={coverObjectPosition}
              hideCouplePhotos={data.hideCouplePhotos}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              scrollContainerRef={scrollContainerRef}
            />
          );
        }
        if (isRoyalGateCinematic) {
          return (
            <PendopoRevealedHero
              themeId={data.themeId}
              greeting={data.cover.greeting || 'The Wedding of'}
              coupleTitle={coupleTitle}
              monogram={monogram}
              eventDateFormatted={formatIndonesianDate(data.cover.eventDate)}
              venueShort={data.cover.venueShort}
              coverPhoto={data.cover.coverPhoto}
              hidePhoto={data.hideCouplePhotos}
              cropMode={framing.cover}
              countdown={countdown}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('cover')}
              scrollContainerRef={scrollContainerRef}
            />
          );
        }
        if (isEditorialCinema) {
          return (
            <EditorialCinemaRevealedHero
              themeId={data.themeId}
              greeting={data.cover.greeting || 'A Celebration of Love'}
              coupleTitle={coupleTitle}
              monogram={monogram}
              eventDateFormatted={formatIndonesianDate(data.cover.eventDate)}
              venueShort={data.cover.venueShort}
              coverPhoto={data.cover.coverPhoto}
              hidePhoto={data.hideCouplePhotos}
              cropMode={framing.cover}
              countdown={countdown}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('cover')}
              scrollContainerRef={scrollContainerRef}
            />
          );
        }
        if (isBaliCandiGate) {
          return (
            <BaliRevealedHero
              data={data}
              countdown={countdown}
              guestName={guestName}
              ecoMode={isEcoMode || isEditorMode}
              isPlaying={musicPlaying}
              onToggleAudio={handleToggleMusic}
              onOpenQrPass={isGuestMode ? () => setQrPassOpen(true) : undefined}
              stagger={resolveBlockStagger('cover')}
            />
          );
        }
        if (isSundaMelatiVeil) {
          return (
            <SundaRevealedHero
              data={data}
              countdown={countdown}
              guestName={guestName}
              ecoMode={isEcoMode || isEditorMode}
              isPlaying={musicPlaying}
              onToggleAudio={handleToggleMusic}
              onOpenQrPass={isGuestMode ? () => setQrPassOpen(true) : undefined}
              stagger={resolveBlockStagger('cover')}
            />
          );
        }
        if (isGlasshouseBotani) {
          return (
            <IstanaKacaRevealedHero
              themeId={data.themeId}
              greeting={data.cover.greeting || 'The Wedding of'}
              coupleTitle={coupleTitle}
              monogram={monogram}
              eventDateFormatted={formatIndonesianDate(data.cover.eventDate)}
              venueShort={data.cover.venueShort}
              coverPhoto={data.cover.coverPhoto}
              hidePhoto={data.hideCouplePhotos}
              cropMode={framing.cover}
              countdown={countdown}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('cover')}
              scrollContainerRef={scrollContainerRef}
            />
          );
        }
        return renderCoverCard(false);

      case 'couple_profile':
        if (isMinangDiorama) {
          const primarySession = data.event_schedule.sessions[0];
          const primaryCalUrl = primarySession
            ? buildGoogleCalendarUrl(buildCalendarParams(primarySession))
            : null;
          return (
            <div className="text-center">
              {/* Ivory Arch Couple Profile Card with Per-Object Scroll Choreography */}
              <div className="px-4 py-7 sm:px-5 bg-[var(--inv-canvas)]">
                <DioramaObjectReveal
                  enabled={enableDioramaObjects}
                  variant="arch"
                  scrollContainerRef={scrollContainerRef}
                >
                  <div className="rounded-t-[136px] rounded-b-2xl border border-[#C89B46]/40 bg-[var(--inv-surface)] px-5 pt-8 pb-7 shadow-[0_14px_30px_-20px_rgba(74,20,26,0.28)]">
                    <DioramaObjectReveal
                      enabled={enableDioramaObjects}
                      variant="crest"
                      delay={0.05}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <MinangGoldCrest className="w-28 h-11 mb-2.5" />
                    </DioramaObjectReveal>
                    <DioramaObjectReveal
                      enabled={enableDioramaObjects}
                      variant="rise"
                      delay={0.12}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A1A22] font-semibold">
                        We Are Getting Married
                      </p>
                      <p className="mt-2 mx-auto max-w-[260px] text-[11px] leading-relaxed text-[var(--inv-ink-muted)]">
                        Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:
                      </p>
                    </DioramaObjectReveal>

                    <div className="mt-6 space-y-5">
                      <div className="flex flex-col items-center">
                        {!data.hideCouplePhotos && data.couple_profile.bridePhoto && (
                          <DioramaObjectReveal
                            enabled={enableDioramaObjects}
                            variant="photo-zoom"
                            delay={0.08}
                            scrollContainerRef={scrollContainerRef}
                          >
                            <div className="mb-3 h-40 w-32 overflow-hidden rounded-[999px] border-2 border-[#C89B46]/65 bg-[#EFE2D2] shadow-md">
                              <img
                                src={data.couple_profile.bridePhoto}
                                alt={data.couple_profile.brideFullName}
                                referrerPolicy="no-referrer"
                                className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.bride)}`}
                              />
                            </div>
                          </DioramaObjectReveal>
                        )}
                        <DioramaObjectReveal
                          enabled={enableDioramaObjects}
                          variant="rise"
                          delay={0.16}
                          scrollContainerRef={scrollContainerRef}
                          className="flex flex-col items-center"
                        >
                          <h2
                            className="text-2xl leading-tight text-[var(--inv-ink)]"
                            style={{ fontFamily: 'var(--inv-font-display)' }}
                          >
                            {data.couple_profile.brideFullName}
                          </h2>
                          <p className="mt-1 max-w-[250px] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                            {data.couple_profile.brideParents}
                          </p>
                          {data.couple_profile.brideInstagram && (
                            <p className="mt-2 inline-block rounded-md bg-[var(--inv-accent)] px-3 py-1 text-[11px] font-medium text-[var(--inv-accent-contrast)]">
                              {data.couple_profile.brideInstagram}
                            </p>
                          )}
                        </DioramaObjectReveal>
                      </div>

                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="pop"
                        delay={0.08}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <div
                          className="text-3xl italic text-[#C89B46]"
                          style={{ fontFamily: 'var(--inv-font-display)' }}
                          aria-hidden="true"
                        >
                          &amp;
                        </div>
                      </DioramaObjectReveal>

                      <div className="flex flex-col items-center">
                        {!data.hideCouplePhotos && data.couple_profile.groomPhoto && (
                          <DioramaObjectReveal
                            enabled={enableDioramaObjects}
                            variant="photo-zoom"
                            delay={0.08}
                            scrollContainerRef={scrollContainerRef}
                          >
                            <div className="mb-3 h-40 w-32 overflow-hidden rounded-[999px] border-2 border-[#C89B46]/65 bg-[#EFE2D2] shadow-md">
                              <img
                                src={data.couple_profile.groomPhoto}
                                alt={data.couple_profile.groomFullName}
                                referrerPolicy="no-referrer"
                                className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.groom)}`}
                              />
                            </div>
                          </DioramaObjectReveal>
                        )}
                        <DioramaObjectReveal
                          enabled={enableDioramaObjects}
                          variant="rise"
                          delay={0.16}
                          scrollContainerRef={scrollContainerRef}
                          className="flex flex-col items-center"
                        >
                          <h2
                            className="text-2xl leading-tight text-[var(--inv-ink)]"
                            style={{ fontFamily: 'var(--inv-font-display)' }}
                          >
                            {data.couple_profile.groomFullName}
                          </h2>
                          <p className="mt-1 max-w-[250px] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                            {data.couple_profile.groomParents}
                          </p>
                          {data.couple_profile.groomInstagram && (
                            <p className="mt-2 inline-block rounded-md bg-[var(--inv-accent)] px-3 py-1 text-[11px] font-medium text-[var(--inv-accent-contrast)]">
                              {data.couple_profile.groomInstagram}
                            </p>
                          )}
                        </DioramaObjectReveal>
                      </div>
                    </div>
                  </div>
                </DioramaObjectReveal>
              </div>

              {/* Deep Burgundy Countdown & Ar-Rum Quote Banner (00:12-00:13) */}
              <div
                className="relative overflow-hidden text-[#FFF9F2] pb-8"
                style={{ backgroundColor: 'var(--inv-diorama-band, #68131B)' }}
              >
                {!data.hideCouplePhotos && (
                  <div className="grid grid-cols-3 h-28 overflow-hidden border-y border-[#E6C775]/35">
                    {[
                      data.cover.coverPhoto,
                      data.gallery.photos[0]?.url || data.couple_profile.bridePhoto,
                      data.gallery.photos[1]?.url || data.couple_profile.groomPhoto,
                    ].map((src, i) => (
                      <DioramaObjectReveal
                        key={i}
                        enabled={enableDioramaObjects}
                        variant="photo-zoom"
                        delay={i * 0.1}
                        scrollContainerRef={scrollContainerRef}
                        className="h-full overflow-hidden border-r last:border-r-0 border-white/20"
                      >
                        <img
                          src={src}
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full object-cover object-[50%_20%]"
                        />
                      </DioramaObjectReveal>
                    ))}
                  </div>
                )}

                <div className="px-6 pt-6">
                  <DioramaObjectReveal
                    enabled={enableDioramaObjects}
                    variant="rise"
                    delay={0.05}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6C775]">
                      Menuju Hari Bahagia
                    </p>
                    <h3
                      className="mt-1 text-3xl text-[#FFFBF4]"
                      style={{ fontFamily: 'var(--inv-font-display)' }}
                    >
                      CountDown
                    </h3>
                  </DioramaObjectReveal>

                  <SectionStaggerContainer
                    stagger={resolveBlockStagger('couple_profile')}
                    themeId={data.themeId}
                    blockId="couple_profile"
                    disabled={!enableDioramaObjects}
                    scrollContainerRef={scrollContainerRef}
                    className="mt-4 grid grid-cols-4 gap-2 tabular-nums"
                    aria-label="Hitung mundur hari pernikahan"
                  >
                    {[
                      { label: 'Hari', value: countdown.days },
                      { label: 'Jam', value: countdown.hours },
                      { label: 'Menit', value: countdown.minutes },
                      { label: 'Detik', value: countdown.seconds },
                    ].map((item, idx) => (
                      <StaggerItem key={item.label} index={idx} total={4}>
                        <DioramaObjectReveal
                          enabled={enableDioramaObjects}
                          variant="pop"
                          delay={0.08 + idx * 0.08}
                          scrollContainerRef={scrollContainerRef}
                        >
                          <div className="rounded-lg border border-[#E6C775]/30 bg-black/15 py-2.5 px-1">
                            <div
                              className="text-2xl font-medium leading-none text-[#FFFBF4]"
                              style={{ fontFamily: 'var(--inv-font-display)' }}
                            >
                              {String(item.value).padStart(2, '0')}
                            </div>
                            <div className="mt-1 text-[10px] tracking-wider uppercase text-[#F5EADA]/78">
                              {item.label}
                            </div>
                          </div>
                        </DioramaObjectReveal>
                      </StaggerItem>
                    ))}
                  </SectionStaggerContainer>

                  <DioramaObjectReveal
                    enabled={enableDioramaObjects}
                    variant="rise"
                    delay={0.14}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <p className="mt-5 mx-auto max-w-xs text-xs leading-relaxed text-[#F5EADA]/90 italic">
                      &ldquo;{data.couple_profile.openingQuote}&rdquo;
                    </p>
                    {data.couple_profile.quoteSource && (
                      <p className="mt-2 text-[11px] font-semibold tracking-wider text-[#E6C775]">
                        — {data.couple_profile.quoteSource}
                      </p>
                    )}
                  </DioramaObjectReveal>

                  {primaryCalUrl && (
                    <DioramaObjectReveal
                      enabled={enableDioramaObjects}
                      variant="pop"
                      delay={0.18}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <a
                        href={primaryCalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (isEditorMode) e.preventDefault();
                        }}
                        className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E6C775]/60 bg-[#FFFBF4] px-5 py-2 text-xs font-semibold text-[#4A141A] shadow-sm hover:bg-[#F5EADA] transition-colors"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-[#7A1A22]" aria-hidden="true" />
                        <span>Save The Date</span>
                      </a>
                    </DioramaObjectReveal>
                  )}
                </div>
              </div>
            </div>
          );
        }

        return (
          <div className="text-center">
            {isEditorialCinema && (
              <ThemeObjectReveal
                themeId={data.themeId}
                role="heading"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <p className="mb-3 font-mono text-[10px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
                  CHAPTER 01 · THE UNION
                </p>
              </ThemeObjectReveal>
            )}
            {theme.showBismillahHeader && (
              <ThemeObjectReveal
                themeId={data.themeId}
                role="heading"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <BismillahHeaderSvg />
              </ThemeObjectReveal>
            )}
            {isEditorialCinema ? (
              <CinematicQuoteCurtain
                quote={data.couple_profile.openingQuote}
                source={data.couple_profile.quoteSource}
                eyebrow="PROLOGUE · SUBTITLE"
                backgroundPhoto={data.gallery.photos[0]?.url || data.cover.coverPhoto}
                hidePhoto={data.hideCouplePhotos}
                enabled={enableMotionReveal}
                scrollContainerRef={scrollContainerRef}
              />
            ) : (
              <ThemeObjectReveal
                themeId={data.themeId}
                role="quote"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <p className="mx-auto max-w-xs text-xs leading-relaxed italic text-[var(--inv-ink-muted)]">
                  &ldquo;{data.couple_profile.openingQuote}&rdquo;
                </p>
                {data.couple_profile.quoteSource && (
                  <p className="mt-1.5 text-[11px] font-medium text-[var(--inv-accent)]">
                    — {data.couple_profile.quoteSource}
                  </p>
                )}
              </ThemeObjectReveal>
            )}

            <ThemeObjectReveal
              themeId={data.themeId}
              role="divider"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeSectionDivider theme={theme} animated={false} />
            </ThemeObjectReveal>

            <SectionStaggerContainer
              stagger={resolveBlockStagger('couple_profile')}
              themeId={data.themeId}
              blockId="couple_profile"
              disabled={!enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
              className="mt-4 space-y-6"
            >
              <StaggerItem index={0} total={3}>
                <ThemeObjectReveal
                  themeId={data.themeId}
                  role="portrait-left"
                  index={0}
                  enabled={enableThemeScrollMotion}
                  scrollContainerRef={scrollContainerRef}
                >
                  <div className="flex flex-col items-center">
                    {!data.hideCouplePhotos && data.couple_profile.groomPhoto && (
                      <div
                        className={`mb-3 overflow-hidden border border-[var(--inv-border)] bg-[var(--inv-surface)] ${
                          isEditorialCinema ? 'h-28 w-24 rounded-none' : 'h-24 w-24 rounded-full'
                        }`}
                      >
                        <img
                          src={data.couple_profile.groomPhoto}
                          alt={data.couple_profile.groomFullName}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.groom)}`}
                        />
                      </div>
                    )}
                    <CinematicMaskReveal
                      enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
                    >
                      <h2
                        className={
                          isEditorialCinema
                            ? 'text-[30px] leading-tight tracking-[-0.025em] text-[var(--inv-ink)]'
                            : 'text-2xl text-[var(--inv-ink)]'
                        }
                        style={{ fontFamily: 'var(--inv-font-display)' }}
                      >
                        {data.couple_profile.groomFullName}
                      </h2>
                    </CinematicMaskReveal>
                    <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                      {data.couple_profile.groomParents}
                    </p>
                    {data.couple_profile.groomInstagram && (
                      <p className="mt-1 text-[11px] text-[var(--inv-accent)]">
                        {data.couple_profile.groomInstagram}
                      </p>
                    )}
                  </div>
                </ThemeObjectReveal>
              </StaggerItem>

              <StaggerItem index={1} total={3}>
                <ThemeObjectReveal
                  themeId={data.themeId}
                  role="ampersand"
                  index={1}
                  enabled={enableThemeScrollMotion}
                  scrollContainerRef={scrollContainerRef}
                >
                  <div
                    className="text-2xl text-[var(--inv-accent)]"
                    style={{ fontFamily: 'var(--inv-font-display)' }}
                    aria-hidden="true"
                  >
                    &amp;
                  </div>
                </ThemeObjectReveal>
              </StaggerItem>

              <StaggerItem index={2} total={3}>
                <ThemeObjectReveal
                  themeId={data.themeId}
                  role="portrait-right"
                  index={2}
                  enabled={enableThemeScrollMotion}
                  scrollContainerRef={scrollContainerRef}
                >
                  <div className="flex flex-col items-center">
                    {!data.hideCouplePhotos && data.couple_profile.bridePhoto && (
                      <div
                        className={`mb-3 overflow-hidden border border-[var(--inv-border)] bg-[var(--inv-surface)] ${
                          isEditorialCinema ? 'h-28 w-24 rounded-none' : 'h-24 w-24 rounded-full'
                        }`}
                      >
                        <img
                          src={data.couple_profile.bridePhoto}
                          alt={data.couple_profile.brideFullName}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.bride)}`}
                        />
                      </div>
                    )}
                    <CinematicMaskReveal
                      enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
                      delay={0.08}
                    >
                      <h2
                        className={
                          isEditorialCinema
                            ? 'text-[30px] leading-tight tracking-[-0.025em] text-[var(--inv-ink)]'
                            : 'text-2xl text-[var(--inv-ink)]'
                        }
                        style={{ fontFamily: 'var(--inv-font-display)' }}
                      >
                        {data.couple_profile.brideFullName}
                      </h2>
                    </CinematicMaskReveal>
                    <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                      {data.couple_profile.brideParents}
                    </p>
                    {data.couple_profile.brideInstagram && (
                      <p className="mt-1 text-[11px] text-[var(--inv-accent)]">
                        {data.couple_profile.brideInstagram}
                      </p>
                    )}
                  </div>
                </ThemeObjectReveal>
              </StaggerItem>
            </SectionStaggerContainer>
          </div>
        );

      case 'event_schedule':
        if (isMinangDiorama) {
          return (
            <MinangParallaxArchWindow
              photoUrl={data.cover.coverPhoto}
              hidePhoto={data.hideCouplePhotos}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('event_schedule')}
              scrollContainerRef={scrollContainerRef}
              accentButterfly="both"
              eyebrow="Wedding Event"
              title={data.event_schedule.sectionTitle}
              subtitle="Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri rangkaian acara kami."
            >
              {data.event_schedule.sessions.map((session) => {
                const googleCalUrl = buildGoogleCalendarUrl(buildCalendarParams(session));
                return (
                  <DioramaObjectReveal
                    key={session.id}
                    enabled={enableDioramaObjects}
                    variant="arch"
                    scrollContainerRef={scrollContainerRef}
                  >
                    <div className="rounded-t-[136px] rounded-b-2xl border-2 border-[#C89B46]/50 bg-[#FFFBF4] px-5 pt-9 pb-6 text-center text-[#4A141A] shadow-[0_18px_36px_-18px_rgba(32,6,10,0.68)]">
                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="crest"
                        delay={0.05}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <MinangGoldCrest className="w-28 h-11 mb-3" />
                      </DioramaObjectReveal>
                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="rise"
                        delay={0.11}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <h3
                          className="text-2xl tracking-wide uppercase text-[#7A1A22]"
                          style={{ fontFamily: 'var(--inv-font-display)' }}
                        >
                          {session.title}
                        </h3>
                      </DioramaObjectReveal>
                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="line-x"
                        delay={0.16}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <div className="my-2.5 flex items-center justify-center gap-2 text-[#7A1A22]/50">
                          <span className="w-8 h-px bg-[#C89B46]/60" />
                          <Heart className="h-3 w-3 fill-[#7A1A22] text-[#7A1A22]" aria-hidden="true" />
                          <span className="w-8 h-px bg-[#C89B46]/60" />
                        </div>
                      </DioramaObjectReveal>
                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="rise"
                        delay={0.2}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#4A141A]">
                          {formatIndonesianDate(session.date)}
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-[#764442]">
                          Pukul {session.startTime} – {session.endTime} {session.timezone}
                        </p>
                      </DioramaObjectReveal>

                      <div className="mt-4 pt-3.5 border-t border-[#D9BFA8]">
                        <DioramaObjectReveal
                          enabled={enableDioramaObjects}
                          variant="pop"
                          delay={0.1}
                          scrollContainerRef={scrollContainerRef}
                        >
                          <MapPin className="mx-auto mb-1.5 h-4 w-4 text-[#7A1A22]" aria-hidden="true" />
                        </DioramaObjectReveal>
                        <DioramaObjectReveal
                          enabled={enableDioramaObjects}
                          variant="rise"
                          delay={0.16}
                          scrollContainerRef={scrollContainerRef}
                        >
                          <p className="text-xs font-semibold text-[#4A141A]">{session.venueName}</p>
                          <p className="mt-1 text-xs leading-relaxed text-[#764442]">
                            {session.address}
                          </p>
                        </DioramaObjectReveal>
                      </div>

                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="rise"
                        delay={0.2}
                        scrollContainerRef={scrollContainerRef}
                        className="mt-4 space-y-2"
                      >
                        {(() => {
                          const safeMapsHref = getSafeMapsHref(session.mapsUrl);
                          if (!safeMapsHref) return null;
                          return (
                            <motion.a
                              whileTap={{ scale: 0.97 }}
                              href={safeMapsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                if (isEditorMode) e.preventDefault();
                              }}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#7A1A22] px-4 py-2 text-xs font-semibold text-[#FFF9F2] shadow-sm hover:bg-[#64141B] transition-colors whitespace-nowrap"
                            >
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Buka Google Maps</span>
                              <ExternalLink className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                            </motion.a>
                          );
                        })()}
                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={googleCalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (isEditorMode) e.preventDefault();
                            }}
                            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-md border border-[#D9BFA8] bg-[#F5EADA]/65 px-2.5 py-2 text-[11px] font-medium text-[#4A141A] hover:border-[#7A1A22]"
                          >
                            <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-[#7A1A22]" aria-hidden="true" />
                            <span className="truncate">Google Calendar</span>
                          </a>
                          <button
                            type="button"
                            onClick={(e) => {
                              if (isEditorMode) return;
                              e.stopPropagation();
                              handleDownloadIcs(session);
                            }}
                            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-md border border-[#D9BFA8] bg-[#F5EADA]/65 px-2.5 py-2 text-[11px] font-medium text-[#4A141A] hover:border-[#7A1A22]"
                          >
                            <Download className="h-3.5 w-3.5 shrink-0 text-[#7A1A22]" aria-hidden="true" />
                            <span className="truncate">Unduh .ICS</span>
                          </button>
                        </div>
                      </DioramaObjectReveal>
                    </div>
                  </DioramaObjectReveal>
                );
              })}
            </MinangParallaxArchWindow>
          );
        }

        return (
          <div>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="heading"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              {isEditorialCinema && (
                <p className="mb-1.5 text-center font-mono text-[10px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
                  CHAPTER 02 · THE CEREMONY
                </p>
              )}
              <CinematicMaskReveal
                enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
              >
                <h2
                  className={
                    isEditorialCinema
                      ? 'text-center text-3xl tracking-[-0.025em] text-[var(--inv-ink)]'
                      : 'text-center text-2xl text-[var(--inv-ink)]'
                  }
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {data.event_schedule.sectionTitle}
                </h2>
              </CinematicMaskReveal>
            </ThemeObjectReveal>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="divider"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeSectionDivider theme={theme} animated={false} />
            </ThemeObjectReveal>

            <SectionStaggerContainer
              stagger={resolveBlockStagger('event_schedule')}
              themeId={data.themeId}
              blockId="event_schedule"
              disabled={!enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
              className="mt-4 space-y-4"
            >
              {data.event_schedule.sessions.map((session, idx) => {
                const googleCalUrl = buildGoogleCalendarUrl(buildCalendarParams(session));
                const eventCardBody = (
                  <>
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="heading"
                      index={0}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      {isEditorialCinema && (
                        <p className="mb-1.5 font-mono text-[9px] tracking-[0.26em] text-[var(--inv-paper-muted)] uppercase">
                          SCENE {String(idx + 1).padStart(2, '0')} · SCHEDULE
                        </p>
                      )}
                      <h3
                        className={
                          isEditorialCinema
                            ? 'text-2xl tracking-[-0.02em] text-[var(--inv-paper-ink)]'
                            : 'text-xl text-[var(--inv-accent)]'
                        }
                        style={{ fontFamily: 'var(--inv-font-display)' }}
                      >
                        {session.title}
                      </h3>
                      <div
                        className={`mt-2.5 flex items-center justify-center gap-1.5 text-xs font-medium ${
                          isEditorialCinema
                            ? 'text-[var(--inv-paper-ink)]'
                            : 'text-[var(--inv-ink)]'
                        }`}
                      >
                        <Calendar
                          className={`h-3.5 w-3.5 ${
                            isEditorialCinema
                              ? 'text-[var(--inv-paper-muted)]'
                              : 'text-[var(--inv-accent)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{formatIndonesianDate(session.date)}</span>
                      </div>
                      <p
                        className={`mt-1 text-xs tabular-nums ${
                          isEditorialCinema
                            ? 'text-[var(--inv-paper-muted)]'
                            : 'text-[var(--inv-ink-muted)]'
                        }`}
                      >
                        Pukul {session.startTime} – {session.endTime} {session.timezone}
                      </p>
                    </ThemeObjectReveal>
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="quote"
                      index={1}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                      className={`mt-3 border-t pt-3 ${
                        isEditorialCinema
                          ? 'border-[var(--inv-paper-border)]'
                          : 'border-[var(--inv-border)]'
                      }`}
                    >
                      <p
                        className={`text-xs font-semibold ${
                          isEditorialCinema
                            ? 'text-[var(--inv-paper-ink)]'
                            : 'text-[var(--inv-ink)]'
                        }`}
                      >
                        {session.venueName}
                      </p>
                      <p
                        className={`mt-1 text-xs leading-relaxed ${
                          isEditorialCinema
                            ? 'text-[var(--inv-paper-muted)]'
                            : 'text-[var(--inv-ink-muted)]'
                        }`}
                      >
                        {session.address}
                      </p>
                    </ThemeObjectReveal>
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="cta"
                      index={2}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                      className="mt-4 space-y-2"
                    >
                      {(() => {
                        const safeMapsHref = getSafeMapsHref(session.mapsUrl);
                        if (!safeMapsHref) return null;
                        return (
                          <motion.a
                            whileTap={{ scale: 0.97 }}
                            href={safeMapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (isEditorMode) e.preventDefault();
                            }}
                            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 whitespace-nowrap ${
                              isEditorialCinema
                                ? 'rounded-sm bg-[var(--inv-paper-ink)] text-[var(--inv-paper-surface)]'
                                : 'rounded-xl bg-[var(--inv-accent)] text-[var(--inv-accent-contrast)]'
                            }`}
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Buka Google Maps</span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                          </motion.a>
                        );
                      })()}
                      <div className="grid grid-cols-2 gap-2">
                        <motion.a
                          whileTap={{ scale: 0.97 }}
                          href={googleCalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Simpan ${session.title} ke Google Calendar`}
                          onClick={(e) => {
                            if (isEditorMode) e.preventDefault();
                          }}
                          className={`inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                            isEditorialCinema
                              ? 'rounded-sm border-[var(--inv-paper-border)] bg-transparent text-[var(--inv-paper-ink)] hover:border-[var(--inv-paper-ink)]'
                              : 'rounded-xl border-[var(--inv-border)] bg-[var(--inv-canvas)] text-[var(--inv-ink)] hover:border-[var(--inv-accent)]'
                          }`}
                        >
                          <CalendarPlus
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isEditorialCinema
                                ? 'text-[var(--inv-paper-ink)]'
                                : 'text-[var(--inv-accent)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">Google Calendar</span>
                        </motion.a>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          aria-label={`Unduh file kalender .ICS untuk ${session.title}`}
                          onClick={(e) => {
                            if (isEditorMode) return;
                            e.stopPropagation();
                            handleDownloadIcs(session);
                          }}
                          className={`inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                            isEditorialCinema
                              ? 'rounded-sm border-[var(--inv-paper-border)] bg-transparent text-[var(--inv-paper-ink)] hover:border-[var(--inv-paper-ink)]'
                              : 'rounded-xl border-[var(--inv-border)] bg-[var(--inv-canvas)] text-[var(--inv-ink)] hover:border-[var(--inv-accent)]'
                          }`}
                        >
                          <Download
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isEditorialCinema
                                ? 'text-[var(--inv-paper-ink)]'
                                : 'text-[var(--inv-accent)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">Unduh .ICS</span>
                        </motion.button>
                      </div>
                    </ThemeObjectReveal>
                  </>
                );

                return (
                  <StaggerItem
                    key={session.id}
                    index={idx}
                    total={data.event_schedule.sessions.length}
                  >
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="card"
                      index={idx}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      {isRoyalGateCinematic ? (
                        <CinematicScrollSection
                          enabled={enableParallax}
                          scrollContainerRef={scrollContainerRef}
                          depthPx={8}
                        >
                          <GoldFoilCard enabled={!isEcoMode} className="p-5 text-center">
                            {eventCardBody}
                          </GoldFoilCard>
                        </CinematicScrollSection>
                      ) : isEditorialCinema ? (
                        <div
                          data-cinema-card="linen-ivory"
                          className="relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-paper-border)] bg-[var(--inv-paper-surface)] p-5 text-center text-[var(--inv-paper-ink)] shadow-[0_18px_36px_-22px_rgba(0,0,0,0.65)]"
                        >
                          {eventCardBody}
                        </div>
                      ) : (
                        <div className="inv-editorial-card relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center">
                          {eventCardBody}
                        </div>
                      )}
                    </ThemeObjectReveal>
                  </StaggerItem>
                );
              })}
            </SectionStaggerContainer>

            {/* Dress Code Swatch Guide */}
            {data.dressCode?.enabled && data.dressCode.swatches.length > 0 && (
              <div
                data-dress-code="true"
                className="inv-editorial-card mt-5 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center"
              >
                <p className="text-[10px] font-semibold tracking-[0.22em] text-[var(--inv-accent)] uppercase">
                  Dress Code
                </p>
                <h3
                  className="mt-1 text-xl font-semibold text-[var(--inv-ink)]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {data.dressCode.title || 'Panduan Busana'}
                </h3>
                {data.dressCode.note && (
                  <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                    {data.dressCode.note}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
                  {data.dressCode.swatches.map((swatch) => (
                    <div key={swatch.id} className="flex flex-col items-center gap-1.5">
                      <span
                        className="h-9 w-9 rounded-full border border-black/15 shadow-sm"
                        style={{ backgroundColor: swatch.hex }}
                        aria-label={`Warna ${swatch.label}`}
                      />
                      <span className="text-[11px] font-medium text-[var(--inv-ink-muted)]">
                        {swatch.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case 'gallery': {
        const isLiveStream = isLiveStreamingUrl(data.gallery.videoUrl);
        if (isMinangDiorama) {
          return (
            <div className="bg-[#FFFBF4] border-y border-[#C89B46]/30 px-4 py-9 sm:px-5 text-center text-[#4A141A]">
              <DioramaObjectReveal
                enabled={enableDioramaObjects}
                variant="crest"
                scrollContainerRef={scrollContainerRef}
              >
                <MinangGoldCrest className="w-24 h-10 mb-2" />
              </DioramaObjectReveal>
              <DioramaObjectReveal
                enabled={enableDioramaObjects}
                variant="rise"
                delay={0.08}
                scrollContainerRef={scrollContainerRef}
              >
                <p className="text-[10px] uppercase tracking-[0.24em] font-semibold text-[#7A1A22]">
                  Galeri Foto
                </p>
                <h2
                  className="mt-1 text-3xl text-[#4A141A]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {data.gallery.sectionTitle}
                </h2>
              </DioramaObjectReveal>
              <DioramaObjectReveal
                enabled={enableDioramaObjects}
                variant="line-x"
                delay={0.14}
                scrollContainerRef={scrollContainerRef}
              >
                <div className="my-3 flex items-center justify-center gap-2 text-[#7A1A22]/50">
                  <span className="w-10 h-px bg-[#C89B46]/65" />
                  <Heart className="h-3 w-3 fill-[#7A1A22] text-[#7A1A22]" aria-hidden="true" />
                  <span className="w-10 h-px bg-[#C89B46]/65" />
                </div>
              </DioramaObjectReveal>

              {data.hideCouplePhotos ? (
                <DioramaObjectReveal
                  enabled={enableDioramaObjects}
                  variant="rise"
                  scrollContainerRef={scrollContainerRef}
                >
                  <div className="mt-4 rounded-xl border border-[#D9BFA8] bg-[#F5EADA]/65 p-5 text-center">
                    <p className="text-xs leading-relaxed text-[#764442]">
                      Galeri foto mempelai sedang disembunyikan. Anda dapat menampilkannya kembali lewat menu Tema &amp; Gaya.
                    </p>
                  </div>
                </DioramaObjectReveal>
              ) : (
                <SectionStaggerContainer
                  stagger={resolveBlockStagger('gallery')}
                  themeId={data.themeId}
                  blockId="gallery"
                  disabled={!enableDioramaObjects}
                  scrollContainerRef={scrollContainerRef}
                  className="mt-4 grid grid-cols-2 gap-2.5"
                >
                  {galleryPhotos.map((photo, idx) => {
                    const isWideTile =
                      idx === 0 ||
                      (galleryPhotos.length > 2 &&
                        galleryPhotos.length % 2 === 0 &&
                        idx === galleryPhotos.length - 1);
                    return (
                      <StaggerItem
                        key={photo.id}
                        index={idx}
                        total={galleryPhotos.length}
                        className={isWideTile ? 'col-span-2' : ''}
                      >
                        <DioramaObjectReveal
                          enabled={enableDioramaObjects}
                          variant="photo-zoom"
                          delay={(idx % 2) * 0.09}
                          scrollContainerRef={scrollContainerRef}
                        >
                          {isGuestMode ? (
                            <button
                              type="button"
                              onClick={() => setLightboxIndex(idx)}
                              aria-label={`Lihat foto ${photo.caption || `Momen ${idx + 1}`} layar penuh`}
                              className={`group block w-full overflow-hidden rounded-xl border-2 border-[#C89B46]/45 bg-[#EFE2D2] text-left shadow-[0_10px_22px_-14px_rgba(74,20,26,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1A22] ${
                                isWideTile ? 'aspect-[4/3]' : 'aspect-[3/4]'
                              }`}
                            >
                              <img
                                src={photo.url}
                                alt={photo.caption || `Momen ${coupleTitle}`}
                                referrerPolicy="no-referrer"
                                className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${getPhotoCropObjectClass(
                                  framing.cover
                                )}`}
                              />
                            </button>
                          ) : (
                            <figure
                              className={`overflow-hidden rounded-xl border-2 border-[#C89B46]/45 bg-[#EFE2D2] shadow-[0_10px_22px_-14px_rgba(74,20,26,0.4)] ${
                                isWideTile ? 'aspect-[4/3]' : 'aspect-[3/4]'
                              }`}
                            >
                              <img
                                src={photo.url}
                                alt={photo.caption || `Momen ${coupleTitle}`}
                                referrerPolicy="no-referrer"
                                className={`h-full w-full object-cover ${getPhotoCropObjectClass(
                                  framing.cover
                                )}`}
                              />
                            </figure>
                          )}
                        </DioramaObjectReveal>
                      </StaggerItem>
                    );
                  })}
                </SectionStaggerContainer>
              )}

              {(() => {
                const safeVideoHref = getSafeVideoHref(data.gallery.videoUrl);
                if (!safeVideoHref) return null;
                const ytId = extractYoutubeVideoId(safeVideoHref);
                return (
                  <DioramaObjectReveal
                    enabled={enableDioramaObjects}
                    variant="pop"
                    delay={0.12}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <div className="mt-4 space-y-2.5">
                      {ytId && !isEditorMode && ytEmbedActive && (
                        <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#D9BFA8] bg-black">
                          <iframe
                            src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0`}
                            title="Video Prewedding / Live Streaming"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      )}
                      {ytId && !isEditorMode && !ytEmbedActive && (
                        <button
                          type="button"
                          onClick={() => setYtEmbedActive(true)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[#7A1A22]/30 bg-[#F5EADA] px-4 py-2.5 text-xs font-semibold text-[#7A1A22] transition-colors hover:bg-[#EFE0CB]"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Putar Video di Halaman</span>
                        </button>
                      )}
                      <a
                        href={safeVideoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (isEditorMode) e.preventDefault();
                        }}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#7A1A22] px-4 py-2.5 text-xs font-semibold text-[#FFF9F2] shadow-sm hover:bg-[#64141B] transition-colors"
                      >
                        {isLiveStream ? (
                          <>
                            <Radio className="h-3.5 w-3.5 text-[#E6C775]" aria-hidden="true" />
                            <span>Gabung Live Streaming</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 text-[#E6C775]" aria-hidden="true" />
                            <span>Tonton Video Prewedding</span>
                          </>
                        )}
                      </a>
                    </div>
                  </DioramaObjectReveal>
                );
              })()}
            </div>
          );
        }

        return (
          <div>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="heading"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              {isEditorialCinema && (
                <p className="mb-1.5 text-center font-mono text-[10px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
                  CHAPTER 03 · CONTACT SHEET
                </p>
              )}
              <CinematicMaskReveal
                enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
              >
                <h2
                  className={
                    isEditorialCinema
                      ? 'text-center text-3xl tracking-[-0.025em] text-[var(--inv-ink)]'
                      : 'text-center text-2xl text-[var(--inv-ink)]'
                  }
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {data.gallery.sectionTitle}
                </h2>
              </CinematicMaskReveal>
            </ThemeObjectReveal>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="divider"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeSectionDivider theme={theme} animated={false} />
            </ThemeObjectReveal>

            {data.hideCouplePhotos ? (
              <ThemeObjectReveal
                themeId={data.themeId}
                role="card"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <div className="mt-3 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center">
                  <p className="text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                    Galeri foto mempelai disembunyikan secara bawaan pada tema Islami Syar&apos;i.
                    Anda dapat menampilkannya kembali lewat menu Tema &amp; Gaya.
                  </p>
                </div>
              </ThemeObjectReveal>
            ) : isEditorialCinema ? (
              <ThemeObjectReveal
                themeId={data.themeId}
                role="photo"
                index={0}
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <HorizontalFilmstripGallery
                  photos={galleryPhotos}
                  coupleTitle={coupleTitle}
                  cropMode={framing.cover}
                  isGuestMode={isGuestMode}
                  onSelectPhoto={(idx) => setLightboxIndex(idx)}
                />
              </ThemeObjectReveal>
            ) : (
              <SectionStaggerContainer
                stagger={resolveBlockStagger('gallery')}
                themeId={data.themeId}
                blockId="gallery"
                disabled={!enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
                className="mt-4 grid grid-cols-2 gap-2.5"
              >
                {galleryPhotos.map((photo, idx) => (
                  <StaggerItem
                    key={photo.id}
                    index={idx}
                    total={galleryPhotos.length}
                    className={idx === 0 ? 'col-span-2' : ''}
                  >
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="photo"
                      index={idx % 4}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      {isGuestMode ? (
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          aria-label={`Lihat foto ${photo.caption || `Momen ${idx + 1}`} layar penuh`}
                          className={`group block w-full overflow-hidden rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--inv-accent)] ${
                            idx === 0 ? 'aspect-[4/3]' : 'aspect-[3/4]'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || `Momen ${coupleTitle}`}
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${getPhotoCropObjectClass(
                              framing.cover
                            )}`}
                          />
                        </button>
                      ) : (
                        <figure
                          className={`overflow-hidden rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] ${
                            idx === 0 ? 'aspect-[4/3]' : 'aspect-[3/4]'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || `Momen ${coupleTitle}`}
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover ${getPhotoCropObjectClass(
                              framing.cover
                            )}`}
                          />
                        </figure>
                      )}
                    </ThemeObjectReveal>
                  </StaggerItem>
                ))}
              </SectionStaggerContainer>
            )}

            {(() => {
              const safeVideoHref = getSafeVideoHref(data.gallery.videoUrl);
              if (!safeVideoHref) return null;
              const ytId = extractYoutubeVideoId(safeVideoHref);
              return (
                <ThemeObjectReveal
                  themeId={data.themeId}
                  role="cta"
                  index={1}
                  enabled={enableThemeScrollMotion}
                  scrollContainerRef={scrollContainerRef}
                >
                  <div className="mt-3 space-y-2.5">
                    {ytId && !isEditorMode && ytEmbedActive && (
                      <div className="aspect-video w-full overflow-hidden rounded-xl border border-[var(--inv-border)] bg-black">
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0`}
                          title="Video Prewedding / Live Streaming"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      </div>
                    )}
                    {ytId && !isEditorMode && !ytEmbedActive && (
                      <button
                        type="button"
                        onClick={() => setYtEmbedActive(true)}
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-4 py-2.5 text-xs font-semibold text-[var(--inv-ink)] hover:border-[var(--inv-accent)]"
                      >
                        <Play className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                        <span>Putar Video di Halaman</span>
                      </button>
                    )}
                    <a
                      href={safeVideoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (isEditorMode) e.preventDefault();
                      }}
                      className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 py-2.5 text-xs font-medium text-[var(--inv-ink)] hover:opacity-90"
                    >
                      {isLiveStream ? (
                        <>
                          <Radio className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                          <span>Gabung Live Streaming</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                          <span>Tonton Video Prewedding</span>
                        </>
                      )}
                    </a>
                  </div>
                </ThemeObjectReveal>
              );
            })()}
          </div>
        );
      }

      case 'love_story':
        if (isMinangDiorama) {
          return (
            <MinangLoveStoryStage
              sectionTitle={data.love_story.sectionTitle}
              milestones={data.love_story.milestones}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('love_story')}
              scrollContainerRef={scrollContainerRef}
            />
          );
        }

        return (
          <div>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="heading"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              {isEditorialCinema && (
                <p className="mb-1.5 text-center font-mono text-[10px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
                  CHAPTER 04 · THE STORY
                </p>
              )}
              <CinematicMaskReveal
                enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
              >
                <h2
                  className={
                    isEditorialCinema
                      ? 'text-center text-3xl tracking-[-0.025em] text-[var(--inv-ink)]'
                      : 'text-center text-2xl text-[var(--inv-ink)]'
                  }
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {data.love_story.sectionTitle}
                </h2>
              </CinematicMaskReveal>
            </ThemeObjectReveal>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="divider"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeSectionDivider theme={theme} animated={false} />
            </ThemeObjectReveal>

            {isEditorialCinema && data.love_story.milestones[0] && (
              <div className="mt-4">
                <CinematicQuoteCurtain
                  quote={data.love_story.milestones[0].story}
                  source={`${data.love_story.milestones[0].year} · ${data.love_story.milestones[0].title}`}
                  eyebrow="REEL NOTE · OPENING SCENE"
                  backgroundPhoto={data.gallery.photos[1]?.url || data.cover.coverPhoto}
                  hidePhoto={data.hideCouplePhotos}
                  enabled={enableMotionReveal}
                  scrollContainerRef={scrollContainerRef}
                />
              </div>
            )}

            <ThemeScrollTimelineSpine
              themeId={data.themeId}
              enabled={enableThemeScrollMotion}
              stagger={resolveBlockStagger('love_story')}
              scrollContainerRef={scrollContainerRef}
            >
              <ol className="mt-4 space-y-3.5">
                {data.love_story.milestones.map((ms, idx) => (
                  <StaggerItem
                    key={ms.id}
                    as="li"
                    index={idx}
                    total={data.love_story.milestones.length}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-4 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-[var(--inv-accent)] bg-[var(--inv-canvas)]"
                    />
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="timeline-node"
                      index={idx % 4}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      {isRoyalGateCinematic ? (
                        <GoldFoilCard enabled={!isEcoMode} className="p-4">
                          <div className="flex items-baseline gap-2 text-xs text-[var(--inv-accent)] tabular-nums">
                            <Heart className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="font-semibold">{ms.year}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[var(--inv-ink)]">{ms.title}</span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                            {ms.story}
                          </p>
                        </GoldFoilCard>
                      ) : (
                        <div className="inv-editorial-card rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
                          <div className="flex items-baseline gap-2 text-xs text-[var(--inv-accent)] tabular-nums">
                            <Heart className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="font-semibold">{ms.year}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[var(--inv-ink)]">{ms.title}</span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                            {ms.story}
                          </p>
                        </div>
                      )}
                    </ThemeObjectReveal>
                  </StaggerItem>
                ))}
              </ol>
            </ThemeScrollTimelineSpine>
          </div>
        );

      case 'digital_envelope': {
        const renderGiftConfirmCard = () => (
          <div
            data-gift-confirm="true"
            className="inv-editorial-card mt-4 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4 text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--inv-ink)]">
                  Konfirmasi Tanda Kasih
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--inv-ink-muted)]">
                  Beri tahu mempelai setelah mengirim hadiah atau transfer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGiftFormOpen((prev) => !prev)}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-3 text-xs font-semibold text-[var(--inv-ink)] transition-colors hover:border-[var(--inv-accent)]"
              >
                <Gift className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                <span>{giftFormOpen ? 'Tutup' : 'Konfirmasi'}</span>
              </button>
            </div>

            {giftFormOpen && (
              <form onSubmit={handleGiftConfirmSubmit} className="mt-4 space-y-3 border-t border-[var(--inv-border)] pt-4">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--inv-ink-muted)]">
                    Nama Pengirim
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={giftSender}
                    onChange={(e) => setGiftSender(e.target.value)}
                    placeholder="Contoh: Raka Pratama"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-3 text-xs text-[var(--inv-ink)] outline-none focus:border-[var(--inv-accent)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--inv-ink-muted)]">
                      Tujuan / Metode
                    </label>
                    <select
                      value={giftMethod}
                      onChange={(e) => setGiftMethod(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 text-xs text-[var(--inv-ink)] outline-none focus:border-[var(--inv-accent)]"
                    >
                      {data.digital_envelope.accounts.map((acc) => (
                        <option key={acc.id} value={acc.provider}>
                          {acc.provider} · {acc.accountHolder.split(' ')[0]}
                        </option>
                      ))}
                      <option value="Kado Fisik">Kirim Kado Fisik</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--inv-ink-muted)]">
                      Nominal / Jenis Kado
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={giftAmount}
                      onChange={(e) => setGiftAmount(e.target.value)}
                      placeholder="Opsional (mis. Rp 500rb)"
                      className="min-h-[44px] w-full rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-3 text-xs text-[var(--inv-ink)] outline-none focus:border-[var(--inv-accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--inv-ink-muted)]">
                    Catatan / Ucapan Singkat
                  </label>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Doa terbaik untuk mempelai..."
                    className="w-full rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-3 py-2 text-xs text-[var(--inv-ink)] outline-none focus:border-[var(--inv-accent)]"
                  />
                </div>

                {giftFeedback && (
                  <p
                    role="status"
                    className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
                      giftFeedback.type === 'success'
                        ? 'border-[var(--inv-accent)]/45 bg-[var(--inv-canvas)] text-[var(--inv-ink)]'
                        : 'border-rose-400/50 bg-rose-950/90 text-rose-100'
                    }`}
                  >
                    {giftFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--inv-accent)] px-4 text-xs font-semibold text-[var(--inv-accent-contrast)] transition-opacity hover:opacity-90"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kirim Konfirmasi Hadiah</span>
                </button>
              </form>
            )}
          </div>
        );

        if (isMinangDiorama) {
          return (
            <MinangParallaxArchWindow
              photoUrl={data.gallery.photos[1]?.url || data.cover.coverPhoto}
              hidePhoto={data.hideCouplePhotos}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('digital_envelope')}
              scrollContainerRef={scrollContainerRef}
              accentButterfly="right"
            >
              <DioramaObjectReveal
                enabled={enableDioramaObjects}
                variant="arch"
                scrollContainerRef={scrollContainerRef}
              >
                <div
                  className="rounded-t-[136px] rounded-b-2xl border-2 border-[#C89B46]/50 bg-[#FFFBF4] px-5 pt-9 pb-7 text-center text-[#4A141A] shadow-[0_18px_36px_-18px_rgba(32,6,10,0.68)]"
                  style={{
                    ['--inv-canvas' as string]: '#F5EADA',
                    ['--inv-surface' as string]: '#FFFBF4',
                    ['--inv-ink' as string]: '#4A141A',
                    ['--inv-ink-muted' as string]: '#764442',
                    ['--inv-accent' as string]: '#7A1A22',
                    ['--inv-accent-contrast' as string]: '#FFF9F2',
                    ['--inv-border' as string]: '#D9BFA8',
                  }}
                >
                  <DioramaObjectReveal
                    enabled={enableDioramaObjects}
                    variant="crest"
                    delay={0.05}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <MinangGoldCrest className="w-28 h-11 mb-2.5" />
                  </DioramaObjectReveal>
                  <DioramaObjectReveal
                    enabled={enableDioramaObjects}
                    variant="rise"
                    delay={0.11}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <p className="text-[10px] uppercase tracking-[0.24em] font-semibold text-[#7A1A22]">
                      Wedding Gift
                    </p>
                    <h2
                      className="mt-1 text-3xl text-[#4A141A]"
                      style={{ fontFamily: 'var(--inv-font-display)' }}
                    >
                      {data.digital_envelope.sectionTitle}
                    </h2>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#764442]">
                      {data.digital_envelope.subtitle}
                    </p>
                  </DioramaObjectReveal>

                  <div className="mt-5 space-y-4">
                    {data.digital_envelope.accounts.map((acc, idx) => {
                      const isCopied = copiedId === acc.id;
                      return (
                        <DioramaObjectReveal
                          key={acc.id}
                          enabled={enableDioramaObjects}
                          variant="rise"
                          delay={0.08 + idx * 0.09}
                          scrollContainerRef={scrollContainerRef}
                        >
                          <div className="rounded-xl border border-[#D9BFA8] bg-[#F5EADA]/55 p-4 text-center">
                            <p className="text-xs font-semibold tracking-wider uppercase text-[#7A1A22]">
                              {acc.provider}
                            </p>
                            <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-[#4A141A] tabular-nums">
                              {acc.accountNumber}
                            </p>
                            <p className="mt-0.5 text-xs text-[#764442]">a.n. {acc.accountHolder}</p>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.97 }}
                              onClick={() => handleCopyAccount(acc.id, acc.accountNumber)}
                              aria-label={`Salin nomor rekening ${acc.provider}`}
                              className="mt-3 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md bg-[#7A1A22] px-4 py-1.5 text-xs font-semibold text-[#FFF9F2] hover:bg-[#64141B] transition-colors"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Tersalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Salin Rekening</span>
                                </>
                              )}
                            </motion.button>
                          </div>
                        </DioramaObjectReveal>
                      );
                    })}

                    {data.digital_envelope.giftAddress && (
                      <DioramaObjectReveal
                        enabled={enableDioramaObjects}
                        variant="rise"
                        delay={0.14}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <div className="pt-3 border-t border-[#D9BFA8]">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A1A22]">
                            <Gift className="h-4 w-4" aria-hidden="true" />
                            <span>Kirim Kado Fisik</span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#764442]">
                            {data.digital_envelope.giftAddress}
                          </p>
                        </div>
                      </DioramaObjectReveal>
                    )}

                    {renderGiftConfirmCard()}
                  </div>
                </div>
              </DioramaObjectReveal>
            </MinangParallaxArchWindow>
          );
        }

        return (
          <div>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="heading"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              {isEditorialCinema && (
                <p className="mb-1.5 text-center font-mono text-[10px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
                  CHAPTER 05 · WEDDING GIFT
                </p>
              )}
              <CinematicMaskReveal
                enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
              >
                <h2
                  className={
                    isEditorialCinema
                      ? 'text-center text-3xl tracking-[-0.025em] text-[var(--inv-ink)]'
                      : 'text-center text-2xl text-[var(--inv-ink)]'
                  }
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {data.digital_envelope.sectionTitle}
                </h2>
              </CinematicMaskReveal>
            </ThemeObjectReveal>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="divider"
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeSectionDivider theme={theme} animated={false} />
            </ThemeObjectReveal>
            <ThemeObjectReveal
              themeId={data.themeId}
              role="quote"
              index={1}
              enabled={enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
            >
              <p className="mt-2 text-center text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                {data.digital_envelope.subtitle}
              </p>
            </ThemeObjectReveal>

            <SectionStaggerContainer
              stagger={resolveBlockStagger('digital_envelope')}
              themeId={data.themeId}
              blockId="digital_envelope"
              disabled={!enableThemeScrollMotion}
              scrollContainerRef={scrollContainerRef}
              className="mt-4 space-y-3"
            >
              {data.digital_envelope.accounts.map((acc, idx) => {
                const isCopied = copiedId === acc.id;
                const totalGiftItems =
                  data.digital_envelope.accounts.length +
                  (data.digital_envelope.giftAddress ? 1 : 0);
                return (
                  <StaggerItem key={acc.id} index={idx} total={totalGiftItems}>
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="card"
                      index={idx}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <div
                        className={`inv-editorial-card rounded-[var(--inv-radius-card)] border p-4 ${
                          isEditorialCinema
                            ? 'border-[var(--inv-paper-border)] bg-[var(--inv-paper-surface)] text-[var(--inv-paper-ink)]'
                            : 'border-[var(--inv-border)] bg-[var(--inv-surface)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold ${
                                isEditorialCinema
                                  ? 'font-mono tracking-[0.16em] text-[var(--inv-paper-muted)] uppercase'
                                  : 'text-[var(--inv-accent)]'
                              }`}
                            >
                              {acc.provider}
                            </p>
                            <p
                              className={`mt-0.5 truncate font-mono text-sm font-semibold tracking-wide tabular-nums ${
                                isEditorialCinema
                                  ? 'text-[var(--inv-paper-ink)]'
                                  : 'text-[var(--inv-ink)]'
                              }`}
                            >
                              {acc.accountNumber}
                            </p>
                            <p
                              className={`mt-0.5 truncate text-xs ${
                                isEditorialCinema
                                  ? 'text-[var(--inv-paper-muted)]'
                                  : 'text-[var(--inv-ink-muted)]'
                              }`}
                            >
                              a.n. {acc.accountHolder}
                            </p>
                          </div>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            onClick={() => handleCopyAccount(acc.id, acc.accountNumber)}
                            aria-label={`Salin nomor rekening ${acc.provider}`}
                            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-90 whitespace-nowrap ${
                              isEditorialCinema
                                ? 'rounded-sm bg-[var(--inv-paper-ink)] text-[var(--inv-paper-surface)]'
                                : 'rounded-xl bg-[var(--inv-accent)] text-[var(--inv-accent-contrast)]'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Salin</span>
                              </>
                            )}
                          </motion.button>
                        </div>
                      </div>
                    </ThemeObjectReveal>
                  </StaggerItem>
                );
              })}

              {data.digital_envelope.giftAddress && (
                <StaggerItem
                  index={data.digital_envelope.accounts.length}
                  total={data.digital_envelope.accounts.length + 1}
                >
                  <ThemeObjectReveal
                    themeId={data.themeId}
                    role="card"
                    index={data.digital_envelope.accounts.length}
                    enabled={enableThemeScrollMotion}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <div className="inv-editorial-card rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--inv-ink)]">
                        <Gift className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                        <span>Kirim Kado Fisik</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                        {data.digital_envelope.giftAddress}
                      </p>
                    </div>
                  </ThemeObjectReveal>
                </StaggerItem>
              )}
            </SectionStaggerContainer>

            {/* Konfirmasi Kirim Hadiah / Gift Confirm Form */}
            {renderGiftConfirmCard()}
          </div>
        );
      }

      case 'rsvp_wishes': {
        const rsvpInner = (
          <div>
            {isEditorialCinema && (
              <ThemeObjectReveal
                themeId={data.themeId}
                role="heading"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <p className="mb-1.5 text-center font-mono text-[10px] tracking-[0.25em] text-[var(--inv-accent)] uppercase">
                  CHAPTER 06 · GUESTBOOK
                </p>
              </ThemeObjectReveal>
            )}
            {isMinangDiorama && (
              <DioramaObjectReveal
                enabled={enableDioramaObjects}
                variant="crest"
                delay={0.05}
                scrollContainerRef={scrollContainerRef}
              >
                <MinangGoldCrest className="w-24 h-10 mb-2" />
              </DioramaObjectReveal>
            )}
            <DioramaObjectReveal
              enabled={isMinangDiorama && enableDioramaObjects}
              variant="rise"
              delay={0.11}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeObjectReveal
                themeId={data.themeId}
                role="heading"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <CinematicMaskReveal
                  enabled={(isRoyalGateCinematic || isEditorialCinema) && enableMotionReveal}
                >
                  <h2
                    className={
                      isEditorialCinema
                        ? 'text-center text-3xl tracking-[-0.025em] text-[var(--inv-ink)]'
                        : isMinangDiorama
                        ? 'text-center text-3xl text-[#4A141A]'
                        : 'text-center text-2xl text-[var(--inv-ink)]'
                    }
                    style={{ fontFamily: 'var(--inv-font-display)' }}
                  >
                    {activeLanguage === 'en'
                      ? copy.rsvp.sectionFallbackTitle
                      : data.rsvp_wishes.sectionTitle}
                  </h2>
                </CinematicMaskReveal>
              </ThemeObjectReveal>
              {!isMinangDiorama && (
                <ThemeObjectReveal
                  themeId={data.themeId}
                  role="divider"
                  enabled={enableThemeScrollMotion}
                  scrollContainerRef={scrollContainerRef}
                >
                  <ThemeSectionDivider theme={theme} animated={false} />
                </ThemeObjectReveal>
              )}
              <ThemeObjectReveal
                themeId={data.themeId}
                role="quote"
                index={1}
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <p
                  className={`mt-2 text-center text-xs leading-relaxed ${
                    isMinangDiorama ? 'text-[#764442]' : 'text-[var(--inv-ink-muted)]'
                  }`}
                >
                  {data.rsvp_wishes.subtitle}
                </p>
              </ThemeObjectReveal>
            </DioramaObjectReveal>

            {data.rsvp_wishes.showAttendanceStats && (
              <SectionStaggerContainer
                stagger={resolveBlockStagger('rsvp_wishes')}
                themeId={data.themeId}
                blockId="rsvp_wishes"
                disabled={isEditorMode || isEcoMode}
                scrollContainerRef={scrollContainerRef}
                className="mt-4 grid grid-cols-3 gap-2 text-center tabular-nums"
              >
                <StaggerItem index={0} total={3}>
                  <DioramaObjectReveal
                    enabled={isMinangDiorama && enableDioramaObjects}
                    variant="pop"
                    delay={0.06}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="stat"
                      index={0}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] py-2.5">
                        <div className="text-base font-semibold text-[var(--inv-accent)]">
                          {attendanceStats.hadir}
                        </div>
                        <div className="text-[11px] text-[var(--inv-ink-muted)]">Hadir</div>
                      </div>
                    </ThemeObjectReveal>
                  </DioramaObjectReveal>
                </StaggerItem>
                <StaggerItem index={1} total={3}>
                  <DioramaObjectReveal
                    enabled={isMinangDiorama && enableDioramaObjects}
                    variant="pop"
                    delay={0.13}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="stat"
                      index={1}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] py-2.5">
                        <div className="text-base font-semibold text-[var(--inv-ink)]">
                          {attendanceStats.ragu}
                        </div>
                        <div className="text-[11px] text-[var(--inv-ink-muted)]">Masih Ragu</div>
                      </div>
                    </ThemeObjectReveal>
                  </DioramaObjectReveal>
                </StaggerItem>
                <StaggerItem index={2} total={3}>
                  <DioramaObjectReveal
                    enabled={isMinangDiorama && enableDioramaObjects}
                    variant="pop"
                    delay={0.2}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <ThemeObjectReveal
                      themeId={data.themeId}
                      role="stat"
                      index={2}
                      enabled={enableThemeScrollMotion}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] py-2.5">
                        <div className="text-base font-semibold text-[var(--inv-ink-muted)]">
                          {attendanceStats.tidak}
                        </div>
                        <div className="text-[11px] text-[var(--inv-ink-muted)]">Berhalangan</div>
                      </div>
                    </ThemeObjectReveal>
                  </DioramaObjectReveal>
                </StaggerItem>
              </SectionStaggerContainer>
            )}

            <DioramaObjectReveal
              enabled={isMinangDiorama && enableDioramaObjects}
              variant="rise"
              delay={0.12}
              scrollContainerRef={scrollContainerRef}
            >
              <ThemeObjectReveal
                themeId={data.themeId}
                role="card"
                enabled={enableThemeScrollMotion}
                scrollContainerRef={scrollContainerRef}
              >
                <form
                  onSubmit={handleWishSubmit}
                  className="mt-4 space-y-3 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4"
                >
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor={`rsvp-website-hp-${mode}`}>Website</label>
                  <input
                    id={`rsvp-website-hp-${mode}`}
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`rsvp-name-${mode}`}
                    className="mb-1 block text-xs font-medium text-[var(--inv-ink)]"
                  >
                    {copy.rsvp.nameLabel}
                  </label>
                  <input
                    id={`rsvp-name-${mode}`}
                    type="text"
                    maxLength={60}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder={copy.rsvp.namePlaceholder}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-3 text-xs text-[var(--inv-ink)] placeholder:text-[var(--inv-ink-muted)]/60 focus:border-[var(--inv-accent)] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor={`rsvp-status-${mode}`}
                      className="mb-1 block text-xs font-medium text-[var(--inv-ink)]"
                    >
                      {copy.rsvp.attendanceLabel}
                    </label>
                    <select
                      id={`rsvp-status-${mode}`}
                      value={rsvpAttendance}
                      onChange={(e) => setRsvpAttendance(e.target.value as AttendanceStatus)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 text-xs text-[var(--inv-ink)] focus:border-[var(--inv-accent)] focus:outline-none"
                    >
                      <option value="hadir">{copy.rsvp.attending}</option>
                      <option value="ragu">{copy.rsvp.maybe}</option>
                      <option value="tidak_hadir">{copy.rsvp.declined}</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor={`rsvp-count-${mode}`}
                      className="mb-1 block text-xs font-medium text-[var(--inv-ink)]"
                    >
                      {copy.rsvp.guestCountLabel}
                    </label>
                    <select
                      id={`rsvp-count-${mode}`}
                      value={rsvpCount}
                      disabled={rsvpAttendance !== 'hadir'}
                      onChange={(e) => setRsvpCount(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 text-xs text-[var(--inv-ink)] disabled:opacity-50 focus:border-[var(--inv-accent)] focus:outline-none"
                    >
                      <option value={1}>1 {copy.rsvp.paxUnit}</option>
                      <option value={2}>2 {copy.rsvp.paxUnit}</option>
                      <option value={3}>3 {copy.rsvp.paxUnit}</option>
                      <option value={4}>4 {copy.rsvp.paxUnit}</option>
                    </select>
                  </div>
                </div>

                {rsvpAttendance === 'hadir' && (
                  <div>
                    <span className="mb-1 block text-xs font-medium text-[var(--inv-ink)]">
                      {copy.rsvp.sessionLabel}
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={copy.rsvp.sessionLabel}
                      className="grid grid-cols-3 gap-1.5"
                    >
                      {(
                        [
                          { id: 'akad', label: copy.rsvp.sessionAkad },
                          { id: 'resepsi', label: copy.rsvp.sessionResepsi },
                          { id: 'keduanya', label: copy.rsvp.sessionBoth },
                        ] as const
                      ).map((opt) => {
                        const selected = rsvpSessionChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            data-testid={`rsvp-session-${opt.id}`}
                            onClick={() => setRsvpSessionChoice(opt.id)}
                            className={`min-h-[38px] rounded-xl border px-2 text-[11px] font-semibold transition-colors ${
                              selected
                                ? 'border-[var(--inv-accent)] bg-[var(--inv-accent)] text-[var(--inv-accent-contrast)]'
                                : 'border-[var(--inv-border)] bg-[var(--inv-canvas)] text-[var(--inv-ink-muted)] hover:text-[var(--inv-ink)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`rsvp-msg-${mode}`}
                      className="block text-xs font-medium text-[var(--inv-ink)]"
                    >
                      {copy.rsvp.messageLabel}
                    </label>
                    <span className="text-[11px] text-[var(--inv-ink-muted)] tabular-nums">
                      {rsvpMessage.length}/320
                    </span>
                  </div>
                  <textarea
                    id={`rsvp-msg-${mode}`}
                    rows={3}
                    maxLength={320}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder={copy.rsvp.messagePlaceholder}
                    className="w-full rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] p-3 text-xs text-[var(--inv-ink)] placeholder:text-[var(--inv-ink-muted)]/60 focus:border-[var(--inv-accent)] focus:outline-none"
                  />
                </div>

                {rsvpFeedback && (
                  <p
                    role="status"
                    className={`text-xs ${
                      rsvpFeedback.type === 'error' ? 'text-red-600' : 'text-[var(--inv-accent)]'
                    }`}
                  >
                    {rsvpFeedback.text}
                  </p>
                )}

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-4 py-2.5 text-xs font-semibold text-[var(--inv-accent-contrast)] transition-opacity hover:opacity-90"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.rsvp.submitButton}</span>
                </motion.button>
                </form>
              </ThemeObjectReveal>
            </DioramaObjectReveal>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--inv-ink-muted)]">
                <MessageSquareHeart className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                <span>
                  {visibleWishes.length} {copy.rsvp.wishesStat}
                </span>
              </div>
              <SectionStaggerContainer
                stagger={resolveBlockStagger('rsvp_wishes')}
                themeId={data.themeId}
                blockId="rsvp_wishes"
                disabled={isEditorMode || isEcoMode}
                scrollContainerRef={scrollContainerRef}
                className="space-y-2.5"
              >
                {visibleWishes.slice(0, wishesLimit).map((wish, idx) => (
                  <StaggerItem
                    key={wish.id}
                    index={idx}
                    total={Math.min(visibleWishes.length, wishesLimit)}
                  >
                    <DioramaObjectReveal
                      enabled={isMinangDiorama && enableDioramaObjects}
                      variant="rise"
                      delay={(idx % 3) * 0.06}
                      scrollContainerRef={scrollContainerRef}
                    >
                      <ThemeObjectReveal
                        themeId={data.themeId}
                        role="timeline-node"
                        index={idx % 4}
                        enabled={enableThemeScrollMotion}
                        scrollContainerRef={scrollContainerRef}
                      >
                        <article className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] p-3.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-[var(--inv-ink)]">
                              {wish.guestName}
                            </span>
                            <span className="shrink-0 text-[11px] text-[var(--inv-accent)]">
                              {wish.attendance === 'hadir'
                                ? `${copy.rsvp.badgeAttending} (${wish.guestCount})`
                                : wish.attendance === 'ragu'
                                ? copy.rsvp.badgeMaybe
                                : copy.rsvp.badgeDeclined}
                            </span>
                          </div>
                          {wish.attendance === 'hadir' && wish.sessionChoice && (
                            <p className="mt-1 text-[10px] font-medium text-[var(--inv-ink-muted)]">
                              {copy.rsvp.sessionLabel}:{' '}
                              <span className="text-[var(--inv-accent)]">
                                {formatSessionChoiceLabel(wish.sessionChoice, activeLanguage)}
                              </span>
                            </p>
                          )}
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                            {wish.message}
                          </p>
                        </article>
                      </ThemeObjectReveal>
                    </DioramaObjectReveal>
                  </StaggerItem>
                ))}
              </SectionStaggerContainer>
              {visibleWishes.length > wishesLimit && (
                <button
                  type="button"
                  onClick={() => setWishesLimit((n) => n + 10)}
                  className="mt-2 inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 text-xs font-semibold text-[var(--inv-ink)] transition-colors hover:border-[var(--inv-accent)]"
                >
                  Muat Lebih Banyak Ucapan ({visibleWishes.length - wishesLimit} lagi)
                </button>
              )}
            </div>
          </div>
        );

        if (isMinangDiorama) {
          return (
            <MinangParallaxArchWindow
              photoUrl={data.gallery.photos[0]?.url || data.cover.coverPhoto}
              hidePhoto={data.hideCouplePhotos}
              ecoMode={isEcoMode}
              isEditorMode={isEditorMode}
              stagger={resolveBlockStagger('rsvp_wishes')}
              scrollContainerRef={scrollContainerRef}
              accentButterfly="left"
            >
              <DioramaObjectReveal
                enabled={enableDioramaObjects}
                variant="arch"
                scrollContainerRef={scrollContainerRef}
              >
                <div
                  className="rounded-t-[136px] rounded-b-2xl border-2 border-[#C89B46]/50 bg-[#FFFBF4] px-5 pt-9 pb-7 text-[#4A141A] shadow-[0_18px_36px_-18px_rgba(32,6,10,0.68)]"
                  style={{
                    ['--inv-canvas' as string]: '#F5EADA',
                    ['--inv-surface' as string]: '#FFFBF4',
                    ['--inv-ink' as string]: '#4A141A',
                    ['--inv-ink-muted' as string]: '#764442',
                    ['--inv-accent' as string]: '#7A1A22',
                    ['--inv-accent-contrast' as string]: '#FFF9F2',
                    ['--inv-border' as string]: '#D9BFA8',
                  }}
                >
                  {rsvpInner}
                </div>
              </DioramaObjectReveal>
            </MinangParallaxArchWindow>
          );
        }

        return rsvpInner;
      }

      default:
        return null;
    }
  };

  const showViralCreditBadge = domainMode === 'trial' || tier === 'trial';
  const isGateOpenProfile = theme.motionProfile === 'gate-open';
  const gateExitDuration = isEcoMode ? 0.25 : 0.85;
  const calmExitDuration = isEcoMode ? 0.25 : 0.75;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rendererRootRef}
        data-theme={data.themeId}
        data-palette={data.paletteId}
        data-font-pair={data.fontPairId}
        className={`relative w-full overflow-x-clip bg-[var(--inv-canvas)] text-[var(--inv-ink)] transition-colors duration-300 ${
          isGuestMode ? 'min-h-[calc(100svh-56px)]' : 'min-h-full'
        }`}
        style={customPaletteStyle}
      >
        <ThemeBackgroundPattern theme={theme} enableParallax={enableParallax} />
        {isEditorialCinema && (
          <FilmGrainOverlay
            scrollContainerRef={scrollContainerRef}
            disabled={isEcoMode || isEditorMode}
          />
        )}
        {isRoyalGateCinematic ? (
          <>
            <PendopoCandlelightBackdrop disabled={isEcoMode || isEditorMode} />
            <AmbientGoldDust disabled={isEcoMode} />
          </>
        ) : isGlasshouseBotani ? (
          <>
            <IstanaKacaSunbeamBackdrop disabled={isEcoMode || isEditorMode} />
            <AmbientGoldDust disabled={isEcoMode} />
          </>
        ) : !isMinangDiorama ? (
          <ThemeFloatingParticles
            type={theme.particlesType}
            disabled={isEcoMode}
            viewportFixed={isGuestMode}
          />
        ) : null}

        {/* Cover Gate Overlay (100svh) in Guest Mode or Studio Replay */}
        <AnimatePresence>
          {(isGuestMode || replayIntroNonce > 0) && !gateOpened && (
            isRoyalGateCinematic ? (
              <motion.div
                key="royal-gate-stage"
                data-testid="guest-cover-gate"
                data-motion-profile="royal-gate"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: isEcoMode ? 0.16 : 0.35, ease: EDITORIAL_EASE },
                }}
                className="relative z-20 w-full"
              >
                <RoyalGateCover
                  greeting={data.cover.greeting || 'Undangan Pernikahan'}
                  coupleTitle={coupleTitle}
                  monogram={monogram}
                  eventDateLabel={formatShortIndonesianDate(data.cover.eventDate)}
                  venueShort={data.cover.venueShort}
                  guestName={guestName}
                  ctaText={data.cover.ctaText || 'Buka Undangan'}
                  coverPhoto={data.cover.coverPhoto}
                  hidePhoto={data.hideCouplePhotos}
                  cropMode={framing.cover}
                  ecoMode={isEcoMode}
                  onStartAudio={startAudioSync}
                  onCompleteOpen={() => setGateOpened(true)}
                />
              </motion.div>
            ) : isEditorialCinema ? (
              <motion.div
                key="editorial-cinema-stage"
                data-testid="guest-cover-gate"
                data-motion-profile="editorial-cinema"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: isEcoMode ? 0.16 : 0.35, ease: EDITORIAL_EASE },
                }}
                className="relative z-20 w-full"
              >
                <EditorialCinemaCover
                  coverPhoto={data.cover.coverPhoto}
                  hidePhoto={data.hideCouplePhotos}
                  cropMode={framing.cover}
                  coupleTitle={coupleTitle}
                  monogram={monogram}
                  eventDateLabel={formatShortIndonesianDate(data.cover.eventDate)}
                  venueShort={data.cover.venueShort}
                  guestName={guestName}
                  ctaText={data.cover.ctaText || 'Buka Undangan'}
                  ecoMode={isEcoMode}
                  onStartAudio={startAudioSync}
                  onCompleteOpen={() => setGateOpened(true)}
                />
              </motion.div>
            ) : isMinangDiorama ? (
              <motion.div
                key="minang-diorama-gate"
                data-testid="guest-cover-gate"
                data-motion-profile="minang-diorama"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: isEcoMode ? 0.2 : 0.65, ease: EDITORIAL_EASE },
                }}
                className="relative z-20 w-full"
              >
                <MinangDioramaCover
                  greeting={data.cover.greeting || 'The Wedding of'}
                  groomNickname={data.cover.groomNickname || 'Bagas'}
                  brideNickname={data.cover.brideNickname || 'Nadin'}
                  eventDateFormatted={formatShortIndonesianDate(data.cover.eventDate)}
                  venueShort={data.cover.venueShort}
                  guestName={guestName}
                  ctaText={data.cover.ctaText || 'Buka Undangan'}
                  coverPhoto={data.cover.coverPhoto}
                  coverObjectPos={coverObjectPosition}
                  hideCouplePhotos={data.hideCouplePhotos}
                  ecoMode={isEcoMode}
                  onStartAudio={startAudioSync}
                  onCompleteOpen={() => setGateOpened(true)}
                />
              </motion.div>
            ) : isBaliCandiGate ? (
              <motion.div
                key="bali-candi-gate"
                data-testid="guest-cover-gate"
                data-motion-profile="bali-candi-gate"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: isEcoMode ? 0.2 : 0.45, ease: EDITORIAL_EASE },
                }}
                className="relative z-20 w-full"
              >
                <BaliCandiGateCover
                  data={data}
                  guestName={guestName}
                  ecoMode={isEcoMode}
                  onAudioTriggerSync={startAudioSync}
                  onOpenedComplete={() => setGateOpened(true)}
                />
              </motion.div>
            ) : isSundaMelatiVeil ? (
              <motion.div
                key="sunda-melati-veil"
                data-testid="guest-cover-gate"
                data-motion-profile="sunda-melati-veil"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: isEcoMode ? 0.2 : 0.45, ease: EDITORIAL_EASE },
                }}
                className="relative z-20 w-full"
              >
                <SundaMelatiVeilCover
                  data={data}
                  guestName={guestName}
                  ecoMode={isEcoMode}
                  onAudioTriggerSync={startAudioSync}
                  onOpenedComplete={() => setGateOpened(true)}
                />
              </motion.div>
            ) : isGlasshouseBotani ? (
              <motion.div
                key="glasshouse-botani-gate"
                data-testid="guest-cover-gate"
                data-motion-profile="glasshouse-botani"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: isEcoMode ? 0.16 : 0.4, ease: EDITORIAL_EASE },
                }}
                className="relative z-20 w-full"
              >
                <IstanaKacaCover
                  greeting={data.cover.greeting || 'The Wedding of'}
                  coupleTitle={coupleTitle}
                  monogram={monogram}
                  eventDateLabel={formatShortIndonesianDate(data.cover.eventDate)}
                  venueShort={data.cover.venueShort}
                  guestName={guestName}
                  ctaText={data.cover.ctaText || 'Buka Undangan'}
                  coverPhoto={data.cover.coverPhoto}
                  hidePhoto={data.hideCouplePhotos}
                  cropMode={framing.cover}
                  ecoMode={isEcoMode}
                  onStartAudio={startAudioSync}
                  onCompleteOpen={() => setGateOpened(true)}
                />
              </motion.div>
            ) : (
            <motion.div
              key="guest-cover-gate"
              data-testid="guest-cover-gate"
              data-motion-profile={theme.motionProfile}
              initial="initial"
              animate="animate"
              exit="exit"
              variants={
                isGateOpenProfile
                  ? {
                      initial: { opacity: 1 },
                      animate: { opacity: 1 },
                      exit: {
                        opacity: 1,
                        transition: { duration: gateExitDuration, ease: GATE_DOOR_EASE },
                      },
                    }
                  : {
                      initial: { opacity: 0, y: 12 },
                      animate: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.48, ease: EDITORIAL_EASE },
                      },
                      exit: {
                        y: '-100%',
                        opacity: 0.2,
                        transition: { duration: calmExitDuration, ease: EDITORIAL_EASE },
                      },
                    }
              }
              className={`absolute inset-x-0 top-0 z-20 flex min-h-[calc(100svh-56px)] flex-col items-center justify-center overflow-hidden px-4 py-3 text-center will-change-transform sm:px-5 ${
                isGateOpenProfile ? 'bg-transparent' : 'bg-[var(--inv-canvas)]'
              }`}
            >
              {isGateOpenProfile && (
                <>
                  {/* Left 2.5D Gate Door Panel with Antique Gold Double Frame */}
                  <motion.div
                    aria-hidden="true"
                    data-testid="gate-door-left"
                    variants={{
                      initial: { x: 0, opacity: 1 },
                      animate: { x: 0, opacity: 1 },
                      exit: {
                        x: '-100%',
                        opacity: 0.92,
                        transition: { duration: gateExitDuration, ease: GATE_DOOR_EASE },
                      },
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 border-r-2 border-[var(--inv-accent)]/60 bg-[var(--inv-canvas)] shadow-[8px_0_24px_-12px_rgba(0,0,0,0.45)] will-change-transform"
                  >
                    <div className="absolute inset-y-4 right-2 left-3 rounded-l-xl border border-r-0 border-[var(--inv-accent)]/30" />
                  </motion.div>

                  {/* Right 2.5D Gate Door Panel with Antique Gold Double Frame */}
                  <motion.div
                    aria-hidden="true"
                    data-testid="gate-door-right"
                    variants={{
                      initial: { x: 0, opacity: 1 },
                      animate: { x: 0, opacity: 1 },
                      exit: {
                        x: '100%',
                        opacity: 0.92,
                        transition: { duration: gateExitDuration, ease: GATE_DOOR_EASE },
                      },
                    }}
                    className="pointer-events-none absolute inset-y-0 right-0 w-1/2 border-l-2 border-[var(--inv-accent)]/60 bg-[var(--inv-canvas)] shadow-[-8px_0_24px_-12px_rgba(0,0,0,0.45)] will-change-transform"
                  >
                    <div className="absolute inset-y-4 right-3 left-2 rounded-r-xl border border-l-0 border-[var(--inv-accent)]/30" />
                  </motion.div>

                  {/* Center Monogram Seal Crest atop the Gate Seam */}
                  <motion.div
                    aria-hidden="true"
                    data-testid="gate-center-seal"
                    variants={{
                      initial: { opacity: 0, scale: 0.85 },
                      animate: {
                        opacity: 1,
                        scale: 1,
                        transition: { duration: 0.5, ease: EDITORIAL_EASE },
                      },
                      exit: {
                        opacity: 0,
                        scale: 1.18,
                        transition: { duration: isEcoMode ? 0.2 : 0.4, ease: EDITORIAL_EASE },
                      },
                    }}
                    className="pointer-events-none relative z-20 mb-1.5"
                  >
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--inv-accent)]/70 bg-[var(--inv-surface)] text-[11px] font-semibold tracking-wider text-[var(--inv-accent)] shadow-md ring-4 ring-[var(--inv-canvas)] ${
                        enableMotionReveal ? 'animate-gentle-float' : ''
                      }`}
                      style={{ fontFamily: 'var(--inv-font-display)' }}
                    >
                      {monogram}
                    </div>
                  </motion.div>
                </>
              )}

              <motion.div
                variants={
                  isGateOpenProfile
                    ? {
                        initial: { opacity: 0, scale: 0.97, y: 10 },
                        animate: {
                          opacity: 1,
                          scale: 1,
                          y: 0,
                          transition: { duration: 0.5, ease: EDITORIAL_EASE },
                        },
                        exit: {
                          scale: 0.94,
                          opacity: 0,
                          transition: {
                            duration: isEcoMode ? 0.2 : 0.42,
                            ease: EDITORIAL_EASE,
                          },
                        },
                      }
                    : undefined
                }
                className="relative z-10 w-full max-w-sm"
              >
                {renderCoverCard(true)}
              </motion.div>
            </motion.div>
            )
          )}
        </AnimatePresence>

        {/* Main Scrollable Invitation */}
        {gateOpened && (
          <motion.div
            key="guest-main-content"
            initial={
              enableMotionReveal
                ? isGateOpenProfile
                  ? { scale: 0.96, opacity: 0 }
                  : { opacity: 0, y: 24 }
                : false
            }
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{
              duration: isGateOpenProfile ? 0.8 : 0.7,
              ease: EDITORIAL_EASE,
            }}
            className={`relative z-10 ${isMinangDiorama ? 'pb-0' : 'pb-14'}`}
          >
            {isEditorialCinema && isGuestMode && (
              <CinemaChapterIndicator
                activeChapter={activeCinemaChapter}
                totalChapters={cinemaChapters.length}
              />
            )}
            {visibleBlocks.map((block) => wrapBlock(block.id, block.label, renderBlock(block.id)))}

            {/* Personal Guest QR Pass in Guest Mode */}
            {isGuestMode && (
              <section
                className={
                  isMinangDiorama
                    ? 'bg-[#F5EADA] px-4 py-5 sm:px-5'
                    : 'px-4 pt-2 pb-4 sm:px-5'
                }
              >
                {isMinangDiorama ? (
                  <DioramaObjectReveal
                    enabled={enableDioramaObjects}
                    variant="rise"
                    scrollContainerRef={scrollContainerRef}
                  >
                    <div className="flex items-center gap-3.5 rounded-xl border border-[#C89B46]/45 bg-[#FFFBF4] p-4 shadow-sm">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#D9BFA8] bg-[#F5EADA] text-[#4A141A]">
                        <QrCode className="h-9 w-9" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-[#7A1A22]">
                          Kartu Akses QR Tamu
                        </p>
                        <p className="truncate text-xs font-semibold text-[#4A141A]">
                          {guestName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#764442]">
                          Tunjukkan kode ini di meja penerima tamu untuk check-in cepat.
                        </p>
                      </div>
                    </div>
                  </DioramaObjectReveal>
                ) : (
                  <ThemeObjectReveal
                    themeId={data.themeId}
                    role="card"
                    enabled={enableThemeScrollMotion}
                    scrollContainerRef={scrollContainerRef}
                  >
                    <div className="inv-editorial-card flex items-center gap-3.5 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] text-[var(--inv-ink)]">
                        <QrCode className="h-9 w-9" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[var(--inv-accent)]">
                          Kartu Akses QR Tamu
                        </p>
                        <p className="truncate text-xs font-semibold text-[var(--inv-ink)]">
                          {guestName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--inv-ink-muted)]">
                          Tunjukkan kode ini di meja penerima tamu untuk check-in cepat.
                        </p>
                      </div>
                    </div>
                  </ThemeObjectReveal>
                )}
              </section>
            )}

            {/* Closing & Viral Loop Credit */}
            {isMinangDiorama ? (
              <footer>
                <MinangClosingScene
                  coupleTitle={coupleTitle}
                  coverPhoto={data.cover.coverPhoto}
                  coverObjectPos={coverObjectPosition}
                  hideCouplePhotos={data.hideCouplePhotos}
                  ecoMode={isEcoMode}
                  isEditorMode={isEditorMode}
                  stagger={stagger}
                  scrollContainerRef={scrollContainerRef}
                >
                  {showViralCreditBadge && (
                    <div>
                      {onOpenVoucherModal ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => onOpenVoucherModal(data.themeId)}
                          className="inline-flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border border-[#C89B46]/50 bg-[#FFFBF4]/92 backdrop-blur-[2px] px-4 py-2.5 text-[11px] text-[#764442] shadow-sm transition-colors hover:border-[#7A1A22] hover:text-[#4A141A]"
                        >
                          <span className="font-semibold text-[#4A141A]">
                            Dibuat dengan KalaNikah
                          </span>
                          <span className="mt-0.5 text-[10px] text-[#7A1A22]">
                            {domainMode === 'trial'
                              ? 'preview.kalanikah.id · Ketuk untuk klaim Voucher 20%'
                              : 'Suka tema ini? Ketuk untuk simpan tema & Voucher 20%'}
                          </span>
                        </motion.button>
                      ) : (
                        <div className="rounded-xl border border-[#C89B46]/50 bg-[#FFFBF4]/92 backdrop-blur-[2px] px-4 py-2.5 text-[11px] text-[#764442]">
                          Dibuat dengan KalaNikah · {domainMode === 'trial' ? 'preview.kalanikah.id' : 'kalanikah.id'}
                        </div>
                      )}
                    </div>
                  )}
                </MinangClosingScene>
              </footer>
            ) : isGlasshouseBotani ? (
              <IstanaKacaClosingStage
                coupleTitle={coupleTitle}
                monogram={monogram}
                coverPhoto={data.cover.coverPhoto}
                hidePhoto={data.hideCouplePhotos}
                cropMode={framing.cover}
                ecoMode={isEcoMode}
                isEditorMode={isEditorMode}
                scrollContainerRef={scrollContainerRef}
              >
                {showViralCreditBadge && (
                  <div>
                    {onOpenVoucherModal ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onOpenVoucherModal(data.themeId)}
                        className="inline-flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border border-[#E8CB88]/50 bg-[color-mix(in_oklch,var(--inv-surface)_88%,transparent)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)] shadow-sm backdrop-blur-sm transition-colors hover:border-[#F6E2AC] hover:text-[var(--inv-ink)]"
                      >
                        <span className="font-semibold text-[var(--inv-ink)]">
                          Dibuat dengan KalaNikah
                        </span>
                        <span className="mt-0.5 text-[10px] text-[#F2D898]">
                          {domainMode === 'trial'
                            ? 'preview.kalanikah.id · Ketuk untuk klaim Voucher 20%'
                            : 'Suka tema ini? Ketuk untuk simpan tema & Voucher 20%'}
                        </span>
                      </motion.button>
                    ) : (
                      <div className="rounded-xl border border-[#E8CB88]/45 bg-[color-mix(in_oklch,var(--inv-surface)_88%,transparent)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)]">
                        Dibuat dengan KalaNikah · {domainMode === 'trial' ? 'preview.kalanikah.id' : 'kalanikah.id'}
                      </div>
                    )}
                  </div>
                )}
              </IstanaKacaClosingStage>
            ) : (
              <ThemeClosingStage
                theme={theme}
                coupleTitle={coupleTitle}
                monogram={monogram}
                enabled={enableThemeScrollMotion}
                stagger={stagger}
                scrollContainerRef={scrollContainerRef}
              >
                {showViralCreditBadge && (
                  <div className="mt-5">
                    {onOpenVoucherModal ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onOpenVoucherModal(data.themeId)}
                        className="inline-flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)] transition-colors hover:border-[var(--inv-accent)] hover:text-[var(--inv-ink)]"
                      >
                        <span className="font-semibold text-[var(--inv-ink)]">
                          Dibuat dengan KalaNikah
                        </span>
                        <span className="mt-0.5 text-[10px] text-[var(--inv-accent)]">
                          {domainMode === 'trial'
                            ? 'preview.kalanikah.id · Ketuk untuk klaim Voucher 20%'
                            : 'Suka tema ini? Ketuk untuk simpan tema & Voucher 20%'}
                        </span>
                      </motion.button>
                    ) : (
                      <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)]">
                        Dibuat dengan KalaNikah · {domainMode === 'trial' ? 'preview.kalanikah.id' : 'kalanikah.id'}
                      </div>
                    )}
                  </div>
                )}
              </ThemeClosingStage>
            )}
            {isGuestMode && <div className="h-20" aria-hidden="true" />}
          </motion.div>
        )}

        {/* Floating Music Control Button (Guest Mode after open) */}
        {isGuestMode && gateOpened && data.musicEnabled && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            onClick={handleToggleMusic}
            aria-label={musicPlaying ? 'Matikan musik latar' : 'Putar musik latar'}
            className="fixed right-4 bottom-20 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--inv-border)] bg-[var(--inv-surface)]/95 text-[var(--inv-accent)] shadow-md backdrop-blur-sm"
          >
            {musicPlaying ? (
              <div className="relative flex items-center justify-center">
                <Disc3 className="h-6 w-6 animate-spin-disc" aria-hidden="true" />
                <Volume2 className="sr-only" aria-hidden="true" />
              </div>
            ) : (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            )}
          </motion.button>
        )}

        {/* Mobile Floating Bottom Quick-Nav Dock + QR Pass Trigger (Guest Mode after opening) */}
        {isGuestMode && gateOpened && (
          <GuestBottomDock
            blocks={data.blocks}
            language={activeLanguage}
            onNavigateBlock={handleNavigateBlockFromDock}
            onOpenQrPass={() => setQrPassOpen(true)}
          />
        )}

        {/* Scannable QR Code E-Ticket Modal */}
        {qrPassOpen && (
          <Suspense fallback={null}>
            <GuestQrPassModal
              open={qrPassOpen}
              onClose={() => setQrPassOpen(false)}
              slug={slug}
              guestName={guestName}
              coupleTitle={coupleTitle}
              eventDate={data.cover.eventDate}
              venueShort={data.cover.venueShort}
              tableLabel={guestTableLabel}
              isVip={guestIsVip}
              language={activeLanguage}
            />
          </Suspense>
        )}

        {/* Full-Screen Gallery Lightbox with Swipe & Tap-to-Zoom (Guest Mode) */}
        <AnimatePresence>
          {isGuestMode &&
            !data.hideCouplePhotos &&
            lightboxIndex !== null &&
            galleryPhotos[lightboxIndex] && (
              <motion.div
                key="gallery-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label="Pratinjau foto galeri layar penuh"
                data-testid="gallery-lightbox"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                onClick={() => setLightboxIndex(null)}
                className="fixed inset-0 z-50 flex flex-col bg-black/92 text-white backdrop-blur-sm"
              >
                {/* Top Header Bar: Counter + Zoom + Close Button */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex shrink-0 items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2"
                >
                  <span
                    data-testid="lightbox-counter"
                    className="text-xs font-medium tracking-wide text-white/90 tabular-nums"
                  >
                    {lightboxIndex + 1} / {galleryPhotos.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLightboxZoomed((z) => !z)}
                      aria-label={lightboxZoomed ? 'Perkecil foto' : 'Perbesar foto'}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white/12 px-3 text-xs font-medium text-white transition-colors hover:bg-white/22"
                    >
                      {lightboxZoomed ? '100%' : 'Zoom'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(null)}
                      aria-label="Tutup"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-white/12 px-3.5 text-xs font-medium text-white transition-colors hover:bg-white/22"
                    >
                      <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Tutup</span>
                    </button>
                  </div>
                </div>

                {/* Main Full-Resolution Swipeable Photo Area */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  onTouchStart={(e) => {
                    lightboxTouchStartX.current = e.touches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    if (lightboxTouchStartX.current === null || galleryPhotos.length <= 1) return;
                    const endX = e.changedTouches[0]?.clientX ?? lightboxTouchStartX.current;
                    const delta = endX - lightboxTouchStartX.current;
                    lightboxTouchStartX.current = null;
                    if (delta <= -45) {
                      setLightboxIndex((curr) =>
                        curr === null ? 0 : (curr + 1) % galleryPhotos.length
                      );
                    } else if (delta >= 45) {
                      setLightboxIndex((curr) =>
                        curr === null
                          ? 0
                          : (curr - 1 + galleryPhotos.length) % galleryPhotos.length
                      );
                    }
                  }}
                  className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-2"
                >
                  <AnimatePresence>
                    {lightboxImageStatus === 'loading' && (
                      <motion.div
                        key="lightbox-skeleton"
                        role="status"
                        aria-live="polite"
                        data-testid="lightbox-skeleton"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                        className="lightbox-shimmer pointer-events-none absolute inset-0 m-auto flex h-[min(60svh,480px)] w-[min(86vw,400px)] flex-col items-center justify-center gap-3 rounded-2xl border border-white/12 bg-white/[0.06]"
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/35">
                          <Loader2
                            className="h-5 w-5 animate-spin text-white/80"
                            aria-hidden="true"
                          />
                        </div>
                        <span className="text-[11px] font-medium tracking-wide text-white/65">
                          Memuat foto...
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {lightboxImageStatus === 'error' ? (
                    <div
                      role="alert"
                      data-testid="lightbox-error"
                      className="flex h-[min(46svh,320px)] w-[min(84vw,360px)] flex-col items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-6 text-center"
                    >
                      <ImageOff className="h-7 w-7 text-white/55" aria-hidden="true" />
                      <p className="text-xs leading-relaxed text-white/80">
                        Foto tidak dapat dimuat. Periksa koneksi internet Anda lalu coba lagi.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setLightboxImageStatus('loading');
                          setLightboxRetryCount((c) => c + 1);
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 text-xs font-medium text-white transition-colors hover:bg-white/25"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Muat Ulang</span>
                      </button>
                    </div>
                  ) : (
                    <motion.img
                      ref={lightboxImgRef}
                      key={`${galleryPhotos[lightboxIndex].id}-${lightboxRetryCount}`}
                      src={galleryPhotos[lightboxIndex].url}
                      alt={
                        galleryPhotos[lightboxIndex].caption ||
                        `Momen ${coupleTitle} (${lightboxIndex + 1})`
                      }
                      referrerPolicy="no-referrer"
                      onClick={() => setLightboxZoomed((z) => !z)}
                      onLoad={() => setLightboxImageStatus('loaded')}
                      onError={() => setLightboxImageStatus('error')}
                      initial={{ opacity: 0, scale: 0.975 }}
                      animate={{
                        opacity: lightboxImageStatus === 'loaded' ? 1 : 0,
                        scale: lightboxImageStatus === 'loaded' ? (lightboxZoomed ? 1.4 : 1) : 0.975,
                      }}
                      transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                      className="max-h-full max-w-full cursor-pointer rounded-xl object-contain"
                    />
                  )}
                </div>

                {/* Bottom Caption & Navigation Controls */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 space-y-3 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
                >
                  <p className="mx-auto max-w-md text-center text-xs leading-relaxed text-white/90">
                    {galleryPhotos[lightboxIndex].caption || `Momen ${coupleTitle}`}
                  </p>
                  {galleryPhotos.length > 1 && (
                    <div className="mx-auto grid max-w-sm grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIndex(
                            (curr) =>
                              curr === null
                                ? 0
                                : (curr - 1 + galleryPhotos.length) % galleryPhotos.length
                          )
                        }
                        aria-label="Foto sebelumnya"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/12 px-3 text-xs font-medium text-white transition-colors hover:bg-white/22"
                      >
                        <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Sebelumnya</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIndex((curr) =>
                            curr === null ? 0 : (curr + 1) % galleryPhotos.length
                          )
                        }
                        aria-label="Foto berikutnya"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/12 px-3 text-xs font-medium text-white transition-colors hover:bg-white/22"
                      >
                        <span>Berikutnya</span>
                        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};
