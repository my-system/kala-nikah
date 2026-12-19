import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Lock,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  CustomColorPalette,
  InvitationData,
  ThemeId,
  TierId,
  UserSession,
} from '../types/invitation';
import { ASSET_IMAGES, THEME_LIST, THEME_MANIFESTS } from '../data/themes';
import { createDefaultInvitationData } from '../data/defaultInvitation';
import { downscaleImageFile } from '../utils/imageResize';
import { useModalA11y } from '../hooks/useModalA11y';
import { InvitationRenderer } from './renderer/InvitationRenderer';
import { PendopoGununganEmblem } from './renderer/CinematicStage';
import { IstanaKacaDomeCrest } from './renderer/IstanaKacaStage';
import { AiThemeMatcherModal } from './editor/AiThemeMatcherModal';

interface OnboardingWizardProps {
  initialTheme: ThemeId;
  initialTier: TierId;
  existingSession: UserSession | null;
  isCloudSignedIn: boolean;
  cloudAuthReady: boolean;
  requireApproval?: boolean;
  onGoogleSignIn: () => Promise<UserSession | null>;
  onBackToLanding: () => void;
  onComplete: (data: InvitationData, tier: TierId, session: UserSession | null) => void;
  onNotify?: (message: string) => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  initialTheme,
  initialTier,
  existingSession,
  isCloudSignedIn,
  cloudAuthReady,
  requireApproval = false,
  onGoogleSignIn,
  onBackToLanding,
  onComplete,
  onNotify,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(initialTheme);
  const [themeFilter, setThemeFilter] = useState<'semua' | 'adat' | 'modern' | 'islami-royal'>(
    'semua'
  );
  const [matchedPalette, setMatchedPalette] = useState<CustomColorPalette | null>(null);
  const [matcherOpen, setMatcherOpen] = useState(false);

  const filteredThemes = useMemo(() => {
    if (themeFilter === 'semua') return THEME_LIST;
    if (themeFilter === 'islami-royal') {
      return THEME_LIST.filter((t) => t.category === 'islami' || t.category === 'royal');
    }
    return THEME_LIST.filter((t) => t.category === themeFilter);
  }, [themeFilter]);

  // Step 2: 5 core fields
  const [groomNickname, setGroomNickname] = useState('Bagas');
  const [brideNickname, setBrideNickname] = useState('Nadin');
  const [eventDate, setEventDate] = useState('2026-12-19');
  const [venueShort, setVenueShort] = useState('Plataran Menteng, Jakarta');
  const [customCoverPhoto, setCustomCoverPhoto] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Step 3: Delayed 1-Click Firebase Google Sign-In Modal
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [googleAuthHint, setGoogleAuthHint] = useState<string | null>(null);

  useModalA11y(showGoogleModal, () => {
    if (!signingInGoogle) setShowGoogleModal(false);
  });

  const previewData = useMemo<InvitationData>(() => {
    const base = createDefaultInvitationData(selectedTheme);
    const g = groomNickname.trim() || 'Bagas';
    const b = brideNickname.trim() || 'Nadin';
    const v = venueShort.trim() || 'Jakarta';
    const gHandle = `@${g.toLowerCase().replace(/[^a-z0-9]/g, '')}pradipta`;
    const bHandle = `@${b.toLowerCase().replace(/[^a-z0-9]/g, '')}kirana`;

    return {
      ...base,
      customPalette: matchedPalette,
      whatsappTemplate: base.whatsappTemplate
        .replace(/Bagas & Nadin/g, `${g} & ${b}`)
        .replace(/Plataran Menteng, Jakarta/g, v),
      cover: {
        ...base.cover,
        groomNickname: g,
        brideNickname: b,
        eventDate: eventDate || base.cover.eventDate,
        venueShort: v,
        coverPhoto: customCoverPhoto || base.cover.coverPhoto,
      },
      couple_profile: {
        ...base.couple_profile,
        groomFullName: `${g} Pradipta Wibowo`,
        groomInstagram: gHandle,
        brideFullName: `${b} Kirana Putri`,
        brideInstagram: bHandle,
      },
      event_schedule: {
        ...base.event_schedule,
        sessions: base.event_schedule.sessions.map((s, idx) =>
          idx === 1
            ? { ...s, date: eventDate || s.date, venueName: v }
            : { ...s, date: eventDate || s.date }
        ),
      },
      digital_envelope: {
        ...base.digital_envelope,
        accounts: base.digital_envelope.accounts.map((acc, idx) => ({
          ...acc,
          accountHolder: idx === 0 ? `${g} Pradipta Wibowo` : `${b} Kirana Putri`,
        })),
        giftAddress: `Jl. Kemang Selatan VIII No. 14, Jakarta Selatan 12730 (a.n. ${b} Kirana)`,
      },
    };
  }, [
    selectedTheme,
    matchedPalette,
    groomNickname,
    brideNickname,
    eventDate,
    venueShort,
    customCoverPhoto,
  ]);

  const handleCoverUpload = async (file: File | null) => {
    if (!file || uploading) return;
    setFormError(null);
    setUploading(true);
    try {
      const resized = await downscaleImageFile(file, 800, 0.72);
      setCustomCoverPhoto(resized);
      onNotify?.('Foto sampul berhasil dikompresi (maks. 800px) dan diterapkan.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses foto sampul.');
    } finally {
      setUploading(false);
    }
  };

  const handleStep2Next = () => {
    if (!groomNickname.trim() || !brideNickname.trim()) {
      setFormError('Mohon isi nama panggilan mempelai pria dan wanita.');
      return;
    }
    if (!eventDate) {
      setFormError('Mohon pilih tanggal acara pernikahan.');
      return;
    }
    if (!venueShort.trim()) {
      setFormError('Mohon isi nama venue atau kota acara.');
      return;
    }
    setFormError(null);
    setStep(3);
  };

  const handleRealGoogleSignIn = async () => {
    if (signingInGoogle) return;
    setGoogleAuthHint(null);
    setSigningInGoogle(true);
    try {
      const signedSession = await onGoogleSignIn();
      if (signedSession) {
        setShowGoogleModal(false);
        onComplete(previewData, initialTier, signedSession);
      } else {
        setGoogleAuthHint(
          requireApproval
            ? 'Pop-up Google ditutup atau diblokir peramban. Izinkan pop-up lalu coba masuk kembali.'
            : 'Pop-up Google ditutup atau diblokir peramban. Izinkan pop-up lalu coba lagi, atau lanjutkan dalam Mode Lokal.'
        );
      }
    } finally {
      setSigningInGoogle(false);
    }
  };

  const handleContinueLocalMode = () => {
    setShowGoogleModal(false);
    onComplete(previewData, initialTier, null);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8F6F1] pb-24 text-[#1A1C19]">
      {/* Compact Wizard Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] bg-[#FAF8F4]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => (step === 1 ? onBackToLanding() : setStep((s) => (s - 1) as 1 | 2))}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{step === 1 ? 'Beranda' : 'Kembali'}</span>
          </button>

          <div className="text-xs font-medium text-neutral-700 tabular-nums">
            Langkah {step} dari 3
          </div>

          <span className="font-editorial text-lg text-emerald-950">KalaNikah</span>
        </div>
        <div className="h-0.5 w-full bg-neutral-100">
          <div
            className="h-full bg-emerald-800 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-7 sm:px-6">
        {/* STEP 1: Theme Picker + AI Photo Matcher */}
        {step === 1 && (
          <div>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-emerald-800">Langkah 1 · Pilih Nuansa Tema</p>
                <h1 className="mt-1.5 font-editorial text-3xl text-neutral-950 sm:text-4xl">
                  Tema mana yang paling sesuai dengan hari bahagia Anda?
                </h1>
                <p className="mt-2 text-sm text-neutral-600">
                  Pilih langsung dari 13 tema kurasi atau biarkan AI mencocokkan warna dari foto
                  pre-wedding Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMatcherOpen(true)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-800/30 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-950 shadow-xs transition-colors hover:bg-emerald-100"
              >
                <Sparkles className="h-4 w-4 text-emerald-800" aria-hidden="true" />
                <span>✨ Cocokkan Tema dari Foto Pre-wedding</span>
              </button>
            </div>

            {matchedPalette && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-800/30 bg-emerald-50/60 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1">
                    {[
                      matchedPalette.canvas,
                      matchedPalette.surface,
                      matchedPalette.accent,
                      matchedPalette.ink,
                    ].map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        className="h-4 w-4 rounded-full border border-neutral-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="font-medium text-emerald-950">
                    Palet AI aktif: <strong>{matchedPalette.name}</strong> · Tema{' '}
                    <strong>
                      {(THEME_MANIFESTS[selectedTheme] ?? THEME_MANIFESTS['minimalis-japandi']).name}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMatchedPalette(null)}
                  className="min-h-[36px] text-xs font-medium text-emerald-900 underline underline-offset-2"
                >
                  Reset Palet Bawaan
                </button>
              </div>
            )}

            <div
              role="tablist"
              aria-label="Filter kategori tema onboarding"
              className="mt-5 grid grid-cols-2 gap-2 sm:inline-flex sm:flex-wrap"
            >
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'adat', label: 'Adat Nusantara' },
                  { id: 'modern', label: 'Modern' },
                  { id: 'islami-royal', label: 'Islami & Royal' },
                ] as const
              ).map((tab) => {
                const active = themeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setThemeFilter(tab.id)}
                    className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#0C261F] bg-[#0C261F] text-[#F4F0E6]'
                        : 'border-[#E2DACA] bg-[#F4F0E6]/75 text-[#3F453E] hover:border-[#C5B79B] hover:bg-[#F4F0E6] hover:text-[#0C261F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredThemes.map((theme) => {
                const isSelected = selectedTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    aria-label={`Pilih tema ${theme.name}`}
                    onClick={() => setSelectedTheme(theme.id)}
                    aria-pressed={isSelected}
                    className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'border-[#0C261F] bg-white ring-2 ring-[#0C261F]/20'
                        : 'border-[#E2DACA] bg-[#FFFEFB] hover:border-[#C5B79B]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#18221D]">
                      {theme.id === 'islami-syari' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#132E26] to-[#0B1C17] p-5 text-center text-[#F5EFE3]">
                          <div className="pointer-events-none absolute inset-3 rounded-t-[70px] rounded-b-lg border border-[#DEC087]/35" />
                          <span className="text-xl text-[#DEC087]">
                            بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم
                          </span>
                          <span className="mt-2 font-editorial text-2xl italic">
                            Islami Syar&apos;i
                          </span>
                        </div>
                      ) : theme.id === 'exclusive-3d-royal' ? (
                        <div className="relative h-full w-full overflow-hidden bg-[#11151D]">
                          <img
                            src={theme.previewImage}
                            alt={`Thumbnail tema ${theme.name}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full origin-right scale-[2.08] object-cover object-right"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                          <span className="absolute bottom-3 left-3 text-[10px] tracking-[0.18em] text-[#DEC087]">
                            ROYAL 3D BALLROOM
                          </span>
                        </div>
                      ) : theme.id === 'pendopo-cahaya-cinematic' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#132922] via-[#0C1C17] to-[#081310] p-5 text-center text-[#F6F1E6]">
                          <div className="pointer-events-none absolute inset-y-2.5 left-2.5 right-1/2 mr-0.5 rounded-l-md border border-[#DFC187]/35" />
                          <div className="pointer-events-none absolute inset-y-2.5 left-1/2 right-2.5 ml-0.5 rounded-r-md border border-[#DFC187]/35" />
                          <PendopoGununganEmblem className="relative z-10 h-12 w-9 text-[#DFC187]" />
                          <span className="relative z-10 mt-1.5 font-editorial text-2xl text-[#F6F1E6]">
                            Pendopo Cahaya
                          </span>
                          {theme.badge && (
                            <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-md border border-[#DFC187]/45 bg-[#0C1C17]/90 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#DFC187]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {theme.badge}
                            </span>
                          )}
                        </div>
                      ) : theme.id === 'layar-kisah-cinema' ? (
                        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0E0D0C] text-center text-[#F5F2EB]">
                          <img
                            src={theme.previewImage}
                            alt={`Thumbnail tema ${theme.name}`}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 h-full w-full object-cover object-[50%_20%] brightness-[0.58] contrast-[1.08] saturate-[0.72]"
                          />
                          <div className="relative z-10 flex h-6 items-center justify-between bg-[#080807] px-3 font-mono text-[9px] tracking-[0.22em] text-[#CFC7BA]/85 uppercase">
                            <span>35MM</span>
                            {theme.badge && <span className="text-[#E8DFD2]">{theme.badge}</span>}
                          </div>
                          <div className="relative z-10 px-3">
                            <p className="text-[8px] tracking-[0.24em] text-[#DDD3C4] uppercase">
                              A Celebration of Love
                            </p>
                            <p className="mt-0.5 font-editorial text-2xl tracking-[-0.02em] text-[#F8F5EE]">
                              Layar Kisah
                            </p>
                          </div>
                          <div className="relative z-10 h-6 bg-[#080807]" />
                        </div>
                      ) : theme.id === 'ranah-minang-diorama' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[#F5EADA] text-center text-[#4A141A]">
                          <img
                            src={ASSET_IMAGES.dioramaMinangLandscape}
                            alt={`Thumbnail tema ${theme.name}`}
                            className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
                          />
                          <img
                            src={ASSET_IMAGES.dioramaMinangRumahGadang}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-1 h-[64%] w-full object-contain object-bottom mix-blend-multiply opacity-90"
                          />
                          <img
                            src={ASSET_IMAGES.dioramaMinangFloral}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full object-cover object-bottom mix-blend-multiply diorama-floral-mask"
                          />
                          <div className="pointer-events-none absolute inset-2 border border-[#7A1A22]/30" />
                          {theme.badge && (
                            <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-sm border border-[#7A1A22]/30 bg-[#FFFBF4]/92 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#7A1A22]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {theme.badge}
                            </span>
                          )}
                          <div className="relative z-10 mt-10 rounded-md bg-[#FFFBF4]/84 px-3 py-1 backdrop-blur-[2px] border border-[#7A1A22]/20">
                            <span className="font-editorial text-xl text-[#4A141A]">Ranah Minang</span>
                          </div>
                        </div>
                      ) : theme.id === 'istana-kaca-botani' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#102524] p-4 text-center text-[#F6F3EC]">
                          <img
                            src={ASSET_IMAGES.istanaKacaConservatory}
                            alt={`Thumbnail tema ${theme.name}`}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 h-full w-full object-cover object-center opacity-65"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#102524]/70 via-[#102524]/40 to-[#102524]/85"
                          />
                          <div className="pointer-events-none absolute inset-y-2.5 left-2.5 right-1/2 mr-0.5 rounded-tl-md border border-[#DFC286]/40" />
                          <div className="pointer-events-none absolute inset-y-2.5 left-1/2 right-2.5 ml-0.5 rounded-tr-md border border-[#DFC286]/40" />
                          {theme.badge && (
                            <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-md border border-[#DFC286]/50 bg-[#102524]/90 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#DFC286]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {theme.badge}
                            </span>
                          )}
                          <IstanaKacaDomeCrest className="relative z-10 h-10 w-13 text-[#DFC286]" />
                          <span className="relative z-10 mt-1.5 font-editorial text-2xl text-[#F8F5EE]">
                            Istana Kaca
                          </span>
                        </div>
                      ) : (
                        <img
                          src={theme.previewImage}
                          alt={`Thumbnail tema ${theme.name}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )}
                      {isSelected && (
                        <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#0C261F] text-[#DEC087] shadow-sm">
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] text-[#7A7E77]">{theme.tagline}</p>
                      <h2 className="mt-1 font-editorial text-xl font-semibold text-[#111915]">
                        {theme.name}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5C615A]">
                        {theme.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-6 text-sm font-semibold text-white hover:bg-emerald-800 sm:w-auto"
              >
                <span>Lanjut Isi Data Singkat</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: 5 Fields Only */}
        {step === 2 && (
          <div className="mx-auto max-w-xl">
            <p className="text-xs font-medium text-emerald-800">Langkah 2 · Cukup 5 Data Inti</p>
            <h1 className="mt-1.5 font-editorial text-3xl text-neutral-950">
              Kenalkan pasangan dan tanggal acara Anda.
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Tema dipilih:{' '}
              <strong className="text-neutral-900">
                {(THEME_MANIFESTS[selectedTheme] ?? THEME_MANIFESTS['minimalis-japandi']).name}
              </strong>.
              Data detail seperti jadwal resepsi dan rekening bisa dilengkapi nanti di Studio.
            </p>

            <div className="mt-6 space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ob-groom"
                    className="mb-1.5 block text-xs font-medium text-neutral-800"
                  >
                    1. Nama Panggilan Pria
                  </label>
                  <input
                    id="ob-groom"
                    type="text"
                    value={groomNickname}
                    onChange={(e) => setGroomNickname(e.target.value)}
                    placeholder="Contoh: Bagas"
                    className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 text-sm text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ob-bride"
                    className="mb-1.5 block text-xs font-medium text-neutral-800"
                  >
                    2. Nama Panggilan Wanita
                  </label>
                  <input
                    id="ob-bride"
                    type="text"
                    value={brideNickname}
                    onChange={(e) => setBrideNickname(e.target.value)}
                    placeholder="Contoh: Nadin"
                    className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 text-sm text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ob-date"
                  className="mb-1.5 block text-xs font-medium text-neutral-800"
                >
                  3. Tanggal Acara
                </label>
                <input
                  id="ob-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 text-sm text-neutral-900 tabular-nums focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ob-venue"
                  className="mb-1.5 block text-xs font-medium text-neutral-800"
                >
                  4. Nama Venue / Kota
                </label>
                <input
                  id="ob-venue"
                  type="text"
                  value={venueShort}
                  onChange={(e) => setVenueShort(e.target.value)}
                  placeholder="Contoh: Plataran Menteng, Jakarta"
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 text-sm text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-neutral-800">
                  5. Foto Sampul Utama (Opsional · Kompresi ringan maks. 800px)
                </span>
                <div className="flex items-center gap-3">
                  <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
                    <img
                      src={customCoverPhoto || previewData.cover.coverPhoto}
                      alt="Pratinjau foto sampul"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-[50%_20%]"
                    />
                  </div>
                  <label
                    aria-disabled={uploading}
                    className={`flex min-h-[46px] min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-dashed px-3 text-xs font-medium ${
                      uploading
                        ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 opacity-75'
                        : 'cursor-pointer border-neutral-300 bg-[#FAFAFA] text-neutral-700 hover:border-emerald-800 hover:bg-emerald-50/40'
                    }`}
                  >
                    <Upload className="h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
                    <span className="truncate">
                      {uploading
                        ? 'Mengompresi foto...'
                        : customCoverPhoto
                        ? 'Ganti Foto Sampul'
                        : 'Unggah Foto dari Galeri'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        e.target.value = '';
                        void handleCoverUpload(file);
                      }}
                    />
                  </label>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {formError}
                </p>
              )}

              <button
                type="button"
                onClick={handleStep2Next}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <span>Lihat Hasil Undangan Saya</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Aha Moment Live Preview BEFORE Login */}
        {step === 3 && (
          <div className="flex flex-col items-center">
            <div className="mb-5 text-center">
              <p className="text-xs font-medium text-emerald-800">
                Langkah 3 · Pratinjau Undangan Anda Siap!
              </p>
              <h1 className="mt-1 font-editorial text-3xl text-neutral-950">
                Undangan {groomNickname} &amp; {brideNickname} sudah terbentuk.
              </h1>
              <p className="mt-1.5 text-xs text-neutral-600">
                Gulir pratinjau langsung di bawah ini untuk melihat pengalaman tamu Anda.
              </p>
            </div>

            <div className="w-full max-w-[390px] overflow-hidden rounded-[36px] border border-neutral-300 bg-[#0B0D0C] p-2 shadow-xl">
              <div className="phone-screen-scroll h-[560px] overflow-y-auto overflow-x-hidden rounded-[26px] bg-[#0B0F0E]">
                <InvitationRenderer
                  data={previewData}
                  mode="sandbox"
                  domainMode="trial"
                  guestName="Bapak/Ibu Tamu Undangan"
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Step 3 Floating Bottom CTA */}
      {step === 3 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md">
          <div className="mx-auto flex max-w-xl items-center justify-center">
            <button
              type="button"
              onClick={() => {
                if (isCloudSignedIn && existingSession) {
                  onComplete(previewData, initialTier, existingSession);
                } else {
                  setGoogleAuthHint(null);
                  setShowGoogleModal(true);
                }
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 sm:text-sm"
            >
              <span>
                {isCloudSignedIn
                  ? 'Buka Draf di Studio Editor'
                  : 'Simpan Draf & Buka Studio Editor'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* 1-Click Real Firebase Google Sign-In Modal */}
      {showGoogleModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-signin-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-neutral-200 bg-white p-6 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="google-signin-title" className="text-base font-semibold text-neutral-950">
                  Simpan Draf Undangan Anda
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Masuk dengan akun Google agar draf {groomNickname} &amp; {brideNickname}, RSVP
                  tamu, dan tautan undangan tersimpan aman di Cloud Firebase.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup jendela masuk Google"
                disabled={signingInGoogle}
                onClick={() => setShowGoogleModal(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 disabled:opacity-40"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                data-testid="onboarding-google-signin-btn"
                disabled={!cloudAuthReady || signingInGoogle}
                onClick={() => void handleRealGoogleSignIn()}
                className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-neutral-300 bg-white px-4 text-left transition-colors hover:border-emerald-800 hover:bg-emerald-50/40 disabled:opacity-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {signingInGoogle ? (
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin text-emerald-800" aria-hidden="true" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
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
                  )}
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-neutral-900">
                      {signingInGoogle ? 'Menghubungkan ke Google...' : 'Lanjutkan dengan Google'}
                    </span>
                    <span className="block truncate text-xs text-neutral-500">
                      Login Firebase Auth · Sinkron Cloud &amp; RSVP Online
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
              </button>

              {googleAuthHint && (
                <p
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900"
                >
                  {googleAuthHint}
                </p>
              )}

              {!requireApproval && (
                <button
                  type="button"
                  data-testid="onboarding-local-mode-btn"
                  disabled={signingInGoogle}
                  onClick={handleContinueLocalMode}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-xs font-semibold text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-950 disabled:opacity-40"
                >
                  Lewati dulu, lanjut dalam Mode Lokal
                </button>
              )}

              <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-neutral-500">
                <Lock className="h-3 w-3 text-emerald-800" aria-hidden="true" />
                <span>Draf tersimpan otomatis dan dapat disunting kapan saja</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* AI Theme & Palette Matcher Modal */}
      <AiThemeMatcherModal
        open={matcherOpen}
        onClose={() => setMatcherOpen(false)}
        onApplyMatch={({ themeId, customPalette, previewPhoto }) => {
          setSelectedTheme(themeId);
          setMatchedPalette(customPalette);
          if (previewPhoto) setCustomCoverPhoto(previewPhoto);
          onNotify?.(
            `Tema ${(THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi']).name} & palet "${customPalette.name}" berhasil diterapkan!`
          );
        }}
      />
    </div>
  );
};
