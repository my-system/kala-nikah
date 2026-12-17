import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { PhotoCropMode, ThemeId } from '../../types/invitation';
import { ASSET_IMAGES } from '../../data/themes';
import {
  ISTANA_KACA_EASE,
  getIstanaKacaIntroTimeline,
  getIstanaKacaSunbeamLayers,
} from '../../utils/cinematicIntroChoreography';
import type { StaggerProp } from '../../utils/staggerChoreography';
import { getPhotoCropObjectClass } from './ThemeOrnaments';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';
import { ThemeObjectReveal } from './ThemeScrollReveal';
import { CINEMATIC_EASE } from './CinematicStage';

const GLASSHOUSE_EASE = [...ISTANA_KACA_EASE] as [number, number, number, number];

/**
 * Ornate Victorian Botanical Conservatory Glass Dome Emblem in antique 24K champagne brass.
 */
export const IstanaKacaDomeCrest: React.FC<{ className?: string }> = ({
  className = 'w-14 h-12',
}) => (
  <svg
    viewBox="0 0 88 72"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <defs>
      <linearGradient id="istanaBrassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F8E7B9" />
        <stop offset="50%" stopColor="#DFBA71" />
        <stop offset="100%" stopColor="#B8893A" />
      </linearGradient>
    </defs>
    <path
      d="M44 4 L44 13 M40.5 9.5 L44 6 L47.5 9.5"
      stroke="url(#istanaBrassGrad)"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="44" cy="14.5" r="2.3" fill="#F8E7B9" />
    <path
      d="M36 23 C36 18.5 39.5 16 44 16 C48.5 16 52 18.5 52 23"
      stroke="url(#istanaBrassGrad)"
      strokeWidth="1.2"
    />
    <path
      d="M14 54 C14 34 27 22 44 22 C61 22 74 34 74 54"
      fill="url(#istanaBrassGrad)"
      fillOpacity="0.14"
      stroke="url(#istanaBrassGrad)"
      strokeWidth="1.4"
    />
    <path
      d="M25 54 C25 36 33 24 44 22 C55 24 63 36 63 54"
      stroke="url(#istanaBrassGrad)"
      strokeWidth="0.95"
      strokeOpacity="0.78"
    />
    <path
      d="M35 54 C35 39 39 27 44 22 C49 27 53 39 53 54"
      stroke="url(#istanaBrassGrad)"
      strokeWidth="0.85"
      strokeOpacity="0.62"
    />
    <line x1="44" y1="22" x2="44" y2="54" stroke="url(#istanaBrassGrad)" strokeWidth="0.85" strokeOpacity="0.6" />
    <path d="M18 39 Q44 34 70 39" stroke="url(#istanaBrassGrad)" strokeWidth="0.9" strokeOpacity="0.68" />
    <line x1="8" y1="54" x2="80" y2="54" stroke="url(#istanaBrassGrad)" strokeWidth="1.4" />
    <line x1="14" y1="59" x2="74" y2="59" stroke="url(#istanaBrassGrad)" strokeWidth="0.9" strokeOpacity="0.62" />
    <path
      d="M10 54 C6 49 7 43 13 42 C11 47 13 51 17 54 M78 54 C82 49 81 43 75 42 C77 47 75 51 71 54"
      stroke="url(#istanaBrassGrad)"
      strokeWidth="1"
      strokeLinecap="round"
    />
    <circle cx="44" cy="64.5" r="2" fill="#F8E7B9" />
    <line x1="24" y1="64.5" x2="38" y2="64.5" stroke="url(#istanaBrassGrad)" strokeWidth="0.85" strokeOpacity="0.65" />
    <line x1="50" y1="64.5" x2="64" y2="64.5" stroke="url(#istanaBrassGrad)" strokeWidth="0.85" strokeOpacity="0.65" />
  </svg>
);

/**
 * Grand Victorian Crystal & Brass Conservatory Chandelier with luminous prismatic crystal drops.
 */
const VictorianCrystalChandelierSvg: React.FC<{ className?: string }> = ({
  className = 'w-44 h-24',
}) => (
  <svg viewBox="0 0 200 112" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
    <defs>
      <radialGradient id="chandelierCoreGlow" cx="50%" cy="54%" r="50%">
        <stop offset="0%" stopColor="#FFF8DE" stopOpacity="0.92" />
        <stop offset="44%" stopColor="#E9C77B" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#C89B42" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="chandelierGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF0C4" />
        <stop offset="50%" stopColor="#DFB76A" />
        <stop offset="100%" stopColor="#AE8034" />
      </linearGradient>
    </defs>
    {/* Warm radiant chandelier aura */}
    <ellipse cx="100" cy="58" rx="76" ry="38" fill="url(#chandelierCoreGlow)" />
    {/* Ceiling rod & canopy */}
    <path d="M84 2 Q100 12 116 2" stroke="url(#chandelierGold)" strokeWidth="1.2" />
    <line x1="100" y1="4" x2="100" y2="28" stroke="url(#chandelierGold)" strokeWidth="1.4" />
    <circle cx="100" cy="24" r="3.2" fill="#FFF0C4" stroke="url(#chandelierGold)" strokeWidth="1" />
    {/* Upper crystal festoon swags */}
    <path d="M100 26 Q72 36 46 46" stroke="url(#chandelierGold)" strokeWidth="0.95" strokeDasharray="2 2.5" />
    <path d="M100 26 Q128 36 154 46" stroke="url(#chandelierGold)" strokeWidth="0.95" strokeDasharray="2 2.5" />
    <path d="M100 28 Q82 40 66 50" stroke="url(#chandelierGold)" strokeWidth="0.85" strokeOpacity="0.8" />
    <path d="M100 28 Q118 40 134 50" stroke="url(#chandelierGold)" strokeWidth="0.85" strokeOpacity="0.8" />
    {/* Ornate curved brass arms & glowing candle flames */}
    <path d="M40 50 C52 64 78 66 100 58 C122 66 148 64 160 50" stroke="url(#chandelierGold)" strokeWidth="1.4" />
    <path d="M62 56 C76 74 124 74 138 56" stroke="url(#chandelierGold)" strokeWidth="1.2" />
    {[42, 66, 100, 134, 158].map((x, idx) => {
      const y = idx === 2 ? 42 : idx === 1 || idx === 3 ? 47 : 44;
      return (
        <g key={x}>
          <rect x={x - 2} y={y} width="4" height="9" rx="1" fill="#FFF8E6" fillOpacity="0.92" />
          <ellipse cx={x} cy={y - 3.5} rx="2.4" ry="4.4" fill="#FFF5C8" />
          <circle cx={x} cy={y - 3.5} r="7" fill="#FFE6A3" fillOpacity="0.24" />
        </g>
      );
    })}
    {/* Hanging faceted crystal prism teardrops */}
    {[46, 62, 78, 90, 100, 110, 122, 138, 154].map((x, i) => {
      const topY = i === 4 ? 72 : Math.abs(i - 4) === 1 ? 68 : Math.abs(i - 4) === 2 ? 64 : 58;
      const len = i === 4 ? 22 : Math.abs(i - 4) === 1 ? 16 : 12;
      return (
        <g key={x}>
          <line x1={x} y1={topY} x2={x} y2={topY + len - 5} stroke="#FFF0C4" strokeWidth="0.7" strokeOpacity="0.8" />
          <polygon
            points={`${x},${topY + len - 5} ${x - 2.6},${topY + len} ${x},${topY + len + 5} ${x + 2.6},${topY + len}`}
            fill="#FFFDF5"
            fillOpacity="0.88"
            stroke="#DFB76A"
            strokeWidth="0.6"
          />
        </g>
      );
    })}
  </svg>
);

/**
 * Antique Brass Hanging Conservatory Lantern with glowing dewdrop filament core.
 */
const ConservatoryLanternSvg: React.FC<{ className?: string }> = ({ className = 'w-9 h-20' }) => (
  <svg viewBox="0 0 44 92" fill="none" aria-hidden="true" className={className}>
    <defs>
      <radialGradient id="glasshouseLanternHalo" cx="50%" cy="56%" r="50%">
        <stop offset="0%" stopColor="#FFF7DB" stopOpacity="0.96" />
        <stop offset="48%" stopColor="#E6C98B" stopOpacity="0.54" />
        <stop offset="100%" stopColor="#C8A258" stopOpacity="0" />
      </radialGradient>
    </defs>
    <line x1="22" y1="0" x2="22" y2="26" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.78" />
    <circle cx="22" cy="27" r="2.2" stroke="currentColor" strokeWidth="1" />
    <path
      d="M13 38 C13 31 17 29 22 29 C27 29 31 31 31 38 Z"
      fill="currentColor"
      fillOpacity="0.26"
      stroke="currentColor"
      strokeWidth="1.15"
    />
    <circle cx="22" cy="52" r="17" fill="url(#glasshouseLanternHalo)" />
    <path
      d="M14 38 L30 38 L32 56 L27 68 L17 68 L12 56 Z"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.15"
    />
    <line x1="22" y1="38" x2="22" y2="68" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.6" />
    <line x1="13" y1="53" x2="31" y2="53" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.5" />
    <ellipse cx="22" cy="51" rx="2.9" ry="5.2" fill="#FFF8DC" fillOpacity="0.95" />
    <path d="M18 68 L22 76 L26 68" stroke="currentColor" strokeWidth="1.05" />
    <circle cx="22" cy="79.5" r="2" fill="#FFF4D2" />
  </svg>
);

/**
 * Embossed 24K Gold Wax Seal & Botanical Laurel Monogram Medallion.
 */
const RoyalGoldWaxSeal: React.FC<{ monogram: string }> = ({ monogram }) => (
  <div className="relative flex items-center justify-center">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute h-14 w-14 rounded-full blur-md opacity-55"
      style={{
        background: 'radial-gradient(circle, #F5DF9F 0%, rgba(217,174,94,0.2) 60%, transparent 100%)',
      }}
    />
    <div
      className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#FFF2CC]/80 shadow-[0_6px_20px_-4px_rgba(0,0,0,0.65),inset_0_1px_4px_rgba(255,248,220,0.8)]"
      style={{
        background:
          'radial-gradient(circle at 30% 25%, #FAF0CF 0%, #DFBA6B 46%, #A6782B 100%)',
      }}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#5B3E10]/35 bg-gradient-to-br from-[#F7E5B0]/40 to-transparent">
        <span
          className="text-[11px] font-bold tracking-[0.14em] text-[#261B0A]"
          style={{ fontFamily: 'var(--inv-font-display)' }}
        >
          {monogram}
        </span>
      </div>
    </div>
  </div>
);

/**
 * Opulent Wrought-Iron & Translucent Beveled Crystal Door Mullion Lattice.
 */
const ConservatoryDoorMullions: React.FC<{ side: 'left' | 'right' }> = ({ side }) => {
  const isLeft = side === 'left';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-3 ${
        isLeft ? 'left-3 right-1.5' : 'left-1.5 right-3'
      } flex flex-col justify-between overflow-hidden rounded-sm border border-[#E6C783]/60 p-2`}
    >
      {/* Translucent beveled glass specular refraction */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background: isLeft
            ? 'linear-gradient(125deg, rgba(255,248,222,0.34) 0%, transparent 32%, rgba(229,195,126,0.18) 64%, rgba(255,248,222,0.12) 100%)'
            : 'linear-gradient(235deg, rgba(255,248,222,0.34) 0%, transparent 32%, rgba(229,195,126,0.18) 64%, rgba(255,248,222,0.12) 100%)',
        }}
      />

      {/* Top Cathedral Arch Wrought-Iron Fanlight */}
      <svg
        viewBox="0 0 120 82"
        fill="none"
        className={`relative z-10 h-[72px] w-full text-[#E8CB88] ${isLeft ? '' : '-scale-x-100'}`}
        preserveAspectRatio="none"
      >
        <path d="M4 80 L4 36 C4 14 28 4 68 4 L118 4" stroke="currentColor" strokeWidth="1.45" />
        <path d="M13 80 L13 40 C13 22 33 13 68 13 L118 13" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.72" />
        {/* Cathedral radial mullions */}
        <line x1="118" y1="80" x2="13" y2="30" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.52" />
        <line x1="118" y1="80" x2="46" y2="13" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.52" />
        <line x1="118" y1="80" x2="84" y2="13" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.52" />
        {/* Ornate Baroque-Victorian scroll */}
        <path
          d="M22 62 C28 44 44 34 62 36 C49 44 42 54 38 66 M34 26 C40 20 50 20 54 26"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeOpacity="0.85"
        />
        <circle cx="28" cy="26" r="2.2" fill="#FFF2CA" />
        <circle cx="70" cy="24" r="1.8" fill="#FFF2CA" />
      </svg>

      {/* Center Tall Beveled Crystal Panes & Antique Brass Lever */}
      <div className="relative z-10 my-2 flex flex-1 flex-col justify-between border-y border-[#E6C783]/42 py-2">
        <div className="grid h-full w-full grid-rows-3 gap-2">
          <div className="rounded-[2px] border border-[#E6C783]/34 bg-white/[0.04]" />
          <div className="relative rounded-[2px] border border-[#E6C783]/42 bg-white/[0.05]">
            <div
              className={`absolute top-1/2 -translate-y-1/2 ${
                isLeft ? 'right-1.5' : 'left-1.5'
              } flex flex-col items-center gap-1`}
            >
              <span className="h-4 w-1.5 rounded-full bg-gradient-to-b from-[#FFF3CA] to-[#B78834] shadow-[0_0_10px_rgba(232,203,136,0.75)]" />
              <span className="h-3 w-3 rotate-45 border border-[#FFF2CA] bg-[#DFBA6B]/45" />
              <span className="h-4 w-1.5 rounded-full bg-gradient-to-b from-[#FFF3CA] to-[#B78834]" />
            </div>
          </div>
          <div className="rounded-[2px] border border-[#E6C783]/34 bg-white/[0.04]" />
        </div>
      </div>

      {/* Bottom Ornate Wrought-Iron & Gold Leaf Fretwork */}
      <svg
        viewBox="0 0 120 60"
        fill="none"
        className={`relative z-10 h-13 w-full text-[#E8CB88] ${isLeft ? '' : '-scale-x-100'}`}
        preserveAspectRatio="none"
      >
        <rect x="4" y="6" width="112" height="48" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.72" />
        <rect x="9" y="11" width="102" height="38" stroke="currentColor" strokeWidth="0.65" strokeOpacity="0.45" />
        <path
          d="M14 44 C26 22 46 15 66 25 C84 32 96 22 108 12"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeOpacity="0.82"
        />
        <circle cx="38" cy="24" r="2.2" fill="#FFF2CA" />
        <circle cx="82" cy="26" r="2.2" fill="#FFF2CA" />
      </svg>
    </div>
  );
};

/**
 * Lush White Phalaenopsis Orchid & Gilded Olive Branch SVG Spray.
 */
const OrchidBotanicalSpraySvg: React.FC<{
  side: 'left' | 'right';
  className?: string;
}> = ({ side, className = 'w-40 h-40' }) => (
  <svg
    viewBox="0 0 160 160"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)] ${
      side === 'right' ? '-scale-x-100' : ''
    } ${className}`}
  >
    <path
      d="M4 156 C28 118 56 86 102 58 C120 46 134 34 146 18"
      stroke="#E6C783"
      strokeWidth="1.5"
      strokeOpacity="0.85"
      strokeLinecap="round"
    />
    <path
      d="M16 152 C50 134 86 122 128 118"
      stroke="#E6C783"
      strokeWidth="1.15"
      strokeOpacity="0.68"
      strokeLinecap="round"
    />
    {/* Gilded botanical olive leaves */}
    <path d="M34 118 C18 106 18 90 30 84 C39 94 40 106 34 118 Z" fill="#2A544A" fillOpacity="0.75" stroke="#E6C783" strokeWidth="1" />
    <path d="M62 90 C56 72 66 58 80 56 C80 70 72 82 62 90 Z" fill="#2A544A" fillOpacity="0.72" stroke="#E6C783" strokeWidth="1" />
    <path d="M74 128 C88 114 104 110 116 118 C102 128 88 132 74 128 Z" fill="#2A544A" fillOpacity="0.75" stroke="#E6C783" strokeWidth="0.95" />
    <path d="M26 144 C40 136 52 138 60 148 C46 152 34 150 26 144 Z" fill="#DFBA6B" fillOpacity="0.34" stroke="#F5E0A8" strokeWidth="0.85" />
    {/* Blooming Phalaenopsis Orchid 1 */}
    <g transform="translate(94 56)">
      <ellipse cx="-11" cy="-2" rx="10" ry="7" transform="rotate(-18 -11 -2)" fill="#FFFDF8" fillOpacity="0.95" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="11" cy="-2" rx="10" ry="7" transform="rotate(18 11 -2)" fill="#FFFDF8" fillOpacity="0.95" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="0" cy="-11" rx="6.5" ry="9.5" fill="#FFFDF8" fillOpacity="0.98" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="-6.5" cy="8.5" rx="6" ry="7.5" transform="rotate(-24 -6.5 8.5)" fill="#FFFBF0" fillOpacity="0.9" stroke="#DFBA6B" strokeWidth="0.8" />
      <ellipse cx="6.5" cy="8.5" rx="6" ry="7.5" transform="rotate(24 6.5 8.5)" fill="#FFFBF0" fillOpacity="0.9" stroke="#DFBA6B" strokeWidth="0.8" />
      <circle cx="0" cy="1" r="3.6" fill="#D9A84E" />
      <circle cx="0" cy="1" r="1.6" fill="#FFF6D6" />
    </g>
    {/* Blooming Phalaenopsis Orchid 2 */}
    <g transform="translate(48 108) scale(0.9)">
      <ellipse cx="-11" cy="-2" rx="10" ry="7" transform="rotate(-18 -11 -2)" fill="#FFFDF8" fillOpacity="0.92" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="11" cy="-2" rx="10" ry="7" transform="rotate(18 11 -2)" fill="#FFFDF8" fillOpacity="0.92" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="0" cy="-11" rx="6.5" ry="9.5" fill="#FFFDF8" fillOpacity="0.95" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="-6" cy="8" rx="5.5" ry="7" transform="rotate(-22 -6 8)" fill="#FFFBF0" fillOpacity="0.88" stroke="#DFBA6B" strokeWidth="0.8" />
      <ellipse cx="6" cy="8" rx="5.5" ry="7" transform="rotate(22 6 8)" fill="#FFFBF0" fillOpacity="0.88" stroke="#DFBA6B" strokeWidth="0.8" />
      <circle cx="0" cy="1" r="3.4" fill="#D9A84E" />
    </g>
    {/* Blooming Phalaenopsis Orchid 3 (Lower Accent) */}
    <g transform="translate(106 122) scale(0.76)">
      <ellipse cx="-10" cy="-2" rx="9" ry="6.5" transform="rotate(-16 -10 -2)" fill="#FFFDF8" fillOpacity="0.9" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="10" cy="-2" rx="9" ry="6.5" transform="rotate(16 10 -2)" fill="#FFFDF8" fillOpacity="0.9" stroke="#DFBA6B" strokeWidth="0.85" />
      <ellipse cx="0" cy="-10" rx="6" ry="8.5" fill="#FFFDF8" fillOpacity="0.94" stroke="#DFBA6B" strokeWidth="0.85" />
      <circle cx="0" cy="1" r="3" fill="#D9A84E" />
    </g>
    <circle cx="130" cy="34" r="4.5" fill="#FFFDF8" fillOpacity="0.86" stroke="#DFBA6B" strokeWidth="0.85" />
    <circle cx="144" cy="20" r="3" fill="#FFFDF8" fillOpacity="0.82" stroke="#DFBA6B" strokeWidth="0.8" />
  </svg>
);

const ORCHID_PETALS_AND_MOTES = [
  { id: 1, left: '10%', delay: 0.18, driftX: 30, size: 8, isPetal: true },
  { id: 2, left: '20%', delay: 0.35, driftX: -22, size: 3.6, isPetal: false },
  { id: 3, left: '31%', delay: 0.24, driftX: 24, size: 9, isPetal: true },
  { id: 4, left: '43%', delay: 0.48, driftX: -26, size: 4, isPetal: false },
  { id: 5, left: '54%', delay: 0.28, driftX: 28, size: 8.5, isPetal: true },
  { id: 6, left: '66%', delay: 0.56, driftX: -20, size: 3.4, isPetal: false },
  { id: 7, left: '77%', delay: 0.4, driftX: -28, size: 7.5, isPetal: true },
  { id: 8, left: '88%', delay: 0.62, driftX: -18, size: 3.8, isPetal: false },
  { id: 9, left: '18%', delay: 0.72, driftX: 20, size: 7, isPetal: true },
  { id: 10, left: '49%', delay: 0.8, driftX: 16, size: 3.6, isPetal: false },
  { id: 11, left: '72%', delay: 0.88, driftX: -24, size: 8, isPetal: true },
  { id: 12, left: '36%', delay: 0.96, driftX: 22, size: 3.2, isPetal: false },
] as const;

export interface IstanaKacaCoverProps {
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
}

/**
 * Haute-Couture Istana Kaca — Botanical Conservatory 2.5D Opening Ceremony:
 * - Idle Cover: Illuminated sunlit Victorian conservatory visible through translucent
 *   beveled 3D wrought-iron crystal doors, suspended Victorian crystal chandelier,
 *   embossed 24K gold wax seal medallion, cathedral-arch double-gold portrait with
 *   cascading white Phalaenopsis orchids, and shimmering 24K foil CTA button.
 * - On Tap: Golden prism shockwave pulse -> 3D beveled crystal doors swing open (`rotateY ±88deg`)
 *   with crystal light flare -> Illuminated conservatory atrium dollies forward ->
 *   Crystal chandelier & twin brass lanterns glow -> Lush white orchid garlands unfurl ->
 *   Translucent orchid petals & 24K stardust drift through volumetric sunbeams ->
 *   Cathedral-arch couple portrait spotlight -> Transitions into IstanaKacaRevealedHero!
 */
export const IstanaKacaCover: React.FC<IstanaKacaCoverProps> = ({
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
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isCalm = Boolean(prefersReducedMotion || ecoMode);
  const timeline = getIstanaKacaIntroTimeline(isCalm);
  const [phase, setPhase] = useState<'cover' | 'conservatory'>('cover');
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
    onCompleteOpen?.();
  };

  const handleOpenClick = () => {
    onStartAudio?.();

    if (timeline.skipChoreography || !onCompleteOpen) {
      finishOpening();
      return;
    }

    setPhase('conservatory');
    timerRef.current = window.setTimeout(() => {
      finishOpening();
    }, timeline.totalMs);
  };

  const isOpening = phase === 'conservatory';

  return (
    <motion.section
      key="istana-kaca-cover"
      data-testid="istana-kaca-cover"
      data-cinematic-profile="glasshouse-botani"
      data-cinematic-phase={phase}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: isCalm ? 0.2 : 0.55, ease: GLASSHOUSE_EASE } }}
      style={{ perspective: '1300px' }}
      className="relative z-20 flex min-h-[calc(100svh-140px)] sm:min-h-[calc(100svh-56px)] w-full flex-col items-center justify-center overflow-hidden bg-[var(--inv-canvas)] px-4 py-6 text-center [perspective:1300px] sm:px-5"
    >
      {/* LAYER 0: Sunlit Victorian Botanical Conservatory Atrium glowing warmly behind crystal glass */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        initial={{ scale: 1.14, opacity: 0.62 }}
        animate={isOpening ? { scale: 1.0, opacity: 0.96 } : { scale: 1.14, opacity: 0.62 }}
        transition={{
          duration: 2.35,
          delay: isOpening ? timeline.conservatoryDollyDelaySec : 0,
          ease: GLASSHOUSE_EASE,
        }}
      >
        <img
          src={ASSET_IMAGES.istanaKacaConservatory}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: isOpening ? 0.48 : 0.68,
            background:
              'radial-gradient(ellipse at 50% 34%, color-mix(in oklch, var(--inv-canvas) 42%, transparent) 0%, color-mix(in oklch, var(--inv-canvas) 82%, transparent) 84%)',
          }}
        />
      </motion.div>

      {/* LAYER 1: Volumetric Diagonal Golden-Hour Conservatory Sunbeams + Expanding Prism Ring */}
      <motion.div
        aria-hidden="true"
        data-testid="istana-kaca-sunbeam"
        initial={{ opacity: 0.24, scale: 0.88, rotate: -6 }}
        animate={
          isOpening
            ? { opacity: [0.3, 0.96, 0.64], scale: [0.92, 1.28, 1.14], rotate: [-4, 4, 0] }
            : { opacity: 0.24, scale: 0.88, rotate: -6 }
        }
        transition={{
          duration: 2.2,
          delay: isOpening ? timeline.sunbeamDelaySec : 0,
          ease: GLASSHOUSE_EASE,
        }}
        style={{
          background:
            'conic-gradient(from 138deg at 34% -6%, transparent 0deg, rgba(255,244,202,0.44) 11deg, transparent 23deg, rgba(229,195,122,0.34) 37deg, transparent 52deg, rgba(255,244,202,0.28) 65deg, transparent 82deg)',
        }}
        className="pointer-events-none absolute inset-0 z-[2] will-change-transform"
      />

      {isOpening && !isCalm && (
        <motion.div
          aria-hidden="true"
          initial={{ scale: 0.2, opacity: 0.92 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 1.25, delay: timeline.sealUnlockDelaySec, ease: 'easeOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[18] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFF1C4] shadow-[0_0_40px_10px_rgba(232,199,122,0.6)]"
        />
      )}

      {/* LAYER 2: Grand Victorian Crystal Chandelier + Hanging Antique Brass Lanterns */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-1/2 z-[8] -translate-x-1/2"
        initial={{ y: -36, opacity: 0.65, scale: 0.92 }}
        animate={
          isOpening
            ? { y: 4, opacity: 1, scale: 1.04 }
            : { y: -10, opacity: 0.78, scale: 0.94 }
        }
        transition={{
          duration: 1.3,
          delay: isOpening ? timeline.lanternDropDelaySec - 0.12 : 0,
          ease: GLASSHOUSE_EASE,
        }}
      >
        <VictorianCrystalChandelierSvg className="h-24 w-48" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-3 z-[8] text-[#E8CB88]"
        initial={{ y: -88, opacity: 0 }}
        animate={isOpening ? { y: 0, opacity: 0.95 } : { y: -88, opacity: 0 }}
        transition={{
          duration: 1.15,
          delay: isOpening ? timeline.lanternDropDelaySec : 0,
          ease: GLASSHOUSE_EASE,
        }}
      >
        <ConservatoryLanternSvg
          className={`h-24 w-11 ${isOpening && !isCalm ? 'pendopo-lantern-sway-left' : ''}`}
        />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-3 z-[8] text-[#E8CB88]"
        initial={{ y: -88, opacity: 0 }}
        animate={isOpening ? { y: 0, opacity: 0.95 } : { y: -88, opacity: 0 }}
        transition={{
          duration: 1.15,
          delay: isOpening ? timeline.lanternDropDelaySec + 0.08 : 0,
          ease: GLASSHOUSE_EASE,
        }}
      >
        <ConservatoryLanternSvg
          className={`h-24 w-11 ${isOpening && !isCalm ? 'pendopo-lantern-sway-right' : ''}`}
        />
      </motion.div>

      {/* LAYER 3: Lush White Phalaenopsis Orchid & Gilded Olive Garlands */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 -left-5 z-[17]"
        initial={{ x: -24, y: 24, rotate: -10, scale: 0.88, opacity: 0.72 }}
        animate={
          isOpening
            ? { x: 0, y: 0, rotate: 0, scale: 1.08, opacity: 0.98 }
            : { x: -10, y: 10, rotate: -4, scale: 0.92, opacity: 0.84 }
        }
        transition={{
          duration: 1.35,
          delay: isOpening ? timeline.orchidBloomDelaySec : 0,
          ease: GLASSHOUSE_EASE,
        }}
      >
        <OrchidBotanicalSpraySvg side="left" className="h-44 w-44" />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 -right-5 z-[17]"
        initial={{ x: 24, y: 24, rotate: 10, scale: 0.88, opacity: 0.72 }}
        animate={
          isOpening
            ? { x: 0, y: 0, rotate: 0, scale: 1.08, opacity: 0.98 }
            : { x: 10, y: 10, rotate: 4, scale: 0.92, opacity: 0.84 }
        }
        transition={{
          duration: 1.35,
          delay: isOpening ? timeline.orchidBloomDelaySec + 0.06 : 0,
          ease: GLASSHOUSE_EASE,
        }}
      >
        <OrchidBotanicalSpraySvg side="right" className="h-44 w-44" />
      </motion.div>

      {/* LAYER 4: Drifting Translucent White Orchid Petals & 24K Stardust Motes */}
      {isOpening && !isCalm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[19] overflow-hidden">
          {ORCHID_PETALS_AND_MOTES.slice(0, Math.max(timeline.petalCount, 12)).map((p) => (
            <motion.span
              key={p.id}
              initial={{ y: -40, x: 0, opacity: 0, rotate: 0, scale: 0.65 }}
              animate={{
                y: [-20, 160, 360],
                x: [0, p.driftX, -p.driftX * 0.45],
                rotate: p.isPetal ? [0, 95, 210] : [0, 0, 0],
                opacity: [0, 0.96, 0],
                scale: [0.7, 1.2, 0.82],
              }}
              transition={{ duration: 2.35, delay: p.delay, ease: 'easeInOut' }}
              style={{
                left: p.left,
                top: '10%',
                width: `${p.size}px`,
                height: p.isPetal ? `${p.size * 1.45}px` : `${p.size}px`,
                borderRadius: p.isPetal ? '65% 35% 60% 40% / 55% 45% 55% 45%' : '9999px',
                background: p.isPetal
                  ? 'linear-gradient(135deg, #FFFDF8 0%, #F4DFAA 100%)'
                  : '#FFF0B8',
                boxShadow: p.isPetal
                  ? '0 2px 12px rgba(255,248,224,0.6)'
                  : '0 0 12px 3px rgba(232,199,122,0.8)',
              }}
              className="absolute will-change-transform"
            />
          ))}
        </div>
      )}

      {/* LAYER 5: Left & Right 3D Hinged Translucent Crystal Conservatory Doors */}
      <motion.div
        aria-hidden="true"
        data-testid="istana-kaca-door-left"
        style={{
          transformOrigin: 'left center',
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'hidden',
          background:
            'linear-gradient(112deg, color-mix(in oklch, var(--inv-canvas) 82%, transparent) 0%, color-mix(in oklch, var(--inv-surface) 64%, transparent) 66%, rgba(232,203,136,0.22) 100%)',
        }}
        initial={{ rotateY: 0, opacity: 1 }}
        animate={isOpening ? { rotateY: -88, opacity: 0.06 } : { rotateY: 0, opacity: 1 }}
        transition={{
          rotateY: { duration: timeline.doorDurationSec || 0.3, ease: GLASSHOUSE_EASE },
          opacity: {
            duration: 0.55,
            delay: isOpening ? Math.max(0, timeline.doorDurationSec - 0.35) : 0,
            ease: 'easeOut',
          },
        }}
        className="pointer-events-none absolute inset-y-0 left-0 z-[15] w-1/2 border-r border-[#E8CB88]/80 shadow-[12px_0_34px_-10px_rgba(0,0,0,0.65)] backdrop-blur-[3px] will-change-transform"
      >
        <ConservatoryDoorMullions side="left" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        data-testid="istana-kaca-door-right"
        style={{
          transformOrigin: 'right center',
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'hidden',
          background:
            'linear-gradient(248deg, color-mix(in oklch, var(--inv-canvas) 82%, transparent) 0%, color-mix(in oklch, var(--inv-surface) 64%, transparent) 66%, rgba(232,203,136,0.22) 100%)',
        }}
        initial={{ rotateY: 0, opacity: 1 }}
        animate={isOpening ? { rotateY: 88, opacity: 0.06 } : { rotateY: 0, opacity: 1 }}
        transition={{
          rotateY: { duration: timeline.doorDurationSec || 0.3, ease: GLASSHOUSE_EASE },
          opacity: {
            duration: 0.55,
            delay: isOpening ? Math.max(0, timeline.doorDurationSec - 0.35) : 0,
            ease: 'easeOut',
          },
        }}
        className="pointer-events-none absolute inset-y-0 right-0 z-[15] w-1/2 border-l border-[#E8CB88]/80 shadow-[-12px_0_34px_-10px_rgba(0,0,0,0.65)] backdrop-blur-[3px] will-change-transform"
      >
        <ConservatoryDoorMullions side="right" />
      </motion.div>

      {/* Center 24K Prism Light Seam along Closed Crystal Doors */}
      {!isOpening && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-[16] w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#F6E2AE] to-transparent shadow-[0_0_22px_3px_rgba(232,199,122,0.65)]"
        />
      )}

      {/* Centered Skip Intro Button during Conservatory Ritual */}
      {isOpening && (
        <motion.button
          type="button"
          onClick={finishOpening}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.25 }}
          className="absolute top-3.5 left-1/2 z-40 min-h-[36px] -translate-x-1/2 rounded-md border border-[#E8CB88]/60 bg-[color-mix(in_oklch,var(--inv-canvas)_86%,transparent)] px-3.5 py-1.5 text-[10.5px] font-medium tracking-[0.18em] text-[var(--inv-ink)] uppercase backdrop-blur-sm transition-colors hover:border-[#F6E2AE] cursor-pointer"
        >
          Lewati Intro
        </motion.button>
      )}

      {/* CENTER STAGE: Couture Cathedral-Arch Royal Glass Card OR Illuminated Atrium Spotlight */}
      {!isOpening ? (
        <motion.div
          key="istana-kaca-idle-card"
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.68, ease: GLASSHOUSE_EASE }}
          className="relative z-20 mt-6 flex w-full max-w-[336px] flex-col items-center rounded-t-[168px] rounded-b-2xl border border-[#E8CB88]/65 bg-[color-mix(in_oklch,var(--inv-canvas)_78%,transparent)] px-5 pt-7 pb-6 shadow-[0_28px_64px_-18px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,244,210,0.45)] backdrop-blur-md"
        >
          {/* Inner double antique-gold cathedral arch trim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-t-[160px] rounded-b-xl border border-[#E8CB88]/30"
          />

          {/* Embossed 24K Gold Wax Seal Medallion at Top Crown */}
          <div className="relative z-10 -mt-12 mb-1.5">
            <RoyalGoldWaxSeal monogram={monogram} />
          </div>

          <p className="relative z-10 px-3 text-center text-[9px] font-semibold tracking-[0.18em] text-[#EBD090] uppercase sm:text-[9.5px] sm:tracking-[0.24em]">
            ISTANA KACA · ROYAL CONSERVATORY
          </p>

          {/* Grand Tall Cathedral-Arch Couple Portrait with Double Gold Halo */}
          {!hidePhoto && coverPhoto && (
            <div className="relative z-10 mt-3 w-[132px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full blur-xl opacity-45"
                style={{
                  background:
                    'radial-gradient(circle, rgba(244,220,158,0.55) 0%, transparent 72%)',
                }}
              />
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-xl border-2 border-[#E8CB88]/85 bg-[var(--inv-canvas)] p-1 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.75)]">
                <img
                  src={coverPhoto}
                  alt={`Foto sampul ${coupleTitle}`}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full rounded-t-[999px] rounded-b-lg object-cover ${getPhotoCropObjectClass(cropMode)}`}
                />
              </div>
            </div>
          )}

          <p className="relative z-10 mt-3 text-[10px] tracking-[0.24em] text-[var(--inv-ink-muted)] uppercase">
            {greeting || 'The Wedding of'}
          </p>

          <h1
            className="relative z-10 mt-1 text-4xl leading-tight text-[var(--inv-ink)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </h1>

          <p className="relative z-10 mt-1 text-xs text-[#EBD090]/90">
            {eventDateLabel} · {venueShort}
          </p>

          <div className="relative z-10 mt-3.5 w-full border-t border-[#E8CB88]/28 pt-3">
            <p className="text-[11px] text-[var(--inv-ink-muted)]">
              Kepada Yth. Bapak/Ibu/Saudara/i
            </p>
            <p className="mt-0.5 truncate text-base font-semibold text-[var(--inv-ink)]">
              {guestName}
            </p>

            {/* 24K Metallic Shimmer Champagne-Gold Primary Button */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenClick}
              style={{
                background:
                  'linear-gradient(135deg, #F6E2AC 0%, #DFB664 48%, #BC8C38 100%)',
              }}
              className={`glasshouse-gold-shimmer relative mt-3.5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#FFF4D1]/70 px-6 py-3 text-sm font-bold tracking-wide text-[#1D1508] shadow-[0_14px_30px_-10px_rgba(223,182,100,0.72),inset_0_1px_0_rgba(255,252,238,0.85)] transition-transform hover:brightness-105 cursor-pointer ${
                isCalm ? 'glasshouse-gold-shimmer-static' : ''
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{ctaText || 'Buka Undangan'}</span>
            </motion.button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="istana-kaca-ritual-spotlight"
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: -6, scale: 1 }}
          transition={{
            duration: 1.05,
            delay: timeline.titleSpotlightDelaySec,
            ease: GLASSHOUSE_EASE,
          }}
          className="relative z-20 mt-8 flex w-full max-w-[308px] flex-col items-center px-4 text-center"
        >
          {!hidePhoto && coverPhoto && (
            <motion.div
              initial={{ scale: 1.12, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: 1.35,
                delay: Math.max(0, timeline.titleSpotlightDelaySec - 0.14),
                ease: GLASSHOUSE_EASE,
              }}
              className="mb-4 h-44 w-32 overflow-hidden rounded-t-[999px] rounded-b-xl border-2 border-[#F0D594] bg-[var(--inv-surface)] p-1 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.85),0_0_28px_rgba(232,199,122,0.4)]"
            >
              <img
                src={coverPhoto}
                alt={`Foto sampul ${coupleTitle}`}
                referrerPolicy="no-referrer"
                className={`h-full w-full rounded-t-[999px] rounded-b-lg object-cover ${getPhotoCropObjectClass(cropMode)}`}
              />
            </motion.div>
          )}
          <div className="rounded-xl border border-[#E8CB88]/55 bg-[color-mix(in_oklch,var(--inv-canvas)_76%,transparent)] px-5 py-3.5 backdrop-blur-md shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)]">
            <p className="text-[9.5px] font-semibold tracking-[0.28em] text-[#F2D898] uppercase">
              ISTANA KACA · CONSERVATORY
            </p>
            <p className="mt-1 text-[10px] tracking-[0.22em] text-[var(--inv-ink-muted)] uppercase">
              {greeting || 'The Wedding of'}
            </p>
            <p
              className="mt-1 text-4xl leading-tight text-[var(--inv-ink)]"
              style={{ fontFamily: 'var(--inv-font-display)' }}
            >
              {coupleTitle}
            </p>
            <p className="mt-1.5 text-xs tracking-[0.16em] text-[#EBD090] uppercase">
              {eventDateLabel}
            </p>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
};

export interface IstanaKacaRevealedHeroProps {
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
 * Full-bleed Haute-Couture Victorian Crystal Conservatory Revealed Hero Stage:
 * Illuminated chandelier & twin brass lanterns, double-line royal architectural frame,
 * continuous scroll-linked 2.5D parallax on the vaulted conservatory dome & orchid sprays,
 * double-gold cathedral-arch Ken Burns portrait, and beveled champagne-gold countdown monoliths.
 */
export const IstanaKacaRevealedHero: React.FC<IstanaKacaRevealedHeroProps> = ({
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

  const domeBgY = useTransform(scrollYProgress, [0, 1], ['0%', isCalm ? '0%' : '15%']);
  const leftOrchidX = useTransform(scrollYProgress, [0, 1], ['0px', isCalm ? '0px' : '-26px']);
  const rightOrchidX = useTransform(scrollYProgress, [0, 1], ['0px', isCalm ? '0px' : '26px']);

  return (
    <div
      ref={heroRef}
      data-testid="istana-kaca-revealed-hero"
      className="relative overflow-hidden border-b border-[#E8CB88]/32 bg-[var(--inv-canvas)] px-5 pt-12 pb-16 text-center"
    >
      {/* Parallax Sunlit Conservatory Atrium Backdrop */}
      <motion.div
        aria-hidden="true"
        style={{ y: domeBgY }}
        className="pointer-events-none absolute -inset-y-8 inset-x-0 overflow-hidden"
      >
        <img
          src={ASSET_IMAGES.istanaKacaConservatory}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top opacity-46"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in oklch, var(--inv-canvas) 62%, transparent) 0%, color-mix(in oklch, var(--inv-canvas) 48%, transparent) 44%, color-mix(in oklch, var(--inv-canvas) 88%, transparent) 84%, var(--inv-canvas) 100%)',
          }}
        />
        <div
          className={`absolute top-6 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl ${
            !isCalm ? 'glasshouse-prism-primary' : 'opacity-45'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(246,226,172,0.34) 0%, rgba(217,174,94,0.12) 48%, transparent 74%)',
          }}
        />
      </motion.div>

      {/* Ornate Double-Line Victorian Architectural Perimeter Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 z-[2] rounded-t-[180px] rounded-b-2xl border border-[#E8CB88]/34"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 z-[2] rounded-t-[174px] rounded-b-xl border border-[#E8CB88]/16"
      />

      {/* Grand Suspended Victorian Crystal Chandelier + Twin Swaying Brass Lanterns */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-1/2 z-[4] -translate-x-1/2"
      >
        <VictorianCrystalChandelierSvg className="h-24 w-48" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-3 z-[3] text-[#E8CB88]/90"
      >
        <ConservatoryLanternSvg
          className={`h-20 w-9 ${!isCalm ? 'pendopo-lantern-sway-left' : ''}`}
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-3 z-[3] text-[#E8CB88]/90"
      >
        <ConservatoryLanternSvg
          className={`h-20 w-9 ${!isCalm ? 'pendopo-lantern-sway-right' : ''}`}
        />
      </div>

      {/* Scroll-Parting Lush White Phalaenopsis Orchid Garlands at Lower Corners */}
      <motion.div
        aria-hidden="true"
        style={{ x: leftOrchidX }}
        className="pointer-events-none absolute -bottom-4 -left-7 z-[4]"
      >
        <OrchidBotanicalSpraySvg side="left" className="h-40 w-40 opacity-90" />
      </motion.div>
      <motion.div
        aria-hidden="true"
        style={{ x: rightOrchidX }}
        className="pointer-events-none absolute -bottom-4 -right-7 z-[4]"
      >
        <OrchidBotanicalSpraySvg side="right" className="h-40 w-40 opacity-90" />
      </motion.div>

      {/* Main Centered Royal Conservatory Composition */}
      <div className="relative z-10 mx-auto max-w-[334px]">
        <motion.div
          initial={isCalm ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: GLASSHOUSE_EASE }}
          className="pt-2"
        >
          <div className="flex flex-col items-center text-[#E8CB88]">
            <IstanaKacaDomeCrest className="h-9 w-12" />
            <span className="mt-0.5 text-[9.5px] font-semibold tracking-[0.22em] uppercase">
              {ecoMode ? 'MODE HEMAT HP · GLASSHOUSE 2.5D' : 'ISTANA KACA · ROYAL GLASSHOUSE'}
            </span>
          </div>

          <p className="mt-2 text-[10.5px] tracking-[0.22em] text-[var(--inv-ink-muted)] uppercase">
            {greeting || 'The Wedding of'}
          </p>
          <h1
            className="mt-0.5 text-[38px] sm:text-[40px] leading-[1.04] text-[var(--inv-ink)] drop-shadow-[0_3px_14px_rgba(0,0,0,0.5)]"
            style={{ fontFamily: 'var(--inv-font-display)' }}
          >
            {coupleTitle}
          </h1>
          <p className="mt-1 text-[11.5px] font-medium tracking-[0.12em] text-[#EED597] uppercase">
            {eventDateFormatted}
          </p>
        </motion.div>

        {/* Cathedral-Arch Double-Gold Bezel Ken Burns Portrait with Warm Aura */}
        <motion.div
          initial={isCalm ? false : { opacity: 0, y: 20, scale: 0.955 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.95, delay: 0.12, ease: GLASSHOUSE_EASE }}
          className="relative my-3.5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 -inset-y-3 rounded-t-[130px] rounded-b-3xl blur-2xl opacity-45"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(244,218,154,0.52) 0%, transparent 70%)',
            }}
          />
          <div className="relative mx-auto w-[212px] sm:w-[220px] overflow-hidden rounded-t-[112px] rounded-b-2xl border-2 border-[#E8CB88]/85 bg-gradient-to-b from-[#E8CB88]/22 via-[var(--inv-surface)] to-[var(--inv-canvas)] p-1.5 shadow-[0_28px_54px_-18px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,248,224,0.6)] backdrop-blur-sm">
            {/* Inner Gold Filigree Arch Trim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 z-10 rounded-t-[104px] rounded-b-xl border border-[#FFF1C4]/45"
            />
            <div className="aspect-[3/4] w-full overflow-hidden rounded-t-[106px] rounded-b-xl bg-[var(--inv-canvas)]">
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
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#E8CB88]">
                  <IstanaKacaDomeCrest className="h-14 w-16" />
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
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E8CB88]/35 bg-[color-mix(in_oklch,var(--inv-surface)_80%,transparent)] px-3.5 py-1 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F4DC9E]" aria-hidden="true" />
            <p className="text-xs font-medium text-[var(--inv-ink)]">{venueShort}</p>
            <span className="h-1.5 w-1.5 rounded-full bg-[#F4DC9E]" aria-hidden="true" />
          </div>
        </ThemeObjectReveal>

        {/* Beveled Frosted-Crystal & 24K Gold Countdown Monoliths */}
        <SectionStaggerContainer
          stagger={stagger}
          themeId={themeId}
          blockId="cover"
          defaultPreset="ceremonial"
          disabled={!enableObjects}
          scrollContainerRef={scrollContainerRef}
          className="mt-3 grid grid-cols-4 gap-2 pt-1 tabular-nums"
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
                className="rounded-xl border border-[#E8CB88]/50 border-t-[#FFF0C4]/80 bg-[color-mix(in_oklch,var(--inv-surface)_84%,transparent)] px-1.5 py-2.5 text-center shadow-[0_12px_26px_-12px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,248,224,0.3)] backdrop-blur-md"
              >
                <div
                  className="text-2xl font-semibold leading-none text-[#F4DC9E]"
                  style={{ fontFamily: 'var(--inv-font-display)' }}
                >
                  {String(item.value).padStart(2, '0')}
                </div>
                <div className="mt-1 text-[10px] tracking-wider text-[var(--inv-ink-muted)] uppercase">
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

export interface IstanaKacaClosingStageProps {
  coupleTitle: string;
  monogram: string;
  coverPhoto?: string;
  hidePhoto?: boolean;
  cropMode?: PhotoCropMode;
  ecoMode?: boolean;
  isEditorMode?: boolean;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

/**
 * Full-Bleed Twilight Conservatory Chandelier Finale using the bespoke
 * candlelight banquet & white Phalaenopsis orchid conservatory photograph with
 * scroll-linked 2.5D parallax, glowing chandelier crest, and gilded gratitude card.
 */
export const IstanaKacaClosingStage: React.FC<IstanaKacaClosingStageProps> = ({
  coupleTitle,
  monogram,
  coverPhoto,
  hidePhoto = false,
  cropMode,
  ecoMode = false,
  isEditorMode = false,
  scrollContainerRef,
  children,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const isCalm = ecoMode || isEditorMode || Boolean(prefersReduced);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start end', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);

  return (
    <footer
      ref={stageRef}
      data-testid="istana-kaca-closing-stage"
      className="relative overflow-hidden border-t border-[#E8CB88]/35 bg-[var(--inv-canvas)] px-5 pt-14 pb-24 text-center"
    >
      {/* Parallax Twilight Conservatory Candelabra & Orchid Banquet Backdrop */}
      <motion.div
        aria-hidden="true"
        style={isCalm ? undefined : { y: bgY }}
        className="pointer-events-none absolute -inset-y-10 inset-x-0"
      >
        <img
          src={ASSET_IMAGES.istanaKacaGallery}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-52"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, var(--inv-canvas) 0%, color-mix(in oklch, var(--inv-canvas) 62%, transparent) 38%, color-mix(in oklch, var(--inv-canvas) 82%, transparent) 80%, var(--inv-canvas) 100%)',
          }}
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-1/2 z-[2] -translate-x-1/2 opacity-90"
      >
        <VictorianCrystalChandelierSvg className="h-20 w-44" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-4 -left-7 z-[3] opacity-85"
      >
        <OrchidBotanicalSpraySvg side="left" className="h-36 w-36" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-4 -right-7 z-[3] opacity-85"
      >
        <OrchidBotanicalSpraySvg side="right" className="h-36 w-36" />
      </div>

      <div className="relative z-10 mx-auto max-w-[320px] rounded-t-[150px] rounded-b-2xl border border-[#E8CB88]/55 bg-[color-mix(in_oklch,var(--inv-canvas)_78%,transparent)] px-5 pt-8 pb-6 shadow-[0_24px_56px_-18px_rgba(0,0,0,0.82)] backdrop-blur-md">
        <div className="mx-auto mb-3 flex justify-center">
          <RoyalGoldWaxSeal monogram={monogram} />
        </div>

        {!hidePhoto && coverPhoto && (
          <div className="mx-auto mb-4 w-32 overflow-hidden rounded-t-[999px] rounded-b-xl border-2 border-[#E8CB88]/75 bg-[var(--inv-canvas)] p-1 shadow-lg">
            <div className="aspect-[3/4] overflow-hidden rounded-t-[999px] rounded-b-lg">
              <img
                src={coverPhoto}
                alt={`Penutup ${coupleTitle}`}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${getPhotoCropObjectClass(cropMode)}`}
              />
            </div>
          </div>
        )}

        <p className="text-[10px] font-semibold tracking-[0.26em] text-[#F2D898] uppercase">
          WITH GRATITUDE · ISTANA KACA
        </p>
        <p
          className="mt-1.5 text-3xl leading-tight text-[var(--inv-ink)]"
          style={{ fontFamily: 'var(--inv-font-display)' }}
        >
          {coupleTitle}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--inv-ink-muted)]">
          Merupakan kehormatan terdalam bagi kami menyambut kehadiran serta doa restu Bapak/Ibu/Saudara/i di hari bahagia kami.
        </p>

        {children && <div className="mt-5">{children}</div>}
      </div>
    </footer>
  );
};

export interface IstanaKacaSunbeamBackdropProps {
  disabled?: boolean;
}

/**
 * Ambient prismatic glasshouse sunbeam shimmer pools across the invitation canvas.
 * Automatically disables in Eco Mode, Studio Editor, or `prefers-reduced-motion`.
 */
export const IstanaKacaSunbeamBackdrop: React.FC<IstanaKacaSunbeamBackdropProps> = ({
  disabled = false,
}) => {
  const prefersReduced = useReducedMotion();
  const isCalm = disabled || Boolean(prefersReduced);
  const layers = getIstanaKacaSunbeamLayers(isCalm);

  if (isCalm || layers.length === 0) {
    return (
      <div
        aria-hidden="true"
        data-testid="istana-kaca-sunbeam-backdrop"
        data-sunbeam-active="false"
        className="pointer-events-none absolute inset-0 z-[1]"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="istana-kaca-sunbeam-backdrop"
      data-sunbeam-active="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
    >
      <div
        data-sunbeam-layer={layers[0].id}
        className="glasshouse-prism-primary absolute top-20 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(246,226,172,0.28) 0%, rgba(217,174,94,0.1) 48%, transparent 74%)',
        }}
      />
      <div
        data-sunbeam-layer={layers[1].id}
        className="glasshouse-prism-secondary absolute top-[44%] -left-16 h-72 w-72 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(232,243,236,0.22) 0%, transparent 72%)',
        }}
      />
      <div
        data-sunbeam-layer={layers[2].id}
        className="glasshouse-prism-tertiary absolute bottom-[18%] -right-14 h-80 w-80 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(244,218,154,0.26) 0%, transparent 74%)',
        }}
      />
    </div>
  );
};
