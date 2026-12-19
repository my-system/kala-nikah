import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import type { ThemeId, ThemeManifest } from '../../types/invitation';
import {
  getConceptDisplayMeta,
  getScrollMotionSpec,
  resolveThemeScrollConcept,
  type ScrollObjectRole,
  type ThemeScrollConcept,
} from '../../utils/scrollChoreography';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';

export interface ThemeObjectRevealProps {
  themeId: ThemeId;
  role: ScrollObjectRole;
  index?: number;
  enabled: boolean;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  children: React.ReactNode;
}

/**
 * Per-object scroll choreography engine for all non-Minang themes.
 * Delegates exact keyframe signatures to the pure `scrollChoreography` matrix so
 * every theme family moves with its own cultural/visual physics.
 * Automatically disables in Studio Editor, Eco Mode, or `prefers-reduced-motion`.
 */
export const ThemeObjectReveal: React.FC<ThemeObjectRevealProps> = ({
  themeId,
  role,
  index = 0,
  enabled,
  scrollContainerRef,
  className = '',
  children,
}) => {
  const prefersReduced = useReducedMotion();
  const observerRef = useRef<HTMLDivElement>(null);
  const concept = resolveThemeScrollConcept(themeId);
  const spec = getScrollMotionSpec(concept, role, index);
  const inView = useInView(observerRef, {
    once: spec.once,
    amount: spec.amount,
    ...(scrollContainerRef ? { root: scrollContainerRef } : {}),
  });

  if (!enabled || prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const animatedEl = (
    <motion.div
      data-scroll-concept={concept}
      data-scroll-role={role}
      initial={spec.initial}
      animate={inView ? spec.whileInView : spec.initial}
      transition={spec.transition}
      style={
        spec.perspectivePx
          ? { transformStyle: 'preserve-3d', willChange: 'transform, opacity' }
          : undefined
      }
      className={className}
    >
      {children}
    </motion.div>
  );

  return (
    <div
      ref={observerRef}
      style={spec.perspectivePx ? { perspective: `${spec.perspectivePx}px` } : undefined}
      className="w-full"
    >
      {animatedEl}
    </div>
  );
};

export interface ThemeScrollTimelineSpineProps {
  themeId: ThemeId;
  enabled: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

/**
 * Concept-styled vertical spine for Love Story sections that draws itself on scroll.
 */
export const ThemeScrollTimelineSpine: React.FC<ThemeScrollTimelineSpineProps> = ({
  themeId,
  enabled,
  stagger = true,
  scrollContainerRef,
  children,
}) => {
  const prefersReduced = useReducedMotion();
  const concept = resolveThemeScrollConcept(themeId);
  const isAnimated = enabled && !prefersReduced;
  const viewportOptions = {
    once: true,
    amount: 0.12,
    ...(scrollContainerRef ? { root: scrollContainerRef } : {}),
  };

  const spineLineClass = (() => {
    switch (concept) {
      case 'shoji-zen':
        return 'w-px bg-[var(--inv-border)]';
      case 'gunungan-wayang':
        return 'w-[2px] bg-gradient-to-b from-transparent via-[var(--inv-accent)] to-transparent opacity-70';
      case 'floral-breeze':
        return 'w-[2px] rounded-full bg-gradient-to-b from-[var(--inv-accent)]/20 via-[var(--inv-accent)]/60 to-[var(--inv-accent)]/20';
      case 'candi-carving':
        return 'w-[3px] border-x border-[var(--inv-accent)]/55 bg-transparent';
      case 'kubah-lentera':
        return 'w-[2px] bg-[var(--inv-accent)]/50 shadow-[0_0_8px_var(--inv-accent)]';
      case 'editorial-shutter':
        return 'w-px border-l border-dashed border-[var(--inv-accent)]/70 bg-transparent';
      case 'ballroom-prism':
        return 'w-[2px] bg-gradient-to-b from-[var(--inv-accent)]/20 via-[var(--inv-accent)] to-[var(--inv-accent)]/20';
      default:
        return 'w-px bg-[var(--inv-border)]';
    }
  })();

  return (
    <div className="relative pl-6">
      {isAnimated ? (
        <motion.div
          aria-hidden="true"
          data-scroll-concept={concept}
          data-scroll-role="timeline-spine"
          initial={{ scaleY: 0, opacity: 0.2 }}
          whileInView={{ scaleY: 1, opacity: 1 }}
          viewport={viewportOptions}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ originY: 0 }}
          className={`pointer-events-none absolute top-2 bottom-2 left-2 ${spineLineClass}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-2 bottom-2 left-2 ${spineLineClass}`}
        />
      )}
      <SectionStaggerContainer
        stagger={stagger}
        themeId={themeId}
        blockId="love_story"
        disabled={!isAnimated}
        scrollContainerRef={scrollContainerRef}
      >
        {children}
      </SectionStaggerContainer>
    </div>
  );
};

interface ClosingEmblemProps {
  concept: ThemeScrollConcept;
  monogram: string;
}

const ClosingConceptEmblem: React.FC<ClosingEmblemProps> = ({ concept, monogram }) => {
  switch (concept) {
    case 'shoji-zen':
      return (
        <div className="mx-auto flex flex-col items-center gap-2.5">
          <div className="flex h-14 min-w-[3.5rem] items-center justify-center border border-[var(--inv-accent)] bg-[var(--inv-canvas)] px-3 text-sm font-semibold tracking-[0.14em] text-[var(--inv-accent)]">
            {monogram}
          </div>
          <svg
            viewBox="0 0 140 12"
            className="h-3 w-32 text-[var(--inv-accent)]/55"
            fill="none"
            aria-hidden="true"
          >
            <line x1="0" y1="6" x2="58" y2="6" stroke="currentColor" strokeWidth="1" />
            <rect x="66" y="2" width="8" height="8" stroke="currentColor" strokeWidth="1" />
            <line x1="82" y1="6" x2="140" y2="6" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
      );

    case 'gunungan-wayang':
      return (
        <div className="relative mx-auto flex flex-col items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 h-20 w-24 rounded-full opacity-25 blur-xl"
            style={{ background: 'radial-gradient(circle, var(--inv-accent) 0%, transparent 72%)' }}
          />
          <svg
            viewBox="0 0 120 72"
            className="h-16 w-28 text-[var(--inv-accent)]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M60 4 C72 18 92 30 94 54 L78 64 L42 64 L26 54 C28 30 48 18 60 4 Z"
              stroke="currentColor"
              strokeWidth="1.4"
              fill="currentColor"
              fillOpacity="0.08"
            />
            <path
              d="M60 14 C68 24 80 34 81 50 L72 58 L48 58 L39 50 C40 34 52 24 60 14 Z"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
            <line x1="18" y1="69" x2="102" y2="69" stroke="currentColor" strokeWidth="1.1" />
          </svg>
          <span
            className="-mt-9 mb-3 text-xs font-semibold tracking-[0.14em] text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {monogram}
          </span>
        </div>
      );

    case 'floral-breeze':
      return (
        <div className="relative mx-auto flex h-20 w-44 items-center justify-center">
          <svg
            viewBox="0 0 176 80"
            className="h-20 w-44 text-[var(--inv-accent)]"
            fill="none"
            aria-hidden="true"
          >
            {/* Left botanical sprig flanking the center ring cleanly */}
            <path
              d="M44 62 C26 52 20 32 32 16"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M27 36 C16 32 14 22 22 18 C27 24 28 30 27 36 Z"
              fill="currentColor"
              fillOpacity="0.18"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <path
              d="M32 50 C20 50 16 42 22 38 C28 41 31 45 32 50 Z"
              fill="currentColor"
              fillOpacity="0.14"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <circle cx="35" cy="14" r="2.6" fill="currentColor" fillOpacity="0.45" />

            {/* Right botanical sprig flanking the center ring cleanly */}
            <path
              d="M132 62 C150 52 156 32 144 16"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M149 36 C160 32 162 22 154 18 C149 24 148 30 149 36 Z"
              fill="currentColor"
              fillOpacity="0.18"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <path
              d="M144 50 C156 50 160 42 154 38 C148 41 145 45 144 50 Z"
              fill="currentColor"
              fillOpacity="0.14"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <circle cx="141" cy="14" r="2.6" fill="currentColor" fillOpacity="0.45" />

            {/* Generous central oval ring framing cursive monograms cleanly */}
            <ellipse
              cx="88"
              cy="40"
              rx="34"
              ry="26"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.4"
              fill="var(--inv-canvas)"
              fillOpacity="0.6"
            />
          </svg>
          <span
            className="absolute text-base font-medium tracking-[0.06em] text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {monogram}
          </span>
        </div>
      );

    case 'candi-carving':
      return (
        <div className="relative mx-auto flex h-20 w-44 items-center justify-center">
          <svg
            viewBox="0 0 176 76"
            className="h-20 w-44 text-[var(--inv-accent)]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M14 64 L26 64 L26 50 L34 50 L34 36 L42 36 L50 16 L56 64 Z"
              stroke="currentColor"
              strokeWidth="1.3"
              fill="currentColor"
              fillOpacity="0.1"
            />
            <path
              d="M162 64 L150 64 L150 50 L142 50 L142 36 L134 36 L126 16 L120 64 Z"
              stroke="currentColor"
              strokeWidth="1.3"
              fill="currentColor"
              fillOpacity="0.1"
            />
            <line x1="12" y1="69" x2="164" y2="69" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <span
            className="absolute mt-1 text-sm font-bold tracking-[0.14em] text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {monogram}
          </span>
        </div>
      );

    case 'kubah-lentera':
      return (
        <div className="relative mx-auto flex h-20 w-24 items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-30 blur-lg"
            style={{ background: 'radial-gradient(circle, var(--inv-accent) 0%, transparent 70%)' }}
          />
          <svg
            viewBox="0 0 88 88"
            className="h-20 w-20 text-[var(--inv-accent)]"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="18"
              y="18"
              width="52"
              height="52"
              stroke="currentColor"
              strokeWidth="1.2"
              fill="currentColor"
              fillOpacity="0.06"
            />
            <rect
              x="18"
              y="18"
              width="52"
              height="52"
              transform="rotate(45 44 44)"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
          <span
            className="absolute text-xs font-semibold tracking-[0.14em] text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {monogram}
          </span>
        </div>
      );

    case 'editorial-shutter':
      return (
        <div className="mx-auto inline-flex items-center gap-3 border-y border-[var(--inv-border)] px-5 py-2 font-mono text-[11px] tracking-[0.26em] text-[var(--inv-accent)] uppercase">
          <span>35MM</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--inv-accent)]" />
          <span className="font-semibold text-[var(--inv-ink)]">{monogram}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--inv-accent)]" />
          <span>END</span>
        </div>
      );

    case 'ballroom-prism':
      return (
        <div className="relative mx-auto flex h-20 w-28 items-center justify-center">
          <svg
            viewBox="0 0 104 80"
            className="h-20 w-28 text-[var(--inv-accent)]"
            fill="none"
            aria-hidden="true"
          >
            <polygon
              points="52,4 98,40 52,76 6,40"
              stroke="currentColor"
              strokeWidth="1.4"
              fill="currentColor"
              fillOpacity="0.1"
            />
            <polygon
              points="52,13 86,40 52,67 18,40"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.65"
            />
          </svg>
          <span
            className="absolute text-xs font-bold tracking-[0.16em] text-[var(--inv-ink)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {monogram}
          </span>
        </div>
      );

    default:
      return null;
  }
};

export interface ThemeClosingStageProps {
  theme: ThemeManifest;
  coupleTitle: string;
  monogram: string;
  enabled: boolean;
  stagger?: StaggerProp;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

/**
 * Concept-matched animated closing finale for all 11 non-Minang themes.
 */
export const ThemeClosingStage: React.FC<ThemeClosingStageProps> = ({
  theme,
  coupleTitle,
  monogram,
  enabled,
  stagger = true,
  scrollContainerRef,
  children,
}) => {
  const concept = resolveThemeScrollConcept(theme.id);
  const meta = getConceptDisplayMeta(concept, theme.id);

  const stageFrameClass = (() => {
    switch (concept) {
      case 'editorial-shutter':
        return 'relative mx-4 my-6 border border-[var(--inv-border)] bg-[var(--inv-surface)] px-5 py-8 text-center';
      case 'ballroom-prism':
        return 'royal-gold-shimmer relative mx-4 my-6 overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-accent)]/45 bg-[var(--inv-surface)] px-5 py-8 text-center shadow-lg';
      case 'gunungan-wayang':
        return 'relative mx-4 my-6 overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-accent)]/35 bg-[var(--inv-surface)]/95 px-5 py-8 text-center';
      default:
        return 'relative mx-4 my-6 overflow-hidden rounded-[var(--inv-radius-card)] border border-[var(--inv-border)] bg-[var(--inv-surface)]/90 px-5 py-8 text-center';
    }
  })();

  return (
    <footer className="pb-10 pt-2" data-closing-concept={concept}>
      <ThemeObjectReveal
        themeId={theme.id}
        role="closing"
        enabled={enabled}
        scrollContainerRef={scrollContainerRef}
      >
        <div className={stageFrameClass}>
          {concept === 'editorial-shutter' && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t border-l border-[var(--inv-accent)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t border-r border-[var(--inv-accent)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b border-l border-[var(--inv-accent)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 bottom-2 h-3 w-3 border-r border-b border-[var(--inv-accent)]"
              />
            </>
          )}

          <SectionStaggerContainer
            stagger={stagger}
            themeId={theme.id}
            disabled={!enabled}
            scrollContainerRef={scrollContainerRef}
          >
            <StaggerItem index={0} total={children ? 4 : 3}>
              <ThemeObjectReveal
                themeId={theme.id}
                role="divider"
                index={0}
                enabled={enabled}
                scrollContainerRef={scrollContainerRef}
              >
                <ClosingConceptEmblem concept={concept} monogram={monogram} />
              </ThemeObjectReveal>
            </StaggerItem>

            <StaggerItem index={1} total={children ? 4 : 3}>
              <ThemeObjectReveal
                themeId={theme.id}
                role="heading"
                index={1}
                enabled={enabled}
                scrollContainerRef={scrollContainerRef}
                className="mt-4"
              >
                <p className="text-[10px] font-semibold tracking-[0.22em] text-[var(--inv-accent)] uppercase">
                  {meta.closingEyebrow}
                </p>
                <p
                  className="mt-2 text-2xl leading-tight text-[var(--inv-ink)]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {coupleTitle}
                </p>
              </ThemeObjectReveal>
            </StaggerItem>

            <StaggerItem index={2} total={children ? 4 : 3}>
              <ThemeObjectReveal
                themeId={theme.id}
                role="quote"
                index={2}
                enabled={enabled}
                scrollContainerRef={scrollContainerRef}
              >
                <p className="mx-auto mt-2.5 max-w-[30ch] text-xs leading-relaxed text-[var(--inv-ink-muted)]">
                  {meta.closingNote}
                </p>
              </ThemeObjectReveal>
            </StaggerItem>

            {children && (
              <StaggerItem index={3} total={4}>
                <ThemeObjectReveal
                  themeId={theme.id}
                  role="cta"
                  index={3}
                  enabled={enabled}
                  scrollContainerRef={scrollContainerRef}
                >
                  {children}
                </ThemeObjectReveal>
              </StaggerItem>
            )}
          </SectionStaggerContainer>
        </div>
      </ThemeObjectReveal>
    </footer>
  );
};
