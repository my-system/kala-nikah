import React, { useMemo, useState } from 'react';
import { ArrowLeft, Cpu, Languages, RotateCcw, UserRound } from 'lucide-react';
import type {
  DomainMode,
  GiftConfirmation,
  GuestItem,
  InvitationLanguage,
  InvitationProject,
  RsvpWish,
  ThemeId,
} from '../types/invitation';
import { THEME_MANIFESTS } from '../data/themes';
import { InvitationRenderer } from './renderer/InvitationRenderer';
import { PWAInstallButton } from './PWAInstallButton';

interface GuestPreviewPageProps {
  project: InvitationProject;
  guests?: GuestItem[];
  wishes: RsvpWish[];
  initialGuestName: string;
  domainMode: DomainMode;
  isCloudPublicMode?: boolean;
  onChangeDomainMode: (mode: DomainMode) => void;
  onAddWish: (wish: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'> & { hidden?: boolean }) => void;
  onSubmitGiftConfirmation: (confirmation: Omit<GiftConfirmation, 'id' | 'createdAt'>) => void;
  onBackToStudio: () => void;
  backLabel?: string;
  onOpenVoucherModal: (themeId: ThemeId) => void;
}

export const GuestPreviewPage: React.FC<GuestPreviewPageProps> = ({
  project,
  guests = [],
  wishes,
  initialGuestName,
  domainMode,
  isCloudPublicMode = false,
  onChangeDomainMode,
  onAddWish,
  onSubmitGiftConfirmation,
  onBackToStudio,
  backLabel = 'Studio',
  onOpenVoucherModal,
}) => {
  const [guestNameInput, setGuestNameInput] = useState(
    initialGuestName || 'Bapak Irwan & Keluarga'
  );
  const [replayIntroNonce, setReplayIntroNonce] = useState(0);

  // Respect Draft vs Published isolation: show published snapshot when available
  const baseData = project.publishedJson ?? project.draftJson;
  const isShowingUnpublishedDraft = !project.publishedJson;
  const [ecoOverride, setEcoOverride] = useState<boolean | null>(null);
  const [guestLanguage, setGuestLanguage] = useState<InvitationLanguage>(
    baseData.language ?? 'id'
  );

  const matchedGuestInfo = useMemo(() => {
    const cleanName = guestNameInput.trim().toLowerCase();
    const matched = guests.find((g) => g.name.trim().toLowerCase() === cleanName);

    // Prevent arbitrary VIP/table URL spoofing in public cloud mode
    if (isCloudPublicMode) {
      return {
        tableLabel: matched?.tableLabel || undefined,
        isVip: Boolean(matched?.isVip),
      };
    }

    let urlTable = '';
    let urlVip = false;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      urlTable = (params.get('table') || '').trim().slice(0, 40);
      urlVip = params.get('vip') === '1';
    }
    return {
      tableLabel: matched?.tableLabel || urlTable || undefined,
      isVip: Boolean(matched?.isVip || urlVip),
    };
  }, [guestNameInput, guests, isCloudPublicMode]);

  const effectiveEcoMode = ecoOverride !== null ? ecoOverride : Boolean(baseData.ecoMode3d);
  const activeData = {
    ...baseData,
    language: guestLanguage,
    ecoMode3d: effectiveEcoMode,
  };

  const activeTheme =
    THEME_MANIFESTS[activeData.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
  const showEcoToggle =
    activeTheme.supports3dRoyal ||
    activeTheme.particlesType !== 'none' ||
    Boolean(activeTheme.cinematicProfile && activeTheme.cinematicProfile !== 'none');

  const stageLabel = effectiveEcoMode
    ? 'Mode Hemat HP aktif (2.5D ringan)'
    : activeTheme.cinematicProfile === 'royal-gate'
    ? 'Panggung Gerbang 3D Sinematik aktif'
    : activeTheme.cinematicProfile === 'editorial-cinema'
    ? 'Panggung Editorial Film 35mm aktif'
    : activeTheme.cinematicProfile === 'minang-diorama'
    ? 'Panggung Diorama Minang 2.5D aktif'
    : activeTheme.cinematicProfile === 'bali-candi-gate'
    ? 'Panggung Gerbang Candi Bentar 2.5D aktif'
    : activeTheme.cinematicProfile === 'sunda-melati-veil'
    ? 'Panggung Tirai Ronce Melati 2.5D aktif'
    : activeTheme.cinematicProfile === 'glasshouse-botani'
    ? 'Panggung Istana Kaca 2.5D aktif'
    : activeTheme.supports3dRoyal
    ? 'Efek 3D Royal Ballroom aktif'
    : 'Partikel & animasi penuh aktif';

  // Clean distraction-free public view for real wedding guests (/u/:slug or ?invite=:slug)
  if (isCloudPublicMode) {
    return (
      <div className="min-h-[100svh] w-full overflow-x-clip bg-[#0E1814] sm:bg-[radial-gradient(circle_at_top,#172E25_0%,#0B1612_100%)]">
        {/* Discrete floating language & eco pills */}
        <div className="pointer-events-none fixed inset-x-0 top-3 z-40 mx-auto flex max-w-[430px] justify-end px-3">
          <div className="pointer-events-auto flex items-center gap-1.5">
            {showEcoToggle && (
              <button
                type="button"
                data-testid="guest-eco-toggle"
                aria-pressed={effectiveEcoMode}
                onClick={() => setEcoOverride(!effectiveEcoMode)}
                title={effectiveEcoMode ? 'Aktifkan Efek 2.5D Penuh' : 'Mode Hemat Perangkat'}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-white/20 bg-black/45 px-2.5 text-[10px] font-semibold text-white/90 backdrop-blur-md transition hover:bg-black/65"
              >
                <Cpu className="h-3 w-3 text-[#E5C882]" aria-hidden="true" />
                <span>{effectiveEcoMode ? '3D' : 'Hemat'}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="guest-language-toggle"
              onClick={() => setGuestLanguage((prev) => (prev === 'id' ? 'en' : 'id'))}
              title="Ganti bahasa undangan (ID / EN)"
              aria-label={`Bahasa undangan: ${guestLanguage.toUpperCase()}`}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-white/20 bg-black/45 px-2.5 text-[10px] font-bold text-white/95 backdrop-blur-md transition hover:bg-black/65"
            >
              <Languages className="h-3 w-3 text-[#E5C882]" aria-hidden="true" />
              <span>{guestLanguage.toUpperCase()}</span>
            </button>
          </div>
        </div>

        <main className="mx-auto min-h-[100svh] w-full max-w-[430px] shadow-2xl">
          <InvitationRenderer
            data={activeData}
            mode="guest"
            tier={project.tier}
            domainMode="paid"
            slug={project.slug}
            language={guestLanguage}
            replayIntroNonce={replayIntroNonce}
            guestName={guestNameInput.trim() || 'Bapak/Ibu Tamu Undangan'}
            guestTableLabel={matchedGuestInfo.tableLabel}
            guestIsVip={matchedGuestInfo.isVip}
            wishes={wishes}
            onSubmitWish={onAddWish}
            onSubmitGiftConfirmation={onSubmitGiftConfirmation}
            onOpenVoucherModal={onOpenVoucherModal}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip bg-neutral-200/70">
      {/* Slim Single-Row Floating Top Studio Simulator Bar */}
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-3 sm:px-4">
          <button
            type="button"
            onClick={onBackToStudio}
            aria-label={backLabel === 'Beranda' ? 'Kembali ke Beranda' : 'Kembali ke Studio Editor'}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>

          {/* Desktop/Tablet Inline Guest Name Input */}
          <div className="hidden min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-2.5 sm:flex sm:max-w-[230px]">
            <UserRound className="h-3.5 w-3.5 shrink-0 text-emerald-800" aria-hidden="true" />
            <label htmlFor="demo-guest-to" className="sr-only">
              Uji nama tamu parameter ?to=
            </label>
            <input
              id="demo-guest-to"
              type="text"
              value={guestNameInput}
              onChange={(e) => setGuestNameInput(e.target.value)}
              placeholder="?to=Nama Tamu"
              className="h-10 w-full min-w-0 bg-transparent text-xs text-neutral-900 focus:outline-none"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid="guest-language-toggle"
              onClick={() => setGuestLanguage((prev) => (prev === 'id' ? 'en' : 'id'))}
              title="Ganti bahasa undangan (ID / EN)"
              aria-label={`Bahasa undangan: ${guestLanguage.toUpperCase()}`}
              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-neutral-200 bg-white px-2.5 text-[11px] font-bold text-emerald-950 hover:bg-neutral-50 whitespace-nowrap"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>{guestLanguage.toUpperCase()}</span>
            </button>

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={() => {
                setReplayIntroNonce((n) => n + 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              title="Putar ulang animasi pembuka"
              aria-label="Putar ulang animasi pembuka"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div
              role="group"
              aria-label="Pilih mode domain pratinjau"
              className="flex shrink-0 items-center rounded-xl bg-neutral-100 p-1"
            >
              <button
                type="button"
                aria-pressed={domainMode === 'trial'}
                title="Mode Trial (preview.kalanikah.id)"
                onClick={() => onChangeDomainMode('trial')}
                className={`h-9 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  domainMode === 'trial'
                    ? 'bg-white text-emerald-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span className="sm:hidden">Trial</span>
                <span className="hidden sm:inline">Trial · preview.kalanikah.id</span>
              </button>
              <button
                type="button"
                aria-pressed={domainMode === 'paid'}
                title="Mode Publik Berbayar (kalanikah.id)"
                onClick={() => onChangeDomainMode('paid')}
                className={`h-9 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  domainMode === 'paid'
                    ? 'bg-white text-emerald-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span className="sm:hidden">Publik</span>
                <span className="hidden sm:inline">Publik · kalanikah.id</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile-Proportioned Guest Invitation Container */}
      <main className="mx-auto min-h-[calc(100svh-56px)] w-full max-w-[430px] shadow-xl">
        {/* Non-Sticky Mobile Guest Name Simulator Bar (Full Width, Unclipped) */}
        <div className="border-b border-neutral-200 bg-white px-3 py-2.5 sm:hidden">
          <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3">
            <UserRound className="h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
            <label htmlFor="demo-guest-to-mobile" className="shrink-0 text-[11px] font-medium text-neutral-500">
              Tamu:
            </label>
            <input
              id="demo-guest-to-mobile"
              type="text"
              value={guestNameInput}
              onChange={(e) => setGuestNameInput(e.target.value)}
              placeholder="Ketik nama tamu (?to=)"
              className="h-10 w-full min-w-0 bg-transparent text-xs font-medium text-neutral-900 focus:outline-none"
            />
          </div>
        </div>
        {isShowingUnpublishedDraft && (
          <div className="border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-[11px] text-amber-900">
            Pratinjau Draf · Terbitkan di Studio agar tayang ke tamu
          </div>
        )}

        {showEcoToggle && (
          <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3.5 py-2 text-[11px] text-neutral-700">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <span className="truncate">{stageLabel}</span>
            </span>
            <button
              type="button"
              aria-pressed={effectiveEcoMode}
              onClick={() => setEcoOverride(!effectiveEcoMode)}
              className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                effectiveEcoMode
                  ? 'border-emerald-800 bg-emerald-50 text-emerald-950'
                  : 'border-neutral-200 bg-[#FAFAFA] text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {effectiveEcoMode ? 'Aktifkan 3D' : 'Mode Hemat HP'}
            </button>
          </div>
        )}

        <InvitationRenderer
          data={activeData}
          mode="guest"
          tier={project.tier}
          domainMode={domainMode}
          slug={project.slug}
          language={guestLanguage}
          replayIntroNonce={replayIntroNonce}
          guestName={guestNameInput.trim() || 'Bapak/Ibu Tamu Undangan'}
          guestTableLabel={matchedGuestInfo.tableLabel}
          guestIsVip={matchedGuestInfo.isVip}
          wishes={wishes}
          onSubmitWish={onAddWish}
          onSubmitGiftConfirmation={onSubmitGiftConfirmation}
          onOpenVoucherModal={onOpenVoucherModal}
        />
      </main>
    </div>
  );
};
