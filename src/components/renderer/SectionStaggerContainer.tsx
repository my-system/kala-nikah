import React, { createContext, useContext, useMemo, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import type { BlockType, ThemeId } from '../../types/invitation';
import {
  getStaggerChildProps,
  getStaggerContainerClasses,
  getStaggerContainerStyleVars,
  resolveStaggerConfig,
  type ResolvedStaggerConfig,
  type ResolvedStaggerPreset,
  type StaggerProp,
} from '../../utils/staggerChoreography';

interface StaggerContextValue {
  config: ResolvedStaggerConfig;
  isVisible: boolean;
}

const DEFAULT_STAGGER_CONTEXT: StaggerContextValue = {
  config: resolveStaggerConfig(false),
  isVisible: true,
};

const StaggerContext = createContext<StaggerContextValue>(DEFAULT_STAGGER_CONTEXT);

export function useSectionStagger(): StaggerContextValue {
  return useContext(StaggerContext);
}

export interface SectionStaggerContainerProps {
  /**
   * Framer-Motion-inspired stagger animation configuration:
   * - `boolean`: toggle with theme/section-aware rhythm
   * - `number`: shorthand for `staggerChildren` step in seconds
   * - `StaggerOptions`: full `{ staggerChildren, delayChildren, staggerDirection, maxSteps, preset, duration }`
   */
  stagger?: StaggerProp;
  themeId?: ThemeId;
  blockId?: BlockType;
  defaultPreset?: ResolvedStaggerPreset;
  /** Disables animations cleanly (e.g., Eco Mode, Studio Editor) */
  disabled?: boolean;
  /** Automatically apply CSS stagger transitions to direct DOM children */
  autoStaggerChildren?: boolean;
  /** Optional scroll container ref (Studio Editor / Landing sandbox) */
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  as?: 'div' | 'section' | 'ol' | 'ul' | 'footer';
  className?: string;
  style?: React.CSSProperties;
  'aria-label'?: string;
  children: React.ReactNode;
}

/**
 * Section-level choreography container that implements Framer Motion's
 * `staggerChildren` / `delayChildren` / `staggerDirection` concepts using
 * GPU-composited CSS classes (`.fm-stagger-container`, `.fm-stagger-visible`,
 * `.fm-stagger-hidden`, `.fm-stagger-preset-*`) and CSS custom properties.
 */
export const SectionStaggerContainer: React.FC<SectionStaggerContainerProps> = ({
  stagger = true,
  themeId,
  blockId,
  defaultPreset,
  disabled = false,
  autoStaggerChildren = false,
  scrollContainerRef,
  as = 'div',
  className = '',
  style,
  'aria-label': ariaLabel,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = disabled || Boolean(prefersReducedMotion);
  const containerRef = useRef<HTMLDivElement>(null);

  const config = useMemo(
    () =>
      resolveStaggerConfig(stagger, {
        themeId,
        blockId,
        isCalm,
        defaultPreset,
      }),
    [stagger, themeId, blockId, isCalm, defaultPreset]
  );

  // Trigger as soon as any pixel of the section container enters the viewport so
  // even tall mobile sections never stall in the hidden variant state.
  const inView = useInView(containerRef, {
    once: true,
    amount: 'some',
    ...(scrollContainerRef ? { root: scrollContainerRef } : {}),
  });

  const isVisible = !config.enabled || inView;
  const containerClasses = getStaggerContainerClasses(config, isVisible, autoStaggerChildren);
  const styleVars = getStaggerContainerStyleVars(config);

  const contextValue = useMemo<StaggerContextValue>(
    () => ({ config, isVisible }),
    [config, isVisible]
  );

  const mergedStyle: React.CSSProperties = {
    ...(styleVars as React.CSSProperties),
    ...style,
  };

  const commonProps = {
    ref: containerRef as React.Ref<never>,
    'aria-label': ariaLabel,
    'data-stagger-container': 'true',
    'data-stagger-enabled': config.enabled ? 'true' : 'false',
    'data-stagger-preset': config.preset,
    'data-stagger-state': isVisible ? 'visible' : 'hidden',
    'data-stagger-step-ms': String(Math.round(config.staggerChildren * 1000)),
    'data-stagger-direction': String(config.staggerDirection),
    className: `${containerClasses}${className ? ` ${className}` : ''}`,
    style: mergedStyle,
  };

  let element: React.ReactElement;
  switch (as) {
    case 'section':
      element = <section {...commonProps}>{children}</section>;
      break;
    case 'ol':
      element = <ol {...commonProps}>{children}</ol>;
      break;
    case 'ul':
      element = <ul {...commonProps}>{children}</ul>;
      break;
    case 'footer':
      element = <footer {...commonProps}>{children}</footer>;
      break;
    default:
      element = <div {...commonProps}>{children}</div>;
      break;
  }

  return <StaggerContext.Provider value={contextValue}>{element}</StaggerContext.Provider>;
};

export interface StaggerItemProps {
  /** Zero-based position of this child within its section stagger group */
  index: number;
  /** Optional total sibling count (required for accurate reverse `staggerDirection: -1`) */
  total?: number;
  as?: 'div' | 'li' | 'article';
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Child element participating in a parent `SectionStaggerContainer`'s CSS stagger sequence.
 */
export const StaggerItem: React.FC<StaggerItemProps> = ({
  index,
  total = 8,
  as = 'div',
  className = '',
  style,
  children,
}) => {
  const { config, isVisible } = useSectionStagger();
  const childSpec = getStaggerChildProps(index, total, config);

  const stateClass = !config.enabled
    ? 'fm-stagger-item-calm'
    : isVisible
    ? `fm-stagger-item-visible fm-stagger-preset-${config.preset}`
    : `fm-stagger-item-hidden fm-stagger-preset-${config.preset}`;

  const mergedClassName = `${childSpec.className} ${stateClass}${className ? ` ${className}` : ''}`;
  const mergedStyle: React.CSSProperties = {
    ...(childSpec.styleVars as React.CSSProperties),
    ...style,
  };

  if (as === 'li') {
    return (
      <li {...childSpec.dataAttributes} className={mergedClassName} style={mergedStyle}>
        {children}
      </li>
    );
  }
  if (as === 'article') {
    return (
      <article {...childSpec.dataAttributes} className={mergedClassName} style={mergedStyle}>
        {children}
      </article>
    );
  }
  return (
    <div {...childSpec.dataAttributes} className={mergedClassName} style={mergedStyle}>
      {children}
    </div>
  );
};
