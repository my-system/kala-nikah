import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  Leaf,
  LogOut,
  Menu,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { ThemeId, TierId, UserSession } from '../types/invitation';
import { ASSET_IMAGES, PRICING_PLANS, THEME_LIST, THEME_MANIFESTS } from '../data/themes';
import { createDefaultInvitationData } from '../data/defaultInvitation';
import { calculateInvitationSavings, formatRupiah } from '../utils/colorMatcher';
import { InvitationRenderer } from './renderer/InvitationRenderer';
import { PendopoGununganEmblem } from './renderer/CinematicStage';
import { IstanaKacaDomeCrest } from './renderer/IstanaKacaStage';
import { PWAInstallButton } from './PWAInstallButton';
import { ShowcaseReel } from './ShowcaseReel';

interface LandingPageProps {
  hasSavedDraft: boolean;
  session?: UserSession | null;
  isCloudSignedIn?: boolean;
  cloudAuthReady?: boolean;
  isAdmin?: boolean;
  pendingAccessCount?: number;
  onOpenAdminAccess?: () => void;
  onGoogleSignIn?: () => Promise<UserSession | null> | void;
  onGoogleSignOut?: () => Promise<void> | void;
  onStartOnboarding: (themeId?: ThemeId, tier?: TierId) => void;
  onOpenStudio: () => void;
  onOpenGuestDemo: (themeId: ThemeId) => void;
}

const STAGE_AMBIENCE: Record<ThemeId, { glow: string; pedestal: string; accent: string }> = {
  'minimalis-japandi': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(196, 176, 140, 0.34), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#F1EDE4] via-[#EAE3D5] to-[#E2D9C8]',
    accent: '#3B6251',
  },
  'keraton-jawa-25d': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(186, 141, 68, 0.34), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#2A2018] via-[#211812] to-[#19120D]',
    accent: '#C9A25B',
  },
  'islami-syari': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(28, 96, 75, 0.28), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#E9EFEA] via-[#DFEAE2] to-[#D4E2D8]',
    accent: '#1D5E4A',
  },
  'floral-garden-25d': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(114, 154, 124, 0.28), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#EFF2EA] via-[#E5EBDD] to-[#DAE3D0]',
    accent: '#3C6A54',
  },
  'adat-minang-emas': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(154, 48, 56, 0.32), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#321519] via-[#261013] to-[#1B0B0D]',
    accent: '#D4AA56',
  },
  'exclusive-3d-royal': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(212, 178, 112, 0.34), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#1C1F26] via-[#15181E] to-[#0F1116]',
    accent: '#D4B270',
  },
  'adat-sunda-melati': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(47, 102, 82, 0.26), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#EEF3EB] via-[#E5EDE3] to-[#DAE5D7]',
    accent: '#2F6652',
  },
  'adat-bali-pawiwahan': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(216, 168, 85, 0.32), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#2D1D18] via-[#231612] to-[#1A100D]',
    accent: '#D8A855',
  },
  'editorial-monokrom': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(160, 158, 152, 0.28), rgba(248, 246, 241, 0) 68%)',
    pedestal: 'from-[#1F1F1E] via-[#171716] to-[#111110]',
    accent: '#E5E2DC',
  },
  'pendopo-cahaya-cinematic': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(223, 193, 135, 0.36), rgba(12, 28, 23, 0) 68%)',
    pedestal: 'from-[#122620] via-[#0C1C17] to-[#081310]',
    accent: '#DFC187',
  },
  'layar-kisah-cinema': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(212, 199, 180, 0.3), rgba(18, 17, 16, 0) 68%)',
    pedestal: 'from-[#1C1B19] via-[#141312] to-[#0C0B0A]',
    accent: '#D4C7B4',
  },
  'ranah-minang-diorama': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(164, 56, 62, 0.28), rgba(245, 234, 218, 0) 68%)',
    pedestal: 'from-[#F3E6D5] via-[#EAD8C3] to-[#DFC8AF]',
    accent: '#7A1A22',
  },
  'istana-kaca-botani': {
    glow: 'radial-gradient(circle at 50% 38%, rgba(223, 194, 134, 0.36), rgba(17, 37, 36, 0) 68%)',
    pedestal: 'from-[#163130] via-[#102524] to-[#0A1818]',
    accent: '#DFC286',
  },
};

type ThemeFilterTab = 'semua' | 'adat' | 'modern' | 'islami-royal';

const THEME_FILTER_TABS: { id: ThemeFilterTab; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'adat', label: 'Adat Nusantara' },
  { id: 'modern', label: 'Modern' },
  { id: 'islami-royal', label: 'Islami & Royal' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  hasSavedDraft,
  session = null,
  isCloudSignedIn = false,
  cloudAuthReady = true,
  isAdmin = false,
  pendingAccessCount = 0,
  onOpenAdminAccess,
  onGoogleSignIn,
  onGoogleSignOut,
  onStartOnboarding,
  onOpenStudio,
  onOpenGuestDemo,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileNameEditOpen, setMobileNameEditOpen] = useState(false);
  const [sandboxGroom, setSandboxGroom] = useState('Bagas');
  const [sandboxBride, setSandboxBride] = useState('Nadin');
  const [sandboxTheme, setSandboxTheme] = useState<ThemeId>('minimalis-japandi');
  const [themeFilter, setThemeFilter] = useState<ThemeFilterTab>('semua');
  const [guestSliderCount, setGuestSliderCount] = useState(350);
  const sandboxScrollRef = useRef<HTMLDivElement>(null);

  const mobileOrderedThemes = useMemo(() => {
    const japandi = THEME_LIST.filter((t) => t.id === 'minimalis-japandi');
    const signature = THEME_LIST.filter(
      (t) => t.cinematicProfile && t.cinematicProfile !== 'none'
    );
    const otherClassic = THEME_LIST.filter(
      (t) => t.id !== 'minimalis-japandi' && (!t.cinematicProfile || t.cinematicProfile === 'none')
    );
    return [...japandi, ...signature, ...otherClassic];
  }, []);

  const jumpToSection = (sectionId: string) => {
    setMobileNavOpen(false);
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === 'showcase' || window.location.hash === '#showcase') {
      const target = document.getElementById('showcase');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  const filteredThemes = useMemo(() => {
    if (themeFilter === 'semua') return THEME_LIST;
    if (themeFilter === 'islami-royal') {
      return THEME_LIST.filter((t) => t.category === 'islami' || t.category === 'royal');
    }
    return THEME_LIST.filter((t) => t.category === themeFilter);
  }, [themeFilter]);

  const savings = useMemo(
    () => calculateInvitationSavings(guestSliderCount, 149_000),
    [guestSliderCount]
  );

  const sandboxData = useMemo(() => {
    const base = createDefaultInvitationData(sandboxTheme);
    return {
      ...base,
      cover: {
        ...base.cover,
        groomNickname: sandboxGroom.trim() || 'Bagas',
        brideNickname: sandboxBride.trim() || 'Nadin',
      },
      blocks: base.blocks.filter((b) =>
        ['cover', 'couple_profile', 'event_schedule'].includes(b.id)
      ),
    };
  }, [sandboxGroom, sandboxBride, sandboxTheme]);

  const stageTheme = STAGE_AMBIENCE[sandboxTheme] ?? STAGE_AMBIENCE['minimalis-japandi'];
  const isDarkPedestal =
    sandboxTheme === 'keraton-jawa-25d' ||
    sandboxTheme === 'adat-minang-emas' ||
    sandboxTheme === 'exclusive-3d-royal' ||
    sandboxTheme === 'adat-bali-pawiwahan' ||
    sandboxTheme === 'editorial-monokrom' ||
    sandboxTheme === 'pendopo-cahaya-cinematic' ||
    sandboxTheme === 'layar-kisah-cinema' ||
    sandboxTheme === 'istana-kaca-botani';

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8F6F1] text-[#1A1C19]">
      {/* Top Bar: Strict 3-Zone Luxury Atelier Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9]/80 bg-[#FAF8F4]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:gap-8 sm:px-6">
          <a
            href="#/"
            className="font-editorial text-[24px] font-semibold tracking-tight text-[#0C261F] whitespace-nowrap shrink-0 sm:text-[26px]"
          >
            KalaNikah
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-[13px] font-medium text-[#52564F] md:flex"
          >
            <a
              href="#showcase"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('showcase');
              }}
              className="transition-colors hover:text-[#0C261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Showcase
            </a>
            <a
              href="#tema"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('tema');
              }}
              className="transition-colors hover:text-[#0C261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Tema
            </a>
            <a
              href="#kalkulator"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('kalkulator');
              }}
              className="transition-colors hover:text-[#0C261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Kalkulator
            </a>
            <a
              href="#harga"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('harga');
              }}
              className="transition-colors hover:text-[#0C261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Harga
            </a>
            <button
              type="button"
              onClick={() => onOpenGuestDemo(sandboxTheme)}
              className="transition-colors hover:text-[#0C261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Contoh Tamu
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton compact />
            {isAdmin && onOpenAdminAccess && (
              <button
                type="button"
                data-testid="landing-admin-access-btn"
                onClick={onOpenAdminAccess}
                className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#DEC087]/70 bg-[#FAF4E8] px-3.5 py-2 text-xs font-semibold text-[#0C261F] transition-colors hover:bg-[#F2E6CC] whitespace-nowrap shrink-0 sm:min-h-[42px]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#9F7B38]" aria-hidden="true" />
                <span className="hidden sm:inline">Kelola Akses</span>
                <span className="sm:hidden">Akses</span>
                {pendingAccessCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white">
                    {pendingAccessCount}
                  </span>
                )}
              </button>
            )}
            {isCloudSignedIn && session ? (
              <div className="hidden items-center gap-1.5 rounded-full border border-[#DFD7C8] bg-white px-2 py-1 text-xs text-[#1A1C19] sm:flex">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0C261F] text-[10px] font-semibold text-[#F7F3EB]">
                  {session.avatarInitials}
                </span>
                <span className="max-w-[96px] truncate text-xs font-medium text-[#1A1C19]">
                  {session.name.split(' ')[0]}
                </span>
                {onGoogleSignOut && (
                  <button
                    type="button"
                    onClick={() => void onGoogleSignOut()}
                    aria-label="Keluar dari akun Google"
                    title="Keluar dari akun Google"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#6B6358] transition-colors hover:bg-[#F2EDE2] hover:text-[#1A1C19]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : onGoogleSignIn ? (
              <button
                type="button"
                data-testid="landing-google-signin-btn"
                disabled={!cloudAuthReady || signingIn}
                onClick={async () => {
                  if (signingIn) return;
                  setSigningIn(true);
                  try {
                    await onGoogleSignIn();
                  } finally {
                    setSigningIn(false);
                  }
                }}
                className="hidden min-h-[42px] items-center gap-1.5 rounded-full border border-[#D8CEBC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A1C19] transition-colors hover:border-[#0C261F] hover:bg-[#F5F1E8] disabled:opacity-50 whitespace-nowrap shrink-0 sm:inline-flex"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{signingIn ? 'Memuat...' : 'Masuk Google'}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => (hasSavedDraft ? onOpenStudio() : onStartOnboarding(sandboxTheme))}
              className="inline-flex min-h-[40px] items-center rounded-full bg-[#0C261F] px-4 py-2 text-xs font-semibold tracking-wide text-[#F7F3EB] transition-all duration-200 hover:bg-[#143B30] whitespace-nowrap shrink-0 sm:min-h-[42px] sm:px-5"
            >
              {hasSavedDraft ? 'Studio' : 'Buat Undangan'}
            </button>
            <button
              type="button"
              aria-label={mobileNavOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0C261F] transition-colors hover:bg-[#EFECE4] md:hidden"
            >
              {mobileNavOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Clean Slide-Down Mobile Navigation Drawer */}
        {mobileNavOpen && (
          <nav
            aria-label="Navigasi seluler"
            className="border-t border-[#E5DEC9] bg-[#FAF8F4] px-5 py-4 md:hidden"
          >
            <div className="flex flex-col divide-y divide-[#EDE6D6]">
              {[
                { label: 'Showcase', id: 'showcase' },
                { label: 'Koleksi 13 Tema', id: 'tema' },
                { label: 'Kalkulator Hemat', id: 'kalkulator' },
                { label: 'Harga Paket', id: 'harga' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpToSection(item.id)}
                  className="flex min-h-[46px] w-full items-center justify-between text-left text-sm font-medium text-[#1A1C19] transition-colors hover:text-[#0C261F]"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#8E6F3E]" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onOpenGuestDemo(sandboxTheme);
                }}
                className="flex min-h-[46px] w-full items-center justify-between text-left text-sm font-semibold text-[#0C261F]"
              >
                <span>Contoh Layar Tamu</span>
                <Eye className="h-3.5 w-3.5 text-[#0C261F]" aria-hidden="true" />
              </button>
              {isAdmin && onOpenAdminAccess && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onOpenAdminAccess();
                  }}
                  className="flex min-h-[46px] w-full items-center justify-between text-left text-sm font-semibold text-[#9F7B38]"
                >
                  <span className="inline-flex items-center gap-2">
                    <span>Kelola Akses Website</span>
                    {pendingAccessCount > 0 && (
                      <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {pendingAccessCount}
                      </span>
                    )}
                  </span>
                  <ShieldCheck className="h-4 w-4 text-[#9F7B38]" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Clean Google Account Action inside Mobile Drawer */}
            {(isCloudSignedIn && session) || onGoogleSignIn ? (
              <div className="mt-3 border-t border-[#E5DEC9] pt-3">
                {isCloudSignedIn && session ? (
                  <div className="flex items-center justify-between rounded-2xl border border-[#DFD7C8] bg-white px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0C261F] text-[11px] font-semibold text-[#F7F3EB]">
                        {session.avatarInitials}
                      </span>
                      <span className="font-medium text-[#1A1C19]">{session.name}</span>
                    </div>
                    {onGoogleSignOut && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileNavOpen(false);
                          void onGoogleSignOut();
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#6B6358] hover:bg-[#F2EDE2]"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Keluar</span>
                      </button>
                    )}
                  </div>
                ) : onGoogleSignIn ? (
                  <button
                    type="button"
                    disabled={!cloudAuthReady || signingIn}
                    onClick={async () => {
                      if (signingIn) return;
                      setSigningIn(true);
                      try {
                        await onGoogleSignIn();
                      } finally {
                        setSigningIn(false);
                        setMobileNavOpen(false);
                      }
                    }}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#D8CEBC] bg-white text-xs font-semibold text-[#1A1C19] transition-colors hover:bg-[#F5F1E8] disabled:opacity-50"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>{signingIn ? 'Memuat...' : 'Masuk dengan Google'}</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </nav>
        )}
      </header>

      <main>
        {/* HERO: Visual-First Luxury Bridal Atelier on Mobile + Editorial Split on Desktop */}
        <section className="relative overflow-hidden">
          <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6 sm:pt-8 lg:pt-12 lg:pb-20">
            {/* Mobile-Only Ultra-Crisp Poetic Headline (Visual Phone Follows Immediately) */}
            <div className="mb-4 text-center lg:hidden">
              <h1
                className="font-editorial text-[31px] font-medium leading-[1.06] tracking-[-0.015em] text-[#111915]"
                style={{ textWrap: 'balance' }}
              >
                Undangan digital yang{' '}
                <em className="font-normal italic text-[#0D3B2E]">tenang</em> &amp; berkelas.
              </h1>
              <p className="mt-1.5 text-xs text-[#646961]">
                13 tema budaya &amp; sinematik 2.5D · Siap dalam 3 menit
              </p>
            </div>

            <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-12">
              {/* Desktop Left Column / Mobile Compact Interactive Theme & CTA Bar Below Phone */}
              <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
                {/* Desktop Full Editorial Copy */}
                <div className="hidden lg:block">
                  <p className="text-xs font-medium tracking-[0.14em] text-[#8E6F3E]">
                    kalanikah.id · Studio Undangan Digital Indonesia
                  </p>

                  <h1
                    className="mt-2.5 font-editorial text-[clamp(2.4rem,4.3vw,3.95rem)] font-medium leading-[1.05] tracking-[-0.015em] text-[#111915]"
                    style={{ textWrap: 'balance' }}
                  >
                    Undangan pernikahan digital yang{' '}
                    <em className="font-normal italic text-[#0D3B2E]">tenang,</em> cepat dibuka, dan
                    rapi di WhatsApp.
                  </h1>

                  <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#555A53]">
                    Susun undangan berkelas atelier dalam 3 menit langsung dari ponsel. Cocokkan
                    palet warna otomatis dari foto pre-wedding dengan AI, lengkap dengan validasi
                    peta anti-phishing dan 13 tema budaya hingga sinematik 2.5D.
                  </p>
                </div>

                {/* Mobile Sleek Theme Swatch Strip + Minimal Action Dock */}
                <div className="space-y-3.5 lg:hidden">
                  <div className="flex items-center justify-between px-0.5 text-xs">
                    <span className="font-medium text-[#4A5048]">
                      {THEME_MANIFESTS[sandboxTheme].shortName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileNameEditOpen((prev) => !prev)}
                      className="text-xs font-medium text-[#8E6F3E] underline-offset-4 hover:underline"
                    >
                      {mobileNameEditOpen
                        ? 'Selesai'
                        : `${sandboxGroom || 'Bagas'} & ${sandboxBride || 'Nadin'} · Ubah nama`}
                    </button>
                  </div>

                  {/* Optional Inline Couple Name Inputs (Collapsed by Default for Zero Clutter) */}
                  {mobileNameEditOpen && (
                    <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E2DACA] bg-[#FFFEFB] p-3">
                      <input
                        aria-label="Nama Pria"
                        type="text"
                        value={sandboxGroom}
                        onChange={(e) => setSandboxGroom(e.target.value)}
                        placeholder="Nama Pria"
                        className="w-full min-h-[42px] rounded-xl border border-[#DFD8C8] bg-[#FAF8F3] px-3 text-sm text-[#141A17] focus:border-[#0D3B2E] focus:bg-white focus:outline-none"
                      />
                      <input
                        aria-label="Nama Wanita"
                        type="text"
                        value={sandboxBride}
                        onChange={(e) => setSandboxBride(e.target.value)}
                        placeholder="Nama Wanita"
                        className="w-full min-h-[42px] rounded-xl border border-[#DFD8C8] bg-[#FAF8F3] px-3 text-sm text-[#141A17] focus:border-[#0D3B2E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  {/* 1-Row Luxury Swipeable Theme Swatch Rail */}
                  <div
                    role="tablist"
                    aria-label="Pilih tema pratinjau cepat"
                    className="phone-screen-scroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 snap-x"
                  >
                    {mobileOrderedThemes.map((t) => {
                      const active = sandboxTheme === t.id;
                      const isCinematic = Boolean(
                        t.cinematicProfile && t.cinematicProfile !== 'none'
                      );
                      return (
                        <button
                          key={t.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setSandboxTheme(t.id)}
                          className={`inline-flex min-h-[42px] shrink-0 snap-start items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-all duration-200 whitespace-nowrap ${
                            active
                              ? 'border-[#0C261F] bg-[#0C261F] text-[#F7F3EB] shadow-sm'
                              : isCinematic
                              ? 'border-[#D9CEB8] bg-[#FFFEFB] text-[#1A1C19]'
                              : 'border-[#E6DFCE] bg-[#F3EFE6] text-[#4A5048]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: t.palettes[0].swatches[1] }}
                          />
                          <span>{t.shortName}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Single Commanding Capsule CTA + Quiet Text Secondary */}
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => onStartOnboarding(sandboxTheme)}
                      className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#0C261F] px-6 text-sm font-semibold text-[#F7F3EB] shadow-[0_14px_30px_-14px_rgba(12,38,31,0.55)] transition-all duration-200 hover:bg-[#143B30] whitespace-nowrap"
                    >
                      <span>Buat Undangan Gratis</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenGuestDemo(sandboxTheme)}
                      className="mt-1.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 text-xs font-medium text-[#52564F] transition-colors hover:text-[#0C261F]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lihat contoh layar tamu</span>
                    </button>
                  </div>
                </div>

                {/* Desktop Interactive Atelier Sandbox Surface */}
                <div className="mt-6 hidden rounded-2xl border border-[#E2DACA] bg-[#FFFEFB] p-6 shadow-[0_14px_40px_-24px_rgba(12,38,31,0.22)] lg:block">
                  <div className="flex items-baseline justify-between gap-2 border-b border-[#EFEAE0] pb-2.5">
                    <h2 className="text-sm font-semibold text-[#111915]">
                      Coba Langsung Nama Anda
                    </h2>
                    <span className="text-[11px] text-[#7A7E77]">Pratinjau langsung</span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3">
                    <div>
                      <label
                        htmlFor="sandbox-groom"
                        className="mb-1 block text-xs font-medium text-[#464B44]"
                      >
                        Nama Pria
                      </label>
                      <input
                        id="sandbox-groom"
                        type="text"
                        value={sandboxGroom}
                        onChange={(e) => setSandboxGroom(e.target.value)}
                        placeholder="Bagas"
                        className="w-full min-h-[44px] rounded-xl border border-[#DFD8C8] bg-[#FAF8F3] px-3 text-sm text-[#141A17] transition-colors focus:border-[#0D3B2E] focus:bg-white focus:outline-none sm:px-3.5"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sandbox-bride"
                        className="mb-1 block text-xs font-medium text-[#464B44]"
                      >
                        Nama Wanita
                      </label>
                      <input
                        id="sandbox-bride"
                        type="text"
                        value={sandboxBride}
                        onChange={(e) => setSandboxBride(e.target.value)}
                        placeholder="Nadin"
                        className="w-full min-h-[44px] rounded-xl border border-[#DFD8C8] bg-[#FAF8F3] px-3 text-sm text-[#141A17] transition-colors focus:border-[#0D3B2E] focus:bg-white focus:outline-none sm:px-3.5"
                      />
                    </div>
                  </div>

                  <div className="mt-3.5 sm:mt-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#464B44]">
                        Pilih Tema Instan (13 Karakter)
                      </span>
                      <span className="text-[10px] font-medium text-[#8E6F3E] sm:hidden">
                        Geser tema klasik →
                      </span>
                    </div>
                    <div
                      role="tablist"
                      aria-label="Pilihan tema pratinjau langsung"
                      className="space-y-2 rounded-xl bg-[#F2EFE7] p-2"
                    >
                      {/* Classic & Traditional Themes: Smooth 1-Row Horizontal Rail on Mobile, Balanced Wrap on Desktop */}
                      <div className="phone-screen-scroll -mx-0.5 flex gap-1.5 overflow-x-auto px-0.5 pb-0.5 snap-x sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                        {THEME_LIST.filter(
                          (t) => !t.cinematicProfile || t.cinematicProfile === 'none'
                        ).map((t) => {
                          const active = sandboxTheme === t.id;
                          return (
                            <button
                              key={t.id}
                              role="tab"
                              type="button"
                              aria-selected={active}
                              onClick={() => setSandboxTheme(t.id)}
                              className={`flex min-h-[42px] shrink-0 snap-start items-center justify-center gap-1.5 rounded-lg px-3 text-[11px] font-medium transition-all duration-200 whitespace-nowrap sm:flex-1 sm:basis-[calc(33.333%-6px)] sm:px-2.5 sm:text-xs ${
                                active
                                  ? 'bg-white text-[#0C261F] shadow-xs ring-1 ring-[#0C261F]/12'
                                  : 'bg-white/45 text-[#52574F] hover:bg-white/80 hover:text-[#111915]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: t.palettes[0].swatches[1] }}
                              />
                              <span className="truncate">{t.shortName}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Signature 2.5D & Cinematic Themes: Symmetrical 2-Col Grid on Mobile (3 Even Rows), 3-Col on Desktop */}
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {THEME_LIST.filter(
                          (t) => t.cinematicProfile && t.cinematicProfile !== 'none'
                        ).map((t) => {
                          const active = sandboxTheme === t.id;
                          const isCinema = t.cinematicProfile === 'editorial-cinema';
                          const isDiorama = t.cinematicProfile === 'minang-diorama';
                          const isGlasshouse = t.cinematicProfile === 'glasshouse-botani';
                          return (
                            <button
                              key={t.id}
                              role="tab"
                              type="button"
                              aria-selected={active}
                              onClick={() => setSandboxTheme(t.id)}
                              className={`flex min-h-[46px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-all duration-200 ${
                                isCinema
                                  ? active
                                    ? 'bg-[#121110] text-[#F5F2EB] shadow-xs ring-1 ring-[#D4C7B4]/65'
                                    : 'bg-[#1E1C1A]/90 text-[#EAE4D9] hover:bg-[#121110]'
                                  : isDiorama
                                  ? active
                                    ? 'bg-[#6A151D] text-[#FFF9F2] shadow-xs ring-1 ring-[#E6C775]/75'
                                    : 'bg-[#7A1A22]/90 text-[#F8EEE2] hover:bg-[#6A151D]'
                                  : isGlasshouse
                                  ? active
                                    ? 'bg-[#102524] text-[#F6F3EC] shadow-xs ring-1 ring-[#DFC286]/80'
                                    : 'bg-[#163331]/92 text-[#EFF1EB] hover:bg-[#102524]'
                                  : active
                                  ? 'bg-[#0C1C17] text-[#F6F1E6] shadow-xs ring-1 ring-[#DFC187]/65'
                                  : 'bg-[#122620]/90 text-[#F4ECE0] hover:bg-[#0C1C17]'
                              }`}
                            >
                              <span className="inline-flex max-w-full items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 shrink-0 rounded-full border border-white/25"
                                  style={{ backgroundColor: t.palettes[0].swatches[1] }}
                                />
                                <span className="truncate font-semibold">{t.shortName}</span>
                              </span>
                              {t.badge && (
                                <span
                                  className={`inline-flex max-w-full items-center gap-1 truncate text-[8.5px] font-semibold tracking-[0.08em] uppercase sm:text-[9px] ${
                                    isCinema
                                      ? 'text-[#D4C7B4]'
                                      : isDiorama
                                      ? 'text-[#F0D38A]'
                                      : 'text-[#DFC187]'
                                  }`}
                                >
                                  <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{t.badge}</span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-center sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => onStartOnboarding(sandboxTheme)}
                      className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0C261F] px-5 text-sm font-semibold text-[#F7F3EB] transition-all duration-200 hover:bg-[#143B30] whitespace-nowrap"
                    >
                      <span>Buat Undangan Gratis (3 Menit)</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenGuestDemo(sandboxTheme)}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#D8D0BE] bg-white px-4 text-xs font-semibold text-[#1A211D] transition-colors hover:bg-[#F8F6F1] whitespace-nowrap sm:min-h-[48px]"
                    >
                      <span>Buka Layar Tamu</span>
                    </button>
                  </div>
                </div>

                {/* Unboxed Trust Strip (Desktop Only — Mobile Keeps First Screen Clean) */}
                <div className="mt-5 hidden flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E5DEC9] pt-4 text-xs font-medium text-[#4A5048] lg:flex">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 shrink-0 text-[#8E6F3E]" aria-hidden="true" />
                    Muat &lt;2 Detik di HP Android
                  </span>
                  <span className="text-[#C8BFA9]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#8E6F3E]" aria-hidden="true" />
                    Preview Link WA Rapi
                  </span>
                  <span className="text-[#C8BFA9]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#8E6F3E]" aria-hidden="true" />
                    Aman Bukan File .APK
                  </span>
                </div>
              </div>

              {/* Right Column on Desktop / FIRST Visual Anchor on Mobile */}
              <div className="relative order-1 flex min-w-0 flex-col items-center lg:order-2 lg:col-span-6">
                {/* Dynamic Theme-Reactive Ambient Aura */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 transition-all duration-500 sm:-inset-6"
                  style={{ background: stageTheme.glow }}
                />

                {/* Architectural Atelier Pedestal Frame */}
                <div
                  className={`relative w-full max-w-[440px] rounded-[28px] border bg-gradient-to-b p-3 transition-colors duration-500 sm:rounded-[32px] sm:p-6 ${
                    stageTheme.pedestal
                  } ${isDarkPedestal ? 'border-[#C9A86A]/25' : 'border-[#DDD5C4]'}`}
                >
                  {/* Subtle Top Architectural Caption */}
                  <div
                    className={`mb-2.5 flex items-center justify-between gap-2 px-1.5 text-[11px] sm:mb-3.5 ${
                      isDarkPedestal ? 'text-[#E5DAC4]/85' : 'text-[#5A574F]'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {THEME_MANIFESTS[sandboxTheme].name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenGuestDemo(sandboxTheme)}
                      className={`inline-flex shrink-0 items-center gap-1 font-semibold underline-offset-4 hover:underline ${
                        isDarkPedestal ? 'text-[#DEC087]' : 'text-[#0C261F]'
                      }`}
                    >
                      <span>Layar Penuh</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Matte Titanium / Obsidian Phone Device Bezel */}
                  <div className="mx-auto w-full max-w-[300px] rounded-[34px] bg-gradient-to-b from-[#454946] via-[#1A1D1C] to-[#2F3331] p-[1.5px] shadow-[0_24px_54px_-20px_rgba(0,0,0,0.48)] sm:max-w-[360px] sm:rounded-[40px]">
                    <div className="overflow-hidden rounded-[32.5px] bg-[#0B0D0C] p-1.5 sm:rounded-[38.5px] sm:p-2">
                      <div className="relative overflow-hidden rounded-[26px] bg-[#0B0F0E] ring-1 ring-white/10 sm:rounded-[30px]">
                        {/* Slim Top Browser Bar */}
                        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#151817] px-3.5 py-1.5 text-[10px] text-[#C8CBC7] sm:px-4 sm:py-2 sm:text-[11px]">
                          <span className="truncate font-mono">
                            kalanikah.id/u/{(sandboxGroom || 'bagas').toLowerCase()}-
                            {(sandboxBride || 'nadin').toLowerCase()}
                          </span>
                          <span className="shrink-0 font-medium text-[#7AD0A8]">HTTPS</span>
                        </div>

                        {/* Live Scrollable Invitation Viewport (Zero Native Scrollbar) */}
                        <div className="relative">
                          <div
                            ref={sandboxScrollRef}
                            data-testid="landing-sandbox-phone"
                            className="phone-screen-scroll relative h-[388px] overflow-y-auto overflow-x-hidden bg-[#0B0F0E] sm:h-[550px]"
                          >
                            <InvitationRenderer
                              data={sandboxData}
                              mode="sandbox"
                              guestName="Bapak Irwan & Keluarga"
                              scrollContainerRef={sandboxScrollRef}
                            />
                          </div>
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-7 items-end justify-center bg-gradient-to-t from-black/40 via-black/10 to-transparent pb-1.5"
                          >
                            <span className="h-[3.5px] w-24 rounded-full bg-white/50" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p
                    className={`mt-3.5 hidden text-center text-[11px] sm:block ${
                      isDarkPedestal ? 'text-[#E5DAC4]/70' : 'text-[#66635B]'
                    }`}
                  >
                    Gulir di dalam layar ponsel · Ketik nama di kiri untuk melihat perubahan
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Editorial Proof Strip (Ultra-Concise on Mobile, Full Labels on Desktop) */}
        <section
          aria-label="Standar performa KalaNikah"
          className="border-y border-[#E5DEC9] bg-[#FFFEFB]"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-2 px-4 sm:grid-cols-4 sm:px-6">
            {[
              {
                value: '< 1,8 dtk',
                shortLabel: 'Muat instan',
                label: 'Rata-rata muat di ponsel Android 4G',
              },
              {
                value: '13 Tema',
                shortLabel: 'Budaya & 2.5D',
                label: 'Tema budaya Indonesia hingga Glasshouse 2.5D',
              },
              {
                value: 'Anti .APK',
                shortLabel: 'Maps resmi',
                label: 'Validasi Google Maps resmi anti-.APK',
              },
              {
                value: 'Hemat 97%',
                shortLabel: 'Tanpa cetak',
                label: 'Dibanding cetak fisik untuk 350+ tamu',
              },
            ].map((stat, idx) => (
              <div
                key={stat.value}
                className={`px-3 py-4 text-center sm:px-6 sm:py-7 ${
                  idx < 2 ? 'border-b border-[#EFEAE0] sm:border-b-0' : ''
                } ${idx % 2 === 0 ? 'border-r border-[#EFEAE0]' : ''} ${
                  idx < 3 ? 'sm:border-r sm:border-[#EFEAE0]' : ''
                }`}
              >
                <p className="font-editorial text-[22px] font-semibold text-[#0C261F] tabular-nums sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-[11px] text-[#60655D] sm:hidden">{stat.shortLabel}</p>
                <p className="mt-1 hidden text-xs leading-snug text-[#60655D] sm:block">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* INTERACTIVE CINEMATIC SHOWCASE REEL */}
        <ShowcaseReel
          onStartOnboarding={(themeId) => onStartOnboarding(themeId)}
          onOpenGuestDemo={(themeId) => onOpenGuestDemo(themeId)}
        />

        {/* SIGNATURE 13-THEME ATELIER GALLERY (Swipeable Magazine Lookbook on Mobile) */}
        <section id="tema" className="bg-[#F8F6F1] py-10 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E6F3E] sm:text-xs">
                  Koleksi Kurasi Atelier
                </p>
                <h2
                  className="mt-1.5 font-editorial text-[28px] font-medium leading-[1.08] text-[#111915] sm:mt-2 sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  Tiga belas tema{' '}
                  <em className="font-normal italic text-[#0D3B2E]">pilihan atelier.</em>
                </h2>
                <p className="mt-3 hidden text-sm leading-relaxed text-[#555A53] sm:block">
                  Berpindah dari Minimalis Japandi, Adat Sunda Melati, Adat Bali Pawiwahan,
                  Keraton Jawa, Adat Minang Songket, Editorial Monokrom, Islami Syar&apos;i,
                  Floral Garden, Exclusive 3D Royal, hingga panggung sinematik Pendopo Cahaya,
                  Layar Kisah, Ranah Minang Diorama, dan Istana Kaca Botani 2.5D dengan satu
                  ketukan tanpa kehilangan data acara.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onStartOnboarding(sandboxTheme)}
                className="hidden min-h-[44px] shrink-0 items-center gap-1.5 self-start text-xs font-semibold text-[#0C261F] underline underline-offset-4 hover:text-[#1A5041] whitespace-nowrap sm:inline-flex md:self-auto"
              >
                <span>Cocokkan Tema dari Foto Pre-wedding</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Atelier Category Filter Tabs (Sleek Single-Row Pill Rail on Mobile) */}
            <div
              role="tablist"
              aria-label="Filter kategori koleksi tema"
              className="phone-screen-scroll -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-7 sm:inline-flex sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
            >
              {THEME_FILTER_TABS.map((tab) => {
                const active = themeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setThemeFilter(tab.id)}
                    className={`min-h-[40px] shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:min-h-[44px] ${
                      active
                        ? 'border-[#0C261F] bg-[#0C261F] text-[#F4F0E6]'
                        : 'border-[#E2DACA] bg-[#FFFEFB] text-[#3F453E] hover:border-[#C5B79B] hover:text-[#0C261F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Horizontal Swipeable Lookbook on Mobile, 2/3-Col Grid on Desktop */}
            <div className="phone-screen-scroll -mx-4 mt-5 flex gap-3.5 overflow-x-auto px-4 pb-2 snap-x sm:mx-0 sm:mt-7 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
              {filteredThemes.map((theme) => (
                <article
                  key={theme.id}
                  className="group flex w-[78vw] max-w-[300px] shrink-0 snap-center flex-col overflow-hidden rounded-[22px] border border-[#E3DCCB] bg-[#FFFEFB] transition-all duration-300 hover:border-[#C5B79B] hover:shadow-[0_20px_44px_-28px_rgba(12,38,31,0.3)] sm:w-auto sm:max-w-none sm:rounded-2xl"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#18221D]">
                    {theme.id === 'islami-syari' ? (
                      <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#132E26] via-[#0F2620] to-[#0B1C17] p-6 text-center text-[#F5EFE3]">
                        {/* Architectural Islamic Dome Hairline Frame */}
                        <div className="pointer-events-none absolute inset-4 rounded-t-[90px] rounded-b-xl border border-[#D4B270]/35" />
                        <div className="pointer-events-none absolute inset-6 rounded-t-[82px] rounded-b-lg border border-[#D4B270]/18" />
                        <span className="relative z-10 text-2xl text-[#DEC087]">
                          بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم
                        </span>
                        <span className="relative z-10 mt-3 font-editorial text-3xl italic tracking-wide">
                          Bagas &amp; Nadin
                        </span>
                        <span className="relative z-10 mt-1.5 text-[11px] text-[#F5EFE3]/75">
                          Menjaga kesantunan tanpa foto mempelai
                        </span>
                      </div>
                    ) : theme.id === 'exclusive-3d-royal' ? (
                      <div className="relative h-full w-full overflow-hidden bg-[#11151D]">
                        <img
                          src={theme.previewImage}
                          alt={`Pratinjau tema ${theme.name}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full origin-right scale-[2.08] object-cover object-right transition-transform duration-700 group-hover:scale-[2.16]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/15" />
                        <div className="pointer-events-none absolute inset-3.5 rounded-xl border border-[#DEC087]/45" />
                        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-left text-[#F7F2E8]">
                          <div>
                            <p className="text-[10px] tracking-[0.18em] text-[#DEC087]">
                              ROYAL 3D BALLROOM
                            </p>
                            <p className="font-cinzel text-lg tracking-wide">Bagas &amp; Nadin</p>
                          </div>
                          <span className="text-[10px] text-[#F7F2E8]/80">Mode Hemat HP</span>
                        </div>
                      </div>
                    ) : theme.id === 'pendopo-cahaya-cinematic' ? (
                      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#132922] via-[#0C1C17] to-[#081310] p-5 text-center text-[#F6F1E6]">
                        {/* Symmetrical 3D Pendopo Gate Door Hairlines */}
                        <div className="pointer-events-none absolute inset-y-3 left-3 right-1/2 mr-0.5 rounded-l-lg border border-[#DFC187]/35" />
                        <div className="pointer-events-none absolute inset-y-3 left-1/2 right-3 ml-0.5 rounded-r-lg border border-[#DFC187]/35" />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(223,193,135,0.22) 0%, transparent 70%)',
                          }}
                        />
                        {theme.badge && (
                          <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-md border border-[#DFC187]/45 bg-[#0C1C17]/90 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#DFC187]">
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            {theme.badge}
                          </span>
                        )}
                        <PendopoGununganEmblem className="relative z-10 h-14 w-11 text-[#DFC187]" />
                        <span className="relative z-10 mt-2 font-editorial text-3xl tracking-wide text-[#F6F1E6]">
                          Bagas &amp; Nadin
                        </span>
                        <span className="relative z-10 mt-1 text-[10px] tracking-[0.2em] text-[#DFC187]/85 uppercase">
                          Gerbang Pendopo 3D
                        </span>
                      </div>
                    ) : theme.id === 'layar-kisah-cinema' ? (
                      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0E0D0C] text-center text-[#F5F2EB]">
                        <img
                          src={theme.previewImage}
                          alt={`Pratinjau tema ${theme.name}`}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover object-[50%_20%] brightness-[0.58] contrast-[1.08] saturate-[0.72] transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                        <div className="relative z-10 flex h-7 items-center justify-between bg-[#080807] px-3 font-mono text-[9px] tracking-[0.22em] text-[#CFC7BA]/85 uppercase">
                          <span>35MM · REEL 01</span>
                          {theme.badge && (
                            <span className="text-[#E8DFD2]">{theme.badge}</span>
                          )}
                        </div>
                        <div className="relative z-10 px-4">
                          <p className="text-[9px] tracking-[0.26em] text-[#DDD3C4] uppercase">
                            A Celebration of Love
                          </p>
                          <p className="mt-1 font-editorial text-3xl tracking-[-0.02em] text-[#F8F5EE]">
                            Bagas &amp; Nadin
                          </p>
                        </div>
                        <div className="relative z-10 flex h-7 items-center justify-between bg-[#080807] px-3 font-mono text-[9px] tracking-[0.2em] text-[#CFC7BA]/80 uppercase">
                          <span>CONTACT SHEET</span>
                          <span>24 FPS</span>
                        </div>
                      </div>
                    ) : theme.id === 'ranah-minang-diorama' ? (
                      <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[#F5EADA] text-center text-[#4A141A]">
                        <img
                          src={ASSET_IMAGES.dioramaMinangLandscape}
                          alt={`Pratinjau tema ${theme.name}`}
                          className="absolute inset-0 h-full w-full object-cover object-center opacity-85 transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                        <img
                          src={ASSET_IMAGES.dioramaMinangRumahGadang}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-2 h-[66%] w-full object-contain object-bottom mix-blend-multiply opacity-90"
                        />
                        <img
                          src={ASSET_IMAGES.dioramaMinangFloral}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full object-cover object-bottom mix-blend-multiply diorama-floral-mask"
                        />
                        <div className="pointer-events-none absolute inset-2.5 border border-[#7A1A22]/30" />
                        <div className="relative z-10 flex w-full items-center justify-between px-4 pt-3">
                          {theme.badge && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-[#7A1A22]/30 bg-[#FFFBF4]/92 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#7A1A22]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {theme.badge}
                            </span>
                          )}
                          <span className="rounded-sm bg-[#7A1A22]/90 px-2 py-0.5 text-[9px] font-semibold tracking-[0.14em] text-[#FFF9F2] uppercase">
                            Toile Marun
                          </span>
                        </div>
                        <div className="relative z-10 mb-auto mt-3 rounded-md bg-[#FFFBF4]/84 px-4 py-1.5 backdrop-blur-[2px] border border-[#7A1A22]/20 shadow-xs">
                          <p className="text-[9px] uppercase tracking-[0.2em] text-[#7A1A22]">
                            The Wedding of
                          </p>
                          <p className="font-editorial text-2xl leading-tight text-[#4A141A]">
                            Bagas &amp; Nadin
                          </p>
                        </div>
                      </div>
                    ) : theme.id === 'istana-kaca-botani' ? (
                      <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[#102524] text-center text-[#F6F3EC]">
                        <img
                          src={ASSET_IMAGES.istanaKacaConservatory}
                          alt={`Pratinjau tema ${theme.name}`}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-700 group-hover:scale-[1.05]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(16,37,36,0.72) 0%, rgba(16,37,36,0.38) 46%, rgba(16,37,36,0.88) 100%)',
                          }}
                        />
                        {/* Symmetrical Conservatory Glass Door Mullion Lines */}
                        <div className="pointer-events-none absolute inset-y-3 left-3 right-1/2 mr-0.5 rounded-tl-xl border border-[#DFC286]/40" />
                        <div className="pointer-events-none absolute inset-y-3 left-1/2 right-3 ml-0.5 rounded-tr-xl border border-[#DFC286]/40" />
                        <div className="relative z-10 flex w-full items-center justify-between px-4 pt-3">
                          {theme.badge && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#DFC286]/50 bg-[#102524]/90 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#DFC286]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {theme.badge}
                            </span>
                          )}
                          <span className="rounded-sm bg-[#DFC286]/90 px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] text-[#102524] uppercase">
                            Baru
                          </span>
                        </div>
                        <div className="relative z-10 my-auto flex flex-col items-center px-4">
                          <IstanaKacaDomeCrest className="h-11 w-14 text-[#DFC286]" />
                          <p className="mt-1.5 font-editorial text-3xl leading-tight text-[#F8F5EE] drop-shadow-sm">
                            Bagas &amp; Nadin
                          </p>
                          <p className="mt-1 text-[10px] tracking-[0.2em] text-[#DFC286]/90 uppercase">
                            Pintu Kaca 3D · Sunbeam
                          </p>
                        </div>
                        <div className="h-3" />
                      </div>
                    ) : (
                      <>
                        <img
                          src={theme.previewImage}
                          alt={`Pratinjau tema ${theme.name}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-[50%_20%] transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />
                        <span className="absolute bottom-3 left-4 text-[11px] font-medium text-white/95">
                          {theme.tagline}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate font-editorial text-xl font-semibold leading-tight text-[#111915] sm:text-2xl">
                        <span className="sm:hidden">{theme.shortName}</span>
                        <span className="hidden sm:inline">{theme.name}</span>
                      </h3>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        aria-label="Palet warna bawaan"
                      >
                        {theme.palettes[0].swatches.slice(0, 3).map((hex) => (
                          <span
                            key={hex}
                            className="h-3 w-3 rounded-full border border-black/15 sm:h-3.5 sm:w-3.5"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-2 hidden flex-1 text-xs leading-relaxed text-[#5C615A] sm:block">
                      {theme.description}
                    </p>

                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#EFEAE0] pt-3 sm:mt-5 sm:pt-4">
                      <button
                        type="button"
                        onClick={() => onOpenGuestDemo(theme.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#52564F] transition-colors hover:text-[#0C261F] whitespace-nowrap sm:min-h-[44px]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pratinjau</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onStartOnboarding(theme.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0C261F] px-4 text-xs font-semibold text-[#F7F3EB] transition-colors hover:bg-[#143B30] whitespace-nowrap sm:min-h-[44px] sm:rounded-xl sm:bg-[#F4F0E6] sm:text-[#0C261F] sm:hover:bg-[#0C261F] sm:hover:text-[#F7F3EB]"
                      >
                        <span>Pakai</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-2 text-center text-[11px] text-[#8E6F3E] sm:hidden">
              Geser ke samping untuk melihat {filteredThemes.length} tema →
            </p>
          </div>
        </section>

        {/* DARK FOREST EMERALD & CHAMPAGNE GOLD LUXURY SECTION: KALKULATOR HEMAT UNDANGAN */}
        <section
          id="kalkulator"
          className="relative overflow-hidden border-y border-[#1B4236] bg-[#0C261F] py-10 text-[#F7F3EB] sm:py-20"
        >
          {/* Subtle Architectural Gold Radial Light */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(circle, #DEC087 0%, transparent 70%)' }}
          />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5">
                <p className="text-[11px] font-medium tracking-[0.14em] text-[#DEC087] sm:text-xs">
                  Kalkulator Hemat
                </p>
                <h2
                  className="mt-1.5 font-editorial text-[28px] font-medium leading-[1.08] text-[#F7F3EB] sm:mt-2.5 sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  Hemat anggaran untuk{' '}
                  <em className="font-normal italic text-[#DEC087]">bulan madu.</em>
                </h2>
                <p className="mt-3.5 hidden text-sm leading-relaxed text-[#C9D3CE] sm:block">
                  Geser estimasi jumlah tamu Anda untuk membandingkan biaya cetak fisik (rata-rata
                  Rp12.500/tamu termasuk kartu, amplop, dan pengiriman) dibanding satu kali bayar
                  paket Premium KalaNikah.
                </p>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[#DEC087]/25 bg-[#12332A]/90 p-4 sm:p-7">
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="savings-guest-slider"
                      className="text-xs font-medium text-[#D6DFDA]"
                    >
                      Estimasi Jumlah Tamu
                    </label>
                    <span
                      data-testid="savings-guest-value"
                      className="font-editorial text-2xl font-semibold text-[#DEC087] tabular-nums sm:text-3xl"
                    >
                      {savings.guestCount.toLocaleString('id-ID')} Tamu
                    </span>
                  </div>

                  <div className="mt-4 sm:mt-5">
                    <input
                      id="savings-guest-slider"
                      type="range"
                      min={100}
                      max={1000}
                      step={50}
                      value={guestSliderCount}
                      onChange={(e) => setGuestSliderCount(Number(e.target.value))}
                      className="atelier-range w-full cursor-pointer"
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-[#9EB2AA] tabular-nums sm:mt-2.5">
                      <span>100 tamu</span>
                      <span>500 tamu</span>
                      <span>1.000 tamu</span>
                    </div>
                  </div>

                  {/* Mobile 2+1 Balanced Metric Breakdown / Desktop 3-Column */}
                  <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-3">
                    <div className="rounded-xl border border-white/10 bg-[#0B211B] p-3.5 sm:p-4">
                      <p className="text-[11px] text-[#A2B5AD]">Cetak Fisik</p>
                      <p
                        data-testid="savings-print-cost"
                        className="mt-1 font-editorial text-xl font-medium text-[#A2B5AD] line-through tabular-nums sm:mt-1.5 sm:text-2xl"
                      >
                        {formatRupiah(savings.printTotalCost)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#7E968D] sm:text-[11px]">
                        ±{formatRupiah(savings.printUnitCost)} / tamu
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#0B211B] p-3.5 sm:p-4">
                      <p className="text-[11px] text-[#A2B5AD]">KalaNikah Premium</p>
                      <p className="mt-1 font-editorial text-xl font-semibold text-[#F7F3EB] tabular-nums sm:mt-1.5 sm:text-2xl">
                        {formatRupiah(savings.kalanikahCost)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#98CEB4] sm:text-[11px]">
                        Tamu tanpa batas
                      </p>
                    </div>

                    <div className="col-span-2 flex items-center justify-between gap-3 rounded-xl border border-[#DEC087]/50 bg-gradient-to-br from-[#1C473B] to-[#12332A] p-4 sm:col-span-1 sm:block">
                      <div>
                        <p className="text-[11px] text-[#EBD6AC]">Total Penghematan Anda</p>
                        <p
                          data-testid="savings-total-amount"
                          className="mt-1 font-editorial text-2xl font-semibold text-[#DEC087] tabular-nums sm:mt-1.5"
                        >
                          {formatRupiah(savings.savingsAmount)}
                        </p>
                      </div>
                      <p className="shrink-0 text-right text-xs font-semibold text-[#F4E6C8] tabular-nums sm:mt-0.5 sm:text-left sm:text-[11px] sm:font-normal">
                        Hemat {savings.savingsPercent}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:pt-5">
                    <p className="inline-flex items-center gap-2 text-xs text-[#C9D3CE] tabular-nums">
                      <Leaf className="h-4 w-4 shrink-0 text-[#DEC087]" aria-hidden="true" />
                      <span>
                        Sekaligus menyelamatkan{' '}
                        <strong className="font-semibold text-[#F7F3EB]">
                          {savings.paperSheetsSaved.toLocaleString('id-ID')} lembar
                        </strong>{' '}
                        kertas cetak.
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onStartOnboarding(sandboxTheme, 'premium')}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#DEC087] px-5 text-xs font-semibold text-[#0C261F] transition-colors hover:bg-[#EAD1A1] sm:w-auto sm:rounded-xl whitespace-nowrap"
                    >
                      <span>Mulai Hemat Sekarang</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EDITORIAL ATELIER CRAFTSMANSHIP SPREAD (Asymmetric Photography + Concise Hairline List) */}
        <section id="keunggulan" className="bg-[#FFFEFB] py-10 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12 lg:gap-12">
              {/* Left 5 Cols: Bespoke Travertine & Wax Seal Editorial Photography + Real Quote */}
              <div className="flex flex-col lg:col-span-5">
                <div className="relative flex-1 overflow-hidden rounded-[24px] border border-[#E3DCCB] bg-[#EFECE4] min-h-[250px] sm:rounded-2xl sm:min-h-[340px]">
                  <img
                    src={ASSET_IMAGES.editorialFlatlay}
                    alt="Detail seni undangan KalaNikah di atas batu travertine dengan segel lilin emas dan melati"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C261F]/90 via-[#0C261F]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-[#F7F3EB] sm:p-6">
                    <p className="font-editorial text-lg italic leading-snug sm:text-2xl">
                      “Cepat sekali dibuka di WhatsApp dan terlihat seperti cetakan eksklusif.”
                    </p>
                    <p className="mt-2.5 text-[11px] text-[#DEC087] sm:text-xs">
                      Ayu &amp; Dimas · Yogyakarta
                    </p>
                  </div>
                </div>
              </div>

              {/* Right 7 Cols: Editorial Capabilities Separated by Fine Hairlines */}
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E6F3E] sm:text-xs">
                    Keunggulan Studio
                  </p>
                  <h2
                    className="mt-1.5 font-editorial text-[28px] font-medium leading-[1.08] text-[#111915] sm:mt-2 sm:text-4xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Dirancang tenang untuk tamu di Indonesia.
                  </h2>
                </div>

                <div className="mt-5 divide-y divide-[#E7E0D0] border-y border-[#E7E0D0] sm:mt-8">
                  {[
                    {
                      num: '01',
                      title: 'AI Palet Warna dari Foto',
                      shortDesc: 'Ekstrak otomatis warna serasi dari foto pre-wedding.',
                      desc: 'Unggah 1 foto pre-wedding, AI mengekstrak 5 warna dominan lokal di perangkat Anda dan merekomendasikan 2 tema terbaik beserta palet kontras standar baca WCAG AA.',
                    },
                    {
                      num: '02',
                      title: 'Peta Resmi Anti-Phishing',
                      shortDesc: 'Hanya Google Maps resmi — bebas tautan .APK berbahaya.',
                      desc: 'Setiap tautan lokasi diverifikasi otomatis agar hanya menerima Google Maps resmi. Berkas berbahaya .apk, .exe, .zip, dan pemendek bit.ly diblokir sejak di editor.',
                    },
                    {
                      num: '03',
                      title: 'Ketuk & Ubah dari Ponsel',
                      shortDesc: 'Susun blok acara dan fokus wajah foto tanpa ribet.',
                      desc: 'Ketuk langsung bagian yang ingin diubah pada pratinjau ponsel. Urutkan bagian dengan tombol Naik/Turun ergonomis dan atur posisi wajah foto agar tidak terpotong.',
                    },
                    {
                      num: '04',
                      title: 'QR Check-in & Aktivasi QRIS',
                      shortDesc: 'Draf aman, kartu QR tamu VIP, dan aktivasi instan.',
                      desc: 'Suntingan draf tidak pernah mengganggu tamu yang sedang membuka undangan sebelum Anda menekan Terbitkan. Lengkap dengan kartu akses QR dan pembayaran QRIS.',
                    },
                  ].map((item) => (
                    <div
                      key={item.num}
                      className="grid grid-cols-12 items-baseline gap-2 py-3.5 sm:gap-4 sm:py-5"
                    >
                      <span className="col-span-2 font-editorial text-lg font-semibold text-[#8E6F3E] tabular-nums sm:text-xl">
                        {item.num}.
                      </span>
                      <div className="col-span-10">
                        <h3 className="text-sm font-semibold text-[#111915] sm:text-[15px]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#646961] sm:hidden">{item.shortDesc}</p>
                        <p className="mt-1 hidden text-xs leading-relaxed text-[#5C615A] sm:block">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* COUTURE TRANSPARENT PRICING (Swipeable Horizontal Deck on Mobile) */}
        <section id="harga" className="border-t border-[#E5DEC9] bg-[#F8F6F1] py-10 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E6F3E] sm:text-xs">
                Sekali Bayar · Tanpa Langganan
              </p>
              <h2
                className="mt-1.5 font-editorial text-[28px] font-medium leading-[1.08] text-[#111915] sm:mt-2 sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Gratis 14 hari, bayar saat{' '}
                <em className="font-normal italic text-[#0D3B2E]">siap dibagikan.</em>
              </h2>
            </div>

            <div className="phone-screen-scroll -mx-4 mt-5 flex gap-3.5 overflow-x-auto px-4 pb-2 snap-x sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
              {PRICING_PLANS.map((plan) => {
                const isFeatured = Boolean(plan.highlight);
                return (
                  <div
                    key={plan.id}
                    className={`flex w-[78vw] max-w-[292px] shrink-0 snap-center flex-col rounded-[24px] border p-5 transition-all duration-200 sm:w-auto sm:max-w-none sm:rounded-2xl sm:p-6 ${
                      isFeatured
                        ? 'border-[#0C261F] bg-[#0C261F] text-[#F7F3EB] shadow-[0_24px_50px_-24px_rgba(12,38,31,0.55)]'
                        : 'border-[#E2DACA] bg-[#FFFEFB] text-[#111915]'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium sm:text-xs ${
                        isFeatured ? 'text-[#DEC087]' : 'text-[#6A6F67]'
                      }`}
                    >
                      {plan.audience}
                    </div>
                    <h3 className="mt-1 font-editorial text-2xl font-semibold">{plan.name}</h3>

                    <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums sm:mt-4">
                      <span
                        className={`font-editorial text-3xl font-semibold sm:text-4xl ${
                          isFeatured ? 'text-[#DEC087]' : 'text-[#111915]'
                        }`}
                      >
                        {plan.priceLabel}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-[11px] sm:mt-1 sm:text-xs ${
                        isFeatured ? 'text-[#B9C7C0]' : 'text-[#6A6F67]'
                      }`}
                    >
                      {plan.period}
                    </p>

                    <ul
                      className={`mt-4 flex-1 space-y-2 border-t pt-4 text-xs sm:mt-5 sm:space-y-2.5 sm:pt-5 ${
                        isFeatured
                          ? 'border-white/15 text-[#E5ECE8]'
                          : 'border-[#EFEAE0] text-[#464B44]'
                      }`}
                    >
                      {plan.features.map((feat, fIdx) => (
                        <li
                          key={feat}
                          className={`items-start gap-2 ${fIdx >= 4 ? 'hidden sm:flex' : 'flex'}`}
                        >
                          <Check
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isFeatured ? 'text-[#DEC087]' : 'text-[#0D3B2E]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => onStartOnboarding(sandboxTheme, plan.id)}
                      className={`mt-5 min-h-[44px] w-full rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:mt-6 sm:min-h-[46px] sm:rounded-xl ${
                        isFeatured
                          ? 'bg-[#DEC087] text-[#0C261F] hover:bg-[#EAD1A1]'
                          : 'border border-[#D8D0BE] bg-white text-[#111915] hover:border-[#0C261F] hover:bg-[#0C261F] hover:text-[#F7F3EB]'
                      }`}
                    >
                      Pilih {plan.name}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-center text-[11px] text-[#8E6F3E] sm:hidden">
              Geser untuk bandingkan 4 paket →
            </p>
          </div>
        </section>

        {/* Quiet Editorial Closing Invitation Band */}
        <section className="border-t border-[#E5DEC9] bg-[#EFECE4] py-10 sm:py-16">
          <div className="mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
            <h2
              className="font-editorial text-[28px] font-medium leading-[1.08] text-[#111915] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Mulai undangan impian Anda di{' '}
              <em className="font-normal italic text-[#0D3B2E]">KalaNikah.</em>
            </h2>
            <p className="mt-3 hidden max-w-xl text-sm text-[#555A53] sm:block">
              Coba seluruh 13 tema, AI pencocok warna foto, dan simulator tautan WhatsApp secara
              gratis selama 14 hari tanpa kartu kredit.
            </p>
            <div className="mt-5 flex w-full flex-col items-center gap-2 sm:mt-6 sm:w-auto sm:flex-row sm:gap-3">
              <button
                type="button"
                onClick={() => onStartOnboarding(sandboxTheme)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0C261F] px-7 text-sm font-semibold text-[#F7F3EB] transition-colors hover:bg-[#143B30] sm:w-auto sm:rounded-xl whitespace-nowrap"
              >
                <span>Buat Undangan Gratis</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenGuestDemo(sandboxTheme)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-xs font-semibold text-[#3F453E] transition-colors hover:text-[#0C261F] sm:min-h-[48px] sm:rounded-xl sm:border sm:border-[#D4CCB8] sm:bg-[#FFFEFB] sm:text-sm sm:text-[#111915] sm:hover:bg-white whitespace-nowrap"
              >
                Lihat Contoh Tamu
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Luxury Footer */}
      <footer className="border-t border-[#E5DEC9] bg-[#FFFEFB] py-8 sm:py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-[#646961] sm:flex-row sm:px-6 sm:text-left">
          <div>
            <span className="font-editorial text-xl font-semibold text-[#0C261F]">KalaNikah</span>
            <span className="mx-2 hidden text-[#D0C8B6] sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">Studio Undangan Pernikahan Digital Indonesia</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <button
              type="button"
              onClick={() => onStartOnboarding(sandboxTheme)}
              className="min-h-[40px] transition-colors hover:text-[#0C261F]"
            >
              Mulai Buat
            </button>
            <button
              type="button"
              onClick={() => onOpenGuestDemo(sandboxTheme)}
              className="min-h-[40px] transition-colors hover:text-[#0C261F]"
            >
              Contoh Tamu
            </button>
            <span className="font-medium text-[#8E6F3E]">kalanikah.id</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
