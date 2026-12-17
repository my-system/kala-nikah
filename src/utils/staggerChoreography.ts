import type { BlockType, ThemeId } from '../types/invitation';
import {
  LAYAR_KISAH_SHUTTER_EASE,
  PENDOPO_CANDLELIGHT_EASE,
} from './cinematicStagedReveal';

export type StaggerPreset = 'auto' | 'editorial' | 'ceremonial' | 'cinema' | 'cascade' | 'calm';

export type ResolvedStaggerPreset = Exclude<StaggerPreset, 'auto'>;

export interface StaggerOptions {
  /** Enable or disable staggered child entry animations */
  enabled?: boolean;
  /** Framer-Motion-style interval between consecutive children in seconds (e.g. 0.08) */
  staggerChildren?: number;
  /** Framer-Motion-style initial delay before the first child enters in seconds (e.g. 0.06) */
  delayChildren?: number;
  /** Mirrors framer-motion `staggerDirection`: `1` (first-to-last) or `-1` (last-to-first) */
  staggerDirection?: 1 | -1;
  /** Maximum stagger step index before capping delay so long lists stay responsive */
  maxSteps?: number;
  /** Entry transition duration per child in seconds */
  duration?: number;
  /** Visual curve & motion signature preset */
  preset?: StaggerPreset;
}

/**
 * Public `stagger` animation prop supported across section containers and component renderers.
 * - `boolean`: toggle with theme- and section-aware defaults
 * - `number`: shorthand for `staggerChildren` in seconds (e.g. `0.09`)
 * - `StaggerOptions`: full framer-motion-inspired configuration
 */
export type StaggerProp = boolean | number | StaggerOptions;

export interface ResolvedStaggerConfig {
  readonly enabled: boolean;
  readonly preset: ResolvedStaggerPreset;
  readonly staggerChildren: number;
  readonly delayChildren: number;
  readonly staggerDirection: 1 | -1;
  readonly maxSteps: number;
  readonly duration: number;
  readonly easingCss: string;
}

export interface StaggerResolutionContext {
  themeId?: ThemeId;
  blockId?: BlockType;
  isCalm?: boolean;
  defaultPreset?: ResolvedStaggerPreset;
}

const PRESET_DEFAULTS: Record<
  ResolvedStaggerPreset,
  {
    staggerChildren: number;
    delayChildren: number;
    duration: number;
    easingCss: string;
  }
> = {
  editorial: {
    staggerChildren: 0.075,
    delayChildren: 0.05,
    duration: 0.62,
    easingCss: 'cubic-bezier(0.22, 1, 0.36, 1)',
  },
  ceremonial: {
    staggerChildren: 0.095,
    delayChildren: 0.08,
    duration: 0.78,
    easingCss: `cubic-bezier(${PENDOPO_CANDLELIGHT_EASE.join(', ')})`,
  },
  cinema: {
    staggerChildren: 0.07,
    delayChildren: 0.055,
    duration: 0.56,
    easingCss: `cubic-bezier(${LAYAR_KISAH_SHUTTER_EASE.join(', ')})`,
  },
  cascade: {
    staggerChildren: 0.085,
    delayChildren: 0.06,
    duration: 0.68,
    easingCss: 'cubic-bezier(0.19, 1, 0.22, 1)',
  },
  calm: {
    staggerChildren: 0,
    delayChildren: 0,
    duration: 0.01,
    easingCss: 'linear',
  },
};

const BLOCK_STAGGER_TUNING: Partial<
  Record<BlockType, { stepMultiplier: number; maxSteps: number; delayOffsetSec: number }>
> = {
  couple_profile: { stepMultiplier: 1.05, maxSteps: 6, delayOffsetSec: 0.02 },
  event_schedule: { stepMultiplier: 1.1, maxSteps: 6, delayOffsetSec: 0.03 },
  gallery: { stepMultiplier: 0.78, maxSteps: 8, delayOffsetSec: 0.01 },
  love_story: { stepMultiplier: 1.0, maxSteps: 7, delayOffsetSec: 0.02 },
  digital_envelope: { stepMultiplier: 0.92, maxSteps: 6, delayOffsetSec: 0.02 },
  rsvp_wishes: { stepMultiplier: 0.72, maxSteps: 8, delayOffsetSec: 0.01 },
};

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Selects a harmonious default stagger preset matching a theme's motion identity.
 */
export function resolveThemeStaggerPreset(themeId?: ThemeId): ResolvedStaggerPreset {
  switch (themeId) {
    case 'pendopo-cahaya-cinematic':
    case 'istana-kaca-botani':
    case 'keraton-jawa-25d':
    case 'exclusive-3d-royal':
      return 'ceremonial';
    case 'layar-kisah-cinema':
    case 'editorial-monokrom':
      return 'cinema';
    case 'ranah-minang-diorama':
    case 'floral-garden-25d':
    case 'adat-sunda-melati':
    case 'adat-bali-pawiwahan':
    case 'adat-minang-emas':
      return 'cascade';
    default:
      return 'editorial';
  }
}

/**
 * Normalizes any `StaggerProp` (`boolean | number | StaggerOptions | undefined`) into
 * a deterministic `ResolvedStaggerConfig` respecting theme, section block, and calm/eco mode.
 */
export function resolveStaggerConfig(
  stagger: StaggerProp | undefined,
  context: StaggerResolutionContext = {}
): ResolvedStaggerConfig {
  const { themeId, blockId, isCalm = false, defaultPreset } = context;

  const calmConfig: ResolvedStaggerConfig = {
    enabled: false,
    preset: 'calm',
    staggerChildren: 0,
    delayChildren: 0,
    staggerDirection: 1,
    maxSteps: 0,
    duration: 0.01,
    easingCss: PRESET_DEFAULTS.calm.easingCss,
  };

  if (isCalm || stagger === false) {
    return calmConfig;
  }

  const opts: StaggerOptions =
    typeof stagger === 'number'
      ? { enabled: stagger > 0, staggerChildren: stagger }
      : typeof stagger === 'object' && stagger !== null
      ? stagger
      : { enabled: true };

  if (opts.enabled === false || opts.preset === 'calm') {
    return calmConfig;
  }

  const resolvedPreset: ResolvedStaggerPreset =
    opts.preset && opts.preset !== 'auto'
      ? opts.preset
      : defaultPreset ?? resolveThemeStaggerPreset(themeId);

  const presetBase = PRESET_DEFAULTS[resolvedPreset];
  const blockTuning = blockId ? BLOCK_STAGGER_TUNING[blockId] : undefined;

  const computedStep =
    opts.staggerChildren !== undefined
      ? clampNumber(opts.staggerChildren, 0.015, 0.35)
      : Number(
          (presetBase.staggerChildren * (blockTuning?.stepMultiplier ?? 1)).toFixed(3)
        );

  const computedDelayChildren =
    opts.delayChildren !== undefined
      ? clampNumber(opts.delayChildren, 0, 0.6)
      : Number((presetBase.delayChildren + (blockTuning?.delayOffsetSec ?? 0)).toFixed(3));

  const computedDuration =
    opts.duration !== undefined
      ? clampNumber(opts.duration, 0.18, 1.4)
      : presetBase.duration;

  const computedMaxSteps =
    opts.maxSteps !== undefined
      ? Math.max(1, Math.min(20, Math.floor(opts.maxSteps)))
      : blockTuning?.maxSteps ?? 7;

  return {
    enabled: true,
    preset: resolvedPreset,
    staggerChildren: computedStep,
    delayChildren: computedDelayChildren,
    staggerDirection: opts.staggerDirection === -1 ? -1 : 1,
    maxSteps: computedMaxSteps,
    duration: computedDuration,
    easingCss: presetBase.easingCss,
  };
}

/**
 * Computes the exact entry delay (in seconds) for a child element at `index`,
 * following Framer Motion's `delayChildren + effectiveIndex * staggerChildren` model.
 */
export function computeStaggerChildDelay(
  index: number,
  totalChildren: number,
  config: ResolvedStaggerConfig
): number {
  if (!config.enabled) return 0;
  const safeTotal = Math.max(1, Math.floor(totalChildren));
  const clampedIndex = Math.max(0, Math.min(Math.floor(index), safeTotal - 1));
  const directionalIndex =
    config.staggerDirection === -1 ? safeTotal - 1 - clampedIndex : clampedIndex;
  const cappedStep = Math.min(directionalIndex, config.maxSteps);
  return Number((config.delayChildren + cappedStep * config.staggerChildren).toFixed(3));
}

/**
 * Generates Framer-Motion-inspired CSS classes for a section stagger container.
 */
export function getStaggerContainerClasses(
  config: ResolvedStaggerConfig,
  isVisible: boolean,
  autoStaggerChildren = false
): string {
  const classes = [
    'fm-stagger-container',
    `fm-stagger-preset-${config.preset}`,
    `fm-stagger-dir-${config.staggerDirection === -1 ? 'reverse' : 'forward'}`,
    !config.enabled || isVisible ? 'fm-stagger-visible' : 'fm-stagger-hidden',
  ];
  if (autoStaggerChildren && config.enabled) {
    classes.push('fm-stagger-auto-children');
  }
  return classes.join(' ');
}

/**
 * Builds deterministic CSS custom properties for a section stagger container.
 */
export function getStaggerContainerStyleVars(
  config: ResolvedStaggerConfig
): Record<string, string> {
  return {
    '--fm-stagger-step': `${Math.round(config.staggerChildren * 1000)}ms`,
    '--fm-stagger-delay-children': `${Math.round(config.delayChildren * 1000)}ms`,
    '--fm-stagger-duration': `${Math.round(config.duration * 1000)}ms`,
    '--fm-stagger-ease': config.easingCss,
  };
}

/**
 * Builds deterministic CSS classes, custom properties, and inspection attributes for a staggered child item.
 */
export function getStaggerChildProps(
  index: number,
  totalChildren: number,
  config: ResolvedStaggerConfig
): {
  className: string;
  delaySec: number;
  styleVars: Record<string, string>;
  dataAttributes: {
    'data-stagger-item': 'true';
    'data-stagger-index': number;
    'data-stagger-delay-ms': number;
  };
} {
  const delaySec = computeStaggerChildDelay(index, totalChildren, config);
  const delayMs = Math.round(delaySec * 1000);
  const safeIndex = Math.max(0, Math.floor(index));

  return {
    className: config.enabled ? 'fm-stagger-item' : 'fm-stagger-item fm-stagger-item-calm',
    delaySec,
    styleVars: {
      '--fm-stagger-index': String(safeIndex),
      '--fm-stagger-delay': `${delayMs}ms`,
    },
    dataAttributes: {
      'data-stagger-item': 'true',
      'data-stagger-index': safeIndex,
      'data-stagger-delay-ms': delayMs,
    },
  };
}
