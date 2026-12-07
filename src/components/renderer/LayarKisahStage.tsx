import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import type { PhotoCropMode, ThemeId } from '../../types/invitation';
import {
  formatCinemaTimecode,
  getLayarKisahIntroTimeline,
} from '../../utils/cinematicIntroChoreography';
import { LAYAR_KISAH_SHUTTER_EASE } from '../../utils/cinematicStagedReveal';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { getPhotoCropObjectClass } from './ThemeOrnaments';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';
import { ThemeObjectReveal } from './ThemeScrollReveal';
import { CINEMATIC_EASE } from './CinematicStage';

/**
 * Vertical 35mm cinema sprocket perforation rail flanking left & right edges.
 */
const FilmSprocketRail: React.FC<{ side: 'left' | 'right'; rolling: boolean }> = ({
  side,
  rolling,
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-y-0 ${
      side === 'left' ? 'left-0 border-r' : 'right-0 border-l'
    } z-[18] w-4 overflow-hidden border-white/10 bg-[#080807]/85`}
  >
    <div
      className={`flex flex-col items-center gap-3 py-2 ${
        rolling ? 'cinema-sprocket-scroll' : ''
      }`}
    >
      {Array.from({ length: 28 }).map((_, idx) => (
        <span
          key={idx}
          className="h-3 w-2 shrink-0 rounded-[1px] border border-white/20 bg-white/[0.08]"
        />
      ))}
    </div>
  </div>
);

/**
 * Four razor-sharp 35mm cinema viewfinder corner crop marks.
 */
const CinemaViewfinderMarks: React.FC<{ className?: string }> = ({ className = 'inset-4' }) => (
  <div aria-hidden="true" className={`pointer-events-none absolute ${className} z-20`}>
    <span className="absolute top-0 left-0 h-4 w-4 border-t border-l border-[#E7DDD0]/75" />
    <span className="absolute top-0 right-0 h-4 w-4 border-t border-r border-[#E7DDD0]/75" />
    <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-[#E7DDD0]/75" />
    <span className="absolute right-0 bottom-0 h-4 w-4 border-r border-b border-[#E7DDD0]/75" />
  </div>
);

/**
 * Authentic 35mm Academy Leader circular countdown crosshair (`03` -> `02` -> `01`).
 */
const AcademyLeaderOverlay: React.FC<{ frameText: string }> = ({ frameText }) => (
  <motion.div
    key="academy-leader"
    data-testid="cinema-academy-leader"
    initial={{ opacity: 0, scale: 0.96 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 1.08, transition: { duration: 0.22 } }}
    className="cinema-aperture-flicker relative z-20 flex flex-col items-center justify-center"
  >
    <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-[#E7DDD0]/55 bg-[#0A0908]/72 shadow-[0_0_60px_rgba(0,0,0,0.85)] backdrop-blur-[2px]">
      {/* Inner concentric target ring */}
      <div className="pointer-events-none absolute inset-3 rounded-full border border-[#E7DDD0]/30" />
      {/* Crosshair horizontal & vertical hairlines */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#E7DDD0]/35" />
      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#E7DDD0]/35" />
      {/* Rotating radar sweep arm */}
      <motion.div
        key={`sweep-${frameText}`}
        initial={{ rotate: 0 }}
        animate={{ rotate: 360 }}
        transition={{ duration: 0.36, ease: 'linear' }}
        style={{ transformOrigin: 'center center' }}
        className="pointer-events-none absolute inset-2"
      >
        <div className="mx-auto h-1/2 w-[1.5px] bg-gradient-to-t from-[#F5EFE6] to-transparent" />
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.span
          key={frameText}
          initial={{ opacity: 0, scale: 1.22 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.84 }}
          transition={{ duration: 0.16, ease: CINEMATIC_EASE }}
          className="relative z-10 font-mono text-6xl font-light tracking-[-0.04em] text-[#F8F4EC] tabular-nums"
        >
          {frameText}
        </motion.span>
      </AnimatePresence>
    </div>

    <p className="mt-4 font-mono text-[10px] tracking-[0.32em] text-[#D8CCB9]/85 uppercase">
      KODAK 400 · PICTURE START
    </p>
  </motion.div>
);

export interface EditorialCinemaCoverProps {
  coverPhoto: string;
  hidePhoto: boolean;
  cropMode?: PhotoCropMode;
  coupleTitle: string;
  monogram: string;
  eventDateLabel: string;
  venueShort: string;
  guestName: string;
  ctaText: string;
  ecoMode: boolean;
  onStartAudio?: () => void;
  onCompleteOpen?: () => void;
  onOpen?: () => void;
}

/**
 * Upgraded Layar Kisah 3.25s Multi-Beat 35mm Cinema Premiere Intro:
 * - Idle Cover: Moody full-bleed film still, sprocket rails, letterbox bars, circular pulsing shutter CTA.
 * - On Tap: Synchronous audio start -> Authentic 35mm Academy Leader (`03` -> `02` -> `01`) with rolling
 *   film sprockets -> Warm horizontal anamorphic projector light-leak flare -> Letterbox bars split wide
 *   apart -> Camera viewfinder crop-marks snap in -> Full-bleed dolly-in color grade reveal + editorial
 *   opening credits with ticking 24fps timecode -> Auto-transitions to EditorialCinemaRevealedHero!
 */
export const EditorialCinemaCover: React.FC<EditorialCinemaCoverProps> = ({
  coverPhoto,
  hidePhoto,
  cropMode,
  coupleTitle,
  monogram,
  eventDateLabel,
  venueShort,
  guestName,
  ctaText,
  ecoMode,
  onStartAudio,
  onCompleteOpen,
  onOpen,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = Boolean(prefersReducedMotion || ecoMode);
  const timeline = getLayarKisahIntroTimeline(isCalm);
  const [phase, setPhase] = useState<'cover' | 'premiere'>('cover');
  const [leaderStep, setLeaderStep] = useState<number>(0); // 0..2 = 03,02,01; 3 = credits revealed
  const [timecodeFrame, setTimecodeFrame] = useState(0);
  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const finishOpening = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearAllTimers();
    if (onCompleteOpen) {
      onCompleteOpen();
    } else {
      onOpen?.();
    }
  };

  const handleOpenClick = () => {
    onStartAudio?.();

    if (timeline.skipChoreography || !onCompleteOpen) {
      finishOpening();
      return;
    }

    setPhase('premiere');
    setLeaderStep(0);
    setTimecodeFrame(0);

    // Advance Academy Leader 03 -> 02 -> 01 -> Feature Credits
    const stepMs = timeline.countdownStepMs;
    timersRef.current.push(
      window.setTimeout(() => setLeaderStep(1), stepMs),
      window.setTimeout(() => setLeaderStep(2), stepMs * 2),
      window.setTimeout(() => setLeaderStep(3), stepMs * 3),
      window.setTimeout(() => finishOpening(), timeline.totalMs)
    );

    // Smooth 24fps-style timecode ticker during opening credits
    intervalRef.current = window.setInterval(() => {
      setTimecodeFrame((prev) => prev + 2);
    }, 84);
  };

  const isPremiere = phase === 'premiere';
  const isShowingLeader = isPremiere && leaderStep < 3;
  const isShowingCredits = isPremiere && leaderStep >= 3;

  return (
    <motion.section
      key="editorial-cinema-cover"
      data-testid="editorial-cinema-cover"
      data-cinematic-profile="editorial-cinema"
      data-cinematic-phase={phase}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: isCalm ? 0.2 : 0.5, ease: CINEMATIC_EASE } }}
      className="relative z-20 flex min-h-[calc(100svh-140px)] sm:min-h-[calc(100svh-56px)] w-full flex-col justify-between overflow-hidden bg-[#0C0B0A] text-center text-[#F5F2EB]"
    >
      {/* Full-Bleed Cinema Hero Still (Monochrome-Noir on Leader -> Warm Anamorphic Dolly-In on Credits) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.05, opacity: 0.9 }}
        animate={
          isShowingCredits
            ? { scale: 1.0, opacity: 1 }
            : isShowingLeader
            ? { scale: 1.14, opacity: 0.34 }
            : { scale: 1.04, opacity: 0.92 }
        }
        transition={{ duration: isShowingCredits ? 1.8 : 0.4, ease: CINEMATIC_EASE }}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        {!hidePhoto && coverPhoto ? (
          <img
            src={coverPhoto}
            alt=""
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover transition-[filter] duration-1000 ${
              isShowingLeader
                ? 'brightness-[0.5] contrast-[1.2] grayscale'
                : isShowingCredits
                ? 'brightness-[0.82] contrast-[1.05] saturate-[0.94]'
                : 'brightness-[0.72] contrast-[1.06] saturate-[0.82]'
            } ${getPhotoCropObjectClass(cropMode)}`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#1E1C1A] via-[#121110] to-[#0A0908]" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,9,8,0.82) 0%, rgba(10,9,8,0.34) 42%, rgba(10,9,8,0.48) 68%, rgba(10,9,8,0.92) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 34%, rgba(8,8,7,0.74) 100%)',
          }}
        />
      </motion.div>

      {/* Left & Right 35mm Film Sprocket Rails (Scroll swiftly during Academy Leader!) */}
      <FilmSprocketRail side="left" rolling={isPremiere && !isCalm} />
      <FilmSprocketRail side="right" rolling={isPremiere && !isCalm} />

      {/* Warm Horizontal 35mm Projector Light-Leak Flare sweeping between Leader and Credits */}
      {isPremiere && !isCalm && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-115%', opacity: 0 }}
          animate={{ x: '125%', opacity: [0, 0.85, 0] }}
          transition={{
            duration: 0.72,
            delay: timeline.shutterFlareDelaySec,
            ease: CINEMATIC_EASE,
          }}
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,212,156,0.38) 38%, rgba(255,244,224,0.78) 52%, rgba(235,148,88,0.32) 70%, transparent 100%)',
          }}
          className="pointer-events-none absolute inset-0 z-30 mix-blend-screen will-change-transform"
        />
      )}

      {/* Top Cinematic Letterbox Bar (Splits upward right after Academy Leader 01!) */}
      <motion.div
        aria-hidden="true"
        data-testid="cinema-letterbox-top"
        initial={{ y: 0 }}
        animate={isShowingCredits ? { y: '-100%' } : { y: 0 }}
        transition={{ duration: timeline.letterboxSplitDurationSec || 0.3, ease: CINEMATIC_EASE }}
        className="relative z-20 flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[#080807] px-7 text-[10px] tracking-[0.26em] text-[#CFC7BA]/80 uppercase will-change-transform sm:h-14"
      >
        <span className="font-mono">35MM · REEL 01</span>
        <span className="font-mono">{monogram}</span>
      </motion.div>

      {/* Viewfinder Crop-Marks & Live REC Timecode HUD during Premiere Credits */}
      {isShowingCredits && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: CINEMATIC_EASE }}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <CinemaViewfinderMarks className="inset-x-6 inset-y-5" />
          <div className="absolute top-6 left-8 flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-[#EFE6D8]/90 uppercase">
            <span className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)]" />
            <span>REC · 24 FPS</span>
          </div>
          <div className="absolute bottom-6 left-8 font-mono text-[10px] tracking-[0.2em] text-[#D8CCB9]/85 tabular-nums">
            TC {formatCinemaTimecode(timecodeFrame)}
          </div>
        </motion.div>
      )}

      {/* Skip Intro Button during 3.25s Premiere Choreography (cleanly inside viewfinder marks) */}
      {isPremiere && (
        <motion.button
          type="button"
          onClick={finishOpening}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25, delay: 0.2 }}
          className="absolute top-6 right-8 z-40 min-h-[34px] border border-white/35 bg-[#0C0B0A]/85 px-2.5 py-1 font-mono text-[9.5px] tracking-[0.2em] text-[#F5F2EB] uppercase backdrop-blur-sm transition-colors hover:border-white cursor-pointer"
        >
          Lewati Intro
        </motion.button>
      )}

      {/* CENTER STAGE: Idle Opening Poster -> Academy Leader 03/02/01 -> Editorial Opening Credits */}
      <div className="relative z-20 mx-auto flex w-full max-w-[340px] flex-1 flex-col items-center justify-center px-6 py-6">
        <AnimatePresence mode="wait">
          {!isPremiere ? (
            <motion.div
              key="cinema-idle-poster"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
              transition={{ duration: 0.78, ease: CINEMATIC_EASE }}
              className="flex w-full flex-col items-center"
            >
              <p className="text-[10px] font-medium tracking-[0.28em] text-[#DDD3C4] uppercase">
                A Celebration of Love
              </p>

              <h1
                className="mt-3 text-[46px] leading-[1.02] tracking-[-0.03em] text-[#F8F5EE] drop-shadow-[0_6px_24px_rgba(0,0,0,0.6)] sm:text-[52px]"
                style={{ fontFamily: 'var(--inv-font-display)' }}
              >
                {coupleTitle}
              </h1>

              <div className="mt-4 h-[1px] w-14 bg-[#D8CCB9]/50" aria-hidden="true" />

              <p className="mt-4 text-[10px] tracking-[0.22em] text-[#D8CEC0]/85 uppercase">
                Kepada Yth.
              </p>
              <p className="mt-1 max-w-full truncate text-sm font-medium tracking-wide text-[#F8F5EE]">
                {guestName}
              </p>

              {/* Minimalist Circular Opening Button with Subtle Pulse Ring */}
              <div className="relative mt-7 flex items-center justify-center">
                {!isCalm && (
                  <span
                    aria-hidden="true"
                    className="cinema-ring-pulse pointer-events-none absolute h-24 w-24 rounded-full border border-[#E5DAC8]/55"
                  />
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleOpenClick}
                  className="relative inline-flex h-24 w-24 flex-col items-center justify-center rounded-full border border-[#F5F2EB]/65 bg-[#121110]/65 px-3 text-center text-[11px] font-semibold leading-tight tracking-[0.16em] text-[#F8F5EE] uppercase backdrop-blur-sm transition-colors hover:border-[#F8F5EE] hover:bg-[#1E1C19]/85 cursor-pointer"
                >
                  <span>{ctaText || 'Buka Undangan'}</span>
                </motion.button>
              </div>
            </motion.div>
          ) : isShowingLeader ? (
            <AcademyLeaderOverlay frameText={timeline.countdownFrames[leaderStep] ?? '01'} />
          ) : (
            <motion.div
              key="cinema-premiere-credits"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: CINEMATIC_EASE }}
              className="flex flex-col items-center text-center"
            >
              <p className="font-mono text-[9px] tracking-[0.32em] text-[#DFD4C3] uppercase">
                KALANIKAH PICTURES · PRESENTING
              </p>
              <div className="mt-3 overflow-hidden">
                <motion.p
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.14, ease: CINEMATIC_EASE }}
                  className="text-[48px] leading-[1.02] tracking-[-0.03em] text-[#FAF7F0] drop-shadow-[0_10px_28px_rgba(0,0,0,0.75)]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {coupleTitle}
                </motion.p>
              </div>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.65, delay: 0.35, ease: CINEMATIC_EASE }}
                className="my-4 h-px w-16 bg-[#DFD4C3]/65"
              />
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.45 }}
                className="font-mono text-[10px] tracking-[0.24em] text-[#E6DDD0]/90 uppercase"
              >
                {eventDateLabel} · {venueShort}
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Cinematic Letterbox Bar (Splits downward right after Academy Leader 01!) */}
      <motion.div
        aria-hidden="true"
        data-testid="cinema-letterbox-bottom"
        initial={{ y: 0 }}
        animate={isShowingCredits ? { y: '100%' } : { y: 0 }}
        transition={{ duration: timeline.letterboxSplitDurationSec || 0.3, ease: CINEMATIC_EASE }}
        className="relative z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#080807] px-7 text-[10px] tracking-[0.22em] text-[#CFC7BA]/80 uppercase will-change-transform sm:h-14"
      >
        <span className="truncate">{eventDateLabel}</span>
        <span className="truncate text-right">{venueShort}</span>
      </motion.div>
    </motion.section>
  );
};

export interface EditorialCinemaRevealedHeroProps {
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
 * Bespoke full-bleed Vogue / A24 Editorial Magazine Cover hero for Layar Kisah.
 */
export const EditorialCinemaRevealedHero: React.FC<EditorialCinemaRevealedHeroProps> = ({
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
  const photoY = useTransform(scrollYProgress, [0, 1], ['0%', isCalm ? '0%' : '12%']);

  return (
    <div
      ref={heroRef}
      data-testid="editorial-cinema-revealed-hero"
      className="relative overflow-hidden border-b border-[var(--inv-border)] bg-[var(--inv-canvas)] text-[var(--inv-ink)]"
    >
      {/* Top 35mm Editorial Magazine Metadata Rail */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--inv-border)] px-5 py-2.5 font-mono text-[8.5px] tracking-[0.22em] text-[var(--inv-accent)] uppercase">
        <span>ISSUE 01 · {monogram}</span>
        <span>35MM · 24 FPS</span>
      </div>

      {/* Full-Bleed Viewfinder Hero Frame */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0E0D0C]">
        <CinemaViewfinderMarks className="inset-3.5" />

        {/* Live REC HUD inside Frame */}
        <div className="pointer-events-none absolute top-5 left-6 z-20 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.22em] text-[#F5EFE6]/85 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
          <span>SCENE 01</span>
        </div>

        <motion.div
          initial={isCalm ? false : { opacity: 0.25, clipPath: 'inset(10% 0% 0% 0%)' }}
          animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
          transition={{ duration: 0.72, ease: [...LAYAR_KISAH_SHUTTER_EASE] }}
          className="h-full w-full"
        >
          {!hidePhoto && coverPhoto ? (
            <motion.img
              src={coverPhoto}
              alt={`Foto sampul pernikahan ${coupleTitle}`}
              referrerPolicy="no-referrer"
              style={{ y: photoY }}
              initial={isCalm ? false : { scale: 1.07 }}
              animate={{ scale: 1.01 }}
              transition={{ duration: 2.4, ease: [...LAYAR_KISAH_SHUTTER_EASE] }}
              className={`h-[112%] w-full -translate-y-[4%] object-cover brightness-[0.84] contrast-[1.06] ${getPhotoCropObjectClass(
                cropMode
              )}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#181614] font-mono text-2xl tracking-[0.3em] text-[#DDD2C2]">
              {monogram}
            </div>
          )}
        </motion.div>

        {/* Bottom Cinema Title Gradient Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0D0C0B] via-[#0D0C0B]/60 to-transparent"
        />

        <motion.div
          initial={isCalm ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.14, ease: [...LAYAR_KISAH_SHUTTER_EASE] }}
          className="absolute inset-x-0 bottom-0 z-20 px-5 pb-6 text-center text-[#F8F5EE]"
        >
          <p className="font-mono text-[10px] tracking-[0.28em] text-[#DDD3C4] uppercase">
            {greeting || 'A Celebration of Love'}
          </p>
          <h1
            className="mt-2 text-[46px] leading-[1.0] tracking-[-0.03em] text-[#FAF7F1] drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </h1>
          <p className="mt-2.5 font-mono text-[10px] tracking-[0.2em] text-[#D8CEC0] uppercase">
            {eventDateFormatted}
          </p>
        </motion.div>
      </div>

      {/* Bottom Editorial Venue Credit & Mechanical 4-Column Countdown Strip */}
      <div className="px-5 py-5 text-center">
        <ThemeObjectReveal
          themeId={themeId}
          role="cta"
          index={0}
          enabled={enableObjects}
          scrollContainerRef={scrollContainerRef}
        >
          <p className="font-mono text-[10px] tracking-[0.22em] text-[var(--inv-ink-muted)] uppercase">
            LOCATION · {venueShort}
          </p>
        </ThemeObjectReveal>

        <SectionStaggerContainer
          stagger={stagger}
          themeId={themeId}
          blockId="cover"
          defaultPreset="cinema"
          disabled={!enableObjects}
          scrollContainerRef={scrollContainerRef}
          className="mt-4 grid grid-cols-4 divide-x divide-[var(--inv-border)] border border-[var(--inv-border)] bg-[var(--inv-surface)] tabular-nums"
          aria-label="Hitung mundur hari pernikahan"
        >
          {[
            { label: 'HARI', value: countdown.days },
            { label: 'JAM', value: countdown.hours },
            { label: 'MENIT', value: countdown.minutes },
            { label: 'DETIK', value: countdown.seconds },
          ].map((item, idx) => (
            <StaggerItem key={item.label} index={idx} total={4}>
              <ThemeObjectReveal
                themeId={themeId}
                role="stat"
                index={idx}
                enabled={enableObjects}
                scrollContainerRef={scrollContainerRef}
                className="px-1.5 py-2.5 text-center"
              >
                <div
                  className="text-xl leading-none text-[var(--inv-ink)]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {String(item.value).padStart(2, '0')}
                </div>
                <div className="mt-1 font-mono text-[8px] tracking-[0.2em] text-[var(--inv-accent)]">
                  {item.label}
                </div>
              </ThemeObjectReveal>
            </StaggerItem>
          ))}
        </SectionStaggerContainer>
      </div>
    </div>
  );
};
