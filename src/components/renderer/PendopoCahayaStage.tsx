import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { PhotoCropMode, ThemeId } from '../../types/invitation';
import { getPendopoIntroTimeline } from '../../utils/cinematicIntroChoreography';
import {
  PENDOPO_CANDLELIGHT_EASE,
  getPendopoCandlelightLayers,
} from '../../utils/cinematicStagedReveal';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { getPhotoCropObjectClass } from './ThemeOrnaments';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';
import { ThemeObjectReveal } from './ThemeScrollReveal';
import { CINEMATIC_EASE, PendopoGununganEmblem } from './CinematicStage';

/**
 * Ornate Javanese Brass Pendopo Lantern SVG with glowing warm amber filament core.
 */
const PendopoBrassLanternSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-20' }) => (
  <svg viewBox="0 0 48 96" fill="none" aria-hidden="true" className={className}>
    <defs>
      <radialGradient id="pendopoLanternGlow" cx="50%" cy="55%" r="50%">
        <stop offset="0%" stopColor="#FFF1C2" stopOpacity="0.95" />
        <stop offset="48%" stopColor="#E5B96B" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#C89342" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Hanging chain */}
    <line x1="24" y1="0" x2="24" y2="28" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
    <circle cx="24" cy="28" r="2.2" stroke="currentColor" strokeWidth="1" />
    {/* Stepped Joglo lantern cap */}
    <path
      d="M24 30 L34 38 L14 38 Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinejoin="round"
    />
    {/* Warm Blencong glow halo */}
    <circle cx="24" cy="54" r="18" fill="url(#pendopoLanternGlow)" />
    {/* Faceted glass lantern cage */}
    <path
      d="M15 38 L33 38 L36 55 L31 70 L17 70 L12 55 Z"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.15"
    />
    <line x1="24" y1="38" x2="24" y2="70" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.65" />
    <ellipse cx="24" cy="53" rx="3.2" ry="5.5" fill="#FFF3C8" fillOpacity="0.9" />
    {/* Bottom finial tassel */}
    <path d="M19 70 L24 78 L29 70" stroke="currentColor" strokeWidth="1.1" />
    <line x1="24" y1="78" x2="24" y2="90" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
    <circle cx="24" cy="91.5" r="1.8" fill="currentColor" />
  </svg>
);

/**
 * Layered Javanese Joglo Pendopo architectural roof & colonnade silhouette in antique champagne gold.
 */
const PendopoJogloPavilionSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-56' }) => (
  <svg
    viewBox="0 0 390 220"
    fill="none"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="jogloRoofGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
      </linearGradient>
    </defs>
    {/* Upper Tajug / Joglo crown spire (Mustaka) */}
    <path
      d="M195 14 L203 28 L187 28 Z"
      fill="currentColor"
      fillOpacity="0.45"
      stroke="currentColor"
      strokeWidth="1"
    />
    {/* Upper tiered roof */}
    <path
      d="M195 28 C215 58 242 74 282 88 L108 88 C148 74 175 58 195 28 Z"
      fill="url(#jogloRoofGrad)"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    {/* Wide sweeping Pendopo eaves */}
    <path
      d="M108 88 C74 102 40 112 10 118 L380 118 C350 112 316 102 282 88 Z"
      fill="url(#jogloRoofGrad)"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Decorative golden fretwork fascia along roof beam */}
    <line x1="26" y1="124" x2="364" y2="124" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
    <line
      x1="44"
      y1="130"
      x2="346"
      y2="130"
      stroke="currentColor"
      strokeWidth="0.8"
      strokeDasharray="4 4"
      strokeOpacity="0.55"
    />
    {/* Four iconic Soko Guru carved pillars */}
    {[66, 128, 262, 324].map((x) => (
      <g key={x}>
        <rect
          x={x - 5}
          y="124"
          width="10"
          height="92"
          fill="currentColor"
          fillOpacity="0.09"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <rect
          x={x - 9}
          y="206"
          width="18"
          height="10"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
      </g>
    ))}
    {/* Central ceremonial Pendopo archway */}
    <path
      d="M128 158 Q195 126 262 158"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeOpacity="0.7"
    />
    <line x1="8" y1="216" x2="382" y2="216" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
  </svg>
);

/**
 * Intricate Javanese Gebyoq carved wooden door leaf inlay.
 */
const GateDoorCarving: React.FC<{ side: 'left' | 'right' }> = ({ side }) => {
  const isLeft = side === 'left';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-4 ${
        isLeft ? 'left-3 right-1.5' : 'left-1.5 right-3'
      } flex flex-col justify-between overflow-hidden rounded-sm border border-[var(--inv-accent)]/40 p-2.5`}
    >
      {/* Top Kawung & Gebyoq fretwork */}
      <svg
        viewBox="0 0 120 56"
        fill="none"
        className={`h-11 w-full text-[var(--inv-accent)]/65 ${isLeft ? '' : '-scale-x-100'}`}
        preserveAspectRatio="none"
      >
        <path
          d="M2 54 L2 10 Q2 2 10 2 L116 2 M12 44 L12 16 Q12 12 16 12 L96 12"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path
          d="M28 26 L38 16 L48 26 L38 36 Z M62 26 L72 16 L82 26 L72 36 Z"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.75"
        />
        <circle cx="38" cy="26" r="2.2" fill="currentColor" fillOpacity="0.7" />
        <circle cx="72" cy="26" r="2.2" fill="currentColor" fillOpacity="0.7" />
      </svg>

      {/* Center vertical carved Gebyoq door handle & medallion */}
      <div
        className={`flex flex-1 items-center ${isLeft ? 'justify-end pr-2' : 'justify-start pl-2'}`}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="h-24 w-[1px] bg-gradient-to-b from-transparent via-[var(--inv-accent)]/60 to-transparent" />
          <div className="h-5 w-5 rotate-45 border border-[var(--inv-accent)]/75 bg-[var(--inv-accent)]/15" />
          <div className="h-24 w-[1px] bg-gradient-to-b from-transparent via-[var(--inv-accent)]/60 to-transparent" />
        </div>
      </div>

      {/* Bottom Kawung & Gebyoq fretwork */}
      <svg
        viewBox="0 0 120 56"
        fill="none"
        className={`h-11 w-full -scale-y-100 text-[var(--inv-accent)]/65 ${
          isLeft ? '' : '-scale-x-100'
        }`}
        preserveAspectRatio="none"
      >
        <path
          d="M2 54 L2 10 Q2 2 10 2 L116 2 M12 44 L12 16 Q12 12 16 12 L96 12"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path
          d="M28 26 L38 16 L48 26 L38 36 Z M62 26 L72 16 L82 26 L72 36 Z"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.75"
        />
      </svg>
    </div>
  );
};

const RITUAL_EMBERS = [
  { id: 1, left: '16%', delay: 0.35, driftX: 18, size: 3.2 },
  { id: 2, left: '28%', delay: 0.55, driftX: -14, size: 2.4 },
  { id: 3, left: '41%', delay: 0.25, driftX: 12, size: 3.6 },
  { id: 4, left: '52%', delay: 0.45, driftX: -20, size: 2.8 },
  { id: 5, left: '63%', delay: 0.65, driftX: 16, size: 3.1 },
  { id: 6, left: '74%', delay: 0.4, driftX: -12, size: 2.5 },
  { id: 7, left: '84%', delay: 0.72, driftX: 10, size: 2.9 },
  { id: 8, left: '35%', delay: 0.85, driftX: 22, size: 2.2 },
  { id: 9, left: '58%', delay: 0.92, driftX: -16, size: 3.3 },
  { id: 10, left: '46%', delay: 1.05, driftX: 14, size: 2.6 },
] as const;

export interface RoyalGateCoverProps {
  greeting: string;
  coupleTitle: string;
  monogram: string;
  eventDateLabel: string;
  venueShort: string;
  guestName: string;
  ctaText: string;
  coverPhoto?: string;
  hidePhoto?: boolean;
  cropMode?: PhotoCropMode;
  ecoMode: boolean;
  onStartAudio?: () => void;
  onCompleteOpen?: () => void;
  onOpen?: () => void;
}

/**
 * Upgraded Pendopo Cahaya 3.25s Multi-Beat Royal Ritual Intro:
 * - Idle Cover: Carved 3D Gebyoq doors, glowing golden seam, Gunungan crest, miniature arch photo & CTA.
 * - On Tap: Synchronous audio start -> Volumetric Pendopo God-Rays flare -> 3D Gebyoq doors swing wide open ->
 *   Layered Joglo Pendopo pavilion rises in 2.5D behind a pulsing Blencong halo -> Twin Wayang Gunungan
 *   silhouettes part left/right -> Hanging brass lanterns descend & sway -> Golden embers drift upward ->
 *   Couple spotlight title & Ken Burns portrait appear -> Auto-transitions to PendopoRevealedHero!
 */
export const RoyalGateCover: React.FC<RoyalGateCoverProps> = ({
  greeting,
  coupleTitle,
  monogram,
  eventDateLabel,
  venueShort,
  guestName,
  ctaText,
  coverPhoto,
  hidePhoto = false,
  cropMode,
  ecoMode,
  onStartAudio,
  onCompleteOpen,
  onOpen,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = Boolean(prefersReducedMotion || ecoMode);
  const timeline = getPendopoIntroTimeline(isCalm);
  const [phase, setPhase] = useState<'cover' | 'ritual'>('cover');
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
    if (onCompleteOpen) {
      onCompleteOpen();
    } else {
      onOpen?.();
    }
  };

  const handleOpenClick = () => {
    // Synchronous audio start inside user gesture for iOS Safari / Android Chrome
    onStartAudio?.();

    if (timeline.skipChoreography || !onCompleteOpen) {
      finishOpening();
      return;
    }

    setPhase('ritual');
    timerRef.current = window.setTimeout(() => {
      finishOpening();
    }, timeline.totalMs);
  };

  const isRitual = phase === 'ritual';

  return (
    <motion.section
      key="royal-gate-cover"
      data-testid="royal-gate-cover"
      data-cinematic-profile="royal-gate"
      data-cinematic-phase={phase}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: isCalm ? 0.2 : 0.55, ease: CINEMATIC_EASE } }}
      style={{ perspective: '1200px' }}
      className="relative z-20 flex min-h-[calc(100svh-140px)] sm:min-h-[calc(100svh-56px)] w-full flex-col items-center justify-center overflow-hidden bg-[var(--inv-canvas)] px-4 py-6 text-center [perspective:1200px] sm:px-5"
    >
      {/* LAYER 0: Inner Sanctum Twilight Backdrop & Pulsing Blencong Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 34%, color-mix(in oklch, var(--inv-accent) 20%, var(--inv-canvas)) 0%, var(--inv-canvas) 68%)',
        }}
      />

      {/* Volumetric Pendopo God-Rays fanning from center top when doors open */}
      <motion.div
        aria-hidden="true"
        data-testid="royal-gate-shimmer"
        initial={{ opacity: 0.16, scale: 0.78 }}
        animate={
          isRitual
            ? { opacity: [0.22, 0.88, 0.55], scale: [0.85, 1.28, 1.12] }
            : { opacity: 0.16, scale: 0.78 }
        }
        transition={{ duration: 2.1, delay: isRitual ? timeline.godRaysDelaySec : 0, ease: CINEMATIC_EASE }}
        style={{
          background:
            'conic-gradient(from 165deg at 50% 10%, transparent 0deg, color-mix(in oklch, var(--inv-accent) 34%, transparent) 14deg, transparent 28deg, color-mix(in oklch, var(--inv-accent) 26%, transparent) 42deg, transparent 58deg)',
        }}
        className="pointer-events-none absolute inset-0 z-[1] will-change-transform"
      />

      {/* LAYER 1: Sculpted Joglo Pendopo Pavilion rising in 2.5D behind the parting doors */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] text-[var(--inv-accent)]"
        initial={{ y: '34%', scale: 0.9, opacity: 0.18 }}
        animate={
          isRitual
            ? { y: '0%', scale: 1.02, opacity: 0.92 }
            : { y: '34%', scale: 0.9, opacity: 0.18 }
        }
        transition={{
          duration: 1.45,
          delay: isRitual ? timeline.jogloRiseDelaySec : 0,
          ease: CINEMATIC_EASE,
        }}
      >
        <div
          className={`pointer-events-none absolute bottom-16 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full blur-2xl ${
            !isCalm && isRitual ? 'pendopo-blencong-pulse' : ''
          }`}
          style={{
            background:
              'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 44%, transparent) 0%, transparent 72%)',
          }}
        />
        <PendopoJogloPavilionSvg className="relative h-60 w-full" />
      </motion.div>

      {/* LAYER 2: Twin Ceremonial Wayang Gunungan Silhouettes parting left & right like a live kelir */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-1/2 z-[6] -ml-28 text-[var(--inv-accent)]/70"
        initial={{ x: 24, rotate: 0, scale: 0.78, opacity: 0 }}
        animate={
          isRitual
            ? { x: -96, rotate: -11, scale: 1.06, opacity: 0.78 }
            : { x: 24, rotate: 0, scale: 0.78, opacity: 0 }
        }
        transition={{
          duration: 1.4,
          delay: isRitual ? timeline.gununganPartDelaySec : 0,
          ease: CINEMATIC_EASE,
        }}
      >
        <PendopoGununganEmblem className="h-36 w-28" />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-1/2 z-[6] ml-0 text-[var(--inv-accent)]/70"
        initial={{ x: -24, rotate: 0, scale: 0.78, opacity: 0 }}
        animate={
          isRitual
            ? { x: 96, rotate: 11, scale: 1.06, opacity: 0.78 }
            : { x: -24, rotate: 0, scale: 0.78, opacity: 0 }
        }
        transition={{
          duration: 1.4,
          delay: isRitual ? timeline.gununganPartDelaySec : 0,
          ease: CINEMATIC_EASE,
        }}
      >
        <PendopoGununganEmblem className="h-36 w-28" />
      </motion.div>

      {/* LAYER 3: Hanging Javanese Brass Lanterns descending from upper Pendopo eaves */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-5 z-[9] text-[var(--inv-accent)]"
        initial={{ y: -96, opacity: 0 }}
        animate={isRitual ? { y: 0, opacity: 0.95 } : { y: -96, opacity: 0 }}
        transition={{
          duration: 1.15,
          delay: isRitual ? timeline.lanternsDelaySec : 0,
          ease: CINEMATIC_EASE,
        }}
      >
        <PendopoBrassLanternSvg
          className={`h-24 w-12 ${isRitual && !isCalm ? 'pendopo-lantern-sway-left' : ''}`}
        />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-5 z-[9] text-[var(--inv-accent)]"
        initial={{ y: -96, opacity: 0 }}
        animate={isRitual ? { y: 0, opacity: 0.95 } : { y: -96, opacity: 0 }}
        transition={{
          duration: 1.15,
          delay: isRitual ? timeline.lanternsDelaySec + 0.08 : 0,
          ease: CINEMATIC_EASE,
        }}
      >
        <PendopoBrassLanternSvg
          className={`h-24 w-12 ${isRitual && !isCalm ? 'pendopo-lantern-sway-right' : ''}`}
        />
      </motion.div>

      {/* LAYER 4: Rising Golden Blencong Embers during Ritual Phase */}
      {isRitual && !isCalm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[10] overflow-hidden">
          {RITUAL_EMBERS.slice(0, timeline.emberCount).map((ember) => (
            <motion.span
              key={ember.id}
              initial={{ y: 240, x: 0, opacity: 0, scale: 0.5 }}
              animate={{
                y: [220, 40, -160],
                x: [0, ember.driftX, -ember.driftX * 0.5],
                opacity: [0, 0.95, 0],
                scale: [0.6, 1.25, 0.7],
              }}
              transition={{ duration: 2.2, delay: ember.delay, ease: 'easeOut' }}
              style={{
                left: ember.left,
                top: '54%',
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                boxShadow: '0 0 10px 2px color-mix(in oklch, var(--inv-accent) 68%, transparent)',
              }}
              className="absolute rounded-full bg-[var(--inv-accent)] will-change-transform"
            />
          ))}
        </div>
      )}

      {/* LAYER 5: Left & Right 3D Carved Gebyoq Pendopo Doors (Swing Wide Open on Ritual!) */}
      <motion.div
        aria-hidden="true"
        data-testid="royal-gate-door-left"
        style={{
          transformOrigin: 'left center',
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'hidden',
          background:
            'linear-gradient(110deg, var(--inv-canvas) 0%, color-mix(in oklch, var(--inv-surface) 90%, var(--inv-canvas)) 74%, color-mix(in oklch, var(--inv-accent) 14%, var(--inv-canvas)) 100%)',
        }}
        initial={{ rotateY: 0, opacity: 1 }}
        animate={isRitual ? { rotateY: -84, opacity: 0.1 } : { rotateY: 0, opacity: 1 }}
        transition={{
          rotateY: { duration: timeline.doorDurationSec || 0.3, ease: CINEMATIC_EASE },
          opacity: {
            duration: 0.55,
            delay: isRitual ? Math.max(0, timeline.doorDurationSec - 0.35) : 0,
            ease: 'easeOut',
          },
        }}
        className="pointer-events-none absolute inset-y-0 left-0 z-[15] w-1/2 border-r border-[var(--inv-accent)]/65 shadow-[12px_0_32px_-12px_rgba(0,0,0,0.72)] will-change-transform"
      >
        <GateDoorCarving side="left" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        data-testid="royal-gate-door-right"
        style={{
          transformOrigin: 'right center',
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'hidden',
          background:
            'linear-gradient(250deg, var(--inv-canvas) 0%, color-mix(in oklch, var(--inv-surface) 90%, var(--inv-canvas)) 74%, color-mix(in oklch, var(--inv-accent) 14%, var(--inv-canvas)) 100%)',
        }}
        initial={{ rotateY: 0, opacity: 1 }}
        animate={isRitual ? { rotateY: 84, opacity: 0.1 } : { rotateY: 0, opacity: 1 }}
        transition={{
          rotateY: { duration: timeline.doorDurationSec || 0.3, ease: CINEMATIC_EASE },
          opacity: {
            duration: 0.55,
            delay: isRitual ? Math.max(0, timeline.doorDurationSec - 0.35) : 0,
            ease: 'easeOut',
          },
        }}
        className="pointer-events-none absolute inset-y-0 right-0 z-[15] w-1/2 border-l border-[var(--inv-accent)]/65 shadow-[-12px_0_32px_-12px_rgba(0,0,0,0.72)] will-change-transform"
      >
        <GateDoorCarving side="right" />
      </motion.div>

      {/* Center Vertical Golden Seam Glow (Idle Cover) */}
      {!isRitual && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-[16] w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[var(--inv-accent)]/80 to-transparent shadow-[0_0_16px_2px_color-mix(in_oklch,var(--inv-accent)_50%,transparent)]"
        />
      )}

      {/* Skip Intro Button centered cleanly between both hanging brass lanterns */}
      {isRitual && (
        <motion.button
          type="button"
          onClick={finishOpening}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.25 }}
          className="absolute top-3.5 left-1/2 z-40 min-h-[36px] -translate-x-1/2 rounded-md border border-[var(--inv-accent)]/45 bg-[color-mix(in_oklch,var(--inv-canvas)_86%,transparent)] px-3.5 py-1.5 text-[10.5px] font-medium tracking-[0.18em] text-[var(--inv-ink)] uppercase backdrop-blur-sm transition-colors hover:border-[var(--inv-accent)] cursor-pointer"
        >
          Lewati Intro
        </motion.button>
      )}

      {/* CENTER STAGE: Idle Royal Door Card OR Illuminated Pendopo Spotlight Reveal */}
      {!isRitual ? (
        <motion.div
          key="pendopo-idle-card"
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.68, ease: CINEMATIC_EASE }}
          className="relative z-20 flex w-full max-w-[332px] flex-col items-center rounded-2xl border border-[var(--inv-accent)]/35 bg-[color-mix(in_oklch,var(--inv-surface)_88%,transparent)] px-5 py-6 shadow-[0_24px_56px_-22px_rgba(0,0,0,0.78)] backdrop-blur-md"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--inv-accent)]/80 to-transparent"
          />

          <div className="relative flex flex-col items-center text-[var(--inv-accent)]">
            <PendopoGununganEmblem className="h-14 w-11" />
            <span
              className="mt-1 text-[10px] font-semibold tracking-[0.26em] text-[var(--inv-accent)]/90"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {monogram}
            </span>
          </div>

          {!hidePhoto && coverPhoto && (
            <div className="mt-3 h-24 w-24 overflow-hidden rounded-t-full rounded-b-xl border border-[var(--inv-accent)]/55 bg-[var(--inv-canvas)] shadow-inner">
              <img
                src={coverPhoto}
                alt={`Foto sampul ${coupleTitle}`}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${getPhotoCropObjectClass(cropMode)}`}
              />
            </div>
          )}

          <p className="mt-3.5 text-[10px] tracking-[0.24em] text-[var(--inv-ink-muted)] uppercase">
            {greeting || 'The Wedding of'}
          </p>

          <h1
            className="mt-1.5 text-4xl leading-tight text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </h1>

          <p className="mt-1.5 text-xs text-[var(--inv-ink-muted)]">
            {eventDateLabel} · {venueShort}
          </p>

          <div className="mt-4 w-full border-t border-[var(--inv-border)] pt-3.5">
            <p className="text-[11px] text-[var(--inv-ink-muted)]">
              Kepada Yth. Bapak/Ibu/Saudara/i
            </p>
            <p className="mt-0.5 truncate text-base font-semibold text-[var(--inv-ink)]">
              {guestName}
            </p>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenClick}
              className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--inv-accent)] px-6 py-3 text-sm font-semibold text-[var(--inv-accent-contrast)] shadow-[0_12px_28px_-10px_color-mix(in_oklch,var(--inv-accent)_65%,transparent)] transition-opacity hover:opacity-95 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{ctaText || 'Buka Undangan'}</span>
            </motion.button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="pendopo-ritual-spotlight"
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: -18, scale: 1 }}
          transition={{
            duration: 1.05,
            delay: timeline.titleSpotlightDelaySec,
            ease: CINEMATIC_EASE,
          }}
          className="relative z-20 flex w-full max-w-[300px] flex-col items-center px-4 text-center"
        >
          {!hidePhoto && coverPhoto && (
            <motion.div
              initial={{ scale: 1.12, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.4, delay: timeline.titleSpotlightDelaySec - 0.15, ease: CINEMATIC_EASE }}
              className="mb-4 h-36 w-28 overflow-hidden rounded-t-[999px] rounded-b-xl border-2 border-[var(--inv-accent)]/75 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.85)]"
            >
              <img
                src={coverPhoto}
                alt={`Foto sampul ${coupleTitle}`}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${getPhotoCropObjectClass(cropMode)}`}
              />
            </motion.div>
          )}
          <p className="text-[9.5px] font-semibold tracking-[0.28em] text-[var(--inv-accent)] uppercase">
            PENDOPO CAHAYA
          </p>
          <p className="mt-1 text-[10px] tracking-[0.22em] text-[var(--inv-ink-muted)] uppercase">
            {greeting || 'The Wedding of'}
          </p>
          <p
            className="mt-1.5 text-4xl leading-tight text-[var(--inv-ink)] drop-shadow-[0_6px_22px_rgba(0,0,0,0.75)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </p>
          <p className="mt-2 text-xs tracking-[0.16em] text-[var(--inv-ink-muted)] uppercase">
            {eventDateLabel}
          </p>
        </motion.div>
      )}
    </motion.section>
  );
};

export interface PendopoRevealedHeroProps {
  themeId: ThemeId;
  greeting: string;
  coupleTitle: string;
  monogram: string;
  eventDateFormatted: string;
  venueShort: string;
  coverPhoto: string;
  hidePhoto: boolean;
  cropMode?: PhotoCropMode;
  countdown: { days: number; hours: number; minutes: number; seconds: number };
  ecoMode: boolean;
  isEditorMode: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Bespoke full-bleed theatrical hero section for Pendopo Cahaya (matching Ranah Minang's stage presence
 * with an unmistakably Javanese Royal Pendopo light-sanctum identity).
 */
export const PendopoRevealedHero: React.FC<PendopoRevealedHeroProps> = ({
  themeId,
  greeting,
  coupleTitle,
  monogram,
  eventDateFormatted,
  venueShort,
  coverPhoto,
  hidePhoto,
  cropMode,
  countdown,
  ecoMode,
  isEditorMode,
  stagger = true,
  scrollContainerRef,
}) => {
  const prefersReduced = useReducedMotion();
  const isCalm = ecoMode || isEditorMode || Boolean(prefersReduced);
  const enableObjects = !isEditorMode && !ecoMode;
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', isCalm ? '0%' : '14%']);

  return (
    <div
      ref={heroRef}
      data-testid="pendopo-revealed-hero"
      className="relative overflow-hidden border-b border-[var(--inv-accent)]/28 bg-[var(--inv-canvas)] px-5 pt-7 pb-9 text-center"
    >
      {/* Top Radial Blencong Halo & Subtle Joglo Eaves */}
      <motion.div
        aria-hidden="true"
        style={{ y: bgY }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className={`absolute -top-10 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl ${
            !isCalm ? 'pendopo-candlelight-primary' : 'opacity-45'
          }`}
          style={{
            background:
              'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 40%, transparent) 0%, transparent 72%)',
          }}
        />
        <div
          className={`absolute inset-x-0 bottom-0 text-[var(--inv-accent)] ${
            !isCalm ? 'pendopo-candlelight-secondary' : 'opacity-30'
          }`}
        >
          <PendopoJogloPavilionSvg className="h-44 w-full" />
        </div>
      </motion.div>

      {/* Left & Right Swaying Brass Pendopo Lanterns */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-3 z-[2] text-[var(--inv-accent)]/85"
      >
        <PendopoBrassLanternSvg
          className={`h-20 w-9 ${!isCalm ? 'pendopo-lantern-sway-left' : ''}`}
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-3 z-[2] text-[var(--inv-accent)]/85"
      >
        <PendopoBrassLanternSvg
          className={`h-20 w-9 ${!isCalm ? 'pendopo-lantern-sway-right' : ''}`}
        />
      </div>

      {/* Main Centered Royal Pendopo Composition */}
      <div className="relative z-10 mx-auto max-w-[330px]">
        <motion.div
          initial={isCalm ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.86, ease: [...PENDOPO_CANDLELIGHT_EASE] }}
        >
          <div className="flex flex-col items-center text-[var(--inv-accent)]">
            <PendopoGununganEmblem className="h-12 w-9" />
            <span className="mt-1.5 text-[10px] font-semibold tracking-[0.24em] uppercase">
              {ecoMode ? 'MODE HEMAT HP · PENDOPO 2.5D' : 'PENDOPO CAHAYA · ROYAL 2.5D'}
            </span>
          </div>

          <p className="mt-3 text-[11px] tracking-[0.2em] text-[var(--inv-ink-muted)] uppercase">
            {greeting || 'The Wedding of'}
          </p>
          <h1
            className="mt-1.5 text-[40px] leading-[1.06] text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </h1>
          <p className="mt-2 text-xs text-[var(--inv-ink-muted)]">{eventDateFormatted}</p>
        </motion.div>

        {/* Sculpted Gunungan-Arch Ken Burns Portrait */}
        <motion.div
          initial={isCalm ? false : { opacity: 0, y: 20, scale: 0.955 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.96, delay: 0.12, ease: [...PENDOPO_CANDLELIGHT_EASE] }}
          className="my-5"
        >
          <div className="relative mx-auto w-[228px] overflow-hidden rounded-t-[114px] rounded-b-2xl border border-[var(--inv-accent)]/60 bg-[var(--inv-surface)] p-1.5 shadow-[0_24px_48px_-22px_rgba(0,0,0,0.85)]">
            <div className="aspect-[3/4] w-full overflow-hidden rounded-t-[108px] rounded-b-xl bg-[var(--inv-canvas)]">
              {!hidePhoto && coverPhoto ? (
                <motion.img
                  src={coverPhoto}
                  alt={`Foto sampul pernikahan ${coupleTitle}`}
                  referrerPolicy="no-referrer"
                  initial={isCalm ? false : { scale: 1.09 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 3.4, ease: CINEMATIC_EASE }}
                  className={`h-full w-full object-cover ${getPhotoCropObjectClass(cropMode)}`}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--inv-accent)]">
                  <PendopoGununganEmblem className="h-16 w-12" />
                  <span
                    className="text-xl tracking-[0.2em]"
                    style={{ fontFamily: 'var(--inv-font-display)' }}
                  >
                    {monogram}
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        <ThemeObjectReveal
          themeId={themeId}
          role="cta"
          index={0}
          enabled={enableObjects}
          scrollContainerRef={scrollContainerRef}
        >
          <p className="text-xs font-medium text-[var(--inv-ink)]">{venueShort}</p>
        </ThemeObjectReveal>

        {/* Gilded Pendopo Countdown Strip */}
        <SectionStaggerContainer
          stagger={stagger}
          themeId={themeId}
          blockId="cover"
          defaultPreset="ceremonial"
          disabled={!enableObjects}
          scrollContainerRef={scrollContainerRef}
          className="mt-4 grid grid-cols-4 gap-2 border-t border-[var(--inv-accent)]/25 pt-4 tabular-nums"
          aria-label="Hitung mundur hari pernikahan"
        >
          {[
            { label: 'Hari', value: countdown.days },
            { label: 'Jam', value: countdown.hours },
            { label: 'Menit', value: countdown.minutes },
            { label: 'Detik', value: countdown.seconds },
          ].map((item, idx) => (
            <StaggerItem key={item.label} index={idx} total={4}>
              <ThemeObjectReveal
                themeId={themeId}
                role="stat"
                index={idx}
                enabled={enableObjects}
                scrollContainerRef={scrollContainerRef}
                className="rounded-xl border border-[var(--inv-accent)]/35 bg-[color-mix(in_oklch,var(--inv-surface)_86%,transparent)] px-1.5 py-2.5 text-center shadow-sm backdrop-blur-sm"
              >
                <div
                  className="text-xl font-semibold leading-none text-[var(--inv-accent)]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {String(item.value).padStart(2, '0')}
                </div>
                <div className="mt-1 text-[10px] text-[var(--inv-ink-muted)]">{item.label}</div>
              </ThemeObjectReveal>
            </StaggerItem>
          ))}
        </SectionStaggerContainer>
      </div>
    </div>
  );
};

export interface PendopoCandlelightBackdropProps {
  disabled?: boolean;
}

/**
 * Subtle organic 'candlelight' ambient pulse backdrop for Pendopo Cahaya's background elements.
 * Renders 3 warm Blencong oil-lamp luminance pools on non-overlapping prime-ratio organic cadences,
 * automatically collapsing in Eco Mode, Studio Editor, or `prefers-reduced-motion: reduce`.
 */
export const PendopoCandlelightBackdrop: React.FC<PendopoCandlelightBackdropProps> = ({
  disabled = false,
}) => {
  const prefersReduced = useReducedMotion();
  const isCalm = disabled || Boolean(prefersReduced);
  const layers = getPendopoCandlelightLayers(isCalm);

  if (isCalm || layers.length === 0) {
    return (
      <div
        aria-hidden="true"
        data-testid="pendopo-candlelight-backdrop"
        data-candlelight-active="false"
        className="pointer-events-none absolute inset-0 z-[1]"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="pendopo-candlelight-backdrop"
      data-candlelight-active="true"
      className="pendopo-candlelight-backdrop pointer-events-none absolute inset-0 z-[1] overflow-hidden"
    >
      {/* Layer 1: Upper Sanctuary Blencong Crown Glow */}
      <div
        data-candlelight-layer={layers[0].id}
        className="pendopo-candlelight-primary absolute top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 34%, #F2B866) 0%, color-mix(in oklch, var(--inv-accent) 12%, transparent) 46%, transparent 74%)',
        }}
      />

      {/* Layer 2: Mid-stage Pendopo Eaves Warmth */}
      <div
        data-candlelight-layer={layers[1].id}
        className="pendopo-candlelight-secondary absolute top-[42%] -left-16 h-72 w-72 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 28%, #E6A954) 0%, transparent 72%)',
        }}
      />

      {/* Layer 3: Lower Hearth Champagne-Amber Glow */}
      <div
        data-candlelight-layer={layers[2].id}
        className="pendopo-candlelight-tertiary absolute bottom-[16%] -right-14 h-80 w-80 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 30%, #D99B4A) 0%, transparent 74%)',
        }}
      />
    </div>
  );
};
