import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MailOpen, QrCode, Volume2 } from 'lucide-react';
import type { InvitationData } from '../../types/invitation';
import { formatIndonesianDate } from '../../utils/validators';
import { SectionStaggerContainer, StaggerItem } from './SectionStaggerContainer';
import type { StaggerProp } from '../../utils/staggerChoreography';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const KAMBOJA_PETALS = [
  { id: 1, left: '6%', delay: '0s', duration: '11.5s', size: 15, opacity: 0.55 },
  { id: 2, left: '16%', delay: '-3.1s', duration: '13.2s', size: 13, opacity: 0.48 },
  { id: 3, left: '28%', delay: '-6.4s', duration: '10.8s', size: 17, opacity: 0.6 },
  { id: 4, left: '41%', delay: '-1.8s', duration: '12.6s', size: 14, opacity: 0.45 },
  { id: 5, left: '54%', delay: '-7.2s', duration: '11.2s', size: 16, opacity: 0.52 },
  { id: 6, left: '67%', delay: '-2.5s', duration: '13.8s', size: 13, opacity: 0.46 },
  { id: 7, left: '78%', delay: '-5.1s', duration: '10.6s', size: 16, opacity: 0.58 },
  { id: 8, left: '89%', delay: '-8.3s', duration: '12.4s', size: 14, opacity: 0.5 },
  { id: 9, left: '22%', delay: '-9.4s', duration: '14.2s', size: 12, opacity: 0.42 },
  { id: 10, left: '72%', delay: '-4.2s', duration: '13.1s', size: 15, opacity: 0.5 },
];

export const AmbientKambojaPetals: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const prefersReduced = useReducedMotion();
  if (!enabled || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      data-bali-petals="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {KAMBOJA_PETALS.map((p) => (
        <span
          key={p.id}
          className="bali-kamboja-petal absolute -top-6"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            opacity: p.opacity,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          <svg viewBox="0 0 28 28" className="h-full w-full drop-shadow-sm">
            <g transform="translate(14 14)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-6.2"
                  rx="3.6"
                  ry="6.4"
                  transform={`rotate(${deg})`}
                  fill="#FDF9EE"
                  stroke="#E5C06A"
                  strokeWidth="0.6"
                />
              ))}
              <circle cx="0" cy="0" r="2.7" fill="#E8B949" />
            </g>
          </svg>
        </span>
      ))}
    </div>
  );
};

/**
 * Terraced Candi Bentar half-gate silhouette (mirrored for left & right halves).
 */
const CandiBentarHalfSvg: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    viewBox="0 0 180 420"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`h-full w-full ${side === 'right' ? '-scale-x-100' : ''}`}
  >
    <defs>
      <linearGradient id={`bali-stone-${side}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="var(--inv-surface)" />
        <stop offset="55%" stopColor="var(--inv-canvas)" />
        <stop offset="100%" stopColor="color-mix(in oklch, var(--inv-canvas) 82%, var(--inv-ink) 18%)" />
      </linearGradient>
    </defs>
    {/* Terraced volcanic stone body */}
    <path
      d="M0 0 H148 L148 34 H158 L158 76 H144 L144 114 H164 L164 162 H148 L148 214 H168 L168 274 H152 L152 332 H174 L174 420 H0 Z"
      fill={`url(#bali-stone-${side})`}
    />
    {/* Carved Balinese gold prada relief lines */}
    <path
      d="M148 0 V34 H158 V76 H144 V114 H164 V162 H148 V214 H168 V274 H152 V332 H174 V420"
      fill="none"
      stroke="var(--inv-accent)"
      strokeOpacity="0.65"
      strokeWidth="1.6"
    />
    <path
      d="M126 16 H140 M112 56 H146 M102 96 H138 M94 142 H152 M88 190 H142 M82 246 H156 M76 306 H144 M70 368 H160"
      stroke="var(--inv-accent)"
      strokeOpacity="0.32"
      strokeWidth="1"
    />
    {/* Patra Bali geometric diamond motifs */}
    {[62, 138, 224, 308].map((y) => (
      <g key={y} transform={`translate(116 ${y})`} opacity="0.45">
        <polygon points="0,-10 10,0 0,10 -10,0" fill="none" stroke="var(--inv-accent)" strokeWidth="1" />
        <circle cx="0" cy="0" r="2.5" fill="var(--inv-accent)" />
      </g>
    ))}
  </svg>
);

interface BaliCandiGateCoverProps {
  data: InvitationData;
  guestName: string;
  ecoMode: boolean;
  onAudioTriggerSync: () => void;
  onOpenedComplete: () => void;
}

export const BaliCandiGateCover: React.FC<BaliCandiGateCoverProps> = ({
  data,
  guestName,
  ecoMode,
  onAudioTriggerSync,
  onOpenedComplete,
}) => {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'closed' | 'opening'>('closed');
  const isCalm = ecoMode || Boolean(prefersReduced);

  const handleOpen = () => {
    // Strictly synchronous Web Audio / HTMLAudio trigger inside user click gesture
    onAudioTriggerSync();

    if (isCalm) {
      onOpenedComplete();
      return;
    }
    if (phase === 'opening') return;
    setPhase('opening');
    window.setTimeout(() => {
      onOpenedComplete();
    }, 1150);
  };

  return (
    <section
      data-bali-candi-cover="true"
      data-bali-phase={phase}
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-5 py-10 text-center"
      style={{
        backgroundColor: 'var(--inv-canvas)',
        color: 'var(--inv-ink)',
        perspective: '1200px',
      }}
    >
      {/* Revealed backdrop photo with warm Ken Burns zoom */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.09, opacity: 0.42 }}
        animate={phase === 'opening' ? { scale: 1.0, opacity: 0.72 } : { scale: 1.09, opacity: 0.36 }}
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0"
      >
        {!data.hideCouplePhotos && (
          <img
            src={data.cover.coverPhoto}
            alt=""
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, color-mix(in oklch, var(--inv-accent) 16%, transparent) 0%, color-mix(in oklch, var(--inv-canvas) 76%, transparent) 65%, color-mix(in oklch, var(--inv-canvas) 94%, transparent) 100%)',
          }}
        />
      </motion.div>

      {/* Sunbeam Temple Incense Flash when Candi Bentar opens */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={phase === 'opening' ? { opacity: [0, 0.85, 0.25], scale: [0.6, 1.35, 1.6] } : { opacity: 0 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, color-mix(in oklch, var(--inv-accent) 48%, transparent) 0%, color-mix(in oklch, var(--inv-accent) 16%, transparent) 42%, transparent 72%)',
        }}
      />

      {/* Left & Right Split Candi Bentar Terraced Gate Panels */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '0%', rotateY: 0 }}
        animate={phase === 'opening' ? { x: '-104%', rotateY: -22 } : { x: '0%', rotateY: 0 }}
        transition={{ duration: 1.12, ease: [0.25, 0.9, 0.3, 1] }}
        style={{ transformOrigin: 'left center' }}
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[51%]"
      >
        <CandiBentarHalfSvg side="left" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        initial={{ x: '0%', rotateY: 0 }}
        animate={phase === 'opening' ? { x: '104%', rotateY: 22 } : { x: '0%', rotateY: 0 }}
        transition={{ duration: 1.12, ease: [0.25, 0.9, 0.3, 1] }}
        style={{ transformOrigin: 'right center' }}
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-[51%]"
      >
        <CandiBentarHalfSvg side="right" />
      </motion.div>

      {/* Drifting Frangipani (Kamboja) Petals */}
      <AmbientKambojaPetals enabled={!isCalm} />

      {/* Center Pawiwahan Ceremony Plaque */}
      <motion.div
        initial={{ opacity: 1, y: 0, scale: 1 }}
        animate={phase === 'opening' ? { opacity: 0, y: -16, scale: 0.95 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-30 mx-auto flex w-full max-w-[330px] flex-col items-center rounded-3xl border px-6 py-8 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in oklch, var(--inv-surface) 88%, transparent)',
          borderColor: 'color-mix(in oklch, var(--inv-accent) 45%, var(--inv-border))',
          color: 'var(--inv-ink)',
          boxShadow: '0 24px 64px -22px rgba(0, 0, 0, 0.45)',
        }}
      >
        {/* Balinese Kala / Tri Hita Karana Lotus Crest */}
        <svg viewBox="0 0 120 32" className="mb-3 h-7 w-28" aria-hidden="true">
          <path
            d="M8 20 Q34 20 48 12 Q60 4 72 12 Q86 20 112 20"
            fill="none"
            stroke="var(--inv-accent)"
            strokeWidth="1.2"
          />
          <polygon points="60,2 67,13 60,24 53,13" fill="none" stroke="var(--inv-accent)" strokeWidth="1.2" />
          <circle cx="60" cy="13" r="2.6" fill="var(--inv-accent)" />
        </svg>

        <p
          className="text-[10px] font-medium tracking-[0.26em] uppercase"
          style={{ color: 'var(--inv-accent)' }}
        >
          Om Swastyastu · Pawiwahan
        </p>

        <h1
          className="inv-display mt-3 text-4xl font-semibold tracking-tight"
          style={{ color: 'var(--inv-ink)' }}
        >
          {data.cover.groomNickname} <span style={{ color: 'var(--inv-accent)' }}>&amp;</span>{' '}
          {data.cover.brideNickname}
        </h1>

        <p className="mt-2 text-xs" style={{ color: 'var(--inv-ink-muted)' }}>
          {formatIndonesianDate(data.cover.eventDate)}
        </p>

        <div
          className="my-5 h-[1px] w-24"
          style={{
            background:
              'linear-gradient(90deg, transparent, color-mix(in oklch, var(--inv-accent) 65%, transparent), transparent)',
          }}
        />

        <p className="text-[11px]" style={{ color: 'var(--inv-ink-muted)' }}>
          Kepada Yth. Bapak/Ibu/Saudara/i
        </p>
        <p className="mt-1 text-base font-semibold" style={{ color: 'var(--inv-ink)' }}>
          {guestName}
        </p>
        <p className="mt-0.5 text-[11px]" style={{ color: 'var(--inv-ink-muted)' }}>
          {data.cover.venueShort}
        </p>

        <button
          type="button"
          onClick={handleOpen}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border px-7 text-xs font-semibold tracking-wider uppercase transition-transform active:scale-95 cursor-pointer"
          style={{
            backgroundColor: 'var(--inv-accent)',
            borderColor: 'color-mix(in oklch, var(--inv-accent) 75%, var(--inv-ink))',
            color: 'var(--inv-accent-contrast)',
          }}
        >
          <MailOpen className="h-4 w-4" aria-hidden="true" />
          <span>{data.cover.ctaText || 'Buka Undangan'}</span>
        </button>
      </motion.div>
    </section>
  );
};

interface BaliRevealedHeroProps {
  data: InvitationData;
  countdown: CountdownParts;
  guestName: string;
  ecoMode: boolean;
  isPlaying: boolean;
  onToggleAudio: () => void;
  onOpenQrPass?: () => void;
  stagger?: StaggerProp;
}

export const BaliRevealedHero: React.FC<BaliRevealedHeroProps> = ({
  data,
  countdown,
  guestName,
  ecoMode,
  isPlaying,
  onToggleAudio,
  onOpenQrPass,
  stagger = true,
}) => {
  const prefersReduced = useReducedMotion();
  const isCalm = ecoMode || Boolean(prefersReduced);

  const countdownItems = useMemo(
    () => [
      { label: 'Hari', value: countdown.days },
      { label: 'Jam', value: countdown.hours },
      { label: 'Menit', value: countdown.minutes },
      { label: 'Detik', value: countdown.seconds },
    ],
    [countdown]
  );

  return (
    <div
      data-bali-revealed-hero="true"
      className="relative flex min-h-[92svh] flex-col items-center justify-between overflow-hidden px-5 py-10 text-center"
    >
      <AmbientKambojaPetals enabled={!isCalm} />

      <div className="relative z-20 flex w-full items-center justify-between text-[11px] tracking-[0.2em] uppercase opacity-80">
        <span>Pawiwahan Bali</span>
        <button
          type="button"
          onClick={onToggleAudio}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium"
          style={{ borderColor: 'var(--inv-border)', color: 'var(--inv-ink)' }}
        >
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isPlaying ? 'Rindik Aktif' : 'Putar Musik'}</span>
        </button>
      </div>

      <div className="relative z-20 my-6 flex w-full max-w-sm flex-col items-center">
        <p className="text-[11px] font-medium tracking-[0.24em] uppercase" style={{ color: 'var(--inv-accent)' }}>
          {data.cover.greeting || 'Om Swastyastu'}
        </p>
        <h1 className="inv-display mt-2 text-4xl font-semibold tracking-tight">
          {data.cover.groomNickname} <span style={{ color: 'var(--inv-accent)' }}>&amp;</span>{' '}
          {data.cover.brideNickname}
        </h1>
        <p className="mt-1.5 text-xs" style={{ color: 'var(--inv-ink-muted)' }}>
          {formatIndonesianDate(data.cover.eventDate)} · {data.cover.venueShort}
        </p>

        {!data.hideCouplePhotos && (
          <div
            className="mt-6 w-56 overflow-hidden border p-1.5 shadow-xl"
            style={{
              borderRadius: '110px 110px 22px 22px',
              borderColor: 'var(--inv-accent)',
              backgroundColor: 'var(--inv-surface)',
            }}
          >
            <img
              src={data.cover.coverPhoto}
              alt={`Foto sampul ${data.cover.groomNickname} dan ${data.cover.brideNickname}`}
              className="aspect-[3/4] w-full object-cover"
              style={{ borderRadius: '102px 102px 16px 16px' }}
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <SectionStaggerContainer
          stagger={stagger}
          themeId="adat-bali-pawiwahan"
          blockId="cover"
          disabled={isCalm}
          className="mt-6 grid w-full grid-cols-4 gap-2"
          aria-label="Hitung mundur hari pernikahan"
        >
          {countdownItems.map((item, idx) => (
            <StaggerItem key={item.label} index={idx} total={countdownItems.length}>
              <div
                className="rounded-xl border px-2 py-2.5 text-center"
                style={{
                  backgroundColor: 'var(--inv-surface)',
                  borderColor: 'var(--inv-border)',
                }}
              >
                <div className="text-lg font-semibold tabular-nums" style={{ color: 'var(--inv-accent)' }}>
                  {String(item.value).padStart(2, '0')}
                </div>
                <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--inv-ink-muted)' }}>
                  {item.label}
                </div>
              </div>
            </StaggerItem>
          ))}
        </SectionStaggerContainer>

        {onOpenQrPass && (
          <button
            type="button"
            onClick={onOpenQrPass}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              borderColor: 'var(--inv-accent)',
              color: 'var(--inv-ink)',
              backgroundColor: 'var(--inv-surface)',
            }}
          >
            <QrCode className="h-4 w-4" style={{ color: 'var(--inv-accent)' }} aria-hidden="true" />
            <span>E-Ticket QR · {guestName}</span>
          </button>
        )}
      </div>

      <p className="relative z-20 text-[10px] tracking-[0.24em] uppercase opacity-65">
        Gulir ke bawah untuk rangkaian Pawiwahan
      </p>
    </div>
  );
};
