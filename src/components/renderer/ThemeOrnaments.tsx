import React from 'react';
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

  if (theme.id === 'adat-minang-emas') {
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

/**
 * Renders 4 mirrored corner ornaments using CSS transforms (scaleX(-1) / scaleY(-1)).
 */
export function ThemeCornerFrame({ theme }: { theme: ThemeManifest }) {
  const sizeClass = 'pointer-events-none absolute w-11 h-11 text-[var(--inv-accent)]';
  return (
    <>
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
    </>
  );
}

/**
 * Section divider SVG using currentColor.
 */
export function ThemeSectionDivider({ theme }: { theme: ThemeManifest }) {
  if (theme.id === 'keraton-jawa-25d' || theme.id === 'adat-minang-emas') {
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
 * Seamless background SVG pattern per theme.
 */
export function ThemeBackgroundPattern({ theme }: { theme: ThemeManifest }) {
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
 * Subtle floating SVG petals or antique gold dust particles.
 * Automatically disabled when ecoMode is active or theme.particlesType === 'none'.
 */
const PARTICLE_SEEDS = [
  { left: '8%', delay: '0s', duration: '9.5s', size: 13 },
  { left: '22%', delay: '2.1s', duration: '11s', size: 10 },
  { left: '38%', delay: '0.8s', duration: '10.2s', size: 12 },
  { left: '54%', delay: '3.4s', duration: '12s', size: 9 },
  { left: '71%', delay: '1.5s', duration: '9.8s', size: 14 },
  { left: '86%', delay: '4.2s', duration: '11.4s', size: 11 },
];

export function ThemeFloatingParticles({
  type = 'none',
  disabled = false,
}: {
  type?: ThemeManifest['particlesType'];
  disabled?: boolean;
}) {
  if (disabled || !type || type === 'none') return null;

  return (
    <div
      aria-hidden="true"
      data-testid="theme-floating-particles"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {PARTICLE_SEEDS.map((p, idx) => (
        <span
          key={idx}
          className="animate-float-particle absolute -top-6 text-[var(--inv-accent)]"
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
                fillOpacity="0.34"
              />
            </svg>
          ) : (
            <svg width={p.size} height={p.size} viewBox="0 0 14 14" fill="none">
              <path
                d="M7 0.5L8.7 5.3L13.5 7L8.7 8.7L7 13.5L5.3 8.7L0.5 7L5.3 5.3L7 0.5Z"
                fill="currentColor"
                fillOpacity="0.42"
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
}: {
  theme: ThemeManifest;
  src: string;
  alt: string;
  hidePhoto: boolean;
  monogram: string;
  cropMode?: PhotoCropMode;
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

  return (
    <div className="relative mx-auto w-48 sm:w-52">
      <div
        className="relative aspect-[3/4] w-full overflow-hidden border border-[var(--inv-border)] bg-[var(--inv-surface)] shadow-sm"
        style={clipStyle}
      >
        {hidePhoto || !src ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--inv-surface)] p-5 text-center">
            <svg
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
              className="mb-3 h-20 w-20 text-[var(--inv-accent)] opacity-80"
            >
              <path
                d="M60 10L74 28L96 32L86 52L96 72L74 76L60 94L46 76L24 72L34 52L24 32L46 28L60 10Z"
                stroke="currentColor"
                strokeWidth="1.2"
                fill="currentColor"
                fillOpacity="0.08"
              />
              <circle cx="60" cy="52" r="22" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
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
        ) : (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover ${getPhotoCropObjectClass(cropMode)}`}
          />
        )}
      </div>
    </div>
  );
}
