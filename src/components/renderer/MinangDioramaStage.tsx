import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { MailOpen, Sparkles } from 'lucide-react';
import { ASSET_IMAGES } from '../../data/themes';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';

const DIORAMA_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Minangkabau Pucuk Rebung triangular songket valance along top of diorama frame
 */
export const MinangPucukRebungBorder: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 360 30"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`w-full h-6 sm:h-7 pointer-events-none select-none ${className}`}
  >
    <rect x="0" y="0" width="360" height="5" fill="var(--inv-diorama-band, var(--inv-accent))" />
    <line
      x1="0"
      y1="6.5"
      x2="360"
      y2="6.5"
      stroke="var(--inv-accent)"
      strokeWidth="1"
      strokeOpacity="0.6"
    />
    {Array.from({ length: 18 }).map((_, idx) => {
      const x = idx * 20;
      return (
        <g key={idx}>
          <polygon
            points={`${x},7 ${x + 10},27 ${x + 20},7`}
            fill="var(--inv-diorama-band, var(--inv-accent))"
            fillOpacity="0.92"
          />
          <polygon
            points={`${x + 3.5},8.5 ${x + 10},21.5 ${x + 16.5},8.5`}
            fill="none"
            stroke="var(--inv-canvas)"
            strokeWidth="0.9"
            strokeOpacity="0.85"
          />
          <circle cx={x + 10} cy={12.5} r="1.35" fill="var(--inv-gold, #E6C785)" />
          <circle
            cx={x + 10}
            cy={28.5}
            r="1.15"
            fill="var(--inv-accent)"
            fillOpacity="0.72"
          />
        </g>
      );
    })}
  </svg>
);

/**
 * Antique gold Rumah Gadang + Suntiang crown emblem for ivory arch card headers
 */
export const MinangGoldCrest: React.FC<{ className?: string }> = ({ className = 'w-28 h-11' }) => (
  <svg
    viewBox="0 0 180 64"
    fill="none"
    aria-hidden="true"
    className={`mx-auto pointer-events-none select-none ${className}`}
  >
    <defs>
      <linearGradient id="minangGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E6C775" />
        <stop offset="50%" stopColor="#C4933A" />
        <stop offset="100%" stopColor="#A97524" />
      </linearGradient>
    </defs>
    {/* Four iconic curved gonjong spires */}
    <path
      d="M16 42 C24 30, 32 14, 38 6 C41 20, 48 28, 59 33 C66 22, 71 12, 76 4 C80 18, 86 26, 90 28 C94 26, 100 18, 104 4 C109 12, 114 22, 121 33 C132 28, 139 20, 142 6 C148 14, 156 30, 164 42 Z"
      fill="url(#minangGoldGrad)"
      fillOpacity="0.22"
      stroke="url(#minangGoldGrad)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {/* Inner filigree roof ribs */}
    <path
      d="M28 42 C46 37, 68 35, 90 35 C112 35, 134 37, 152 42"
      stroke="url(#minangGoldGrad)"
      strokeWidth="1.2"
    />
    {/* Rumah Gadang facade grid */}
    <rect
      x="40"
      y="42"
      width="100"
      height="15"
      rx="1.5"
      fill="url(#minangGoldGrad)"
      fillOpacity="0.16"
      stroke="url(#minangGoldGrad)"
      strokeWidth="1.2"
    />
    {[54, 68, 82, 98, 112, 126].map((x) => (
      <line
        key={x}
        x1={x}
        y1="42"
        x2={x}
        y2="57"
        stroke="url(#minangGoldGrad)"
        strokeWidth="0.9"
        strokeOpacity="0.8"
      />
    ))}
    <line x1="22" y1="59.5" x2="158" y2="59.5" stroke="url(#minangGoldGrad)" strokeWidth="1.4" />
    <circle cx="90" cy="18" r="2.2" fill="#C4933A" />
    <circle cx="38" cy="5.5" r="1.4" fill="#C4933A" />
    <circle cx="76" cy="3.5" r="1.4" fill="#C4933A" />
    <circle cx="104" cy="3.5" r="1.4" fill="#C4933A" />
    <circle cx="142" cy="5.5" r="1.4" fill="#C4933A" />
  </svg>
);

/**
 * Engraved burgundy butterfly with GPU-composited 3D wing flapping
 */
export const MinangDioramaButterfly: React.FC<{
  size?: number;
  ecoMode?: boolean;
  className?: string;
  flapDuration?: string;
}> = ({ size = 40, ecoMode = false, className = '', flapDuration = '0.34s' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none drop-shadow-[0_4px_6px_rgba(74,20,26,0.22)] ${className}`}
  >
    {/* Left wing */}
    <g
      className={ecoMode ? '' : 'diorama-wing-left'}
      style={ecoMode ? undefined : { animationDuration: flapDuration }}
    >
      <path
        d="M31 31 C24 14, 7 9, 5 20 C3 29, 15 35, 29 34 Z"
        fill="var(--inv-accent)"
        stroke="var(--inv-ink)"
        strokeWidth="1.2"
      />
      <path
        d="M30 34 C19 36, 9 43, 13 51 C17 57, 27 51, 31 38 Z"
        fill="color-mix(in srgb, var(--inv-accent) 82%, var(--inv-gold, #C89B46))"
        stroke="var(--inv-ink)"
        strokeWidth="1.1"
      />
      <circle cx="16" cy="22" r="2.3" fill="var(--inv-canvas)" fillOpacity="0.7" />
      <circle cx="19" cy="44" r="1.6" fill="var(--inv-canvas)" fillOpacity="0.58" />
    </g>
    {/* Right wing */}
    <g
      className={ecoMode ? '' : 'diorama-wing-right'}
      style={ecoMode ? undefined : { animationDuration: flapDuration }}
    >
      <path
        d="M33 31 C40 14, 57 9, 59 20 C61 29, 49 35, 35 34 Z"
        fill="var(--inv-accent)"
        stroke="var(--inv-ink)"
        strokeWidth="1.2"
      />
      <path
        d="M34 34 C45 36, 55 43, 51 51 C47 57, 37 51, 33 38 Z"
        fill="color-mix(in srgb, var(--inv-accent) 82%, var(--inv-gold, #C89B46))"
        stroke="var(--inv-ink)"
        strokeWidth="1.1"
      />
      <circle cx="48" cy="22" r="2.3" fill="var(--inv-canvas)" fillOpacity="0.7" />
      <circle cx="45" cy="44" r="1.6" fill="var(--inv-canvas)" fillOpacity="0.58" />
    </g>
    {/* Body & Antennae */}
    <ellipse cx="32" cy="34" rx="2.1" ry="9.5" fill="var(--inv-ink)" />
    <path d="M31 25 C28 19, 25 16, 22 15" stroke="var(--inv-ink)" strokeWidth="1" strokeLinecap="round" />
    <path d="M33 25 C36 19, 39 16, 42 15" stroke="var(--inv-ink)" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

interface MinangDioramaCoverProps {
  greeting: string;
  groomNickname: string;
  brideNickname: string;
  eventDateFormatted: string;
  venueShort: string;
  guestName?: string;
  ctaText: string;
  coverPhoto: string;
  coverObjectPos: string;
  hideCouplePhotos: boolean;
  ecoMode?: boolean;
  onStartAudio: () => void;
  onCompleteOpen: () => void;
}

/**
 * Theatrical 2.5D Layered Diorama Cover & Opening Choreography
 * - Idle Cover: Maroon toile frame, Pucuk Rebung valance, couple photo, guest card & crimson CTA above the fold.
 * - On Click "Buka Undangan": Audio starts synchronously, canopy curtains part left/right,
 *   Sumatran mountain lake zooms gently, Rumah Gadang rises up in 2.5D, foreground roses bloom,
 *   3 maroon butterflies soar across the sky, then smoothly transitions to revealed invitation!
 */
export const MinangDioramaCover: React.FC<MinangDioramaCoverProps> = ({
  greeting,
  groomNickname,
  brideNickname,
  eventDateFormatted,
  venueShort,
  guestName,
  ctaText,
  coverPhoto,
  coverObjectPos,
  hideCouplePhotos,
  ecoMode = false,
  onStartAudio,
  onCompleteOpen,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = ecoMode || Boolean(prefersReducedMotion);
  const [phase, setPhase] = useState<'cover' | 'diorama'>('cover');
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const finishOpening = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onCompleteOpen();
  };

  const handleOpenClick = () => {
    // Synchronously start audio within direct user gesture (iOS Safari requirement)
    onStartAudio();

    if (isCalm) {
      finishOpening();
      return;
    }

    setPhase('diorama');
    timerRef.current = window.setTimeout(() => {
      finishOpening();
    }, 3350);
  };

  const isPlaying = phase === 'diorama';

  return (
    <section
      data-diorama-phase={phase}
      className="relative min-h-[calc(100svh-140px)] sm:min-h-[calc(100svh-56px)] w-full overflow-hidden flex flex-col justify-between bg-[var(--inv-canvas)] text-[var(--inv-ink)]"
    >
      {/* LAYER 0: Unified Museum-Grade Ranah Minang Rumah Gadang & Botanical Rose Engraving (Camera Push on Open) */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        initial={{ scale: 1.08, y: 12, opacity: 0.78 }}
        animate={
          isPlaying
            ? { scale: 1.0, y: 0, opacity: 1 }
            : { scale: 1.08, y: 12, opacity: 0.78 }
        }
        transition={{ duration: 2.2, ease: DIORAMA_EASE }}
      >
        <img
          src={ASSET_IMAGES.dioramaMinangMasterpiece}
          alt=""
          className="w-full h-full object-cover object-bottom"
        />
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: isPlaying ? 0.14 : 0.48,
            background:
              'radial-gradient(ellipse at 50% 42%, color-mix(in srgb, var(--inv-surface) 88%, transparent) 0%, color-mix(in srgb, var(--inv-canvas) 68%, transparent) 62%, color-mix(in srgb, var(--inv-diorama-band, var(--inv-accent)) 28%, transparent) 100%)',
          }}
        />
      </motion.div>

      {/* LAYER 1: Left & Right Maroon Palm/Tree Canopy Curtains (Part Outward on Open!) */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-10 mix-blend-multiply"
        style={{ clipPath: 'inset(0 54% 0 0)' }}
        initial={{ x: '0%', scale: 1.02 }}
        animate={
          isPlaying
            ? { x: '-62%', scale: 1.14 }
            : { x: '0%', scale: 1.02 }
        }
        transition={{ duration: 1.45, ease: DIORAMA_EASE }}
      >
        <img
          src={ASSET_IMAGES.dioramaMinangCanopy}
          alt=""
          className={`w-full h-full object-cover object-left opacity-72 ${
            isCalm || isPlaying ? '' : 'diorama-palm-sway-left'
          }`}
        />
      </motion.div>

      <motion.div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-10 mix-blend-multiply"
        style={{ clipPath: 'inset(0 0 0 54%)' }}
        initial={{ x: '0%', scale: 1.02 }}
        animate={
          isPlaying
            ? { x: '62%', scale: 1.14 }
            : { x: '0%', scale: 1.02 }
        }
        transition={{ duration: 1.45, ease: DIORAMA_EASE }}
      >
        <img
          src={ASSET_IMAGES.dioramaMinangCanopy}
          alt=""
          className={`w-full h-full object-cover object-right opacity-72 ${
            isCalm || isPlaying ? '' : 'diorama-palm-sway-right'
          }`}
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[34] h-10"
        style={{
          background:
            'linear-gradient(180deg, rgba(245,234,218,0) 0%, color-mix(in srgb, var(--inv-canvas) 68%, transparent) 62%, var(--inv-canvas) 100%)',
        }}
      />

      {/* LAYER 4: 3 Choreographed Maroon Butterflies Soaring Across the Diorama Sky */}
      {isPlaying && !isCalm && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
          <motion.div
            className="absolute left-[10%] top-[44%] w-11 h-11 flex items-center justify-center"
            initial={{ x: -30, y: 50, scale: 0.72, rotate: -18, opacity: 0 }}
            animate={{
              x: [-10, 75, 165, 250],
              y: [40, -48, -90, -155],
              scale: [0.85, 1.12, 1.04, 0.94],
              rotate: [-16, 14, -8, 16],
              opacity: [0, 1, 1, 0.95],
            }}
            transition={{ duration: 2.3, delay: 0.65, ease: 'easeInOut' }}
          >
            <MinangDioramaButterfly size={44} flapDuration="0.26s" />
          </motion.div>

          <motion.div
            className="absolute right-[12%] top-[48%] w-10 h-10 flex items-center justify-center"
            initial={{ x: 30, y: 60, scale: 0.68, rotate: 20, opacity: 0 }}
            animate={{
              x: [12, -70, -145, -210],
              y: [45, -36, -15, -95],
              scale: [0.82, 1.06, 0.98, 0.9],
              rotate: [18, -12, 12, -16],
              opacity: [0, 1, 1, 0.92],
            }}
            transition={{ duration: 2.2, delay: 0.85, ease: 'easeInOut' }}
          >
            <MinangDioramaButterfly size={38} flapDuration="0.30s" />
          </motion.div>

          <motion.div
            className="absolute left-[26%] top-[54%] w-9 h-9 flex items-center justify-center"
            initial={{ x: 0, y: 40, scale: 0.62, rotate: 10, opacity: 0 }}
            animate={{
              x: [0, 62, 125],
              y: [34, -38, -76],
              scale: [0.76, 1.0, 0.92],
              rotate: [10, -14, 12],
              opacity: [0, 1, 0.95],
            }}
            transition={{ duration: 2.0, delay: 1.05, ease: 'easeInOut' }}
          >
            <MinangDioramaButterfly size={34} flapDuration="0.28s" />
          </motion.div>
        </div>
      )}

      {/* Architectural Inner Hairline Frame & Top Songket Pucuk Rebung Valance */}
      <div
        aria-hidden="true"
        className="absolute inset-2.5 sm:inset-3 border border-[var(--inv-accent)]/30 pointer-events-none z-40"
      />
      <div className="relative z-40 pt-2.5 sm:pt-3 px-2.5 sm:px-3">
        <MinangPucukRebungBorder />
      </div>

      {/* Skip Intro Button during 3.3s Diorama Choreography */}
      {isPlaying && (
        <motion.button
          type="button"
          onClick={finishOpening}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.25 }}
          className="absolute top-11 right-5 z-50 px-3 py-1.5 rounded-sm backdrop-blur-sm border border-[var(--inv-border)] text-[11px] font-medium tracking-wider uppercase text-[var(--inv-ink)] cursor-pointer shadow-sm"
          style={{ backgroundColor: 'color-mix(in srgb, var(--inv-surface) 92%, transparent)' }}
        >
          Lewati Intro
        </motion.button>
      )}

      {/* CENTER STAGE: Idle Cover Card OR Theatrical Diorama Title Overlay */}
      <div className="relative z-40 flex-1 flex flex-col items-center justify-center px-6 pb-16 pt-2 text-center">
        {!isPlaying ? (
          <motion.div
            key="cover-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: DIORAMA_EASE }}
            className="w-full max-w-[300px] mx-auto px-5 py-5 rounded-xl backdrop-blur-[3px] border border-[var(--inv-border)] shadow-[0_14px_34px_-18px_rgba(0,0,0,0.34)]"
            style={{ backgroundColor: 'color-mix(in srgb, var(--inv-surface) 90%, transparent)' }}
          >
            {!hideCouplePhotos && (
              <div className="mx-auto w-36 h-28 sm:w-40 sm:h-32 rounded-lg overflow-hidden border-2 border-[var(--inv-accent)]/30 shadow-sm mb-3 bg-[var(--inv-canvas)]">
                <img
                  src={coverPhoto}
                  alt={`Foto sampul ${groomNickname} dan ${brideNickname}`}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: coverObjectPos }}
                  referrerPolicy="no-referrer"
                />
              </div>
            )}

            <p className="text-[11px] italic tracking-[0.12em] text-[var(--inv-accent)]">
              {greeting}
            </p>
            <h1
              className="mt-1 text-3xl sm:text-[34px] leading-[1.08] font-medium text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {groomNickname} &amp; {brideNickname}
            </h1>
            <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[var(--inv-ink-muted)]">
              {eventDateFormatted} · {venueShort}
            </p>

            <div className="my-2.5 flex items-center justify-center gap-2 text-[var(--inv-accent)]/50">
              <span className="w-10 h-px bg-[var(--inv-accent)]/35" />
              <Sparkles className="w-3 h-3 text-[var(--inv-gold,#C89B46)]" />
              <span className="w-10 h-px bg-[var(--inv-accent)]/35" />
            </div>

            <p className="text-[11px] text-[var(--inv-ink-muted)]">
              Kepada Yth. Bapak/Ibu/Saudara/i
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[var(--inv-ink)] break-words">
              {guestName || 'Tamu Undangan'}
            </p>
            <p className="text-[11px] text-[var(--inv-ink-muted)] mt-0.5">Di Tempat</p>

            <button
              type="button"
              onClick={handleOpenClick}
              className="mt-3.5 w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[var(--inv-accent)] text-[var(--inv-accent-contrast)] text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
            >
              <MailOpen className="w-4 h-4" />
              {ctaText || 'Buka Undangan'}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="diorama-title"
            initial={{ opacity: 0, y: -56, scale: 0.94 }}
            animate={{ opacity: 1, y: -96, scale: 1 }}
            transition={{ duration: 1.0, delay: 1.1, ease: DIORAMA_EASE }}
            className="px-5 py-3 rounded-lg backdrop-blur-[2px] border border-[var(--inv-border)] shadow-sm"
            style={{ backgroundColor: 'color-mix(in srgb, var(--inv-surface) 84%, transparent)' }}
          >
            <p className="text-[10px] uppercase tracking-[0.26em] text-[var(--inv-accent)] font-semibold">
              {greeting}
            </p>
            <p
              className="mt-1 text-3xl sm:text-4xl text-[var(--inv-ink)] leading-tight"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {groomNickname} &amp; {brideNickname}
            </p>
            <p className="mt-1 text-[11px] tracking-[0.14em] uppercase text-[var(--inv-ink-muted)]">
              {eventDateFormatted}
            </p>
          </motion.div>
        )}
      </div>
    </section>
  );
};

export type DioramaRevealVariant =
  | 'rise'
  | 'arch'
  | 'pop'
  | 'crest'
  | 'slide-left'
  | 'slide-right'
  | 'photo-zoom'
  | 'line-x';

interface DioramaObjectRevealProps {
  enabled: boolean;
  variant?: DioramaRevealVariant;
  delay?: number;
  duration?: number;
  once?: boolean;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  children: React.ReactNode;
}

const VARIANT_INITIAL: Record<DioramaRevealVariant, Record<string, number>> = {
  rise: { opacity: 0, y: 34 },
  arch: { opacity: 0, y: 50, scale: 0.95 },
  pop: { opacity: 0, scale: 0.72, y: 16 },
  crest: { opacity: 0, y: -18, scale: 0.8 },
  'slide-left': { opacity: 0, x: -30 },
  'slide-right': { opacity: 0, x: 30 },
  'photo-zoom': { opacity: 0, scale: 0.84, y: 24 },
  'line-x': { opacity: 0, scaleX: 0 },
};

const VARIANT_VISIBLE: Record<DioramaRevealVariant, Record<string, number>> = {
  rise: { opacity: 1, y: 0 },
  arch: { opacity: 1, y: 0, scale: 1 },
  pop: { opacity: 1, scale: 1, y: 0 },
  crest: { opacity: 1, y: 0, scale: 1 },
  'slide-left': { opacity: 1, x: 0 },
  'slide-right': { opacity: 1, x: 0 },
  'photo-zoom': { opacity: 1, scale: 1, y: 0 },
  'line-x': { opacity: 1, scaleX: 1 },
};

/**
 * Per-object scroll entrance choreography for every section of Ranah Minang Diorama 2.5D.
 * Animates individual crests, portraits, arch frames, dividers, badges, and cards smoothly
 * into view as the guest scrolls down (and cleanly bypasses animation in Editor / Eco Mode).
 */
export const DioramaObjectReveal: React.FC<DioramaObjectRevealProps> = ({
  enabled,
  variant = 'rise',
  delay = 0,
  duration,
  once,
  scrollContainerRef,
  className = '',
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  if (!enabled || prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  // Tall arch cards stay revealed once entered so long cards never blink out mid-read;
  // smaller inner objects re-choreograph cleanly on scroll revisits!
  const effectiveOnce = once ?? (variant === 'arch');
  const effectiveDuration =
    duration ?? (variant === 'arch' ? 0.78 : variant === 'pop' ? 0.58 : 0.68);

  return (
    <motion.div
      data-diorama-object={variant}
      initial={VARIANT_INITIAL[variant]}
      whileInView={VARIANT_VISIBLE[variant]}
      viewport={{
        once: effectiveOnce,
        amount: variant === 'arch' ? 0.06 : 0.14,
        root: scrollContainerRef,
      }}
      transition={{
        duration: effectiveDuration,
        delay,
        ease: DIORAMA_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface MinangRevealedHeroProps {
  greeting: string;
  groomNickname: string;
  brideNickname: string;
  eventDateFormatted: string;
  venueShort: string;
  coverPhoto: string;
  coverObjectPos: string;
  hideCouplePhotos: boolean;
  ecoMode?: boolean;
  isEditorMode?: boolean;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

/**
 * Revealed Hero Frame matching 00:08 of the reference video:
 * Sepia landscape + parted canopy + songket valance + arched couple portrait
 * flanked by butterflies + Rumah Gadang & burgundy rose garland below,
 * with continuous scroll-linked 2.5D depth parallax!
 */
export const MinangRevealedHero: React.FC<MinangRevealedHeroProps> = ({
  greeting,
  groomNickname,
  brideNickname,
  eventDateFormatted,
  venueShort,
  coverPhoto,
  coverObjectPos,
  hideCouplePhotos,
  ecoMode = false,
  isEditorMode = false,
  scrollContainerRef,
  children,
}) => {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isCalm = ecoMode || isEditorMode || Boolean(prefersReducedMotion);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start start', 'end start'],
  });

  const rumahY = useTransform(scrollYProgress, [0, 1], ['0px', '-14px']);
  const butterflyFloatY = useTransform(scrollYProgress, [0, 1], ['0px', '-36px']);

  return (
    <div
      ref={heroRef}
      data-testid="minang-revealed-hero"
      className="relative overflow-hidden bg-[var(--inv-canvas)] text-[var(--inv-ink)]"
    >
      {/* Top Songket Valance */}
      <div className="relative z-10 px-2.5 pt-2.5">
        <MinangPucukRebungBorder />
      </div>

      {/* Main Content with Staggered Object Entrances */}
      <div className="relative z-10 px-6 pt-5 text-center">
        <motion.p
          initial={isCalm ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05, ease: DIORAMA_EASE }}
          className="text-[11px] uppercase tracking-[0.26em] font-semibold text-[var(--inv-accent)]"
        >
          {greeting}
        </motion.p>

        {/* Arched Couple Portrait Flanked by Two Scroll-Drifting Butterflies */}
        <div className="relative mx-auto mt-4 w-48 sm:w-52">
          <motion.div
            initial={isCalm ? false : { opacity: 0, x: -24, y: 14, rotate: -24 }}
            animate={{ opacity: 1, x: 0, y: 0, rotate: -12 }}
            transition={{ duration: 0.85, delay: 0.3, ease: DIORAMA_EASE }}
            style={isCalm ? undefined : { y: butterflyFloatY }}
            className="absolute -left-7 top-10 z-20"
          >
            <MinangDioramaButterfly size={34} ecoMode={isCalm} flapDuration="0.42s" />
          </motion.div>
          <motion.div
            initial={isCalm ? false : { opacity: 0, x: 24, y: 16, rotate: 24 }}
            animate={{ opacity: 1, x: 0, y: 0, rotate: 12 }}
            transition={{ duration: 0.85, delay: 0.42, ease: DIORAMA_EASE }}
            style={isCalm ? undefined : { y: butterflyFloatY }}
            className="absolute -right-7 top-16 z-20"
          >
            <MinangDioramaButterfly size={32} ecoMode={isCalm} flapDuration="0.48s" />
          </motion.div>

          <motion.div
            initial={isCalm ? false : { opacity: 0, scale: 0.88, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.78, delay: 0.12, ease: DIORAMA_EASE }}
          >
            {!hideCouplePhotos ? (
              <div className="aspect-[4/5] w-full rounded-t-[110px] rounded-b-xl overflow-hidden border-[3px] border-[var(--inv-surface)] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.42)] ring-1 ring-[var(--inv-accent)]/35 bg-[var(--inv-surface)]">
                <img
                  src={coverPhoto}
                  alt={`Foto mempelai ${groomNickname} dan ${brideNickname}`}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: coverObjectPos }}
                  referrerPolicy="no-referrer"
                />
              </div>
            ) : (
              <div
                className="py-8 px-5 rounded-t-[110px] rounded-b-xl border-2 border-[var(--inv-accent)]/30 shadow-sm"
                style={{ backgroundColor: 'color-mix(in srgb, var(--inv-surface) 90%, transparent)' }}
              >
                <MinangGoldCrest className="w-24 h-10 mb-2" />
                <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--inv-ink-muted)]">
                  Undangan Pernikahan
                </p>
              </div>
            )}
          </motion.div>
        </div>

        <div className="relative mx-auto mt-4">
          <motion.h1
            initial={isCalm ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.68, delay: 0.28, ease: DIORAMA_EASE }}
            className="text-3xl sm:text-4xl leading-tight font-medium text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {groomNickname} &amp; {brideNickname}
          </motion.h1>
          <motion.p
            initial={isCalm ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.38, ease: DIORAMA_EASE }}
            className="mt-1.5 text-[11px] uppercase tracking-[0.2em] font-semibold text-[var(--inv-accent)]"
          >
            {eventDateFormatted}
          </motion.p>
          <motion.p
            initial={isCalm ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45, ease: DIORAMA_EASE }}
            className="mt-1 text-xs font-medium text-[var(--inv-ink-muted)]"
          >
            {venueShort}
          </motion.p>
        </div>

        {children}
      </div>

      {/* Flow-Anchored Museum-Grade Rumah Gadang & Botanical Rose Masterpiece (Guaranteed Zero Text Overlap) */}
      <div className="relative -mt-5 w-full overflow-hidden">
        <motion.div
          aria-hidden="true"
          initial={isCalm ? false : { y: 18, opacity: 0.78 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.15, ease: DIORAMA_EASE }}
          style={
            isCalm
              ? {
                  maskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
                }
              : {
                  y: rumahY,
                  maskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
                }
          }
          className="pointer-events-none aspect-[430/415] w-full"
        >
          <img
            src={ASSET_IMAGES.dioramaMinangMasterpiece}
            alt=""
            className="h-full w-full object-cover object-bottom"
          />
        </motion.div>
        {/* Seamless Bottom Feather Gradient into Page Canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-14"
          style={{
            background:
              'linear-gradient(180deg, rgba(245,234,218,0) 0%, color-mix(in srgb, var(--inv-canvas) 75%, transparent) 62%, var(--inv-canvas) 100%)',
          }}
        />
      </div>
    </div>
  );
};

interface MinangParallaxArchWindowProps {
  photoUrl: string;
  hidePhoto?: boolean;
  ecoMode?: boolean;
  isEditorMode?: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  accentButterfly?: 'none' | 'left' | 'right' | 'both';
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Darkened Couple-Photo Parallax Window housing tall ivory arch-top cards
 * Matches 00:14-00:18 (Event Schedule) and 00:28-00:34 (Wedding Gift & RSVP)
 * with animated headers, scroll-linked photo parallax, and corner butterflies.
 */
export const MinangParallaxArchWindow: React.FC<MinangParallaxArchWindowProps> = ({
  photoUrl,
  hidePhoto = false,
  ecoMode = false,
  isEditorMode = false,
  stagger = true,
  scrollContainerRef,
  accentButterfly = 'none',
  eyebrow,
  title,
  subtitle,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const disableParallax = ecoMode || isEditorMode || Boolean(prefersReducedMotion);
  const enableObjects = !disableParallax;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start end', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);
  const butterflyY = useTransform(scrollYProgress, [0, 1], ['24px', '-28px']);

  return (
    <div ref={containerRef} className="relative overflow-hidden py-8 px-4 sm:px-5">
      {/* Darkened Couple Photo Background with Gentle Scroll Parallax */}
      <motion.div
        aria-hidden="true"
        className="absolute -inset-y-12 inset-x-0 pointer-events-none"
        style={disableParallax ? undefined : { y: bgY }}
      >
        {!hidePhoto ? (
          <img
            src={photoUrl}
            alt=""
            className="w-full h-full object-cover object-center scale-108"
          />
        ) : (
          <img
            src={ASSET_IMAGES.dioramaMinangLandscape}
            alt=""
            className="w-full h-full object-cover object-center"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in srgb, var(--inv-diorama-band, #400E13) 82%, transparent) 0%, color-mix(in srgb, var(--inv-diorama-band, #300C10) 70%, transparent) 50%, color-mix(in srgb, var(--inv-diorama-band, #400E13) 85%, transparent) 100%)',
          }}
        />
      </motion.div>

      {/* Scroll-drifting Accent Butterflies peeking into the arch stage */}
      {enableObjects && (accentButterfly === 'left' || accentButterfly === 'both') && (
        <motion.div
          aria-hidden="true"
          style={{ y: butterflyY }}
          initial={{ opacity: 0, x: -24, rotate: -16 }}
          whileInView={{ opacity: 0.92, x: 0, rotate: -8 }}
          viewport={{ once: false, amount: 0.15, root: scrollContainerRef }}
          transition={{ duration: 0.9, ease: DIORAMA_EASE }}
          className="pointer-events-none absolute left-2 top-8 z-20"
        >
          <MinangDioramaButterfly size={32} flapDuration="0.38s" />
        </motion.div>
      )}
      {enableObjects && (accentButterfly === 'right' || accentButterfly === 'both') && (
        <motion.div
          aria-hidden="true"
          style={{ y: butterflyY }}
          initial={{ opacity: 0, x: 24, rotate: 18 }}
          whileInView={{ opacity: 0.92, x: 0, rotate: 10 }}
          viewport={{ once: false, amount: 0.15, root: scrollContainerRef }}
          transition={{ duration: 0.9, delay: 0.12, ease: DIORAMA_EASE }}
          className="pointer-events-none absolute right-2 top-12 z-20"
        >
          <MinangDioramaButterfly size={30} flapDuration="0.44s" />
        </motion.div>
      )}

      {/* Section Header Above Arch Cards */}
      {(eyebrow || title || subtitle) && (
        <div className="relative z-10 text-center mb-5 px-2 text-[#FFF9F2]">
          {eyebrow && (
            <DioramaObjectReveal
              enabled={enableObjects}
              variant="rise"
              delay={0}
              scrollContainerRef={scrollContainerRef}
            >
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6C775] font-semibold">
                {eyebrow}
              </p>
            </DioramaObjectReveal>
          )}
          {title && (
            <DioramaObjectReveal
              enabled={enableObjects}
              variant="rise"
              delay={0.09}
              scrollContainerRef={scrollContainerRef}
            >
              <h2
                className="mt-1 text-3xl leading-tight text-[#FFFBF4]"
                style={{ fontFamily: 'var(--inv-font-display)' }}
              >
                {title}
              </h2>
            </DioramaObjectReveal>
          )}
          {subtitle && (
            <DioramaObjectReveal
              enabled={enableObjects}
              variant="rise"
              delay={0.18}
              scrollContainerRef={scrollContainerRef}
            >
              <p className="mt-2 text-xs leading-relaxed text-[#F5EADA]/88 max-w-xs mx-auto">
                {subtitle}
              </p>
            </DioramaObjectReveal>
          )}
        </div>
      )}

      {/* Ivory Arch-Top Cards */}
      <SectionStaggerContainer
        stagger={stagger}
        themeId="ranah-minang-diorama"
        defaultPreset="cascade"
        disabled={!enableObjects}
        autoStaggerChildren
        scrollContainerRef={scrollContainerRef}
        className="relative z-10 space-y-5"
      >
        {children}
      </SectionStaggerContainer>
    </div>
  );
};

interface MinangLoveStoryStageProps {
  sectionTitle: string;
  milestones: Array<{ id: string; year: string; title: string; story: string }>;
  ecoMode?: boolean;
  isEditorMode?: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Scroll-Animated Love Story Mini-Diorama Stage (matching 00:22-00:27 of video):
 * Parallax sepia mountain backdrop, rising Rumah Gadang & roses, gliding butterfly,
 * drawing white timeline spine, popping heart medallions, and sliding milestone cards.
 */
export const MinangLoveStoryStage: React.FC<MinangLoveStoryStageProps> = ({
  sectionTitle,
  milestones,
  ecoMode = false,
  isEditorMode = false,
  stagger = true,
  scrollContainerRef,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isCalm = ecoMode || isEditorMode || Boolean(prefersReducedMotion);
  const enableObjects = !isCalm;

  const { scrollYProgress } = useScroll({
    target: stageRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start end', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);
  const rumahRiseY = useTransform(scrollYProgress, [0, 0.7], ['28px', '0px']);

  return (
    <div
      ref={stageRef}
      className="relative overflow-hidden bg-[var(--inv-canvas)] px-4 py-10 sm:px-5 text-[var(--inv-ink)]"
    >
      {/* Parallax Sepia Mountain Backdrop */}
      <motion.div
        aria-hidden="true"
        style={isCalm ? undefined : { y: bgY }}
        className="pointer-events-none absolute -inset-y-8 inset-x-0"
      >
        <img
          src={ASSET_IMAGES.dioramaMinangLandscape}
          alt=""
          className="h-full w-full object-cover opacity-52"
        />
      </motion.div>

      {/* Scroll-Rising Rumah Gadang Toile Silhouette (mix-blend-multiply on animated wrapper!) */}
      <motion.div
        aria-hidden="true"
        style={isCalm ? undefined : { y: rumahRiseY }}
        initial={isCalm ? false : { opacity: 0.14, scale: 0.94 }}
        whileInView={{ opacity: 0.44, scale: 1 }}
        viewport={{ once: false, amount: 0.12, root: scrollContainerRef }}
        transition={{ duration: 0.95, ease: DIORAMA_EASE }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full mix-blend-multiply"
      >
        <img
          src={ASSET_IMAGES.dioramaMinangRumahGadang}
          alt=""
          className="h-full w-full object-contain object-bottom"
        />
      </motion.div>

      {/* Blooming Crimson Rose Garland at Bottom */}
      <motion.div
        aria-hidden="true"
        initial={isCalm ? false : { y: 24, opacity: 0.4 }}
        whileInView={{ y: 0, opacity: 0.82 }}
        viewport={{ once: false, amount: 0.1, root: scrollContainerRef }}
        transition={{ duration: 0.85, ease: DIORAMA_EASE }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full mix-blend-multiply"
      >
        <img
          src={ASSET_IMAGES.dioramaMinangFloral}
          alt=""
          className="h-full w-full object-cover object-bottom diorama-floral-mask"
        />
      </motion.div>

      {/* Gliding Corner Butterfly */}
      {enableObjects && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, x: 26, y: 18, rotate: 20 }}
          whileInView={{ opacity: 0.95, x: 0, y: 0, rotate: 8 }}
          viewport={{ once: false, amount: 0.2, root: scrollContainerRef }}
          transition={{ duration: 0.9, delay: 0.15, ease: DIORAMA_EASE }}
          className="pointer-events-none absolute right-4 top-7 z-20"
        >
          <MinangDioramaButterfly size={34} flapDuration="0.36s" />
        </motion.div>
      )}

      <div className="relative z-10">
        <DioramaObjectReveal
          enabled={enableObjects}
          variant="rise"
          scrollContainerRef={scrollContainerRef}
        >
          <p className="text-center text-[10px] uppercase tracking-[0.24em] font-semibold text-[var(--inv-accent)]">
            Love Story
          </p>
        </DioramaObjectReveal>
        <DioramaObjectReveal
          enabled={enableObjects}
          variant="rise"
          delay={0.08}
          scrollContainerRef={scrollContainerRef}
        >
          <h2
            className="mt-1 text-center text-3xl text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {sectionTitle}
          </h2>
        </DioramaObjectReveal>

        {/* Drawing Timeline Spine + Popping Hearts + Sliding Story Cards */}
        <div className="relative mt-6 pl-8">
          <motion.span
            aria-hidden="true"
            initial={isCalm ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.1, root: scrollContainerRef }}
            transition={{ duration: 1.0, ease: DIORAMA_EASE }}
            style={{ transformOrigin: 'top center' }}
            className="pointer-events-none absolute top-2 bottom-2 left-3 w-[2px] bg-[var(--inv-surface)] shadow-xs"
          />

          <SectionStaggerContainer
            as="ol"
            stagger={stagger}
            themeId="ranah-minang-diorama"
            blockId="love_story"
            defaultPreset="cascade"
            disabled={!enableObjects}
            scrollContainerRef={scrollContainerRef}
            className="space-y-5"
          >
            {milestones.map((ms, idx) => (
              <StaggerItem
                key={ms.id}
                as="li"
                index={idx}
                total={milestones.length}
                className="relative"
              >
                <DioramaObjectReveal
                  enabled={enableObjects}
                  variant="pop"
                  delay={idx * 0.08}
                  scrollContainerRef={scrollContainerRef}
                  className="absolute -left-8 top-4 z-10"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--inv-accent)]/40 bg-[var(--inv-surface)] text-[var(--inv-accent)] shadow-sm"
                  >
                    <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </span>
                </DioramaObjectReveal>

                <DioramaObjectReveal
                  enabled={enableObjects}
                  variant="slide-right"
                  delay={0.06 + idx * 0.08}
                  scrollContainerRef={scrollContainerRef}
                >
                  <div
                    className="rounded-xl border border-[var(--inv-border)] backdrop-blur-[2px] p-4 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.35)]"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--inv-surface) 92%, transparent)' }}
                  >
                    <span className="inline-block rounded-sm bg-[var(--inv-accent)]/12 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--inv-accent)] tabular-nums">
                      {ms.year}
                    </span>
                    <h3
                      className="mt-1.5 text-xl leading-snug text-[var(--inv-ink)]"
                      style={{ fontFamily: 'var(--inv-font-display)' }}
                    >
                      {ms.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--inv-ink-muted)]">{ms.story}</p>
                  </div>
                </DioramaObjectReveal>
              </StaggerItem>
            ))}
          </SectionStaggerContainer>
        </div>
      </div>
    </div>
  );
};

interface MinangClosingSceneProps {
  coupleTitle: string;
  coverPhoto: string;
  coverObjectPos: string;
  hideCouplePhotos: boolean;
  ecoMode?: boolean;
  isEditorMode?: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

/**
 * Closing Toile Finale matching 00:34-00:35 of the reference video:
 * Pucuk Rebung top valance, parted maroon palms, arched couple photo
 * flanked by butterflies, Rumah Gadang & crimson roses rising on scroll!
 */
export const MinangClosingScene: React.FC<MinangClosingSceneProps> = ({
  coupleTitle,
  coverPhoto,
  coverObjectPos,
  hideCouplePhotos,
  ecoMode = false,
  isEditorMode = false,
  stagger = true,
  scrollContainerRef,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = ecoMode || isEditorMode || Boolean(prefersReducedMotion);
  const enableObjects = !isCalm;

  return (
    <div className="relative overflow-hidden bg-[var(--inv-canvas)] text-[var(--inv-ink)] pt-2.5 text-center">
      {/* Top Songket Pucuk Rebung Valance */}
      <div className="relative z-10 px-2.5">
        <MinangPucukRebungBorder />
      </div>

      <SectionStaggerContainer
        stagger={stagger}
        themeId="ranah-minang-diorama"
        defaultPreset="cascade"
        disabled={!enableObjects}
        autoStaggerChildren
        scrollContainerRef={scrollContainerRef}
        className="relative z-10 px-6 pt-6"
      >
        {!hideCouplePhotos && (
          <div className="relative mx-auto w-40 sm:w-44 mb-4">
            <DioramaObjectReveal
              enabled={enableObjects}
              variant="slide-left"
              delay={0.22}
              scrollContainerRef={scrollContainerRef}
              className="absolute -left-7 top-8 z-20 -rotate-12"
            >
              <MinangDioramaButterfly size={30} ecoMode={isCalm} flapDuration="0.40s" />
            </DioramaObjectReveal>
            <DioramaObjectReveal
              enabled={enableObjects}
              variant="slide-right"
              delay={0.28}
              scrollContainerRef={scrollContainerRef}
              className="absolute -right-7 top-12 z-20 rotate-12"
            >
              <MinangDioramaButterfly size={28} ecoMode={isCalm} flapDuration="0.46s" />
            </DioramaObjectReveal>
            <DioramaObjectReveal
              enabled={enableObjects}
              variant="photo-zoom"
              delay={0.05}
              scrollContainerRef={scrollContainerRef}
            >
              <div className="aspect-[4/5] w-full overflow-hidden rounded-t-[96px] rounded-b-xl border-[3px] border-[var(--inv-surface)] shadow-md ring-1 ring-[var(--inv-accent)]/35 bg-[var(--inv-surface)]">
                <img
                  src={coverPhoto}
                  alt={`Penutup ${coupleTitle}`}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: coverObjectPos }}
                  referrerPolicy="no-referrer"
                />
              </div>
            </DioramaObjectReveal>
          </div>
        )}

        <DioramaObjectReveal
          enabled={enableObjects}
          variant="rise"
          delay={0.14}
          scrollContainerRef={scrollContainerRef}
        >
          <p className="text-[10px] uppercase tracking-[0.24em] font-semibold text-[var(--inv-accent)]">
            Tarimo Kasiah
          </p>
        </DioramaObjectReveal>

        <DioramaObjectReveal
          enabled={enableObjects}
          variant="rise"
          delay={0.22}
          scrollContainerRef={scrollContainerRef}
        >
          <p
            className="mt-1 text-3xl text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </p>
          <p className="mt-1.5 mx-auto max-w-xs text-xs leading-relaxed text-[var(--inv-ink-muted)]">
            Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
          </p>
        </DioramaObjectReveal>

        {children && <div className="relative z-10 mt-5">{children}</div>}
      </SectionStaggerContainer>

      {/* Flow-Anchored Museum-Grade Rumah Gadang & Roses Finale */}
      <div className="relative -mt-4 w-full overflow-hidden">
        <motion.div
          aria-hidden="true"
          initial={isCalm ? false : { y: 20, opacity: 0.78 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.12, root: scrollContainerRef }}
          transition={{ duration: 0.95, ease: DIORAMA_EASE }}
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
          }}
          className="pointer-events-none aspect-[430/410] w-full"
        >
          <img
            src={ASSET_IMAGES.dioramaMinangMasterpiece}
            alt=""
            className="h-full w-full object-cover object-bottom"
          />
        </motion.div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-14"
          style={{
            background:
              'linear-gradient(180deg, rgba(245,234,218,0) 0%, color-mix(in srgb, var(--inv-canvas) 75%, transparent) 62%, var(--inv-canvas) 100%)',
          }}
        />
      </div>
    </div>
  );
};

