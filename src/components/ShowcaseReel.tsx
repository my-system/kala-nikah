import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  QrCode,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { ThemeId } from '../types/invitation';
import { ASSET_IMAGES, THEME_MANIFESTS } from '../data/themes';
import { createDefaultInvitationData } from '../data/defaultInvitation';
import {
  SHOWCASE_ACTS,
  computeActProgress,
  computeShowcaseAutoScrollTop,
  stepShowcaseAct,
  type ShowcaseActConfig,
} from '../utils/showcaseChoreography';
import { InvitationRenderer } from './renderer/InvitationRenderer';
import { ShowcaseExportModal } from './ShowcaseExportModal';
import { useModalA11y } from '../hooks/useModalA11y';
import { formatDisplayInvitationPath } from '../utils/brandLinks';

interface ShowcaseReelProps {
  onStartOnboarding: (themeId: ThemeId) => void;
  onOpenGuestDemo: (themeId: ThemeId) => void;
}

const STUDIO_AI_SWATCHES = ['#F6F1E7', '#0C261F', '#C9A25B', '#7C6346', '#211B16'];
const STUDIO_EDITOR_BLOCKS = [
  'Sampul & Pembuka',
  'Profil Mempelai',
  'Jadwal & Peta Resmi',
  'Galeri Pre-wedding',
  'RSVP & Amplop Digital',
];

const STAGE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface LiveStagePhoneProps {
  act: ShowcaseActConfig;
  compact?: boolean;
  onRegisterScrollEl: (el: HTMLDivElement | null) => void;
  onManualScroll: () => void;
}

const LiveStagePhone: React.FC<LiveStagePhoneProps> = React.memo(
  ({ act, compact = false, onRegisterScrollEl, onManualScroll }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const invitationData = useMemo(() => {
      const base = createDefaultInvitationData(act.featuredThemeId);
      return {
        ...base,
        cover: {
          ...base.cover,
          groomNickname: act.coupleGroom,
          brideNickname: act.coupleBride,
        },
        blocks: base.blocks.filter((b) =>
          ['cover', 'couple_profile', 'event_schedule', 'rsvp_wishes'].includes(b.id)
        ),
      };
    }, [act.featuredThemeId, act.coupleGroom, act.coupleBride]);

    useEffect(() => {
      const el = scrollRef.current;
      if (el) {
        el.scrollTop = 0;
      }
      onRegisterScrollEl(el);
      return () => {
        onRegisterScrollEl(null);
      };
    }, [act.id, onRegisterScrollEl]);

    const slug = `${act.coupleGroom.toLowerCase()}-${act.coupleBride.toLowerCase()}`;

    return (
      <div
        className={`relative mx-auto shrink-0 ${
          compact ? 'w-[254px] xl:w-[274px]' : 'w-[280px] sm:w-[306px]'
        }`}
      >
        {/* Subtle Titanium Hardware Side Accents */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-24 -left-[2.5px] h-7 w-[2.5px] rounded-l-sm bg-gradient-to-b from-white/30 via-white/15 to-white/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-36 -left-[2.5px] h-10 w-[2.5px] rounded-l-sm bg-gradient-to-b from-white/30 via-white/15 to-white/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-32 -right-[2.5px] h-12 w-[2.5px] rounded-r-sm bg-gradient-to-b from-[#DEC087]/40 via-white/20 to-white/15"
        />

        {/* Chamfered Metallic Titanium Outer Rim */}
        <div className="rounded-[40px] bg-gradient-to-b from-[#454946] via-[#1C1F1E] to-[#323634] p-[1.5px] shadow-[0_34px_75px_-22px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)]">
          {/* Inner Matte Obsidian Glass Bezel */}
          <div className="relative overflow-hidden rounded-[38.5px] bg-[#0B0D0C] p-[7px]">
            {/* Inner Screen Shell */}
            <div className="relative overflow-hidden rounded-[31px] bg-[#0B0F0E] ring-1 ring-white/10">
              {/* Sleek iOS Status Bar + Dynamic Island */}
              <div className="relative z-20 flex items-center justify-between bg-[#0F1211] px-4 pt-2 pb-1 text-[9px] font-semibold text-[#E8E6E0]">
                <span className="tabular-nums tracking-tight">09:41</span>
                <div
                  aria-hidden="true"
                  className="flex h-[15px] w-[62px] items-center justify-end rounded-full bg-black px-1.5 ring-1 ring-white/10"
                >
                  <span className="h-[5px] w-[5px] rounded-full bg-[#1F2E28] ring-1 ring-white/15" />
                </div>
                <div className="flex items-center gap-1 text-[#D8D6D0]" aria-hidden="true">
                  <span className="flex items-end gap-[1.5px]">
                    <span className="h-[4px] w-[2px] rounded-xs bg-current opacity-85" />
                    <span className="h-[6px] w-[2px] rounded-xs bg-current opacity-90" />
                    <span className="h-[8px] w-[2px] rounded-xs bg-current" />
                  </span>
                  <span className="ml-0.5 inline-flex h-[8px] w-[14px] items-center rounded-[2.5px] border border-white/55 p-[1px]">
                    <span className="h-full w-[85%] rounded-[1px] bg-[#DEC087]" />
                  </span>
                </div>
              </div>

              {/* Refined Minimal Address Bar */}
              <div className="relative z-20 flex items-center justify-between gap-2 border-b border-white/10 bg-[#141716]/95 px-3 py-1.5 text-[9.5px] text-[#C8CBC7]">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Lock className="h-2.5 w-2.5 shrink-0 text-[#DEC087]" aria-hidden="true" />
                  <span className="truncate font-mono">{formatDisplayInvitationPath(slug)}</span>
                </span>
                <span className="shrink-0 font-mono text-[8.5px] tracking-wider text-[#DEC087]/90">
                  LIVE
                </span>
              </div>

              {/* Frameless Scrollable Invitation Renderer (Zero Native Scrollbar) */}
              <div className="relative">
                <div
                  ref={scrollRef}
                  onWheel={onManualScroll}
                  onTouchStart={onManualScroll}
                  data-testid={`showcase-phone-${act.id}`}
                  className={`phone-screen-scroll relative overflow-y-auto overflow-x-hidden bg-[#0B0F0E] ${
                    compact ? 'h-[348px] sm:h-[396px] xl:h-[428px]' : 'h-[390px] sm:h-[476px]'
                  }`}
                >
                  <InvitationRenderer
                    data={invitationData}
                    mode="sandbox"
                    guestName="Bapak Irwan & Keluarga"
                    scrollContainerRef={scrollRef}
                  />
                </div>

                {/* Subtle Bottom Glass Vignette & Home Indicator Bar */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-7 items-end justify-center bg-gradient-to-t from-black/45 via-black/15 to-transparent pb-1.5"
                >
                  <span className="h-[3.5px] w-20 rounded-full bg-white/55 shadow-xs" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

LiveStagePhone.displayName = 'LiveStagePhone';

interface ShowcaseStageVisualProps {
  act: ShowcaseActConfig;
  studioStep: number;
  reducedMotion: boolean;
  isFullscreen: boolean;
  onRegisterScrollEl: (el: HTMLDivElement | null) => void;
  onManualScroll: () => void;
  onSelectThemeDemo: (themeId: ThemeId) => void;
}

const ShowcaseStageVisual: React.FC<ShowcaseStageVisualProps> = React.memo(
  ({
    act,
    studioStep,
    reducedMotion,
    isFullscreen,
    onRegisterScrollEl,
    onManualScroll,
    onSelectThemeDemo,
  }) => {
    if (act.id === 'studio-atelier') {
      return (
        <div className="relative flex min-h-[390px] w-full items-center justify-center gap-4 sm:min-h-[500px] xl:gap-5">
          {/* Left: Sculpted KalaNikah Studio Web Interface Panel (100% unobstructed) */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, x: -20, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
            transition={{ duration: 0.55, ease: STAGE_EASE }}
            className="hidden w-[276px] shrink-0 rounded-2xl border border-white/12 bg-[#0F241E]/95 p-4 text-[#F7F3EB] shadow-[0_26px_60px_-24px_rgba(0,0,0,0.65)] md:block xl:w-[300px]"
          >
            {/* Minimal Browser Top Row */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="font-editorial text-sm font-semibold text-[#F7F3EB]">KalaNikah</span>
                <span className="text-[11px] text-[#9CB3AA]">· Studio</span>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-[#DEC087]">Tersimpan ✓</span>
            </div>

            {/* Animated AI Color Matcher Extraction Card */}
            <div className="mt-3.5 rounded-xl border border-white/10 bg-[#091814]/85 p-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#F7F3EB]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#DEC087]" aria-hidden="true" />
                  <span className="truncate">AI Palet Foto</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[#9CB3AA]">5 Warna</span>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <img
                  src={ASSET_IMAGES.coverJapandi}
                  alt="Foto pre-wedding sumber palet warna AI"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 rounded-lg border border-white/15 object-cover object-top"
                />
                <div className="grid flex-1 grid-cols-5 gap-1.5">
                  {STUDIO_AI_SWATCHES.map((hex, idx) => (
                    <motion.div
                      key={hex}
                      animate={
                        reducedMotion
                          ? undefined
                          : {
                              scale: studioStep === idx ? 1.12 : 1,
                              y: studioStep === idx ? -2 : 0,
                            }
                      }
                      transition={{ duration: 0.25 }}
                      className={`h-8 rounded-md border ${
                        studioStep === idx
                          ? 'border-[#DEC087] ring-1 ring-[#DEC087]/50'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Animated Block Structure List */}
            <div className="mt-3.5 space-y-1.5">
              <p className="text-[11px] font-medium text-[#9CB3AA]">Susunan Blok Undangan</p>
              {STUDIO_EDITOR_BLOCKS.map((label, idx) => {
                const highlighted = studioStep === idx;
                return (
                  <div
                    key={label}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] transition-colors duration-200 ${
                      highlighted
                        ? 'border-[#DEC087]/45 bg-[#16382E] text-[#F7F3EB]'
                        : 'border-white/5 bg-white/[0.03] text-[#B7C7C0]'
                    }`}
                  >
                    <span className="truncate font-medium">
                      0{idx + 1}. {label}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[#DEC087]">
                      {highlighted ? 'Aktif' : 'Siap'}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right: Live Invitation Phone Preview */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.55, ease: STAGE_EASE }}
            className="relative z-10 shrink-0"
          >
            <LiveStagePhone
              act={act}
              compact={!isFullscreen}
              onRegisterScrollEl={onRegisterScrollEl}
              onManualScroll={onManualScroll}
            />
          </motion.div>
        </div>
      );
    }

    if (act.id === 'pendopo-cinematic') {
      const leftTheme = THEME_MANIFESTS[act.secondaryThemeIds[0]];
      const rightTheme = THEME_MANIFESTS[act.secondaryThemeIds[1]];
      return (
        <div className="relative flex min-h-[390px] w-full items-center justify-center gap-3 sm:min-h-[500px] xl:gap-4">
          {/* Left Flanking Heritage Card — Floral Garden 2.5D */}
          <motion.button
            type="button"
            onClick={() => onSelectThemeDemo(leftTheme.id)}
            initial={reducedMotion ? false : { opacity: 0, x: -24, rotate: -5 }}
            animate={
              reducedMotion
                ? { opacity: 0.94, x: 0, rotate: -4 }
                : { opacity: 0.94, x: 0, rotate: -4.5, y: [0, -7, 0] }
            }
            exit={{ opacity: 0, x: -16 }}
            transition={{
              duration: 0.6,
              ease: STAGE_EASE,
              y: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="group relative hidden h-[310px] w-[154px] shrink-0 overflow-hidden rounded-[24px] border border-[#DEC087]/30 bg-[#1B140E] text-left shadow-2xl md:block xl:h-[330px] xl:w-[170px]"
          >
            <img
              src={leftTheme.previewImage}
              alt={`Pratinjau ${leftTheme.name}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute inset-x-3 bottom-3 text-[#F7F3EB]">
              <p className="font-editorial text-sm leading-tight xl:text-base">{leftTheme.name}</p>
              <p className="mt-0.5 text-[10px] text-[#DEC087]">Lihat contoh</p>
            </div>
          </motion.button>

          {/* Center Hero Live Phone: Pendopo Cahaya 2.5D */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.55, ease: STAGE_EASE }}
            className="relative z-10 shrink-0"
          >
            <LiveStagePhone
              act={act}
              compact={!isFullscreen}
              onRegisterScrollEl={onRegisterScrollEl}
              onManualScroll={onManualScroll}
            />
          </motion.div>

          {/* Right Flanking Heritage Card — Exclusive 3D Royal */}
          <motion.button
            type="button"
            onClick={() => onSelectThemeDemo(rightTheme.id)}
            initial={reducedMotion ? false : { opacity: 0, x: 24, rotate: 5 }}
            animate={
              reducedMotion
                ? { opacity: 0.94, x: 0, rotate: 4 }
                : { opacity: 0.94, x: 0, rotate: 4.5, y: [0, 7, 0] }
            }
            exit={{ opacity: 0, x: 16 }}
            transition={{
              duration: 0.6,
              ease: STAGE_EASE,
              y: { duration: 6.4, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="group relative hidden h-[310px] w-[154px] shrink-0 overflow-hidden rounded-[24px] border border-[#DEC087]/30 bg-[#1B1D24] text-right shadow-2xl md:block xl:h-[330px] xl:w-[170px]"
          >
            <img
              src={rightTheme.previewImage}
              alt={`Pratinjau ${rightTheme.name}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute inset-x-3 bottom-3 text-[#F7F3EB]">
              <p className="font-editorial text-sm leading-tight xl:text-base">{rightTheme.name}</p>
              <p className="mt-0.5 text-[10px] text-[#DEC087]">Lihat contoh</p>
            </div>
          </motion.button>
        </div>
      );
    }

    if (act.id === 'layar-kisah-cinema') {
      const coverImg = THEME_MANIFESTS['layar-kisah-cinema'].previewImage;
      return (
        <div className="relative flex min-h-[390px] w-full flex-col items-center justify-center gap-5 sm:min-h-[500px] md:flex-row">
          {/* Left: Live Layar Kisah Cinema 35mm Phone */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.55, ease: STAGE_EASE }}
            className="relative z-10 shrink-0"
          >
            <LiveStagePhone
              act={act}
              compact={!isFullscreen}
              onRegisterScrollEl={onRegisterScrollEl}
              onManualScroll={onManualScroll}
            />
          </motion.div>

          {/* Right: Animated WhatsApp OG 1200x630 Link Preview Card */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, x: 22, y: 12 }}
            animate={
              reducedMotion
                ? { opacity: 1, x: 0, y: 0 }
                : { opacity: 1, x: 0, y: [0, -5, 0] }
            }
            exit={{ opacity: 0, x: 14 }}
            transition={{
              duration: 0.6,
              ease: STAGE_EASE,
              y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="hidden w-[276px] shrink-0 rounded-2xl border border-white/12 bg-[#171614]/95 p-3.5 text-[#F5F2EB] shadow-2xl md:block xl:w-[292px]"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#BDB4A6]">
              <span className="font-medium text-[#F5F2EB]">Preview Tautan WhatsApp</span>
              <span className="shrink-0 font-mono text-[10px]">OG 1200×630</span>
            </div>

            <div className="mt-2.5 rounded-xl bg-[#ECE5DD] p-2.5 text-[#111915]">
              <div className="overflow-hidden rounded-lg bg-[#DCF8C6] p-1.5 shadow-xs">
                <div className="overflow-hidden rounded-md border border-black/10 bg-white">
                  <div className="relative aspect-[1200/630] w-full overflow-hidden bg-[#121110]">
                    <img
                      src={coverImg}
                      alt="Thumbnail OG WhatsApp undangan Raka dan Clara"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-[50%_28%] brightness-90 saturate-75"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
                    <p className="absolute bottom-2 left-2.5 font-editorial text-base text-[#F8F5EE]">
                      {act.coupleGroom} &amp; {act.coupleBride}
                    </p>
                  </div>
                  <div className="bg-neutral-50 px-2.5 py-2">
                    <p className="truncate text-[11px] font-semibold text-neutral-900">
                      Undangan Pernikahan {act.coupleGroom} &amp; {act.coupleBride}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-neutral-600">
                      Khusus untuk Yth. Bapak Irwan &amp; Keluarga
                    </p>
                    <p className="mt-0.5 font-mono text-[9px] text-neutral-400">kalanikah.id</p>
                  </div>
                </div>
                <p className="mt-1.5 truncate px-1 font-mono text-[10px] text-emerald-900 underline">
                  kalanikah.id/u/raka-clara?to=Bapak+Irwan
                </p>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-[#B8B0A3]">
              Terverifikasi aman bukan file .APK — nama tamu otomatis tampil di kartu pratinjau.
            </p>
          </motion.div>
        </div>
      );
    }

    if (act.id === 'ranah-minang-diorama') {
      const sundaTheme = THEME_MANIFESTS['adat-sunda-melati'];
      return (
        <div className="relative flex min-h-[390px] w-full items-center justify-center gap-3 sm:min-h-[500px] xl:gap-4">
          {/* Left: Rumah Gadang & Adat Nusantara Illustration Card */}
          <motion.button
            type="button"
            onClick={() => onSelectThemeDemo(sundaTheme.id)}
            initial={reducedMotion ? false : { opacity: 0, x: -24, rotate: -4.5 }}
            animate={
              reducedMotion
                ? { opacity: 0.94, x: 0, rotate: -4 }
                : { opacity: 0.94, x: 0, rotate: -4, y: [0, -6, 0] }
            }
            exit={{ opacity: 0, x: -16 }}
            transition={{
              duration: 0.6,
              ease: STAGE_EASE,
              y: { duration: 5.8, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="group relative hidden h-[306px] w-[154px] shrink-0 overflow-hidden rounded-[24px] border border-[#E8C984]/30 bg-[#1B2B23] text-left shadow-2xl md:block xl:h-[324px] xl:w-[170px]"
          >
            <img
              src={ASSET_IMAGES.dioramaMinangRumahGadang}
              alt="Ilustrasi arsitektur Rumah Gadang dan Adat Nusantara"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <div className="absolute inset-x-3 bottom-3 text-[#F7F3EB]">
              <p className="font-editorial text-sm leading-tight xl:text-base">{sundaTheme.name}</p>
              <p className="mt-0.5 text-[10px] text-[#E8C984]">Ronce Melati &amp; Siger</p>
            </div>
          </motion.button>

          {/* Center Hero Live Phone: Ranah Minang Diorama */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.55, ease: STAGE_EASE }}
            className="relative z-10 shrink-0"
          >
            <LiveStagePhone
              act={act}
              compact={!isFullscreen}
              onRegisterScrollEl={onRegisterScrollEl}
              onManualScroll={onManualScroll}
            />
          </motion.div>

          {/* Right: Islami Syar'i Architectural Dome Preview Card */}
          <motion.button
            type="button"
            onClick={() => onSelectThemeDemo('islami-syari')}
            initial={reducedMotion ? false : { opacity: 0, x: 24, rotate: 4.5 }}
            animate={
              reducedMotion
                ? { opacity: 0.94, x: 0, rotate: 4 }
                : { opacity: 0.94, x: 0, rotate: 4, y: [0, 6, 0] }
            }
            exit={{ opacity: 0, x: 16 }}
            transition={{
              duration: 0.6,
              ease: STAGE_EASE,
              y: { duration: 6.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="group relative hidden h-[306px] w-[154px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-[24px] border border-[#DEC087]/35 bg-gradient-to-b from-[#132E26] via-[#0F2620] to-[#0A1A15] p-3.5 text-center text-[#F5EFE3] shadow-2xl md:flex xl:h-[324px] xl:w-[170px]"
          >
            <div className="pointer-events-none absolute inset-2.5 rounded-t-[64px] rounded-b-xl border border-[#DEC087]/35" />
            <span className="relative z-10 text-base text-[#DEC087]">
              بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم
            </span>
            <span className="relative z-10 mt-2.5 font-editorial text-xl italic">
              Farhan &amp; Salsabila
            </span>
            <span className="relative z-10 mt-2 text-[10px] leading-snug text-[#D6E0DA]/80">
              Islami Syar&apos;i · Santun tanpa foto mempelai
            </span>
          </motion.button>
        </div>
      );
    }

    // Act 05: wedding-day-ecosystem
    return (
      <div className="relative flex min-h-[390px] w-full flex-col items-center justify-center gap-5 sm:min-h-[500px] md:flex-row">
        {/* Left: Exclusive 3D Royal Live Invitation */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.55, ease: STAGE_EASE }}
          className="relative z-10 shrink-0"
        >
          <LiveStagePhone
            act={act}
            compact={!isFullscreen}
            onRegisterScrollEl={onRegisterScrollEl}
            onManualScroll={onManualScroll}
          />
        </motion.div>

        {/* Right: Stacked Wedding-Day Reception Ecosystem Cards */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, x: 22, y: 12 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: 14 }}
          transition={{ duration: 0.55, ease: STAGE_EASE }}
          className="hidden w-[274px] shrink-0 space-y-3 md:block xl:w-[290px]"
        >
          {/* Card 1: E-Ticket QR Check-in Pass */}
          <div className="rounded-2xl border border-[#DFC085]/30 bg-[#141923]/95 p-4 text-[#F7F3EB] shadow-2xl">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#DFC085]">
                <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>E-Ticket QR Check-in</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-[#9AA6B8]">Meja VIP 01</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 text-[#11151C]">
                <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
                  <rect x="4" y="4" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="4" />
                  <rect x="10" y="10" width="6" height="6" fill="currentColor" />
                  <rect x="42" y="4" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="4" />
                  <rect x="48" y="10" width="6" height="6" fill="currentColor" />
                  <rect x="4" y="42" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="4" />
                  <rect x="10" y="48" width="6" height="6" fill="currentColor" />
                  <path
                    d="M28 8h6v6h-6zm0 12h6v6h-6zm8 6h6v6h-6zM8 28h10v6H8zm16 0h10v6H24zm16 0h10v6H40zm14 0h6v10h-6zM28 40h10v6H28zm14 4h14v6H42zm-14 8h8v8h-8zm16 2h12v6H44z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#F7F3EB]">Bapak Irwan &amp; Ibu</p>
                <p className="mt-0.5 font-mono text-[11px] text-[#DFC085]">KN-REZA-VIP01</p>
                <p className="mt-1 text-[10px] text-[#9AA6B8]">Tamu VIP · 2 Kursi Dipesan</p>
              </div>
            </div>
          </div>

          {/* Card 2: Layar Sambutan VIP & RSVP Live Summary */}
          <motion.div
            animate={reducedMotion ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            className="rounded-2xl border border-white/12 bg-gradient-to-br from-[#1C2330] to-[#11151E] p-4 text-[#F7F3EB] shadow-2xl"
          >
            <p className="text-[10px] font-medium tracking-[0.14em] text-[#DFC085] uppercase">
              Layar Sambutan Resepsi
            </p>
            <p className="mt-1.5 font-editorial text-xl leading-snug text-[#F7F3EB]">
              Selamat Datang, Bapak Irwan &amp; Ibu
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-[#BAC4D4] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#DFC085]" aria-hidden="true" />
                <span>248 Hadir</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>42 Ucapan Doa</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    );
  }
);

ShowcaseStageVisual.displayName = 'ShowcaseStageVisual';

export const ShowcaseReel: React.FC<ShowcaseReelProps> = ({
  onStartOnboarding,
  onOpenGuestDemo,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [actIndex, setActIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [studioStep, setStudioStep] = useState(0);

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const actIndexRef = useRef(actIndex);
  actIndexRef.current = actIndex;

  const studioStepRef = useRef(0);
  const phoneScrollElRef = useRef<HTMLDivElement | null>(null);
  const phoneManualOverrideRef = useRef(false);
  const activeProgressBarRef = useRef<HTMLDivElement | null>(null);

  const currentAct = SHOWCASE_ACTS[actIndex] ?? SHOWCASE_ACTS[0];

  useModalA11y(isFullscreen, () => setIsFullscreen(false));

  const registerPhoneScrollEl = useCallback((el: HTMLDivElement | null) => {
    phoneScrollElRef.current = el;
    phoneManualOverrideRef.current = false;
  }, []);

  const handleManualScroll = useCallback(() => {
    phoneManualOverrideRef.current = true;
  }, []);

  const goToAct = useCallback((nextIndex: number) => {
    const safeIndex = stepShowcaseAct(nextIndex, 0, SHOWCASE_ACTS.length);
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    phoneManualOverrideRef.current = false;
    studioStepRef.current = 0;
    setStudioStep(0);
    setActIndex(safeIndex);
    if (activeProgressBarRef.current) {
      activeProgressBarRef.current.style.transform = 'scaleX(0)';
    }
    if (phoneScrollElRef.current) {
      phoneScrollElRef.current.scrollTop = 0;
    }
  }, []);

  const handleStep = useCallback((delta: number) => {
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    phoneManualOverrideRef.current = false;
    studioStepRef.current = 0;
    setStudioStep(0);
    setActIndex((prev) => stepShowcaseAct(prev, delta, SHOWCASE_ACTS.length));
    if (activeProgressBarRef.current) {
      activeProgressBarRef.current.style.transform = 'scaleX(0)';
    }
  }, []);

  // Zero-re-render rAF timeline: drives compositor progress bar & phone camera glide directly on DOM refs
  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaMs = Math.min(120, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;

      const active = SHOWCASE_ACTS[actIndexRef.current] ?? SHOWCASE_ACTS[0];
      elapsedRef.current += deltaMs;

      if (elapsedRef.current >= active.durationMs) {
        elapsedRef.current = 0;
        phoneManualOverrideRef.current = false;
        studioStepRef.current = 0;
        const nextIdx = stepShowcaseAct(actIndexRef.current, 1, SHOWCASE_ACTS.length);
        actIndexRef.current = nextIdx;
        setStudioStep(0);
        setActIndex(nextIdx);
        if (activeProgressBarRef.current) {
          activeProgressBarRef.current.style.transform = 'scaleX(0)';
        }
      } else {
        const p = computeActProgress(elapsedRef.current, active.durationMs);

        // Update active timeline bar directly on GPU compositor layer
        if (activeProgressBarRef.current) {
          activeProgressBarRef.current.style.transform = `scaleX(${p})`;
        }

        // Smooth automated camera glide inside live invitation phone
        const scrollEl = phoneScrollElRef.current;
        if (scrollEl && !phoneManualOverrideRef.current) {
          const maxScroll = Math.max(0, Math.min(scrollEl.scrollHeight - scrollEl.clientHeight, 760));
          if (maxScroll > 0) {
            scrollEl.scrollTop = computeShowcaseAutoScrollTop(p, maxScroll, prefersReducedMotion);
          }
        }

        // Update Act 01 Studio highlight step discretely (max 5 state updates per 7s)
        if (actIndexRef.current === 0) {
          const nextStep = Math.min(STUDIO_EDITOR_BLOCKS.length - 1, Math.floor(p * STUDIO_EDITOR_BLOCKS.length));
          if (nextStep !== studioStepRef.current) {
            studioStepRef.current = nextStep;
            setStudioStep(nextStep);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isPlaying, prefersReducedMotion]);

  // Keyboard shortcuts while in Fullscreen Cinema Lightbox
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, handleStep]);

  const handleSelectThemeDemo = useCallback(
    (themeId: ThemeId) => {
      setIsFullscreen(false);
      onOpenGuestDemo(themeId);
    },
    [onOpenGuestDemo]
  );

  const renderShowcaseBody = (fullscreenView: boolean) => {
    // Never mount two live InvitationRenderer stages simultaneously when fullscreen is open
    const shouldMountStage = fullscreenView ? isFullscreen : !isFullscreen;

    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br transition-colors duration-700 ${
          currentAct.stageSurface
        } ${
          fullscreenView
            ? 'flex h-full w-full flex-col justify-between p-4 sm:p-8 lg:px-12 lg:py-9'
            : 'rounded-[28px] border border-[#DEC087]/20 p-5 shadow-[0_32px_80px_-34px_rgba(6,20,16,0.75)] sm:p-8 lg:p-10'
        }`}
      >
        {/* Dynamic Per-Act Ambient Stage Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{ background: currentAct.ambientGlow }}
        />

        {/* Top Bar Inside Stage: Compact Single-Row on Mobile, Full Controls on Desktop */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/10 pb-3 sm:gap-4 sm:pb-4">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#C7D2CD]">
            <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-[#DEC087] tabular-nums">
              {currentAct.chapter} / 0{SHOWCASE_ACTS.length}
            </span>
            <span aria-hidden="true" className="hidden shrink-0 text-white/25 sm:inline">
              ·
            </span>
            <span className="hidden truncate font-medium text-[#F7F3EB] sm:inline">
              Showcase KalaNikah — {currentAct.shortLabel}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid={fullscreenView ? 'showcase-fs-play-toggle' : 'showcase-play-toggle'}
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Jeda animasi showcase' : 'Putar animasi showcase'}
              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-medium text-[#F7F3EB] transition-colors hover:bg-white/12 whitespace-nowrap sm:w-auto sm:rounded-xl sm:px-3"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 shrink-0 text-[#DEC087]" aria-hidden="true" />
                  <span className="hidden sm:inline">Jeda</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0 text-[#DEC087]" aria-hidden="true" />
                  <span className="hidden sm:inline">Putar</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid={fullscreenView ? 'showcase-fs-prev-btn' : 'showcase-prev-btn'}
              onClick={() => handleStep(-1)}
              aria-label="Bab showcase sebelumnya"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F7F3EB] transition-colors hover:bg-white/12 sm:rounded-xl"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid={fullscreenView ? 'showcase-fs-next-btn' : 'showcase-next-btn'}
              onClick={() => handleStep(1)}
              aria-label="Bab showcase berikutnya"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F7F3EB] transition-colors hover:bg-white/12 sm:rounded-xl"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid={fullscreenView ? 'showcase-fs-export-btn' : 'showcase-export-btn'}
              onClick={() => {
                setIsPlaying(false);
                setIsFullscreen(false);
                setIsExportModalOpen(true);
              }}
              aria-label="Ekspor animasi showcase ke video MP4"
              className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-[#DEC087]/40 bg-[#DEC087]/14 px-3 text-[11px] font-semibold text-[#F7F3EB] transition-colors hover:bg-[#DEC087]/24 whitespace-nowrap sm:gap-1.5 sm:rounded-xl sm:text-xs"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[#DEC087]" aria-hidden="true" />
              <span className="sm:hidden">MP4</span>
              <span className="hidden sm:inline">Ekspor MP4</span>
            </button>

            {fullscreenView ? (
              <button
                type="button"
                data-testid="showcase-close-fullscreen-btn"
                onClick={() => setIsFullscreen(false)}
                aria-label="Tutup mode layar penuh"
                className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-[#DEC087]/40 bg-[#DEC087]/12 text-xs font-semibold text-[#F7F3EB] transition-colors hover:bg-[#DEC087]/22 whitespace-nowrap sm:w-auto sm:rounded-xl sm:px-3"
              >
                <X className="h-4 w-4 shrink-0 text-[#DEC087]" aria-hidden="true" />
                <span className="hidden sm:inline">Tutup</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="showcase-fullscreen-btn"
                onClick={() => setIsFullscreen(true)}
                aria-label="Buka showcase layar penuh"
                className="hidden h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-[#F7F3EB] transition-colors hover:bg-white/12 whitespace-nowrap sm:inline-flex"
              >
                <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#DEC087]" aria-hidden="true" />
                <span>Layar Penuh</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Split Stage: Visual Phone FIRST on Mobile, Editorial Narrative Left on Desktop */}
        <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-4 py-4 lg:grid-cols-12 lg:gap-8 lg:py-8">
          <div className="order-2 min-w-0 text-center lg:order-1 lg:col-span-5 lg:text-left">
            <motion.div
              key={currentAct.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: STAGE_EASE }}
            >
              <p
                className="hidden text-xs font-medium tracking-[0.14em] sm:block"
                style={{ color: currentAct.accentHex }}
              >
                {currentAct.eyebrow}
              </p>

              <h3
                className="font-editorial text-[22px] font-semibold leading-[1.16] tracking-[-0.02em] text-[#F7F3EB] sm:mt-3 sm:text-[32px] lg:text-[36px]"
                style={{ textWrap: 'balance' }}
              >
                {currentAct.title}{' '}
                <em className="font-medium italic" style={{ color: currentAct.accentHex }}>
                  {currentAct.emphasis}
                </em>
              </h3>

              <p className="mt-4 hidden text-sm leading-relaxed text-[#CBD5D0] sm:block sm:text-[15px]">
                {currentAct.description}
              </p>

              {/* Clean Unboxed Metadata Highlights (Desktop Only to Keep Mobile Calm) */}
              <div className="mt-5 hidden flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-white/10 py-3.5 text-xs text-[#E4DFD4] sm:flex">
                {currentAct.metaHighlights.map((highlight, idx) => (
                  <React.Fragment key={highlight}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                    )}
                    <span className="font-medium">{highlight}</span>
                  </React.Fragment>
                ))}
              </div>

              {/* Action Buttons Wired to Featured Theme (Sleek Side-by-Side Row on Mobile) */}
              <div className="mt-4 flex items-center justify-center gap-2 sm:mt-6 sm:justify-start sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(false);
                    onStartOnboarding(currentAct.featuredThemeId);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#DEC087] px-4 text-xs font-semibold text-[#0C261F] transition-colors hover:bg-[#EAD1A1] whitespace-nowrap sm:flex-none sm:min-h-[46px] sm:rounded-xl sm:px-5"
                >
                  <span>Pakai {THEME_MANIFESTS[currentAct.featuredThemeId].shortName}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(false);
                    onOpenGuestDemo(currentAct.featuredThemeId);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 text-xs font-semibold text-[#F7F3EB] transition-colors hover:bg-white/12 whitespace-nowrap sm:min-h-[46px] sm:rounded-xl"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Layar Tamu</span>
                </button>
              </div>
            </motion.div>
          </div>

          {/* Visual Stage: FIRST on Mobile, Right 7 Columns on Desktop */}
          <div className="order-1 min-w-0 lg:order-2 lg:col-span-7">
            {shouldMountStage ? (
              <motion.div
                key={currentAct.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: STAGE_EASE }}
              >
                <ShowcaseStageVisual
                  act={currentAct}
                  studioStep={studioStep}
                  reducedMotion={prefersReducedMotion}
                  isFullscreen={fullscreenView}
                  onRegisterScrollEl={registerPhoneScrollEl}
                  onManualScroll={handleManualScroll}
                  onSelectThemeDemo={handleSelectThemeDemo}
                />
              </motion.div>
            ) : (
              <div className="min-h-[390px] sm:min-h-[500px]" aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Bottom 5-Act Interactive Chapter Timeline (Single-Row Snap Scroll on Mobile, 5-Col Grid on Desktop) */}
        <div
          role="tablist"
          aria-label="Bab animasi showcase KalaNikah"
          className="phone-screen-scroll relative z-10 -mx-1 flex gap-2 overflow-x-auto border-t border-white/10 px-1 pt-4 snap-x sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-3 sm:overflow-visible sm:px-0"
        >
          {SHOWCASE_ACTS.map((act, idx) => {
            const isActive = idx === actIndex;
            const isCompleted = idx < actIndex;
            const initialBarScale = isActive
              ? computeActProgress(elapsedRef.current, act.durationMs)
              : isCompleted
                ? 1
                : 0;

            return (
              <button
                key={act.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={fullscreenView ? `showcase-fs-act-${idx}` : `showcase-act-${idx}`}
                onClick={() => goToAct(idx)}
                className={`group flex min-h-[48px] min-w-[126px] shrink-0 snap-start flex-col justify-between rounded-xl px-2.5 py-2 text-left transition-colors sm:min-w-0 ${
                  isActive
                    ? 'bg-white/12 text-[#F7F3EB] ring-1 ring-[#DEC087]/30'
                    : 'bg-white/[0.03] text-[#9FB1AA] hover:bg-white/[0.06] hover:text-[#F7F3EB]'
                }`}
              >
                <div className="flex items-baseline gap-1.5 text-xs">
                  <span
                    className={`shrink-0 font-mono text-[10px] tabular-nums ${
                      isActive ? 'text-[#DEC087]' : 'text-white/40'
                    }`}
                  >
                    {act.chapter}
                  </span>
                  <span className="truncate font-medium">{act.shortLabel}</span>
                </div>

                {/* Compositor-Only Progress Hairline */}
                <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    ref={isActive && shouldMountStage ? activeProgressBarRef : undefined}
                    className="h-full w-full origin-left rounded-full bg-[#DEC087]"
                    style={{
                      transform: `scaleX(${initialBarScale})`,
                      transition: isActive ? 'none' : 'transform 220ms ease-out',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <section
        id="showcase"
        data-testid="showcase-reel"
        aria-label="Animasi Showcase Website dan Undangan KalaNikah"
        className="border-b border-[#E5DEC9] bg-[#F8F6F1] py-10 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Editorial Section Intro (Crisp on Mobile, Full Context on Desktop) */}
          <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-8 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E6F3E] sm:text-xs">
                Pertunjukan Interaktif
              </p>
              <h2
                className="mt-1.5 font-editorial text-[26px] font-semibold leading-[1.14] tracking-[-0.02em] text-[#111915] sm:mt-2 sm:text-[42px]"
                style={{ textWrap: 'balance' }}
              >
                Lihat langsung kualitas{' '}
                <em className="font-medium italic text-[#0D3B2E]">undangan Anda.</em>
              </h2>
            </div>
            <p className="hidden max-w-md text-sm leading-relaxed text-[#555A53] sm:block">
              Lima babak animasi langsung yang menampilkan cara kerja studio desain, gerak 2.5D
              tiap tema budaya, tampilan di WhatsApp, hingga QR Check-in resepsi.
            </p>
          </div>

          {renderShowcaseBody(false)}
        </div>
      </section>

      {/* Fullscreen Cinema Lightbox */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mode layar penuh showcase KalaNikah"
          data-testid="showcase-fullscreen-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92"
        >
          <div className="h-[100dvh] w-full overflow-y-auto">
            {renderShowcaseBody(true)}
          </div>
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            aria-label="Keluar layar penuh"
            className="sr-only"
          >
            <Minimize2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* MP4 Showcase Video Exporter Modal */}
      <ShowcaseExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </>
  );
};
