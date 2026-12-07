import React, { useState } from 'react';
import { ArrowLeft, Cpu, UserRound } from 'lucide-react';
import type {
  DomainMode,
  InvitationProject,
  RsvpWish,
  ThemeId,
} from '../types/invitation';
import { THEME_MANIFESTS } from '../data/themes';
import { InvitationRenderer } from './renderer/InvitationRenderer';

interface GuestPreviewPageProps {
  project: InvitationProject;
  wishes: RsvpWish[];
  initialGuestName: string;
  domainMode: DomainMode;
  onChangeDomainMode: (mode: DomainMode) => void;
  onAddWish: (wish: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'> & { hidden?: boolean }) => void;
  onBackToStudio: () => void;
  onOpenVoucherModal: (themeId: ThemeId) => void;
}

export const GuestPreviewPage: React.FC<GuestPreviewPageProps> = ({
  project,
  wishes,
  initialGuestName,
  domainMode,
  onChangeDomainMode,
  onAddWish,
  onBackToStudio,
  onOpenVoucherModal,
}) => {
  const [guestNameInput, setGuestNameInput] = useState(
    initialGuestName || 'Bapak Irwan & Keluarga'
  );

  // Respect Draft vs Published isolation: show published snapshot when available
  const baseData = project.publishedJson ?? project.draftJson;
  const isShowingUnpublishedDraft = !project.publishedJson;
  const [ecoOverride, setEcoOverride] = useState<boolean | null>(null);

  const effectiveEcoMode = ecoOverride !== null ? ecoOverride : Boolean(baseData.ecoMode3d);
  const activeData = {
    ...baseData,
    ecoMode3d: effectiveEcoMode,
  };

  const activeTheme =
    THEME_MANIFESTS[activeData.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
  const showEcoToggle =
    activeTheme.supports3dRoyal ||
    activeTheme.particlesType !== 'none' ||
    Boolean(activeTheme.cinematicProfile && activeTheme.cinematicProfile !== 'none');

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip bg-neutral-200/70">
      {/* Slim Single-Row Floating Top Demo Bar */}
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-4">
          <button
            type="button"
            onClick={onBackToStudio}
            aria-label="Kembali ke Studio Editor"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Studio</span>
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#FAFAFA] px-2 sm:max-w-[210px]">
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
              className="h-9 w-full min-w-0 bg-transparent text-xs text-neutral-900 focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Pilih mode domain pratinjau"
            className="flex shrink-0 items-center rounded-lg bg-neutral-100 p-0.5"
          >
            <button
              type="button"
              aria-pressed={domainMode === 'trial'}
              title="Mode Trial (cobaundang.site)"
              onClick={() => onChangeDomainMode('trial')}
              className={`h-9 rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                domainMode === 'trial'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <span className="sm:hidden">Trial</span>
              <span className="hidden sm:inline">Trial · cobaundang.site</span>
            </button>
            <button
              type="button"
              aria-pressed={domainMode === 'paid'}
              title="Mode Publik Berbayar (undangnikah.app)"
              onClick={() => onChangeDomainMode('paid')}
              className={`h-9 rounded-md px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                domainMode === 'paid'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <span className="sm:hidden">Publik</span>
              <span className="hidden sm:inline">Publik · undangnikah.app</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile-Proportioned Guest Invitation Container */}
      <main className="mx-auto min-h-[calc(100svh-56px)] w-full max-w-[430px] shadow-xl">
        {isShowingUnpublishedDraft && (
          <div className="border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-[11px] text-amber-900">
            Pratinjau Draf · Terbitkan di Studio agar tayang ke tamu
          </div>
        )}

        {showEcoToggle && (
          <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3.5 py-2 text-[11px] text-neutral-700">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <span className="truncate">
                {effectiveEcoMode
                  ? 'Mode Hemat HP aktif (2.5D ringan)'
                  : activeTheme.cinematicProfile === 'royal-gate'
                  ? 'Panggung Gerbang 3D Sinematik aktif'
                  : activeTheme.cinematicProfile === 'editorial-cinema'
                  ? 'Panggung Editorial Film 35mm aktif'
                  : activeTheme.cinematicProfile === 'minang-diorama'
                  ? 'Panggung Diorama Minang 2.5D aktif'
                  : activeTheme.supports3dRoyal
                  ? 'Efek 3D Royal Ballroom aktif'
                  : 'Partikel & animasi penuh aktif'}
              </span>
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
          guestName={guestNameInput.trim() || 'Bapak/Ibu Tamu Undangan'}
          wishes={wishes}
          onSubmitWish={onAddWish}
          onOpenVoucherModal={onOpenVoucherModal}
        />
      </main>
    </div>
  );
};
