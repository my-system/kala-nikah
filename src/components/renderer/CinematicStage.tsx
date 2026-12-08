import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import type { BlockType, PhotoCropMode, ThemeId } from '../../types/invitation';
import {
  FLAGSHIP_PHYSICS_PROFILES,
  LAYAR_KISAH_SHUTTER_EASE,
  PENDOPO_CANDLELIGHT_EASE,
  buildFlickerBoostCssVars,
  computeFilmGrainFlicker,
  computeScrollYVelocity,
  decayScrollVelocity,
  getStagedRevealTierSpec,
  type FlagshipRevealProfile,
} from '../../utils/cinematicStagedReveal';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { SectionStaggerContainer } from './SectionStaggerContainer';
import { getPhotoCropObjectClass } from './ThemeOrnaments';

export const CINEMATIC_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Refined Javanese Gunungan silhouette emblem in champagne gold hairlines
 * Used atop the RoyalGateCover seam and Pendopo Cahaya crest accents.
 */
export const PendopoGununganEmblem: React.FC<{ className?: string }> = ({
  className = 'h-16 w-12',
}) => (
  <svg
    viewBox="0 0 80 108"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    {/* Outer sculpted Gunungan silhouette */}
    <path
      d="M40 4 C45 19 60 33 67 52 C72 65 70 80 62 90 L70 98 L10 98 L18 90 C10 80 8 65 13 52 C20 33 35 19 40 4 Z"
      stroke="currentColor"
      strokeWidth="1.35"
      fill="currentColor"
      fillOpacity="0.06"
    />
    {/* Inner layered contour */}
    <path
      d="M40 13 C44 25 56 38 61 54 C65 65 63 77 56 85 L24 85 C17 77 15 65 19 54 C24 38 36 25 40 13 Z"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.65"
    />
    {/* Central Pendopo Pillar & Lotus Crown */}
    <path
      d="M40 24 L40 85 M28 58 Q40 46 52 58 M24 72 Q40 60 56 72 M32 42 Q40 34 48 42"
      stroke="currentColor"
      strokeWidth="0.95"
      strokeOpacity="0.72"
      strokeLinecap="round"
    />
    <circle cx="40" cy="24" r="2.2" fill="currentColor" fillOpacity="0.85" />
    <path
      d="M22 92 L58 92"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeOpacity="0.8"
      strokeLinecap="round"
    />
  </svg>
);


/**
 * Deterministic lightweight Ambient Gold Dust atmosphere (12 motes, strictly <= 14).
 * Pure GPU-only CSS keyframes (`transform` and `opacity` only). Auto-disabled on
 * `prefers-reduced-motion: reduce` and Eco Mode.
 */
const AMBIENT_GOLD_PARTICLES = [
  { id: 1, left: '8%', top: '12%', size: 2.4, duration: 9.5, delay: 0.2 },
  { id: 2, left: '21%', top: '28%', size: 1.8, duration: 11.2, delay: 1.4 },
  { id: 3, left: '34%', top: '16%', size: 3.0, duration: 10.4, delay: 2.8 },
  { id: 4, left: '49%', top: '8%', size: 2.0, duration: 12.0, delay: 0.6 },
  { id: 5, left: '64%', top: '22%', size: 2.8, duration: 9.8, delay: 3.3 },
  { id: 6, left: '79%', top: '14%', size: 1.9, duration: 11.6, delay: 1.9 },
  { id: 7, left: '91%', top: '34%', size: 2.6, duration: 10.2, delay: 4.1 },
  { id: 8, left: '15%', top: '62%', size: 2.2, duration: 12.4, delay: 2.1 },
  { id: 9, left: '39%', top: '74%', size: 2.9, duration: 9.4, delay: 0.9 },
  { id: 10, left: '58%', top: '54%', size: 1.7, duration: 11.0, delay: 3.7 },
  { id: 11, left: '74%', top: '68%', size: 2.5, duration: 10.8, delay: 1.5 },
  { id: 12, left: '87%', top: '82%', size: 2.1, duration: 12.2, delay: 2.6 },
] as const;

export const AmbientGoldDust: React.FC<{
  disabled?: boolean;
}> = ({ disabled = false }) => {
  const prefersReducedMotion = useReducedMotion();
  if (disabled || prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-gold-dust"
      className="cinematic-gold-dust pointer-events-none absolute inset-0 z-[2] overflow-hidden"
    >
      {AMBIENT_GOLD_PARTICLES.map((p) => (
        <span
          key={p.id}
          data-particle="gold-dust"
          className="cinematic-gold-dust-mote absolute rounded-full bg-[var(--inv-accent)]"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
};

/**
 * Ken Burns slow zoom (`scale 1.08 -> 1.0`) for the couple photo revealed behind the 3D gate.
 */
export const KenBurnsCoverFrame: React.FC<{
  enabled?: boolean;
  children: React.ReactNode;
}> = ({ enabled = true, children }) => {
  const prefersReducedMotion = useReducedMotion();
  if (!enabled || prefersReducedMotion) {
    return <div className="overflow-hidden">{children}</div>;
  }

  return (
    <div className="overflow-hidden">
      <motion.div
        data-testid="ken-burns-cover"
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 3.2, ease: CINEMATIC_EASE }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Editorial Mask Reveal: text slides upward smoothly from behind an `overflow-hidden` clip
 * with cinematic cubic-bezier `[0.22, 1, 0.36, 1]`.
 * Uses `useInView` on the untranslated outer clip container so it triggers reliably even on short mobile viewports.
 */
export const CinematicMaskReveal: React.FC<{
  enabled?: boolean;
  immediate?: boolean;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ enabled = true, immediate = false, delay = 0, className = '', children }) => {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.1 });

  if (!enabled || prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const shouldReveal = immediate || inView;

  return (
    <div ref={containerRef} className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={shouldReveal ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
        transition={{ duration: 0.78, delay, ease: CINEMATIC_EASE }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Subtle layered scroll-linked parallax wrapper using `useScroll` + `useTransform` (GPU `y` only).
 * Supports both window scrolling (`GuestPreviewPage`) and container scrolling (`StudioEditor` / `LandingPage`).
 */
const ParallaxScrollTrack: React.FC<{
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  depthPx: number;
  className?: string;
  children: React.ReactNode;
}> = ({ scrollContainerRef, depthPx, className = '', children }) => {
  const targetRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: targetRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [depthPx, -depthPx]);

  return (
    <div ref={targetRef} className={`relative ${className}`}>
      <motion.div style={{ y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
};

export const CinematicScrollSection: React.FC<{
  enabled?: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  depthPx?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ enabled = true, stagger = false, scrollContainerRef, depthPx = 12, className = '', children }) => {
  const prefersReducedMotion = useReducedMotion();
  const content = stagger ? (
    <SectionStaggerContainer
      stagger={stagger}
      disabled={!enabled}
      autoStaggerChildren
      scrollContainerRef={scrollContainerRef}
    >
      {children}
    </SectionStaggerContainer>
  ) : (
    children
  );

  if (!enabled || prefersReducedMotion) {
    return <div className={className}>{content}</div>;
  }

  return (
    <ParallaxScrollTrack
      scrollContainerRef={scrollContainerRef}
      depthPx={depthPx}
      className={className}
    >
      {content}
    </ParallaxScrollTrack>
  );
};

/**
 * Warm translucent dark glass card with champagne gold hairline border
 * and a subtle light-sheen sweep triggered when entering the viewport.
 */
export const GoldFoilCard: React.FC<{
  enabled?: boolean;
  stagger?: StaggerProp;
  className?: string;
  cornerOverlay?: React.ReactNode;
  children: React.ReactNode;
}> = ({ enabled = true, stagger = false, className = '', cornerOverlay, children }) => {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { once: true, amount: 0.2 });
  const animateSheen = enabled && !prefersReducedMotion;

  return (
    <div
      ref={cardRef}
      data-cinematic-card="gold-foil"
      className="inv-editorial-card relative overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)] shadow-[0_18px_42px_-24px_rgba(0,0,0,0.68)] backdrop-blur-md"
    >
      {/* Subtle top specular champagne hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 z-[2] h-[1px] bg-gradient-to-r from-transparent via-[var(--inv-accent)]/60 to-transparent"
      />

      {/* Optional outer corner ornaments anchored strictly to outer card perimeter */}
      {cornerOverlay}

      {/* Subtle viewport-triggered diagonal light sheen using Pendopo's ceremonial easing */}
      {animateSheen && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-125%', opacity: 0 }}
          animate={inView ? { x: '165%', opacity: [0, 0.52, 0] } : { x: '-125%', opacity: 0 }}
          transition={{ duration: 1.45, ease: [...PENDOPO_CANDLELIGHT_EASE] }}
          style={{
            background:
              'linear-gradient(108deg, transparent 22%, color-mix(in oklch, var(--inv-accent) 26%, transparent) 50%, transparent 78%)',
          }}
          className="cinematic-foil-sheen pointer-events-none absolute inset-0 z-[1] will-change-transform"
        />
      )}

      {/* Subtle candlelight inner warmth rim on Pendopo cards */}
      {animateSheen && (
        <div
          aria-hidden="true"
          className="pendopo-candlelight-secondary pointer-events-none absolute -top-12 left-1/2 z-[1] h-28 w-44 -translate-x-1/2 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 20%, transparent) 0%, transparent 72%)',
          }}
        />
      )}

      <div className={`relative z-[2] ${className}`}>
        {stagger ? (
          <SectionStaggerContainer
            stagger={stagger}
            defaultPreset="ceremonial"
            disabled={!enabled}
            autoStaggerChildren
          >
            {children}
          </SectionStaggerContainer>
        ) : (
          children
        )}
      </div>
    </div>
  );
};

export interface CinematicStagedRevealProps {
  profile: FlagshipRevealProfile;
  enabled?: boolean;
  /** Framer-Motion-inspired child stagger configuration for elements inside this section */
  stagger?: StaggerProp;
  themeId?: ThemeId;
  blockId?: BlockType;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  children: React.ReactNode;
}

/**
 * Flagship 'Cinematic Staged Reveal' section choreographer.
 * Coordinates a multi-tier entrance (atmospheric/gate frame cue -> primary content stage)
 * using strictly non-overlapping physics-based easing functions for Pendopo Cahaya
 * (`damped-pendulum-blencong`) and Layar Kisah (`mechanical-35mm-gate`), and cascades
 * child entries via CSS stagger classes when `stagger` is enabled.
 */
export const CinematicStagedReveal: React.FC<CinematicStagedRevealProps> = ({
  profile,
  enabled = true,
  stagger = true,
  themeId,
  blockId,
  scrollContainerRef,
  className = '',
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = !enabled || Boolean(prefersReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, {
    once: true,
    amount: 0.08,
    ...(scrollContainerRef ? { root: scrollContainerRef } : {}),
  });

  const physicsMeta = FLAGSHIP_PHYSICS_PROFILES[profile];
  const tier0 = getStagedRevealTierSpec(profile, 0, isCalm);
  const tier1 = getStagedRevealTierSpec(profile, 1, isCalm);
  const isPendopo = profile === 'pendopo-candlelight';
  const defaultStaggerPreset = isPendopo ? 'ceremonial' : 'cinema';

  if (isCalm) {
    return (
      <div
        data-staged-reveal={profile}
        data-reveal-physics="calm"
        className={`relative ${className}`}
      >
        <SectionStaggerContainer
          stagger={stagger}
          themeId={themeId}
          blockId={blockId}
          defaultPreset={defaultStaggerPreset}
          disabled
          scrollContainerRef={scrollContainerRef}
        >
          {children}
        </SectionStaggerContainer>
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      data-staged-reveal={profile}
      data-reveal-physics={physicsMeta.physicsLabel}
      style={isPendopo ? { perspective: '1050px' } : undefined}
      className={`relative ${className}`}
    >
      {/* TIER 0: Bespoke Atmospheric / Film-Gate Cue */}
      {isPendopo ? (
        <motion.div
          aria-hidden="true"
          data-reveal-tier={tier0.stageName}
          initial={tier0.initial}
          animate={inView ? tier0.target : tier0.initial}
          transition={{
            duration: tier0.durationSec,
            delay: tier0.delaySec,
            ease: [...PENDOPO_CANDLELIGHT_EASE],
          }}
          className="pointer-events-none absolute -inset-x-2 -top-2 bottom-2 z-0 overflow-hidden rounded-3xl"
        >
          <div
            className="pendopo-candlelight-secondary absolute -top-6 left-1/2 h-36 w-56 -translate-x-1/2 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, color-mix(in oklch, var(--inv-accent) 24%, transparent) 0%, transparent 74%)',
            }}
          />
          <div className="mx-auto mt-1 h-[1px] w-24 bg-gradient-to-r from-transparent via-[var(--inv-accent)]/55 to-transparent" />
        </motion.div>
      ) : (
        <motion.div
          aria-hidden="true"
          data-reveal-tier={tier0.stageName}
          initial={tier0.initial}
          animate={inView ? tier0.target : tier0.initial}
          transition={{
            duration: tier0.durationSec,
            delay: tier0.delaySec,
            ease: [...LAYAR_KISAH_SHUTTER_EASE],
          }}
          style={{ transformOrigin: 'left center' }}
          className="pointer-events-none mb-3 flex items-center gap-2"
        >
          <span className="h-1 w-1 bg-[var(--inv-accent)]/75" />
          <span className="h-[1px] flex-1 bg-gradient-to-r from-[var(--inv-accent)]/55 via-[var(--inv-border)] to-transparent" />
          <span className="h-1 w-1 bg-[var(--inv-accent)]/40" />
        </motion.div>
      )}

      {/* TIER 1: Primary Section Stage driven by each theme's non-overlapping physics ease */}
      <motion.div
        data-reveal-tier={tier1.stageName}
        initial={tier1.initial}
        animate={inView ? tier1.target : tier1.initial}
        transition={{
          duration: tier1.durationSec,
          delay: tier1.delaySec,
          ease: isPendopo ? [...PENDOPO_CANDLELIGHT_EASE] : [...LAYAR_KISAH_SHUTTER_EASE],
        }}
        style={isPendopo ? { transformStyle: 'preserve-3d' } : undefined}
        className="relative z-[1] will-change-transform"
      >
        <SectionStaggerContainer
          stagger={stagger}
          themeId={themeId}
          blockId={blockId}
          defaultPreset={defaultStaggerPreset}
          disabled={isCalm}
          scrollContainerRef={scrollContainerRef}
        >
          {children}
        </SectionStaggerContainer>
      </motion.div>
    </div>
  );
};

/* ============================================================================
 * EDITORIAL CINEMA ENGINE ("Layar Kisah" — Vogue Wedding / 35mm Short Film)
 * ============================================================================ */

export interface FilmGrainOverlayProps {
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  disabled?: boolean;
}

/**
 * Progressive 35mm film grain overlay for Layar Kisah Cinema using SVG feTurbulence.
 * Dynamically calculates scroll velocity from `window.scrollY` (or an optional scroll container),
 * smoothly decays back to rest via `requestAnimationFrame` with zero React re-renders, and injects
 * `--flicker-boost` (plus `--cinema-flicker-boost` and `--grain-opacity`) into CSS custom properties
 * to drive reactive 35mm projector flicker intensity and micro frame jitter.
 */
export const FilmGrainOverlay: React.FC<FilmGrainOverlayProps> = ({
  scrollContainerRef,
  disabled = false,
}) => {
  const filterId = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const isCalm = disabled || Boolean(prefersReducedMotion);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const grainSvgRef = useRef<SVGSVGElement>(null);
  const frameStepRef = useRef(0);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const svg = grainSvgRef.current;
    if (!wrapper || !svg) return;

    const applyFlickerState = (velocityPxPerSec: number, calmMode: boolean) => {
      const flicker = computeFilmGrainFlicker(velocityPxPerSec, calmMode);
      const cssVars = buildFlickerBoostCssVars(flicker);
      wrapper.dataset.grainLevel = flicker.intensityLevel;
      wrapper.dataset.grainOpacity = flicker.opacity.toFixed(4);
      wrapper.dataset.flickerBoost = cssVars['--flicker-boost'];
      wrapper.dataset.scrollVelocity = String(Math.round(Math.abs(velocityPxPerSec)));
      wrapper.style.setProperty('--flicker-boost', cssVars['--flicker-boost']);
      wrapper.style.setProperty('--cinema-flicker-boost', cssVars['--cinema-flicker-boost']);
      wrapper.style.setProperty('--grain-opacity', cssVars['--grain-opacity']);

      if (!calmMode && flicker.jitterPx > 0.25) {
        frameStepRef.current = (frameStepRef.current + 1) % 6;
        const step = frameStepRef.current;
        const dx = (((step % 3) - 1) * flicker.jitterPx).toFixed(2);
        const dy = ((step < 3 ? -0.6 : 0.6) * flicker.jitterPx).toFixed(2);
        svg.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.03)`;
      } else {
        svg.style.transform = 'translate3d(0px, 0px, 0) scale(1.02)';
      }
    };

    applyFlickerState(0, isCalm);
    if (isCalm) return;

    const containerEl = scrollContainerRef?.current ?? null;
    const readScrollY = () => (containerEl ? containerEl.scrollTop : window.scrollY);

    let lastScrollY = readScrollY();
    let lastEventTs = performance.now();
    let lastFrameTs = lastEventTs;
    let smoothedVelocity = 0;
    let rafId: number | null = null;

    const stepDecay = (now: number) => {
      const dt = Math.max(0, now - lastFrameTs);
      lastFrameTs = now;
      smoothedVelocity = decayScrollVelocity(smoothedVelocity, dt);
      applyFlickerState(smoothedVelocity, false);

      if (smoothedVelocity !== 0) {
        rafId = window.requestAnimationFrame(stepDecay);
      } else {
        rafId = null;
      }
    };

    const handleScroll = () => {
      const now = performance.now();
      const currentY = readScrollY();
      const instantVelocity = computeScrollYVelocity(lastScrollY, currentY, now - lastEventTs);
      lastScrollY = currentY;
      lastEventTs = now;

      // Blend instantaneous scrollY velocity into a responsive cinema gate impulse
      smoothedVelocity = smoothedVelocity * 0.35 + instantVelocity * 0.65;
      applyFlickerState(smoothedVelocity, false);

      if (rafId === null && smoothedVelocity !== 0) {
        lastFrameTs = now;
        rafId = window.requestAnimationFrame(stepDecay);
      }
    };

    const scrollTarget: Window | HTMLElement = containerEl ?? window;
    scrollTarget.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      scrollTarget.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  }, [isCalm, scrollContainerRef]);

  const baseState = computeFilmGrainFlicker(0, isCalm);
  const baseCssVars = buildFlickerBoostCssVars(baseState);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      data-testid="cinema-film-grain"
      data-grain-level={baseState.intensityLevel}
      data-grain-opacity={baseState.opacity.toFixed(4)}
      data-flicker-boost={baseCssVars['--flicker-boost']}
      data-scroll-velocity="0"
      style={baseCssVars as React.CSSProperties}
      className="pointer-events-none absolute inset-0 z-[15]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <svg
          ref={grainSvgRef}
          className="cinema-grain-svg h-full w-full will-change-[transform,opacity]"
          style={{
            transform: 'translate3d(0px, 0px, 0) scale(1.02)',
          }}
          preserveAspectRatio="none"
        >
          <filter id={filterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${filterId})`} />
        </svg>

        {/* Velocity-reactive 35mm projector gate flicker veil driven by --flicker-boost */}
        {!isCalm && (
          <div
            data-testid="cinema-flicker-veil"
            className="cinema-grain-flicker-veil pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse at 50% 28%, rgba(245, 234, 214, 0.42) 0%, rgba(235, 218, 190, 0.14) 44%, transparent 74%)',
            }}
          />
        )}
      </div>
    </div>
  );
};


export interface CinemaChapterInfo {
  index: number;
  code: string;
  label: string;
}

/**
 * Floating thin film-chapter progress pill-free bar pinned cleanly below the guest top header
 * (e.g. `01 / 05 — MEMPELAI`) that smoothly crossfades as the guest scrolls through chapters.
 */
export const CinemaChapterIndicator: React.FC<{
  activeChapter: CinemaChapterInfo;
  totalChapters: number;
}> = ({ activeChapter, totalChapters }) => {
  const prefersReducedMotion = useReducedMotion();
  const currentNum = String(activeChapter.index + 1).padStart(2, '0');
  const totalNum = String(Math.max(1, totalChapters)).padStart(2, '0');

  return (
    <div
      data-testid="cinema-chapter-indicator"
      className="pointer-events-none sticky top-[64px] z-30 flex justify-end px-4 pt-3"
    >
      <div className="inline-flex max-w-full items-center gap-2 border border-[var(--inv-border)] bg-[color-mix(in_oklch,var(--inv-canvas)_84%,transparent)] px-3 py-1.5 text-[10px] font-medium tracking-[0.22em] text-[var(--inv-ink)] uppercase shadow-sm backdrop-blur-md">
        <span className="font-mono tabular-nums text-[var(--inv-accent)]">
          {currentNum} / {totalNum}
        </span>
        <span aria-hidden="true" className="opacity-45">
          —
        </span>
        <div className="overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeChapter.code}
              initial={prefersReducedMotion ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { y: -8, opacity: 0 }}
              transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
              className="block truncate"
            >
              {activeChapter.label}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

/**
 * Editorial Cinema Quote Curtain: darkened atmospheric photo backdrop moving slowly via
 * scroll-linked parallax while quote lines appear line-by-line like cinema subtitles.
 */
const ParallaxCurtainBackdrop: React.FC<{
  src: string;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}> = ({ src, scrollContainerRef }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);

  return (
    <div ref={trackRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        style={{ y }}
        className="h-[124%] w-full -translate-y-[10%] object-cover object-center opacity-35 brightness-75 contrast-110 saturate-75 will-change-transform"
      />
    </div>
  );
};

export const CinematicQuoteCurtain: React.FC<{
  quote: string;
  source?: string;
  eyebrow?: string;
  backgroundPhoto?: string;
  hidePhoto?: boolean;
  enabled?: boolean;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}> = ({
  quote,
  source,
  eyebrow = 'PROLOGUE · SUBTITLE',
  backgroundPhoto,
  hidePhoto = false,
  enabled = true,
  scrollContainerRef,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.2 });
  const animateLines = enabled && !prefersReducedMotion;

  // Break long editorial quote into graceful 2–3 subtitle lines
  const subtitleLines = useMemo(() => {
    const clean = quote.trim();
    if (!clean) return [];
    const clauses = clean
      .split(/(?<=[,;:.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (clauses.length <= 1) return [clean];
    // Group short adjacent clauses so each line reads naturally like a film subtitle
    const grouped: string[] = [];
    for (const clause of clauses) {
      const last = grouped[grouped.length - 1];
      if (last && last.length + clause.length < 64) {
        grouped[grouped.length - 1] = `${last} ${clause}`;
      } else {
        grouped.push(clause);
      }
    }
    return grouped.slice(0, 4);
  }, [quote]);

  return (
    <div
      ref={containerRef}
      data-testid="cinema-quote-curtain"
      className="relative overflow-hidden border border-[var(--inv-border)] bg-[#0E0D0C] px-5 py-9 text-center text-[#F5F2EB]"
    >
      {!hidePhoto && backgroundPhoto && (
        animateLines ? (
          <ParallaxCurtainBackdrop src={backgroundPhoto} scrollContainerRef={scrollContainerRef} />
        ) : (
          <img
            src={backgroundPhoto}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 brightness-75 saturate-75"
          />
        )
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0D0C]/80 via-[#0E0D0C]/55 to-[#0E0D0C]/88"
      />

      <div className="relative z-10 mx-auto max-w-[310px]">
        <p className="text-[10px] font-medium tracking-[0.26em] text-[#D4C7B4] uppercase">
          {eyebrow}
        </p>

        <blockquote className="mt-4 space-y-2 text-[13px] leading-relaxed italic text-[#F7F4EE]">
          {subtitleLines.map((line, idx) => (
            <motion.p
              key={`${idx}-${line.slice(0, 12)}`}
              initial={animateLines ? { opacity: 0, y: 12 } : false}
              animate={
                animateLines
                  ? inView
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 12 }
                  : { opacity: 1, y: 0 }
              }
              transition={{
                duration: 0.72,
                delay: idx * 0.14,
                ease: CINEMATIC_EASE,
              }}
              className="will-change-transform"
            >
              {idx === 0 ? `“${line}` : line}
              {idx === subtitleLines.length - 1 ? '”' : ''}
            </motion.p>
          ))}
        </blockquote>

        {source && (
          <motion.p
            initial={animateLines ? { opacity: 0 } : false}
            animate={animateLines ? (inView ? { opacity: 1 } : { opacity: 0 }) : { opacity: 1 }}
            transition={{
              duration: 0.6,
              delay: subtitleLines.length * 0.14 + 0.1,
              ease: CINEMATIC_EASE,
            }}
            className="mt-4 font-mono text-[10px] tracking-[0.22em] text-[#D4C7B4] uppercase"
          >
            — {source}
          </motion.p>
        )}
      </div>
    </div>
  );
};

interface FilmstripPhoto {
  id: string;
  url: string;
  caption?: string;
}

/**
 * Horizontal 35mm Contact-Sheet Filmstrip Gallery (`snap-x snap-mandatory`) exclusively for
 * `editorial-cinema`. Centers frames cleanly on 360px mobile with subtle scale emphasis on
 * the centered frame and frame numbering (`FRAME 01`, `FRAME 02`, ...).
 */
export const HorizontalFilmstripGallery: React.FC<{
  photos: FilmstripPhoto[];
  coupleTitle: string;
  cropMode?: PhotoCropMode;
  isGuestMode: boolean;
  onSelectPhoto?: (index: number) => void;
}> = ({ photos, coupleTitle, cropMode, isGuestMode, onSelectPhoto }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    const items = el.querySelectorAll<HTMLElement>('[data-filmstrip-frame]');
    let closestIdx = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    items.forEach((node, idx) => {
      const nodeCenter = node.offsetLeft + node.offsetWidth / 2;
      const dist = Math.abs(center - nodeCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    if (closestIdx !== activeIdx) {
      setActiveIdx(closestIdx);
    }
  };

  if (photos.length === 0) return null;

  return (
    <div data-testid="cinema-filmstrip-gallery" className="mt-4">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="cinema-filmstrip-scroll -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[11%] py-2 sm:-mx-5"
      >
        {photos.map((photo, idx) => {
          const isCentered = idx === activeIdx;
          const frameLabel = `FRAME ${String(idx + 1).padStart(2, '0')}`;
          const frameInner = (
            <div
              className={`overflow-hidden border bg-[#0E0D0C] text-[#F5F2EB] transition-all duration-300 ${
                isCentered
                  ? 'scale-100 border-[var(--inv-accent)]/65 opacity-100 shadow-[0_18px_36px_-20px_rgba(0,0,0,0.85)]'
                  : 'scale-[0.94] border-white/15 opacity-75'
              }`}
            >
              {/* Top 35mm Film Contact-Sheet Perforation Rail */}
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-[9px] tracking-[0.25em] text-[#CFC7BA] uppercase">
                <span>{frameLabel}</span>
                <span aria-hidden="true" className="flex items-center gap-1.5 opacity-55">
                  <span className="h-1.5 w-1.5 rounded-[1px] bg-current" />
                  <span className="h-1.5 w-1.5 rounded-[1px] bg-current" />
                  <span className="h-1.5 w-1.5 rounded-[1px] bg-current" />
                </span>
              </div>

              <div className="aspect-[3/4] w-full overflow-hidden bg-[#191816]">
                <img
                  src={photo.url}
                  alt={photo.caption || `Momen ${coupleTitle}`}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover transition-transform duration-500 ${
                    isCentered ? 'scale-[1.01]' : 'scale-100'
                  } ${getPhotoCropObjectClass(cropMode)}`}
                />
              </div>

              {/* Bottom Film Caption & Stock Code */}
              <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-2 text-[10px]">
                <span className="truncate text-[#E7DFD2]">
                  {photo.caption || `Scene ${idx + 1}`}
                </span>
                <span className="shrink-0 font-mono text-[9px] tracking-[0.2em] text-[#A89F92] uppercase">
                  35MM
                </span>
              </div>
            </div>
          );

          return (
            <div
              key={photo.id}
              data-filmstrip-frame={idx}
              className="w-[78%] shrink-0 snap-center"
            >
              {isGuestMode ? (
                <button
                  type="button"
                  onClick={() => onSelectPhoto?.(idx)}
                  aria-label={`Lihat ${frameLabel} ${photo.caption || ''} layar penuh`}
                  className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--inv-accent)]"
                >
                  {frameInner}
                </button>
              ) : (
                <figure className="w-full">{frameInner}</figure>
              )}
            </div>
          );
        })}
      </div>

      {/* Contact Sheet Scroll Indicator */}
      <div className="mt-2 flex items-center justify-between px-1 font-mono text-[10px] tracking-[0.22em] text-[var(--inv-ink-muted)] uppercase tabular-nums">
        <span>
          {String(activeIdx + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
        </span>
        <span>Geser Contact Sheet →</span>
      </div>
    </div>
  );
};

