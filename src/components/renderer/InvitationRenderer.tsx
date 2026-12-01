import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Disc3,
  ExternalLink,
  Gift,
  Heart,
  MapPin,
  MessageSquareHeart,
  Pencil,
  Play,
  QrCode,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AttendanceStatus,
  BlockType,
  DomainMode,
  InvitationData,
  RsvpWish,
  ThemeId,
  TierId,
} from '../../types/invitation';
import { THEME_MANIFESTS } from '../../data/themes';
import {
  computeCountdown,
  formatIndonesianDate,
  formatShortIndonesianDate,
  isHoneypotTriggered,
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

/**
 * Scroll-reveal wrapper for smooth staggered fade-up choreography in Guest mode.
 */
const ScrollRevealItem: React.FC<{
  enabled: boolean;
  delayMs?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ enabled, delayMs = 0, className = '', children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(!enabled);

  useEffect(() => {
    if (!enabled) {
      setRevealed(true);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(node);

    // Safety fallback so nothing ever stays invisible on fast scrolls
    const fallbackTimer = window.setTimeout(() => setRevealed(true), 1200);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [enabled]);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        revealed ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
      } ${className}`}
      style={enabled ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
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
  const [gateAnimating, setGateAnimating] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(data.cover.eventDate, data.cover.eventTime)
  );

  // Interactive 3D Ballroom tilt state for exclusive-3d-royal
  const [royalTilt, setRoyalTilt] = useState({ rx: 0, ry: 0 });
  const isRoyal3dActive = theme.supports3dRoyal && !data.ecoMode3d;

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
    setGateAnimating(false);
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
    if (data.musicEnabled) {
      const started = weddingAudio.start(data.musicTrackId);
      setMusicPlaying(started);
    }

    if (theme.motionProfile === 'gate-open') {
      setGateAnimating(true);
      window.setTimeout(() => {
        setGateOpened(true);
        setGateAnimating(false);
      }, 620);
    } else {
      setGateOpened(true);
    }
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
          <ScrollRevealItem enabled={isGuestMode}>{children}</ScrollRevealItem>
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
        className={`relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] px-5 py-8 text-center ${
          isRoyal3dActive
            ? 'royal-3d-card royal-gold-shimmer shadow-2xl'
            : 'shadow-sm transition-transform duration-300'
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

        <ThemeCornerFrame theme={theme} />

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
              <button
                type="button"
                onClick={handleOpenInvitation}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-6 py-3 text-sm font-semibold text-[var(--inv-accent-contrast)] transition-transform active:scale-[0.98]"
              >
                <span>{data.cover.ctaText || 'Buka Undangan'}</span>
              </button>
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
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg bg-[var(--inv-canvas)] px-1.5 py-2 text-center"
                >
                  <div
                    className="text-lg font-semibold leading-none text-[var(--inv-accent)]"
                    style={{ fontFamily: 'var(--inv-font-display)' }}
                  >
                    {String(item.value).padStart(2, '0')}
                  </div>
                  <div className="mt-1 text-[10px] text-[var(--inv-ink-muted)]">{item.label}</div>
                </div>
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

            <ThemeSectionDivider theme={theme} />

            <div className="mt-4 space-y-6">
              <ScrollRevealItem enabled={isGuestMode} delayMs={60}>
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

              <ScrollRevealItem enabled={isGuestMode} delayMs={150}>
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
            <ThemeSectionDivider theme={theme} />

            <div className="mt-4 space-y-4">
              {data.event_schedule.sessions.map((session, idx) => (
                <ScrollRevealItem key={session.id} enabled={isGuestMode} delayMs={idx * 100}>
                  <div className="relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center">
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
                    {session.mapsUrl && (
                      <a
                        href={session.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-4 py-2 text-xs font-medium text-[var(--inv-accent-contrast)] transition-opacity hover:opacity-90 whitespace-nowrap"
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Buka Google Maps</span>
                        <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </ScrollRevealItem>
              ))}
            </div>
          </div>
        );

      case 'gallery':
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.gallery.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} />

            {data.hideCouplePhotos ? (
              <div className="mt-3 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-5 text-center">
                <p className="text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                  Galeri foto mempelai disembunyikan secara bawaan pada tema Islami Syar&apos;i.
                  Anda dapat menampilkannya kembali lewat menu Tema &amp; Gaya.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {data.gallery.photos.map((photo, idx) => (
                  <figure
                    key={photo.id}
                    className={`overflow-hidden rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] ${
                      idx === 0 ? 'col-span-2 aspect-[4/3]' : 'aspect-[3/4]'
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `Momen ${coupleTitle}`}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover ${getPhotoCropObjectClass(framing.cover)}`}
                    />
                  </figure>
                ))}
              </div>
            )}

            {data.gallery.videoUrl && (
              <a
                href={data.gallery.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 py-2.5 text-xs font-medium text-[var(--inv-ink)] hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5 text-[var(--inv-accent)]" aria-hidden="true" />
                <span>Tonton Video Prewedding</span>
              </a>
            )}
          </div>
        );

      case 'love_story':
        return (
          <div>
            <h2
              className="text-center text-2xl text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {data.love_story.sectionTitle}
            </h2>
            <ThemeSectionDivider theme={theme} />

            <ol className="mt-4 space-y-3.5">
              {data.love_story.milestones.map((ms, idx) => (
                <li key={ms.id}>
                  <ScrollRevealItem enabled={isGuestMode} delayMs={idx * 90}>
                    <div className="rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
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
            <ThemeSectionDivider theme={theme} />
            <p className="mt-2 text-center text-xs leading-relaxed text-[var(--inv-ink-muted)]">
              {data.digital_envelope.subtitle}
            </p>

            <div className="mt-4 space-y-3">
              {data.digital_envelope.accounts.map((acc) => {
                const isCopied = copiedId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4"
                  >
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
                      <button
                        type="button"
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
                      </button>
                    </div>
                  </div>
                );
              })}

              {data.digital_envelope.giftAddress && (
                <div className="rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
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
            <ThemeSectionDivider theme={theme} />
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

              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-4 py-2.5 text-xs font-semibold text-[var(--inv-accent-contrast)] transition-opacity hover:opacity-90"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kirim Ucapan &amp; RSVP</span>
              </button>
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

  return (
    <div
      data-theme={data.themeId}
      data-palette={data.paletteId}
      data-font-pair={data.fontPairId}
      className="relative min-h-full w-full overflow-x-hidden bg-[var(--inv-canvas)] text-[var(--inv-ink)] transition-colors duration-300"
      style={customPaletteStyle}
    >
      <ThemeBackgroundPattern theme={theme} />
      <ThemeFloatingParticles type={theme.particlesType} disabled={data.ecoMode3d} />

      {/* Cover Gate (100svh) in Guest Mode */}
      {isGuestMode && !gateOpened && (
        <div
          data-testid="guest-cover-gate"
          className="relative z-20 flex min-h-[calc(100svh-56px)] flex-col items-center justify-center overflow-hidden px-4 py-6 text-center sm:px-5"
        >
          {theme.motionProfile === 'gate-open' && (
            <>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 border-r border-[var(--inv-accent)]/40 bg-[var(--inv-canvas)]/95 ${
                  gateAnimating ? 'animate-gate-left' : ''
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 w-1/2 border-l border-[var(--inv-accent)]/40 bg-[var(--inv-canvas)]/95 ${
                  gateAnimating ? 'animate-gate-right' : ''
                }`}
              />
            </>
          )}

          <div className="relative z-10 w-full max-w-sm">{renderCoverCard(true)}</div>
        </div>
      )}

      {/* Main Scrollable Invitation */}
      {gateOpened && (
        <div className="relative z-10 pb-14">
          {visibleBlocks.map((block) => wrapBlock(block.id, block.label, renderBlock(block.id)))}

          {/* Personal Guest QR Pass in Guest Mode */}
          {isGuestMode && (
            <section className="px-4 pt-2 pb-4 sm:px-5">
              <div className="flex items-center gap-3.5 rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] p-4">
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
            </section>
          )}

          {/* Closing & Viral Loop Credit */}
          <footer className="px-5 pt-4 pb-8 text-center">
            <ThemeSectionDivider theme={theme} />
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
                  <button
                    type="button"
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
                  </button>
                ) : (
                  <div className="rounded-xl border border-[var(--inv-border)] bg-[var(--inv-surface)] px-4 py-2.5 text-[11px] text-[var(--inv-ink-muted)]">
                    Dibuat dengan KalaNikah · {domainMode === 'trial' ? 'cobaundang.site' : 'undangnikah.app'}
                  </div>
                )}
              </div>
            )}
          </footer>
        </div>
      )}

      {/* Floating Music Control Button (Guest Mode after open) */}
      {isGuestMode && gateOpened && data.musicEnabled && (
        <button
          type="button"
          onClick={handleToggleMusic}
          aria-label={musicPlaying ? 'Matikan musik latar' : 'Putar musik latar'}
          className="fixed right-4 bottom-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--inv-border)] bg-[var(--inv-surface)]/95 text-[var(--inv-accent)] shadow-md backdrop-blur-sm transition-transform active:scale-95"
        >
          {musicPlaying ? (
            <div className="relative flex items-center justify-center">
              <Disc3 className="h-6 w-6 animate-spin-disc" aria-hidden="true" />
              <Volume2 className="sr-only" aria-hidden="true" />
            </div>
          ) : (
            <VolumeX className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
};
