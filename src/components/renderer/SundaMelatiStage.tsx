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

const MELATI_BLOSSOMS = [
  { id: 1, left: '8%', delay: '0s', duration: '12s', size: 12, opacity: 0.65 },
  { id: 2, left: '19%', delay: '-2.8s', duration: '10.6s', size: 10, opacity: 0.55 },
  { id: 3, left: '32%', delay: '-5.2s', duration: '13.4s', size: 13, opacity: 0.6 },
  { id: 4, left: '46%', delay: '-1.5s', duration: '11.4s', size: 11, opacity: 0.5 },
  { id: 5, left: '59%', delay: '-6.9s', duration: '12.8s', size: 13, opacity: 0.62 },
  { id: 6, left: '71%', delay: '-3.6s', duration: '10.9s', size: 10, opacity: 0.52 },
  { id: 7, left: '83%', delay: '-7.8s', duration: '13.6s', size: 12, opacity: 0.58 },
  { id: 8, left: '92%', delay: '-4.4s', duration: '11.8s', size: 11, opacity: 0.54 },
  { id: 9, left: '26%', delay: '-8.7s', duration: '14.1s', size: 10, opacity: 0.45 },
  { id: 10, left: '65%', delay: '-9.3s', duration: '12.2s', size: 12, opacity: 0.55 },
];

export const AmbientMelatiPetals: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const prefersReduced = useReducedMotion();
  if (!enabled || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      data-sunda-melati="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {MELATI_BLOSSOMS.map((b) => (
        <span
          key={b.id}
          className="sunda-melati-petal absolute -top-5"
          style={{
            left: b.left,
            width: `${b.size}px`,
            height: `${b.size}px`,
            opacity: b.opacity,
            animationDelay: b.delay,
            animationDuration: b.duration,
          }}
        >
          <svg viewBox="0 0 24 24" className="h-full w-full">
            <g transform="translate(12 12)">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-5"
                  rx="2.4"
                  ry="4.8"
                  transform={`rotate(${deg})`}
                  fill="#FFFDF8"
                  stroke="#D8C9A6"
                  strokeWidth="0.5"
                />
              ))}
              <circle cx="0" cy="0" r="1.8" fill="#E3CE8A" />
            </g>
          </svg>
        </span>
      ))}
    </div>
  );
};

/**
 * Golden Siger Sunda bridal crown silhouette SVG.
 */
const SigerCrownSvg: React.FC<{ className?: string }> = ({ className = 'h-12 w-36' }) => (
  <svg viewBox="0 0 180 62" className={className} aria-hidden="true">
    <path
      d="M14 54 C24 38 40 30 56 32 C68 18 82 10 90 4 C98 10 112 18 124 32 C140 30 156 38 166 54 C146 47 124 46 90 50 C56 46 34 47 14 54 Z"
      fill="none"
      stroke="var(--inv-accent)"
      strokeWidth="1.6"
    />
    <path
      d="M36 48 C52 38 72 34 90 22 C108 34 128 38 144 48"
      fill="none"
      stroke="var(--inv-accent)"
      strokeOpacity="0.55"
      strokeWidth="1.1"
    />
    <circle cx="90" cy="14" r="3.2" fill="var(--inv-accent)" />
    <circle cx="64" cy="34" r="2.2" fill="var(--inv-accent)" />
    <circle cx="116" cy="34" r="2.2" fill="var(--inv-accent)" />
  </svg>
);

/**
 * Braided Ronce Melati (jasmine garland) vertical curtain strands.
 */
const RonceMelatiCurtain: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <div
    className={`relative h-full w-full overflow-hidden ${side === 'left' ? 'border-r' : 'border-l'}`}
    style={{
      background:
        side === 'left'
          ? 'linear-gradient(125deg, color-mix(in oklch, var(--inv-canvas) 96%, var(--inv-surface)) 0%, color-mix(in oklch, var(--inv-canvas) 90%, var(--inv-accent) 10%) 100%)'
          : 'linear-gradient(235deg, color-mix(in oklch, var(--inv-canvas) 96%, var(--inv-surface)) 0%, color-mix(in oklch, var(--inv-canvas) 90%, var(--inv-accent) 10%) 100%)',
      borderColor: 'color-mix(in oklch, var(--inv-accent) 28%, transparent)',
    }}
  >
    {/* Hanging jasmine garland SVG strands */}
    <svg viewBox="0 0 180 420" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      {[28, 66, 106, 148].map((x, idx) => (
        <g key={x} opacity={0.45 + idx * 0.12}>
          <line
            x1={x}
            y1="0"
            x2={x}
            y2={310 + (idx % 2) * 75}
            stroke="var(--inv-accent)"
            strokeOpacity="0.4"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          {[32, 74, 118, 164, 212, 260, 306].map((y) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <ellipse
                cx="0"
                cy="0"
                rx="5.5"
                ry="7.5"
                fill="color-mix(in oklch, var(--inv-surface) 92%, #FFFFFF)"
                stroke="color-mix(in oklch, var(--inv-accent) 45%, var(--inv-border))"
                strokeWidth="0.7"
              />
              <circle cx="0" cy="-2" r="1.4" fill="var(--inv-accent)" fillOpacity="0.7" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  </div>
);

interface SundaMelatiVeilCoverProps {
  data: InvitationData;
  guestName: string;
  ecoMode: boolean;
  onAudioTriggerSync: () => void;
  onOpenedComplete: () => void;
}

export const SundaMelatiVeilCover: React.FC<SundaMelatiVeilCoverProps> = ({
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
    // Strictly synchronous audio trigger inside user click
    onAudioTriggerSync();

    if (isCalm) {
      onOpenedComplete();
      return;
    }
    if (phase === 'opening') return;
    setPhase('opening');
    window.setTimeout(() => {
      onOpenedComplete();
    }, 1100);
  };

  return (
    <section
      data-sunda-melati-cover="true"
      data-sunda-phase={phase}
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-5 py-10 text-center"
      style={{
        backgroundColor: 'var(--inv-canvas)',
        color: 'var(--inv-ink)',
      }}
    >
      {/* Couple Portrait underneath the jasmine veil */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.07, opacity: 0.35 }}
        animate={phase === 'opening' ? { scale: 1.0, opacity: 0.78 } : { scale: 1.07, opacity: 0.32 }}
        transition={{ duration: 1.08, ease: [0.22, 1, 0.36, 1] }}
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
              'linear-gradient(180deg, color-mix(in oklch, var(--inv-canvas) 78%, transparent) 0%, color-mix(in oklch, var(--inv-canvas) 58%, transparent) 50%, color-mix(in oklch, var(--inv-canvas) 82%, var(--inv-accent) 18%) 100%)',
          }}
        />
      </motion.div>

      {/* Left & Right Tirai Ronce Melati Veil Panels */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '0%', skewX: 0 }}
        animate={phase === 'opening' ? { x: '-104%', skewX: -4 } : { x: '0%', skewX: 0 }}
        transition={{ duration: 1.08, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[50.5%]"
      >
        <RonceMelatiCurtain side="left" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        initial={{ x: '0%', skewX: 0 }}
        animate={phase === 'opening' ? { x: '104%', skewX: 4 } : { x: '0%', skewX: 0 }}
        transition={{ duration: 1.08, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-[50.5%]"
      >
        <RonceMelatiCurtain side="right" />
      </motion.div>

      <AmbientMelatiPetals enabled={!isCalm} />

      {/* Center Priangan Siger Medallion */}
      <motion.div
        initial={{ opacity: 1, y: 0, scale: 1 }}
        animate={phase === 'opening' ? { opacity: 0, y: -14, scale: 0.96 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-30 mx-auto flex w-full max-w-[332px] flex-col items-center rounded-[28px] border px-6 py-8 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in oklch, var(--inv-surface) 90%, transparent)',
          borderColor: 'color-mix(in oklch, var(--inv-accent) 32%, var(--inv-border))',
          color: 'var(--inv-ink)',
          boxShadow: '0 22px 54px -20px rgba(0, 0, 0, 0.34)',
        }}
      >
        <SigerCrownSvg className="mb-2 h-11 w-32" />

        <p
          className="text-[10px] font-semibold tracking-[0.24em] uppercase"
          style={{ color: 'var(--inv-accent)' }}
        >
          Walimatul Ursy · Adat Sunda
        </p>

        <h1
          className="inv-display mt-2.5 text-4xl font-semibold tracking-tight"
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
              'linear-gradient(90deg, transparent, color-mix(in oklch, var(--inv-accent) 45%, transparent), transparent)',
          }}
        />

        <p className="text-[11px]" style={{ color: 'var(--inv-ink-muted)' }}>
          Kahatur Bapak/Ibu/Saderek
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
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-7 text-xs font-semibold tracking-wider uppercase shadow-md transition-transform active:scale-95 cursor-pointer"
          style={{
            backgroundColor: 'var(--inv-accent)',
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

interface SundaRevealedHeroProps {
  data: InvitationData;
  countdown: CountdownParts;
  guestName: string;
  ecoMode: boolean;
  isPlaying: boolean;
  onToggleAudio: () => void;
  onOpenQrPass?: () => void;
  stagger?: StaggerProp;
}

export const SundaRevealedHero: React.FC<SundaRevealedHeroProps> = ({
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
      data-sunda-revealed-hero="true"
      className="relative flex min-h-[92svh] flex-col items-center justify-between overflow-hidden px-5 py-10 text-center"
    >
      <AmbientMelatiPetals enabled={!isCalm} />

      <div className="relative z-20 flex w-full items-center justify-between text-[11px] tracking-[0.2em] uppercase opacity-80">
        <span>Sunda Priangan</span>
        <button
          type="button"
          onClick={onToggleAudio}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium"
          style={{ borderColor: 'var(--inv-border)', color: 'var(--inv-ink)' }}
        >
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isPlaying ? 'Kecapi Aktif' : 'Putar Musik'}</span>
        </button>
      </div>

      <div className="relative z-20 my-6 flex w-full max-w-sm flex-col items-center">
        <SigerCrownSvg className="mb-2 h-9 w-28" />
        <p className="text-[11px] font-medium tracking-[0.22em] uppercase" style={{ color: 'var(--inv-accent)' }}>
          {data.cover.greeting || 'The Wedding of'}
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
            className="mt-6 w-56 overflow-hidden border p-1.5 shadow-lg"
            style={{
              borderRadius: '112px 112px 26px 26px',
              borderColor: 'var(--inv-border)',
              backgroundColor: 'var(--inv-surface)',
            }}
          >
            <img
              src={data.cover.coverPhoto}
              alt={`Foto sampul ${data.cover.groomNickname} dan ${data.cover.brideNickname}`}
              className="aspect-[3/4] w-full object-cover"
              style={{ borderRadius: '104px 104px 20px 20px' }}
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <SectionStaggerContainer
          stagger={stagger}
          themeId="adat-sunda-melati"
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
        Gulir ke bawah untuk membuka lembaran undangan
      </p>
    </div>
  );
};
