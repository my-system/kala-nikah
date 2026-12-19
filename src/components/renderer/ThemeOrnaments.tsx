import React from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { PhotoCropMode, ThemeManifest } from '../../types/invitation';

interface CornerProps {
  theme: ThemeManifest;
  className?: string;
}

export function getPhotoCropObjectClass(cropMode?: PhotoCropMode): string {
  if (cropMode === 'center') return 'object-center';
  if (cropMode === 'top') return 'object-top';
  // Default 'auto_face': frames portrait faces cleanly on narrow mobile viewports
  return 'object-[50%_20%]';
}

/**
 * Single corner SVG ornament mirrored across all 4 corners using CSS scaleX(-1)/scaleY(-1).
 */
export function ThemeCornerOrnament({ theme, className = '' }: CornerProps) {
  if (theme.id === 'keraton-jawa-25d') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        <path
          d="M4 76V18C4 10.268 10.268 4 18 4H76"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
        <path
          d="M12 64V22C12 16.477 16.477 12 22 12H64"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        <path
          d="M16 32C22 24 28 20 38 18C28 26 24 32 22 42C20 36 18 34 16 32Z"
          fill="currentColor"
          fillOpacity="0.45"
        />
        <circle cx="14" cy="14" r="3" fill="currentColor" fillOpacity="0.7" />
      </svg>
    );
  }

  if (theme.id === 'islami-syari') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        <path
          d="M4 72V24C4 12.954 12.954 4 24 4H72"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeOpacity="0.55"
        />
        <path
          d="M12 52C12 29.909 29.909 12 52 12"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
          strokeOpacity="0.45"
        />
        <path
          d="M20 20L26 14L32 20L26 26L20 20Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeOpacity="0.65"
        />
      </svg>
    );
  }

  if (theme.id === 'floral-garden-25d') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        <path
          d="M6 68C10 42 22 22 48 12C56 9 64 8 72 8"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.55"
        />
        <path
          d="M20 40C14 34 14 25 22 22C25 30 24 35 20 40Z"
          fill="currentColor"
          fillOpacity="0.28"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
        <path
          d="M36 22C34 14 40 9 48 11C45 18 41 21 36 22Z"
          fill="currentColor"
          fillOpacity="0.24"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
        <circle cx="15" cy="15" r="2.5" fill="currentColor" fillOpacity="0.5" />
      </svg>
    );
  }

  if (theme.id === 'adat-minang-emas' || theme.id === 'ranah-minang-diorama') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        <path
          d="M4 76V12L12 4H76"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeOpacity="0.7"
        />
        <path
          d="M11 64V18L18 11H64"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.5"
        />
        <path
          d="M18 18L30 18L18 30Z"
          fill="currentColor"
          fillOpacity="0.4"
        />
        <path
          d="M28 28L34 22L40 28L34 34Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeOpacity="0.65"
        />
      </svg>
    );
  }

  if (theme.id === 'exclusive-3d-royal') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        <path
          d="M4 76V16C4 9.373 9.373 4 16 4H76"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeOpacity="0.75"
        />
        <path
          d="M10 66V20C10 14.477 14.477 10 20 10H66"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.5"
        />
        <path
          d="M16 16L22 10L28 16L22 22L16 16Z"
          fill="currentColor"
          fillOpacity="0.55"
        />
        <circle cx="38" cy="10" r="1.8" fill="currentColor" fillOpacity="0.65" />
        <circle cx="10" cy="38" r="1.8" fill="currentColor" fillOpacity="0.65" />
      </svg>
    );
  }

  if (theme.id === 'adat-sunda-melati') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        {/* Lekuk Siger Sunda */}
        <path
          d="M5 72C5 44 12 22 24 12C34 4 50 5 74 5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeOpacity="0.62"
        />
        <path
          d="M12 58C14 38 22 24 38 15C46 11 56 10 66 10"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.4"
        />
        {/* Ronce Melati */}
        <circle cx="18" cy="22" r="2.6" fill="currentColor" fillOpacity="0.55" />
        <circle cx="14" cy="31" r="2.2" fill="currentColor" fillOpacity="0.4" />
        <circle cx="12" cy="40" r="1.9" fill="currentColor" fillOpacity="0.32" />
        <path
          d="M24 15C28 11 33 11 36 15C32 19 28 19 24 15Z"
          fill="currentColor"
          fillOpacity="0.32"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeOpacity="0.6"
        />
      </svg>
    );
  }

  if (theme.id === 'adat-bali-pawiwahan') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        {/* Ukiran geometris Patra Bali bertingkat */}
        <path
          d="M4 76V16H10V10H16V4H76"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeOpacity="0.72"
        />
        <path
          d="M12 64V22H18V18H22V12H64"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.48"
        />
        <path
          d="M22 22L30 16L36 22L30 28L22 22Z"
          fill="currentColor"
          fillOpacity="0.42"
        />
        <path
          d="M16 34L22 28L28 34L22 40L16 34Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.62"
        />
        <circle cx="16" cy="16" r="2.2" fill="currentColor" fillOpacity="0.75" />
      </svg>
    );
  }

  if (theme.id === 'pendopo-cahaya-cinematic') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        {/* Ukiran sudut Pendopo Cahaya emas sampanye */}
        <path
          d="M4 76V16C4 9.373 9.373 4 16 4H76"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeOpacity="0.78"
        />
        <path
          d="M11 62V20C11 15.029 15.029 11 20 11H62"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.48"
        />
        <path
          d="M16 16L24 10L30 16L24 22L16 16Z"
          fill="currentColor"
          fillOpacity="0.45"
        />
        <path
          d="M16 32C21 25 27 20 35 17C28 24 24 30 22 38C20 34 18 33 16 32Z"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeOpacity="0.68"
        />
        <circle cx="11" cy="11" r="2.1" fill="currentColor" fillOpacity="0.82" />
      </svg>
    );
  }

  if (theme.id === 'istana-kaca-botani') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        {/* Wrought-iron Victorian glasshouse conservatory corner scroll & orchid leaf */}
        <path
          d="M4 76V20C4 11.163 11.163 4 20 4H76"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeOpacity="0.78"
        />
        <path
          d="M11 64V22C11 15.925 15.925 11 22 11H64"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeOpacity="0.46"
        />
        <path
          d="M16 40C16 26 26 16 40 16"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeOpacity="0.65"
        />
        <path
          d="M17 17C22 14 27 16 28 21C23 24 18 22 17 17Z"
          fill="currentColor"
          fillOpacity="0.34"
          stroke="currentColor"
          strokeWidth="0.8"
        />
        <circle cx="12" cy="12" r="2" fill="currentColor" fillOpacity="0.85" />
      </svg>
    );
  }

  if (theme.id === 'editorial-monokrom' || theme.id === 'layar-kisah-cinema') {
    return (
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
        {/* Garis siku bingkai majalah minimalis presisi */}
        <path
          d="M6 56V6H56"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeOpacity="0.68"
        />
        <path
          d="M12 36V12H36"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
        <rect x="6" y="6" width="3.5" height="3.5" fill="currentColor" fillOpacity="0.75" />
      </svg>
    );
  }

  // Minimalis Japandi
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <path
        d="M6 52V14C6 9.582 9.582 6 14 6H52"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.4"
      />
      <circle cx="14" cy="14" r="2" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}

const ORNAMENT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function AnimatedCornerOrnaments({
  theme,
  enableParallax,
}: {
  theme: ThemeManifest;
  enableParallax: boolean;
}) {
  const { scrollY } = useScroll();
  const topY = useTransform(scrollY, [0, 1200], [-10, 10]);
  const bottomY = useTransform(scrollY, [0, 1200], [10, -10]);
  const isFloral = theme.id === 'floral-garden-25d' || theme.id === 'adat-sunda-melati';
  const sizeClass = 'pointer-events-none absolute w-11 h-11 text-[var(--inv-accent)]';
  const swayClass = isFloral ? 'animate-botanical-sway' : '';

  return (
    <div
      aria-hidden="true"
      data-parallax={enableParallax ? 'active' : undefined}
      data-corners-animated="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.div
        style={enableParallax ? { y: topY } : undefined}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.05, ease: ORNAMENT_EASE }}
          className={`${sizeClass} top-2.5 left-2.5`}
        >
          <ThemeCornerOrnament theme={theme} className={`h-full w-full ${swayClass}`} />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.14, ease: ORNAMENT_EASE }}
          className={`${sizeClass} top-2.5 right-2.5 -scale-x-100`}
        >
          <ThemeCornerOrnament theme={theme} className={`h-full w-full ${swayClass}`} />
        </motion.div>
      </motion.div>
      <motion.div
        style={enableParallax ? { y: bottomY } : undefined}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.22, ease: ORNAMENT_EASE }}
          className={`${sizeClass} bottom-2.5 left-2.5 -scale-y-100`}
        >
          <ThemeCornerOrnament theme={theme} className={`h-full w-full ${swayClass}`} />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.3, ease: ORNAMENT_EASE }}
          className={`${sizeClass} bottom-2.5 right-2.5 -scale-x-100 -scale-y-100`}
        >
          <ThemeCornerOrnament theme={theme} className={`h-full w-full ${swayClass}`} />
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Renders 4 mirrored corner ornaments using CSS transforms (scaleX(-1) / scaleY(-1)),
 * with optional scale+fade entrance, botanical sway, and 2.5D vertical parallax.
 */
export function ThemeCornerFrame({
  theme,
  animated = false,
  enableParallax = false,
}: {
  theme: ThemeManifest;
  animated?: boolean;
  enableParallax?: boolean;
}) {
  if (animated || enableParallax) {
    return (
      <AnimatedCornerOrnaments
        theme={theme}
        enableParallax={enableParallax || animated}
      />
    );
  }

  const sizeClass = 'pointer-events-none absolute w-11 h-11 text-[var(--inv-accent)]';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <ThemeCornerOrnament theme={theme} className={`${sizeClass} top-2.5 left-2.5`} />
      <ThemeCornerOrnament
        theme={theme}
        className={`${sizeClass} top-2.5 right-2.5 -scale-x-100`}
      />
      <ThemeCornerOrnament
        theme={theme}
        className={`${sizeClass} bottom-2.5 left-2.5 -scale-y-100`}
      />
      <ThemeCornerOrnament
        theme={theme}
        className={`${sizeClass} bottom-2.5 right-2.5 -scale-x-100 -scale-y-100`}
      />
    </div>
  );
}

function ThemeSectionDividerSvg({ theme }: { theme: ThemeManifest }) {
  if (
    theme.id === 'keraton-jawa-25d' ||
    theme.id === 'adat-minang-emas' ||
    theme.id === 'ranah-minang-diorama'
  ) {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="8" y1="13" x2="86" y2="13" stroke="currentColor" strokeOpacity="0.45" />
        <line x1="134" y1="13" x2="212" y2="13" stroke="currentColor" strokeOpacity="0.45" />
        <path
          d="M110 2L123 13L110 24L97 13L110 2Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.16"
        />
        <circle cx="110" cy="13" r="3" fill="currentColor" />
      </svg>
    );
  }

  if (theme.id === 'floral-garden-25d') {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="14" y1="13" x2="86" y2="13" stroke="currentColor" strokeOpacity="0.35" />
        <line x1="134" y1="13" x2="206" y2="13" stroke="currentColor" strokeOpacity="0.35" />
        <path
          d="M94 13C100 7 105 7 110 13C105 19 100 19 94 13Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M126 13C120 7 115 7 110 13C115 19 120 19 126 13Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="110" cy="13" r="2.5" fill="currentColor" />
      </svg>
    );
  }

  if (theme.id === 'exclusive-3d-royal') {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="10" y1="13" x2="82" y2="13" stroke="currentColor" strokeOpacity="0.5" />
        <line x1="138" y1="13" x2="210" y2="13" stroke="currentColor" strokeOpacity="0.5" />
        <path
          d="M96 13L110 4L124 13L110 22L96 13Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <circle cx="88" cy="13" r="1.8" fill="currentColor" />
        <circle cx="132" cy="13" r="1.8" fill="currentColor" />
        <circle cx="110" cy="13" r="2.4" fill="currentColor" />
      </svg>
    );
  }

  if (theme.id === 'islami-syari') {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="12" y1="13" x2="90" y2="13" stroke="currentColor" strokeOpacity="0.35" />
        <line x1="130" y1="13" x2="208" y2="13" stroke="currentColor" strokeOpacity="0.35" />
        <path
          d="M110 4L114 9L120 13L114 17L110 22L106 17L100 13L106 9L110 4Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.14"
        />
      </svg>
    );
  }

  if (theme.id === 'adat-sunda-melati') {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="12" y1="15" x2="78" y2="15" stroke="currentColor" strokeOpacity="0.4" />
        <line x1="142" y1="15" x2="208" y2="15" stroke="currentColor" strokeOpacity="0.4" />
        {/* Mahkota Siger Sunda */}
        <path
          d="M84 18C92 16 96 10 101 12L110 3L119 12C124 10 128 16 136 18C126 20 118 19 110 21C102 19 94 20 84 18Z"
          stroke="currentColor"
          strokeWidth="1.15"
          fill="currentColor"
          fillOpacity="0.16"
        />
        <circle cx="110" cy="13" r="2.2" fill="currentColor" />
      </svg>
    );
  }

  if (theme.id === 'adat-bali-pawiwahan') {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="10" y1="13" x2="78" y2="13" stroke="currentColor" strokeOpacity="0.48" />
        <line x1="142" y1="13" x2="210" y2="13" stroke="currentColor" strokeOpacity="0.48" />
        {/* Ornamen berlian patra Bali bertingkat */}
        <path
          d="M92 13L101 6L110 2L119 6L128 13L119 20L110 24L101 20L92 13Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.16"
        />
        <path
          d="M102 13L110 7L118 13L110 19L102 13Z"
          stroke="currentColor"
          strokeWidth="0.9"
          fill="currentColor"
          fillOpacity="0.22"
        />
        <circle cx="84" cy="13" r="1.8" fill="currentColor" />
        <circle cx="136" cy="13" r="1.8" fill="currentColor" />
      </svg>
    );
  }

  if (theme.id === 'pendopo-cahaya-cinematic') {
    return (
      <svg
        viewBox="0 0 220 26"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="8" y1="13" x2="84" y2="13" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.48" />
        <line x1="136" y1="13" x2="212" y2="13" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.48" />
        <path
          d="M110 2 L117 10 L122 18 L110 23 L98 18 L103 10 Z"
          stroke="currentColor"
          strokeWidth="1.15"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <circle cx="91" cy="13" r="1.6" fill="currentColor" fillOpacity="0.8" />
        <circle cx="129" cy="13" r="1.6" fill="currentColor" fillOpacity="0.8" />
      </svg>
    );
  }

  if (theme.id === 'istana-kaca-botani') {
    return (
      <svg
        viewBox="0 0 220 28"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-6 w-48 text-[var(--inv-accent)]"
      >
        <line x1="8" y1="16" x2="82" y2="16" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.48" />
        <line x1="138" y1="16" x2="212" y2="16" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.48" />
        <path
          d="M92 20 C94 9 101 4 110 4 C119 4 126 9 128 20 Z"
          stroke="currentColor"
          strokeWidth="1.1"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <line x1="110" y1="4" x2="110" y2="20" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.65" />
        <circle cx="88" cy="16" r="1.6" fill="currentColor" fillOpacity="0.8" />
        <circle cx="132" cy="16" r="1.6" fill="currentColor" fillOpacity="0.8" />
      </svg>
    );
  }

  if (theme.id === 'layar-kisah-cinema') {
    return (
      <svg
        viewBox="0 0 220 20"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-4 w-48 text-[var(--inv-accent)]"
      >
        <line x1="6" y1="10" x2="80" y2="10" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.42" />
        <rect x="86" y="4" width="48" height="12" rx="1.5" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.72" />
        <rect x="91" y="6.5" width="4" height="7" fill="currentColor" fillOpacity="0.45" />
        <rect x="108" y="6.5" width="4" height="7" fill="currentColor" fillOpacity="0.8" />
        <rect x="125" y="6.5" width="4" height="7" fill="currentColor" fillOpacity="0.45" />
        <line x1="140" y1="10" x2="214" y2="10" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.42" />
      </svg>
    );
  }

  if (theme.id === 'editorial-monokrom') {
    return (
      <svg
        viewBox="0 0 200 18"
        fill="none"
        aria-hidden="true"
        className="mx-auto my-3 h-4 w-44 text-[var(--inv-accent)]"
      >
        <line x1="6" y1="9" x2="88" y2="9" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.45" />
        <rect x="96.5" y="5.5" width="7" height="7" stroke="currentColor" strokeWidth="1" />
        <line x1="112" y1="9" x2="194" y2="9" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.45" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 18"
      fill="none"
      aria-hidden="true"
      className="mx-auto my-3 h-4 w-36 text-[var(--inv-accent)]"
    >
      <line x1="8" y1="9" x2="76" y2="9" stroke="currentColor" strokeOpacity="0.3" />
      <circle cx="90" cy="9" r="2.5" fill="currentColor" fillOpacity="0.6" />
      <line x1="104" y1="9" x2="172" y2="9" stroke="currentColor" strokeOpacity="0.3" />
    </svg>
  );
}

/**
 * Section divider SVG using currentColor with optional viewport scaleX reveal.
 */
export function ThemeSectionDivider({
  theme,
  animated = true,
}: {
  theme: ThemeManifest;
  animated?: boolean;
}) {
  if (!animated) {
    return <ThemeSectionDividerSvg theme={theme} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scaleX: 0.45 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.7, ease: ORNAMENT_EASE }}
      className="origin-center"
    >
      <ThemeSectionDividerSvg theme={theme} />
    </motion.div>
  );
}

function ParallaxPatternLayer({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 1600], [-14, 14]);

  return (
    <div
      aria-hidden="true"
      data-parallax="active"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.div
        style={{ y }}
        className="pointer-events-none absolute -inset-y-4 inset-x-0 will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

function ThemeBackgroundPatternSvg({ theme }: { theme: ThemeManifest }) {
  const patternId = `pattern-${theme.id}`;

  if (theme.patternType === 'batik-parang') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.075]"
      >
        <defs>
          <pattern id={patternId} width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M0 48L24 24M24 48L48 24M0 24L24 0M24 24L48 0"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M10 38C14 34 18 34 22 30M26 22C30 18 34 18 38 14"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <circle cx="12" cy="12" r="1.4" fill="currentColor" />
            <circle cx="36" cy="36" r="1.4" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'arabesque-grid') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.06]"
      >
        <defs>
          <pattern id={patternId} width="56" height="56" patternUnits="userSpaceOnUse">
            <path
              d="M28 4L52 28L28 52L4 28Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <circle cx="28" cy="28" r="8" fill="none" stroke="currentColor" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'floral-vine') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.065]"
      >
        <defs>
          <pattern id={patternId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M0 32C16 16 48 48 64 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <path
              d="M22 24C26 18 32 18 34 24C30 28 26 28 22 24Z"
              fill="currentColor"
              fillOpacity="0.4"
            />
            <circle cx="48" cy="40" r="1.8" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'songket-diamond') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.08]"
      >
        <defs>
          <pattern id={patternId} width="44" height="44" patternUnits="userSpaceOnUse">
            <path
              d="M22 2L42 22L22 42L2 22Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <path
              d="M22 10L34 22L22 34L10 22Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeDasharray="2 2"
            />
            <circle cx="22" cy="22" r="1.8" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'royal-filigree') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.07]"
      >
        <defs>
          <pattern id={patternId} width="60" height="60" patternUnits="userSpaceOnUse">
            <path
              d="M30 0V60M0 30H60"
              stroke="currentColor"
              strokeWidth="0.5"
              strokeOpacity="0.6"
            />
            <path
              d="M30 14L46 30L30 46L14 30Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.85"
            />
            <circle cx="30" cy="30" r="2" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'mega-mendung') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.065]"
      >
        <defs>
          <pattern id={patternId} width="72" height="44" patternUnits="userSpaceOnUse">
            <path
              d="M4 28C10 20 20 20 26 24C32 14 44 14 50 22C56 18 64 20 68 28C60 32 14 32 4 28Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.95"
            />
            <path
              d="M14 28C20 23 30 23 36 26C42 20 52 21 58 28"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeOpacity="0.7"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'patra-bali') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.075]"
      >
        <defs>
          <pattern id={patternId} width="52" height="52" patternUnits="userSpaceOnUse">
            <path
              d="M26 4L48 26L26 48L4 26Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <path
              d="M26 12L34 18L40 26L34 34L26 40L18 34L12 26L18 18Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
            />
            <circle cx="26" cy="26" r="2.2" fill="currentColor" />
            <circle cx="4" cy="4" r="1.2" fill="currentColor" />
            <circle cx="48" cy="48" r="1.2" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  if (theme.patternType === 'editorial-grid') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.05]"
      >
        <defs>
          <pattern id={patternId} width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M48 0H0V48"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.65"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-[var(--inv-accent)] opacity-[0.04]"
    >
      <defs>
        <pattern id={patternId} width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="1" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

/**
 * Seamless background SVG pattern per theme with optional lightweight 2.5D parallax.
 */
export function ThemeBackgroundPattern({
  theme,
  enableParallax = false,
}: {
  theme: ThemeManifest;
  enableParallax?: boolean;
}) {
  if (enableParallax) {
    return (
      <ParallaxPatternLayer>
        <ThemeBackgroundPatternSvg theme={theme} />
      </ParallaxPatternLayer>
    );
  }
  return <ThemeBackgroundPatternSvg theme={theme} />;
}

/**
 * Subtle floating SVG petals or antique gold dust particles with foreground/background 2.5D depth.
 * Sticky viewport layer follows the guest throughout the entire invitation scroll.
 * Automatically disabled when ecoMode is active or theme.particlesType === 'none'.
 */
const PARTICLE_SEEDS = [
  { left: '6%', delay: '0s', duration: '9.2s', size: 14, opacity: 0.52, depth: 'fg' },
  { left: '15%', delay: '3.1s', duration: '13.5s', size: 8, opacity: 0.24, depth: 'bg' },
  { left: '24%', delay: '1.6s', duration: '10.8s', size: 12, opacity: 0.44, depth: 'fg' },
  { left: '34%', delay: '5.2s', duration: '14.6s', size: 9, opacity: 0.26, depth: 'bg' },
  { left: '45%', delay: '0.7s', duration: '9.8s', size: 15, opacity: 0.5, depth: 'fg' },
  { left: '56%', delay: '4.1s', duration: '13.9s', size: 8, opacity: 0.22, depth: 'bg' },
  { left: '66%', delay: '2.3s', duration: '11.4s', size: 13, opacity: 0.46, depth: 'fg' },
  { left: '75%', delay: '6.0s', duration: '15s', size: 9, opacity: 0.25, depth: 'bg' },
  { left: '84%', delay: '1.1s', duration: '10.2s', size: 13, opacity: 0.48, depth: 'fg' },
  { left: '92%', delay: '3.8s', duration: '12.6s', size: 10, opacity: 0.3, depth: 'bg' },
] as const;

export function ThemeFloatingParticles({
  type = 'none',
  disabled = false,
  viewportFixed = false,
}: {
  type?: ThemeManifest['particlesType'];
  disabled?: boolean;
  viewportFixed?: boolean;
}) {
  if (disabled || !type || type === 'none') return null;

  return (
    <div
      aria-hidden="true"
      data-testid="theme-floating-particles"
      className={
        viewportFixed
          ? 'pointer-events-none fixed inset-x-0 top-0 z-[15] mx-auto h-[100svh] w-full max-w-[430px] overflow-hidden'
          : 'pointer-events-none sticky top-0 z-10 -mb-[100svh] h-[100svh] w-full overflow-hidden'
      }
    >
      {PARTICLE_SEEDS.map((p, idx) => (
        <span
          key={idx}
          data-particle-depth={p.depth}
          className={`animate-float-particle absolute -top-6 text-[var(--inv-accent)] ${
            p.depth === 'bg' ? 'blur-[0.6px]' : ''
          }`}
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          {type === 'petals' ? (
            <svg width={p.size} height={p.size} viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1C11.5 3.5 14 7.5 11.5 12C9.5 15 6.5 15 4.5 12C2 7.5 4.5 3.5 8 1Z"
                fill="currentColor"
                fillOpacity={p.opacity}
              />
            </svg>
          ) : (
            <svg width={p.size} height={p.size} viewBox="0 0 14 14" fill="none">
              <path
                d="M7 0.5L8.7 5.3L13.5 7L8.7 8.7L7 13.5L5.3 8.7L0.5 7L5.3 5.3L7 0.5Z"
                fill="currentColor"
                fillOpacity={p.opacity}
              />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}

/**
 * Decorative Bismillah Calligraphy SVG Header for Islami Syar'i Elegan theme.
 */
export function BismillahHeaderSvg() {
  return (
    <div className="mb-3 flex flex-col items-center">
      <svg
        viewBox="0 0 280 56"
        fill="none"
        role="img"
        aria-label="Bismillahirrahmanirrahim"
        className="h-11 w-56 text-[var(--inv-accent)]"
      >
        <path
          d="M24 34C40 16 62 12 88 18C106 22 124 14 140 14C156 14 174 22 192 18C218 12 240 16 256 34"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.4"
        />
        <text
          x="140"
          y="36"
          textAnchor="middle"
          fill="currentColor"
          fontSize="24"
          fontFamily="Georgia, 'Times New Roman', serif"
        >
          بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم
        </text>
        <circle cx="140" cy="48" r="2" fill="currentColor" fillOpacity="0.6" />
        <line x1="92" y1="48" x2="132" y2="48" stroke="currentColor" strokeOpacity="0.35" />
        <line x1="148" y1="48" x2="188" y2="48" stroke="currentColor" strokeOpacity="0.35" />
      </svg>
    </div>
  );
}

/**
 * Arch-masked visual container supporting all 6 theme arch shapes + Smart Face-Crop Positioner.
 */
export function ThemeArchPhoto({
  theme,
  src,
  alt,
  hidePhoto,
  monogram,
  cropMode = 'auto_face',
  animated = false,
}: {
  theme: ThemeManifest;
  src: string;
  alt: string;
  hidePhoto: boolean;
  monogram: string;
  cropMode?: PhotoCropMode;
  animated?: boolean;
}) {
  const clipStyle: React.CSSProperties =
    theme.archShape === 'gunungan-arch'
      ? {
          clipPath:
            'polygon(50% 0%, 74% 11%, 91% 28%, 100% 48%, 100% 100%, 0% 100%, 0% 48%, 9% 28%, 26% 11%)',
        }
      : theme.archShape === 'islamic-dome'
      ? {
          clipPath:
            'polygon(50% 0%, 66% 10%, 82% 24%, 94% 42%, 100% 56%, 100% 100%, 0% 100%, 0% 56%, 6% 42%, 18% 24%, 34% 10%)',
        }
      : theme.archShape === 'gonjong-arch'
      ? {
          clipPath:
            'polygon(0% 18%, 22% 8%, 50% 0%, 78% 8%, 100% 18%, 95% 100%, 5% 100%)',
        }
      : theme.archShape === 'siger-arch'
      ? {
          clipPath:
            'polygon(50% 0%, 62% 11%, 78% 12%, 94% 28%, 100% 48%, 100% 100%, 0% 100%, 0% 48%, 6% 28%, 22% 12%, 38% 11%)',
        }
      : theme.archShape === 'candi-bentar'
      ? {
          clipPath:
            'polygon(50% 0%, 64% 10%, 74% 10%, 84% 22%, 92% 22%, 100% 36%, 100% 100%, 0% 100%, 0% 36%, 8% 22%, 16% 22%, 26% 10%, 36% 10%)',
        }
      : theme.archShape === 'editorial-frame'
      ? {
          borderRadius: '4px',
        }
      : theme.archShape === 'royal-arch'
      ? {
          borderRadius: '110px 110px 14px 14px',
        }
      : theme.archShape === 'botanical-arch'
      ? {
          borderRadius: '140px 140px 26px 26px',
        }
      : {
          borderRadius: '9999px 9999px 18px 18px',
        };

  const isPolygonArch =
    theme.archShape === 'gunungan-arch' ||
    theme.archShape === 'islamic-dome' ||
    theme.archShape === 'gonjong-arch' ||
    theme.archShape === 'siger-arch' ||
    theme.archShape === 'candi-bentar';

  const polygonPoints =
    theme.archShape === 'gunungan-arch'
      ? '50,1.5 73.5,12 90,28.5 98.5,48 98.5,98.5 1.5,98.5 1.5,48 10,28.5 26.5,12'
      : theme.archShape === 'islamic-dome'
      ? '50,1.5 65.5,11 81.5,24.5 93,42 98.5,56 98.5,98.5 1.5,98.5 1.5,56 7,42 18.5,24.5 34.5,11'
      : theme.archShape === 'siger-arch'
      ? '50,1.5 62,12 77.5,13 93,28.5 98.5,48 98.5,98.5 1.5,98.5 1.5,48 7,28.5 22.5,13 38,12'
      : theme.archShape === 'candi-bentar'
      ? '50,1.5 63.5,11 73.5,11 83.5,23 91.5,23 98.5,36.5 98.5,98.5 1.5,98.5 1.5,36.5 8.5,23 16.5,23 26.5,11 36.5,11'
      : '2,18.5 22,9 50,1.5 78,9 98,18.5 93.5,98.5 6.5,98.5';

  const photoElement = (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={
        src.includes('wedding_cover_royal3d')
          ? 'h-full w-full origin-right scale-[2.08] object-cover object-right transition-transform duration-700 ease-out group-hover/arch:scale-[2.14]'
          : `h-full w-full object-cover transition-transform duration-700 ease-out group-hover/arch:scale-[1.03] ${getPhotoCropObjectClass(cropMode)}`
      }
    />
  );

  return (
    <div className="group/arch relative mx-auto w-48 sm:w-52">
      {/* Outer Boutique Hairline Frame */}
      {isPolygonArch ? (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] text-[var(--inv-accent)] opacity-35 transition-opacity duration-500 group-hover/arch:opacity-60"
        >
          <polygon
            points={polygonPoints}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 border border-[var(--inv-accent)]/30 transition-colors duration-500 group-hover/arch:border-[var(--inv-accent)]/55"
          style={clipStyle}
        />
      )}

      <div
        className="inv-arch-halo relative aspect-[3/4] w-full overflow-hidden border border-[var(--inv-border)] bg-[var(--inv-surface)] transition-transform duration-700 ease-out"
        style={clipStyle}
      >
        {hidePhoto || !src ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--inv-surface)] p-5 text-center">
            <svg
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
              className={`mb-3 h-20 w-20 text-[var(--inv-accent)] opacity-80 ${
                animated ? 'animate-gentle-float' : ''
              }`}
            >
              <path
                d="M60 10L74 28L96 32L86 52L96 72L74 76L60 94L46 76L24 72L34 52L24 32L46 28L60 10Z"
                stroke="currentColor"
                strokeWidth="1.2"
                fill="currentColor"
                fillOpacity="0.08"
              />
              <circle
                cx="60"
                cy="52"
                r="22"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            </svg>
            <span
              className="text-3xl tracking-wide text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {monogram}
            </span>
            <span className="mt-1.5 text-[11px] text-[var(--inv-ink-muted)]">
              Walimatul &apos;Ursy
            </span>
          </div>
        ) : animated ? (
          <motion.div
            initial={{ scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: ORNAMENT_EASE }}
            className="h-full w-full will-change-transform"
          >
            {photoElement}
          </motion.div>
        ) : (
          photoElement
        )}

        {/* Inner Boutique Double-Hairline Ring */}
        {isPolygonArch ? (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] text-[var(--inv-accent)] opacity-45"
          >
            <polygon
              points={polygonPoints}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 border border-[var(--inv-accent)]/35"
            style={clipStyle}
          />
        )}
      </div>
    </div>
  );
}
