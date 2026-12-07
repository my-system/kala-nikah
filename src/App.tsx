import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type {
  AppRoute,
  DomainMode,
  GuestItem,
  InvitationData,
  InvitationProject,
  RsvpWish,
  ThemeId,
  TierId,
  UserSession,
  VoucherLead,
} from './types/invitation';
import {
  loadDomainMode,
  loadGuests,
  loadProject,
  loadSession,
  loadVoucherLead,
  loadWishes,
  saveDomainMode,
  saveGuests,
  saveProject,
  saveSession,
  saveVoucherLead,
  saveWishes,
  type StorageResult,
} from './utils/storage';
import { slugifyCouple } from './utils/validators';
import { formatRupiah } from './utils/colorMatcher';
import { THEME_MANIFESTS } from './data/themes';
import { LandingPage } from './components/LandingPage';
import { OnboardingWizard } from './components/OnboardingWizard';
import { StudioEditor } from './components/editor/StudioEditor';
import { GuestPreviewPage } from './components/GuestPreviewPage';
import { VoucherLeadModal } from './components/VoucherLeadModal';

interface ToastState {
  id: number;
  message: string;
  variant: 'success' | 'warning';
}

function readInitialRoute(): { route: AppRoute; toGuest: string } {
  if (typeof window === 'undefined') return { route: 'landing', toGuest: '' };
  try {
    const params = new URLSearchParams(window.location.search);
    const toGuest = params.get('to') || '';
    const autostart = params.get('autostart');
    const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];

    if (autostart === '1' || autostart === 'editor') {
      return { route: 'editor', toGuest };
    }
    if (autostart === 'preview' || hash === 'preview') {
      return { route: 'preview', toGuest };
    }
    if (hash === 'onboarding') {
      return { route: 'onboarding', toGuest };
    }
    if (hash === 'studio' || hash === 'editor') {
      return { route: 'editor', toGuest };
    }
    return { route: 'landing', toGuest };
  } catch {
    return { route: 'landing', toGuest: '' };
  }
}

export default function App() {
  const initial = readInitialRoute();

  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [guestParam, setGuestParam] = useState<string>(initial.toGuest);

  const [project, setProject] = useState<InvitationProject>(() => loadProject());
  const [guests, setGuests] = useState<GuestItem[]>(() => loadGuests());
  const [wishes, setWishes] = useState<RsvpWish[]>(() => loadWishes());
  const [session, setSession] = useState<UserSession | null>(() => loadSession());
  const [domainMode, setDomainMode] = useState<DomainMode>(() => loadDomainMode());
  const [voucherLead, setVoucherLead] = useState<VoucherLead | null>(() => loadVoucherLead());

  const [onboardingTheme, setOnboardingTheme] = useState<ThemeId>(project.draftJson.themeId);
  const [onboardingTier, setOnboardingTier] = useState<TierId>(project.tier);
  const [voucherModalTheme, setVoucherModalTheme] = useState<ThemeId | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, variant: 'success' | 'warning' = 'success') => {
    setToast({ id: Date.now(), message, variant });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4200);
  }, []);

  const checkStorage = useCallback(
    (result: StorageResult) => {
      if (!result.ok && result.error) {
        notify(result.error, 'warning');
      }
    },
    [notify]
  );

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Sync hash navigation safely (guards against SecurityError in sandboxed iframes)
  useEffect(() => {
    const hashMap: Record<AppRoute, string> = {
      landing: '#/',
      onboarding: '#/onboarding',
      editor: '#/studio',
      preview: '#/preview',
    };
    const nextHash = hashMap[route];
    try {
      if (window.location.hash !== nextHash) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${nextHash}`
        );
      }
    } catch {
      // Safely ignore SecurityError in restricted iframe sandboxes
    }
  }, [route]);

  // Listen to browser hash changes
  useEffect(() => {
    const onHashChange = () => {
      const parsed = readInitialRoute();
      setRoute(parsed.route);
      if (parsed.toGuest) setGuestParam(parsed.toGuest);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleDomainModeChange = (mode: DomainMode) => {
    setDomainMode(mode);
    checkStorage(saveDomainMode(mode));
  };

  const handleStartOnboarding = (themeId?: ThemeId, tier?: TierId) => {
    if (themeId) setOnboardingTheme(themeId);
    if (tier) setOnboardingTier(tier);
    setRoute('onboarding');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteOnboarding = (
    draftData: InvitationData,
    tier: TierId,
    nextSession: UserSession
  ) => {
    const nextProject: InvitationProject = {
      id: `proj-${Date.now()}`,
      slug: slugifyCouple(draftData.cover.groomNickname, draftData.cover.brideNickname),
      tier,
      status: 'draft',
      publishedVersion: 0,
      publishedAt: null,
      updatedAt: new Date().toISOString(),
      draftJson: draftData,
      publishedJson: null,
    };

    setProject(nextProject);
    checkStorage(saveProject(nextProject));
    setSession(nextSession);
    checkStorage(saveSession(nextSession));
    setRoute('editor');
    notify('Draf undangan Anda siap disunting di Studio KalaNikah!');
    window.scrollTo({ top: 0 });
  };

  const handleUpdateDraft = (nextDraft: InvitationData, nextSlug?: string) => {
    setProject((prev) => {
      const updated: InvitationProject = {
        ...prev,
        slug: nextSlug || prev.slug,
        updatedAt: new Date().toISOString(),
        draftJson: nextDraft,
      };
      checkStorage(saveProject(updated));
      return updated;
    });
  };

  const handlePublishProject = () => {
    setProject((prev) => {
      // Deep immutable snapshot into publishedJson with safe theme fallback
      const manifest =
        THEME_MANIFESTS[prev.draftJson.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
      const snapshot = JSON.parse(JSON.stringify(prev.draftJson)) as InvitationData;
      snapshot.themeId = manifest.id;
      snapshot.schemaVersion = snapshot.schemaVersion || 1;
      const updated: InvitationProject = {
        ...prev,
        status: 'published',
        publishedVersion: prev.publishedVersion + 1,
        publishedAt: new Date().toISOString(),
        publishedJson: snapshot,
      };
      checkStorage(saveProject(updated));
      return updated;
    });
  };

  const handleUpgradeTier = (nextTier: TierId, paidAmount: number) => {
    setProject((prev) => {
      const updated: InvitationProject = {
        ...prev,
        tier: nextTier,
        updatedAt: new Date().toISOString(),
      };
      checkStorage(saveProject(updated));
      return updated;
    });
    setDomainMode('paid');
    checkStorage(saveDomainMode('paid'));
    notify(
      `Pembayaran QRIS ${formatRupiah(paidAmount)} berhasil! Paket ${nextTier.toUpperCase()} kini aktif di undangnikah.app.`
    );
  };

  const handleUpdateGuests = (next: GuestItem[]) => {
    setGuests(next);
    checkStorage(saveGuests(next));
  };

  const handleAddWish = (
    wishInput: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'> & { hidden?: boolean }
  ) => {
    const newWish: RsvpWish = {
      ...wishInput,
      id: `wsh-${Date.now()}`,
      createdAt: new Date().toISOString(),
      hidden: Boolean(wishInput.hidden),
    };
    setWishes((prev) => {
      const next = [newWish, ...prev];
      checkStorage(saveWishes(next));
      return next;
    });
  };

  const handleToggleWishHidden = (wishId: string) => {
    setWishes((prev) => {
      const next = prev.map((w) => (w.id === wishId ? { ...w, hidden: !w.hidden } : w));
      checkStorage(saveWishes(next));
      return next;
    });
  };

  const handleClaimVoucher = (lead: VoucherLead) => {
    setVoucherLead(lead);
    checkStorage(saveVoucherLead(lead));
    notify(`Voucher ${lead.code} (Diskon ${lead.discountPercent}%) berhasil dikunci!`);
  };

  const handleOpenGuestDemoFromLanding = (themeId: ThemeId) => {
    const manifest = THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
    const safeThemeId = manifest.id;
    setProject((prev) => {
      const updatedDraft: InvitationData = {
        ...prev.draftJson,
        themeId: safeThemeId,
        paletteId: manifest.defaultPaletteId,
        customPalette: null,
        fontPairId: manifest.defaultFontPairId,
        musicTrackId: manifest.defaultMusicTrackId,
        hideCouplePhotos: manifest.hidePhotosByDefault,
      };
      const updated: InvitationProject = {
        ...prev,
        draftJson: updatedDraft,
        publishedJson: prev.publishedJson
          ? {
              ...prev.publishedJson,
              themeId: safeThemeId,
              paletteId: manifest.defaultPaletteId,
              customPalette: null,
              fontPairId: manifest.defaultFontPairId,
              musicTrackId: manifest.defaultMusicTrackId,
              hideCouplePhotos: manifest.hidePhotosByDefault,
            }
          : null,
      };
      checkStorage(saveProject(updated));
      return updated;
    });
    setRoute('preview');
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      {route === 'onboarding' ? (
        <OnboardingWizard
          initialTheme={onboardingTheme}
          initialTier={onboardingTier}
          existingSession={session}
          onBackToLanding={() => setRoute('landing')}
          onComplete={handleCompleteOnboarding}
          onNotify={(msg) => notify(msg)}
        />
      ) : route === 'editor' ? (
        <StudioEditor
          project={project}
          guests={guests}
          wishes={wishes}
          session={session}
          domainMode={domainMode}
          voucherLead={voucherLead}
          onChangeDomainMode={handleDomainModeChange}
          onUpdateDraft={handleUpdateDraft}
          onPublishProject={handlePublishProject}
          onUpgradeTier={handleUpgradeTier}
          onUpdateGuests={handleUpdateGuests}
          onToggleWishHidden={handleToggleWishHidden}
          onAddWish={handleAddWish}
          onOpenGuestPreview={() => setRoute('preview')}
          onBackToLanding={() => setRoute('landing')}
          onNotify={notify}
        />
      ) : route === 'preview' ? (
        <GuestPreviewPage
          project={project}
          wishes={wishes}
          initialGuestName={guestParam || 'Bapak Irwan & Keluarga'}
          domainMode={domainMode}
          onChangeDomainMode={handleDomainModeChange}
          onAddWish={handleAddWish}
          onBackToStudio={() => setRoute('editor')}
          onOpenVoucherModal={(themeId) => setVoucherModalTheme(themeId)}
        />
      ) : (
        <LandingPage
          hasSavedDraft={Boolean(session)}
          onStartOnboarding={handleStartOnboarding}
          onOpenStudio={() => setRoute('editor')}
          onOpenGuestDemo={handleOpenGuestDemoFromLanding}
        />
      )}

      {/* Viral Lead-Capture Voucher Modal */}
      {voucherModalTheme && (
        <VoucherLeadModal
          open={Boolean(voucherModalTheme)}
          themeId={voucherModalTheme}
          existingLead={voucherLead}
          onClose={() => setVoucherModalTheme(null)}
          onClaimVoucher={handleClaimVoucher}
          onUseVoucherForNewInvite={(themeId) => {
            setVoucherModalTheme(null);
            handleStartOnboarding(themeId, 'premium');
          }}
        />
      )}

      {/* Global Indonesian Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 top-16 z-50 mx-auto flex max-w-md items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lg sm:inset-x-auto sm:right-5 sm:top-5"
          style={{
            backgroundColor: toast.variant === 'warning' ? '#FFFBEB' : '#064E3B',
            borderColor: toast.variant === 'warning' ? '#FCD34D' : '#065F46',
            color: toast.variant === 'warning' ? '#92400E' : '#FFFFFF',
          }}
        >
          {toast.variant === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast(null)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-80 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
