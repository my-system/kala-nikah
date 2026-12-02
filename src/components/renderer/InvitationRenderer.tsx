import React, { useEffect, useMemo, useState } from 'react';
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
  MapPin,
  MessageSquareHeart,
  Pencil,
  Play,
  QrCode,
  Radio,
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
  InvitationData,
  RsvpWish,
  ThemeId,
  TierId,
} from '../../types/invitation';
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
} from '../../utils/validators';
import { weddingAudio } from '../../utils/audioEngine';
import {
  BismillahHeaderSvg,
  getPhotoCropObjectClass,
  ThemeArchPhoto,
  ThemeBackgroundPattern,
  ThemeCornerFrame,
  ThemeFloatingParticles,
  ThemeSectionDivider,
} from './ThemeOrnaments';

export interface InvitationRendererProps {
  data: InvitationData;
  mode: 'sandbox' | 'editor' | 'guest';
  tier?: TierId;
  guestName?: string;
  domainMode?: DomainMode;
  activeBlockId?: BlockType | null;
  onSelectBlock?: (blockId: BlockType) => void;
  wishes?: RsvpWish[];
  onSubmitWish?: (wish: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'>) => void;
  onOpenVoucherModal?: (themeId: ThemeId) => void;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const GATE_DOOR_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

/**
 * Scroll-reveal wrapper powered by motion/react for smooth editorial fade-up choreography.
 * Renders directly without animation overhead in editor/sandbox or Eco Mode.
 */
const ScrollRevealItem: React.FC<{
  enabled: boolean;
  delayMs?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ enabled, delayMs = 0, className = '', children }) => {
  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.6,
        delay: delayMs / 1000,
        ease: EDITORIAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const InvitationRenderer: React.FC<InvitationRendererProps> = ({
  data,
  mode,
  tier = 'trial',
  guestName = 'Bapak/Ibu Tamu Undangan',
  domainMode = 'paid',
  activeBlockId = null,
  onSelectBlock,
  wishes = [],
  onSubmitWish,
  onOpenVoucherModal,
}) => {
  const theme = THEME_MANIFESTS[data.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
  const isGuestMode = mode === 'guest';
  const isEditorMode = mode === 'editor';
  const framing = data.photoFraming ?? {
    cover: 'auto_face',
    groom: 'auto_face',
    bride: 'auto_face',
  };

  const [gateOpened, setGateOpened] = useState(!isGuestMode);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(data.cover.eventDate, data.cover.eventTime)
  );

  // Interactive 3D Ballroom tilt state for exclusive-3d-royal
  const [royalTilt, setRoyalTilt] = useState({ rx: 0, ry: 0 });
  const isEcoMode = Boolean(data.ecoMode3d);
  const isRoyal3dActive = theme.supports3dRoyal && !isEcoMode;
  const enableMotionReveal = isGuestMode && !isEcoMode;
  const enableParallax = isGuestMode && !isEcoMode;

  // RSVP Form state
  const [rsvpName, setRsvpName] = useState(
    guestName === 'Bapak/Ibu Tamu Undangan' ? '' : guestName
  );
  const [rsvpAttendance, setRsvpAttendance] = useState<AttendanceStatus>('hadir');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [rsvpFeedback, setRsvpFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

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

  const handleOpenInvitation = () => {
    const started = data.musicEnabled ? weddingAudio.start(data.musicTrackId) : false;
    if (data.musicEnabled) {
      setMusicPlaying(started);
    }

    setGateOpened(true);
  };

  const handleToggleMusic = () => {
    const next = weddingAudio.toggle(data.musicTrackId);
    setMusicPlaying(next);
  };

  const handleCopyAccount = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
  };

  const galleryPhotos = data.gallery.photos;

  useEffect(() => {
    if (!isGuestMode || data.hideCouplePhotos || galleryPhotos.length === 0) {
      setLightboxIndex(null);
      return;
    }
    setLightboxIndex((curr) => (curr !== null && curr >= galleryPhotos.length ? 0 : curr));
  }, [isGuestMode, data.hideCouplePhotos, galleryPhotos.length]);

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

    if (onSubmitWish) {
      onSubmitWish({
        guestName: cleanName,
        attendance: rsvpAttendance,
        guestCount: rsvpAttendance === 'hadir' ? rsvpCount : 0,
        message: sanitized,
      });
    }

    setRsvpMessage('');
    setRsvpFeedback({
      type: 'success',
      text:
        strippedUrlCount > 0
          ? 'Ucapan tersimpan! Tautan otomatis dihapus demi keamanan buku tamu.'
          : 'Terima kasih! Konfirmasi kehadiran dan doa restu Anda telah tercatat.',
    });
  };

  const wrapBlock = (blockId: BlockType, blockLabel: string, children: React.ReactNode) => {
    const isActive = isEditorMode && activeBlockId === blockId;
    if (!isEditorMode) {
      return (
        <section key={blockId} data-block-id={blockId} className="relative px-4 py-7 sm:px-5 sm:py-8">
          <ScrollRevealItem enabled={enableMotionReveal}>{children}</ScrollRevealItem>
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
        {/* Layered 3D Royal Ballroom Inner Arch Depth */}
        {theme.supports3dRoyal && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-[calc(var(--inv-radius-card)-6px)] border border-[var(--inv-accent)]/30"
            style={isRoyal3dActive ? { transform: 'translateZ(12px)' } : undefined}
          />
        )}

        <ThemeCornerFrame
          theme={theme}
          animated={enableMotionReveal}
          enableParallax={enableParallax && !isGate}
        />

        {theme.supports3dRoyal && (
          <div
            className="mb-2 flex items-center justify-center gap-1.5 text-[10px] tracking-[0.16em] text-[var(--inv-accent)]"
            style={isRoyal3dActive ? { transform: 'translateZ(20px)' } : undefined}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{isRoyal3dActive ? 'ROYAL 3D BALLROOM' : 'MODE HEMAT HP · 2.5D'}</span>
          </div>
        )}

        {theme.showBismillahHeader && <BismillahHeaderSvg />}

        <p
          className="text-xs tracking-[0.18em] text-[var(--inv-ink-muted)]"
          style={isRoyal3dActive ? { transform: 'translateZ(18px)' } : undefined}
        >
          {data.cover.greeting || 'Undangan Pernikahan'}
        </p>

        <h1
          className="mt-2 text-4xl leading-tight text-[var(--inv-ink)]"
          style={{
            fontFamily: 'var(--inv-font-display)',
            ...(isRoyal3dActive ? { transform: 'translateZ(30px)' } : {}),
          }}
        >
          {coupleTitle}
        </h1>

        {!isGate && (
          <p className="mt-2 text-xs text-[var(--inv-ink-muted)]">
            {formatIndonesianDate(data.cover.eventDate)}
          </p>
        )}

        <div
          className="my-5"
          style={isRoyal3dActive ? { transform: 'translateZ(38px)' } : undefined}
        >
          <ThemeArchPhoto
            theme={theme}
            src={data.cover.coverPhoto}
            alt={`Foto sampul pernikahan ${coupleTitle}`}
            hidePhoto={data.hideCouplePhotos}
            monogram={monogram}
            cropMode={framing.cover}
            animated={enableMotionReveal}
          />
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
                Kepada Yth. Bapak/Ibu/Saudara/i
              </p>
              <p className="mt-1 text-base font-semibold text-[var(--inv-ink)]">{guestName}</p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleOpenInvitation}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-6 py-3 text-sm font-semibold text-[var(--inv-accent-contrast)] shadow-sm transition-opacity hover:opacity-95"
              >
                <span>{data.cover.ctaText || 'Buka Undangan'}</span>
              </motion.button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs font-medium text-[var(--inv-ink)]">{data.cover.venueShort}</p>
            <div
              className="mt-5 grid grid-cols-4 gap-2 border-t border-[var(--inv-border)] pt-4 tabular-nums"
              aria-label="Hitung mundur hari pernikahan"
            >
              {[
                { label: 'Hari', value: countdown.days },
                { label: 'Jam', value: countdown.hours },
                { label: 'Menit', value: countdown.minutes },
                { label: 'Detik', value: countdown.seconds },
              ].map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={enableMotionReveal ? { opacity: 0, y: 10 } : false}
                  whileInView={enableMotionReveal ? { opacity: 1, y: 0 } : undefined}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.06,
                    ease: EDITORIAL_EASE,
                  }}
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
                </motion.div>
              ))}
            </div>
          </>
        )}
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
        return renderCoverCard(false);

      case 'couple_profile':
        return (
          <div className="text-center">
            {theme.showBismillahHeader && <BismillahHeaderSvg />}
            <p className="mx-auto max-w-xs text-xs leading-relaxed italic text-[var(--inv-ink-muted)]">
              &ldquo;{data.couple_profile.openingQuote}&rdquo;
            </p>
            {data.couple_profile.quoteSource && (
              <p className="mt-1.5 text-[11px] font-medium text-[var(--inv-accent)]">
                — {data.couple_profile.quoteSource}
              </p>
            )}

            <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />

            <div className="mt-4 space-y-6">
              <ScrollRevealItem enabled={enableMotionReveal} delayMs={60}>
                <div className="flex flex-col items-center">
                  {!data.hideCouplePhotos && data.couple_profile.groomPhoto && (
                    <div className="mb-3 h-24 w-24 overflow-hidden rounded-full border border-[var(--inv-border)] bg-[var(--inv-surface)]">
                      <img
                        src={data.couple_profile.groomPhoto}
                        alt={data.couple_profile.groomFullName}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.groom)}`}
                      />
                    </div>
                  )}
                  <h2
                    className="text-2xl text-[var(--inv-ink)]"
                    style={{ fontFamily: 'var(--inv-font-display)' }}
                  >
                    {data.couple_profile.groomFullName}
                  </h2>
                  <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                    {data.couple_profile.groomParents}
                  </p>
                  {data.couple_profile.groomInstagram && (
                    <p className="mt-1 text-[11px] text-[var(--inv-accent)]">
                      {data.couple_profile.groomInstagram}
                    </p>
                  )}
                </div>
              </ScrollRevealItem>

              <div
                className="text-2xl text-[var(--inv-accent)]"
                style={{ fontFamily: 'var(--inv-font-display)' }}
                aria-hidden="true"
              >
                &amp;
              </div>

              <ScrollRevealItem enabled={enableMotionReveal} delayMs={150}>
                <div className="flex flex-col items-center">
                  {!data.hideCouplePhotos && data.couple_profile.bridePhoto && (
                    <div className="mb-3 h-24 w-24 overflow-hidden rounded-full border border-[var(--inv-border)] bg-[var(--inv-surface)]">
                      <img
                        src={data.couple_profile.bridePhoto}
                        alt={data.couple_profile.brideFullName}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.bride)}`}
                      />
                    </div>
                  )}
                  <h2
                    className="text-2xl text-[var(--inv-ink)]"
                    style={{ fontFamily: 'var(--inv-font-display)' }}
                  >
                    {data.couple_profile.brideFullName}
                  </h2>
                  <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                    {data.couple_profile.brideParents}
                  </p>
                  {data.couple_profile.brideInstagram && (
                    <p className="mt-1 text-[11px] text-[var(--inv-accent)]">
                      {data.couple_profile.brideInstagram}
                    </p>
                  )}
                </div>
              </ScrollRevealItem>
            </div>
          </div>
        );

      case 'event_schedule':
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.event_schedule.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />

            <div className="mt-4 space-y-4">
              {data.event_schedule.sessions.map((session, idx) => {
                const googleCalUrl = buildGoogleCalendarUrl(buildCalendarParams(session));
                return (
                  <ScrollRevealItem key={session.id} enabled={enableMotionReveal} delayMs={idx * 100}>
                    <div className="inv-editorial-card relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center">
                      <h3
                        className="text-xl text-[var(--inv-accent)]"
                        style={{ fontFamily: 'var(--inv-font-display)' }}
                      >
                        {session.title}
                      </h3>
                      <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--inv-ink)]">
                        <Calendar className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                        <span>{formatIndonesianDate(session.date)}</span>
                      </div>
                      <p className="mt-1 text-xs tabular-nums text-[var(--inv-ink-muted)]">
                        Pukul {session.startTime} – {session.endTime} {session.timezone}
                      </p>
                      <div className="mt-3 border-t border-[var(--inv-border)] pt-3">
                        <p className="text-xs font-semibold text-[var(--inv-ink)]">
                          {session.venueName}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                          {session.address}
                        </p>
                      </div>
                      <div className="mt-4 space-y-2">
                        {session.mapsUrl && (
                          <motion.a
                            whileTap={{ scale: 0.97 }}
                            href={session.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (isEditorMode) e.preventDefault();
                            }}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-4 py-2 text-xs font-medium text-[var(--inv-accent-contrast)] transition-opacity hover:opacity-90 whitespace-nowrap"
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Buka Google Maps</span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                          </motion.a>
                        )}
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
                            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 py-2 text-[11px] font-medium text-[var(--inv-ink)] transition-colors hover:border-[var(--inv-accent)]"
                          >
                            <CalendarPlus
                              className="h-3.5 w-3.5 shrink-0 text-[var(--inv-accent)]"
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
                            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 py-2 text-[11px] font-medium text-[var(--inv-ink)] transition-colors hover:border-[var(--inv-accent)]"
                          >
                            <Download
                              className="h-3.5 w-3.5 shrink-0 text-[var(--inv-accent)]"
                              aria-hidden="true"
                            />
                            <span className="truncate">Unduh .ICS</span>
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  </ScrollRevealItem>
                );
              })}
            </div>
          </div>
        );

      case 'gallery': {
        const isLiveStream = isLiveStreamingUrl(data.gallery.videoUrl);
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.gallery.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />

            {data.hideCouplePhotos ? (
              <div className="mt-3 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center">
                <p className="text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                  Galeri foto mempelai disembunyikan secara bawaan pada tema Islami Syar&apos;i.
                  Anda dapat menampilkannya kembali lewat menu Tema &amp; Gaya.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {galleryPhotos.map((photo, idx) => (
                  <ScrollRevealItem
                    key={photo.id}
                    enabled={enableMotionReveal}
                    delayMs={idx * 75}
                    className={idx === 0 ? 'col-span-2' : ''}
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
                  </ScrollRevealItem>
                ))}
              </div>
            )}

            {data.gallery.videoUrl && (
              <a
                href={data.gallery.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (isEditorMode) e.preventDefault();
                }}
                className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 py-2.5 text-xs font-medium text-[var(--inv-ink)] hover:opacity-90"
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
            )}
          </div>
        );
      }

      case 'love_story':
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.love_story.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />

            <ol className="mt-4 space-y-3.5">
              {data.love_story.milestones.map((ms, idx) => (
                <li key={ms.id}>
                  <ScrollRevealItem enabled={enableMotionReveal} delayMs={idx * 90}>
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
                  </ScrollRevealItem>
                </li>
              ))}
            </ol>
          </div>
        );

      case 'digital_envelope':
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.digital_envelope.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />
            <p className="mt-2 text-center text-xs leading-relaxed text-[var(--inv-ink-muted)]">
              {data.digital_envelope.subtitle}
            </p>

            <div className="mt-4 space-y-3">
              {data.digital_envelope.accounts.map((acc, idx) => {
                const isCopied = copiedId === acc.id;
                return (
                  <ScrollRevealItem key={acc.id} enabled={enableMotionReveal} delayMs={idx * 80}>
                    <div className="inv-editorial-card rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--inv-accent)]">
                            {acc.provider}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-sm font-semibold tracking-wide text-[var(--inv-ink)] tabular-nums">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--inv-ink-muted)]">
                            a.n. {acc.accountHolder}
                          </p>
                        </div>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => handleCopyAccount(acc.id, acc.accountNumber)}
                          aria-label={`Salin nomor rekening ${acc.provider}`}
                          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--inv-accent)] px-3.5 py-2 text-xs font-medium text-[var(--inv-accent-contrast)] transition-opacity hover:opacity-90 whitespace-nowrap"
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
                  </ScrollRevealItem>
                );
              })}

              {data.digital_envelope.giftAddress && (
                <div className="inv-editorial-card rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--inv-ink)]">
                    <Gift className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                    <span>Kirim Kado Fisik</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                    {data.digital_envelope.giftAddress}
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case 'rsvp_wishes':
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.rsvp_wishes.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />
            <p className="mt-2 text-center text-xs leading-relaxed text-[var(--inv-ink-muted)]">
              {data.rsvp_wishes.subtitle}
            </p>

            {data.rsvp_wishes.showAttendanceStats && (
              <div className="mt-4 grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] py-2.5">
                  <div className="text-base font-semibold text-[var(--inv-accent)]">
                    {attendanceStats.hadir}
                  </div>
                  <div className="text-[11px] text-[var(--inv-ink-muted)]">Hadir</div>
                </div>
                <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] py-2.5">
                  <div className="text-base font-semibold text-[var(--inv-ink)]">
                    {attendanceStats.ragu}
                  </div>
                  <div className="text-[11px] text-[var(--inv-ink-muted)]">Masih Ragu</div>
                </div>
                <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] py-2.5">
                  <div className="text-base font-semibold text-[var(--inv-ink-muted)]">
                    {attendanceStats.tidak}
                  </div>
                  <div className="text-[11px] text-[var(--inv-ink-muted)]">Berhalangan</div>
                </div>
              </div>
            )}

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
                  Nama Tamu
                </label>
                <input
                  id={`rsvp-name-${mode}`}
                  type="text"
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-3 text-xs text-[var(--inv-ink)] placeholder:text-[var(--inv-ink-muted)]/60 focus:border-[var(--inv-accent)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor={`rsvp-status-${mode}`}
                    className="mb-1 block text-xs font-medium text-[var(--inv-ink)]"
                  >
                    Kehadiran
                  </label>
                  <select
                    id={`rsvp-status-${mode}`}
                    value={rsvpAttendance}
                    onChange={(e) => setRsvpAttendance(e.target.value as AttendanceStatus)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 text-xs text-[var(--inv-ink)] focus:border-[var(--inv-accent)] focus:outline-none"
                  >
                    <option value="hadir">Hadir</option>
                    <option value="ragu">Masih Ragu</option>
                    <option value="tidak_hadir">Berhalangan</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor={`rsvp-count-${mode}`}
                    className="mb-1 block text-xs font-medium text-[var(--inv-ink)]"
                  >
                    Jumlah Tamu
                  </label>
                  <select
                    id={`rsvp-count-${mode}`}
                    value={rsvpCount}
                    disabled={rsvpAttendance !== 'hadir'}
                    onChange={(e) => setRsvpCount(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--inv-border)] bg-[var(--inv-canvas)] px-2.5 text-xs text-[var(--inv-ink)] disabled:opacity-50 focus:border-[var(--inv-accent)] focus:outline-none"
                  >
                    <option value={1}>1 Orang</option>
                    <option value={2}>2 Orang</option>
                    <option value={3}>3 Orang</option>
                    <option value={4}>4 Orang</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`rsvp-msg-${mode}`}
                  className="mb-1 block text-xs font-medium text-[var(--inv-ink)]"
                >
                  Ucapan &amp; Doa Restu
                </label>
                <textarea
                  id={`rsvp-msg-${mode}`}
                  rows={3}
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  placeholder="Tulis doa terbaik untuk kedua mempelai..."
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
                <span>Kirim Ucapan &amp; RSVP</span>
              </motion.button>
            </form>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--inv-ink-muted)]">
                <MessageSquareHeart className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                <span>{visibleWishes.length} Ucapan &amp; Doa</span>
              </div>
              {visibleWishes.slice(0, 8).map((wish) => (
                <article
                  key={wish.id}
                  className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-[var(--inv-ink)]">
                      {wish.guestName}
                    </span>
                    <span className="shrink-0 text-[11px] text-[var(--inv-accent)]">
                      {wish.attendance === 'hadir'
                        ? `Hadir (${wish.guestCount})`
                        : wish.attendance === 'ragu'
                        ? 'Masih Ragu'
                        : 'Berhalangan'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                    {wish.message}
                  </p>
                </article>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const showViralCreditBadge = domainMode === 'trial' || tier === 'trial' || tier === 'basic';
  const isGateOpenProfile = theme.motionProfile === 'gate-open';
  const gateExitDuration = isEcoMode ? 0.25 : 0.85;
  const calmExitDuration = isEcoMode ? 0.25 : 0.75;

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={data.themeId}
        data-palette={data.paletteId}
        data-font-pair={data.fontPairId}
        className={`relative w-full overflow-x-clip bg-[var(--inv-canvas)] text-[var(--inv-ink)] transition-colors duration-300 ${
          isGuestMode ? 'min-h-[calc(100svh-56px)]' : 'min-h-full'
        }`}
        style={customPaletteStyle}
      >
        <ThemeBackgroundPattern theme={theme} enableParallax={enableParallax} />
        <ThemeFloatingParticles
          type={theme.particlesType}
          disabled={isEcoMode}
          viewportFixed={isGuestMode}
        />

        {/* Cover Gate Overlay (100svh) in Guest Mode — animates smoothly out while revealing content behind */}
        <AnimatePresence>
          {isGuestMode && !gateOpened && (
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
            className="relative z-10 pb-14"
          >
            {visibleBlocks.map((block) => wrapBlock(block.id, block.label, renderBlock(block.id)))}

            {/* Personal Guest QR Pass in Guest Mode */}
            {isGuestMode && (
              <section className="px-4 pt-2 pb-4 sm:px-5">
                <ScrollRevealItem enabled={enableMotionReveal}>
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
                </ScrollRevealItem>
              </section>
            )}

            {/* Closing & Viral Loop Credit */}
            <footer className="px-5 pt-4 pb-8 text-center">
              <ThemeSectionDivider theme={theme} animated={enableMotionReveal} />
              <p
                className="text-2xl text-[var(--inv-ink)]"
                style={{ fontFamily: 'var(--inv-font-display)' }}
              >
                {coupleTitle}
              </p>
              <p className="mt-1 text-xs text-[var(--inv-ink-muted)]">
                Terima kasih atas doa restu dan kehadiran Anda.
              </p>

              {showViralCreditBadge && (
                <div className="mt-5">
                  {onOpenVoucherModal ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onOpenVoucherModal(data.themeId)}
                      className="inline-flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)] transition-colors hover:border-[var(--inv-accent)] hover:text-[var(--inv-ink)]"
                    >
                      <span className="font-semibold text-[var(--inv-ink)]">
                        Dibuat dengan KalaNikah
                      </span>
                      <span className="mt-0.5 text-[10px] text-[var(--inv-accent)]">
                        {domainMode === 'trial'
                          ? 'cobaundang.site · Ketuk untuk klaim Voucher 20%'
                          : 'Suka tema ini? Ketuk untuk simpan tema & Voucher 20%'}
                      </span>
                    </motion.button>
                  ) : (
                    <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)]">
                      Dibuat dengan KalaNikah · {domainMode === 'trial' ? 'cobaundang.site' : 'undangnikah.app'}
                    </div>
                  )}
                </div>
              )}
            </footer>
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
            className="fixed right-4 bottom-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--inv-border)] bg-[var(--inv-surface)]/95 text-[var(--inv-accent)] shadow-md backdrop-blur-sm"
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

        {/* Full-Screen Gallery Lightbox (Guest Mode) */}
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
                {/* Top Header Bar: Counter + Close Button */}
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

                {/* Main Full-Resolution Photo Area */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex min-h-0 flex-1 items-center justify-center px-3 py-2"
                >
                  <motion.img
                    key={galleryPhotos[lightboxIndex].id}
                    src={galleryPhotos[lightboxIndex].url}
                    alt={
                      galleryPhotos[lightboxIndex].caption ||
                      `Momen ${coupleTitle} (${lightboxIndex + 1})`
                    }
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                    className="max-h-full max-w-full rounded-xl object-contain"
                  />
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
