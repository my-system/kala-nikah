import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppRoute,
  DomainMode,
  GiftConfirmation,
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
  deleteProjectFromList,
  loadDomainMode,
  loadGiftConfirmations,
  loadGuests,
  loadProject,
  loadProjectList,
  loadSession,
  loadVoucherLead,
  loadWishes,
  saveDomainMode,
  saveGiftConfirmations,
  saveGuests,
  saveProject,
  saveProjectList,
  saveSession,
  saveVoucherLead,
  saveWishes,
  upsertProjectInList,
  type StorageResult,
} from './utils/storage';
import { slugifyCouple } from './utils/validators';
import { formatRupiah } from './utils/colorMatcher';
import {
  buildUserSessionFromFirebaseUser,
  deleteCloudGuestRecord,
  fetchPublicInvitationBySlug,
  listOwnedCloudInvitations,
  signInWithGoogleCloud,
  signOutFromCloud,
  submitCloudGiftConfirmation,
  submitCloudWish,
  subscribeCloudGiftConfirmations,
  subscribeCloudWishes,
  subscribeFirebaseAuth,
  syncCloudGuestRecord,
  syncInvitationToCloud,
  toggleCloudWishHidden,
} from './utils/cloudSync';
import { THEME_MANIFESTS } from './data/themes';
import { LandingPage } from './components/LandingPage';
import { OnboardingWizard } from './components/OnboardingWizard';
import { StudioEditor } from './components/editor/StudioEditor';
import { GuestPreviewPage } from './components/GuestPreviewPage';
import { VoucherLeadModal } from './components/VoucherLeadModal';
import { OfflineIndicator } from './components/OfflineIndicator';

interface ToastState {
  id: number;
  message: string;
  variant: 'success' | 'warning';
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kendala tak terduga saat memuat halaman.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100svh] items-center justify-center bg-[#FAF7F2] px-6 text-center text-neutral-900">
          <div className="max-w-sm space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
            <h1 className="text-base font-semibold">Terjadi Kendala Sementara</h1>
            <p className="text-xs leading-relaxed text-neutral-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function readInitialRoute(): { route: AppRoute; toGuest: string; inviteSlug: string } {
  if (typeof window === 'undefined') return { route: 'landing', toGuest: '', inviteSlug: '' };
  try {
    const params = new URLSearchParams(window.location.search);
    const toGuest = params.get('to') || '';
    const inviteSlug = (params.get('invite') || '').trim();
    const autostart = params.get('autostart');
    const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];

    if (inviteSlug) {
      return { route: 'preview', toGuest, inviteSlug };
    }
    if (autostart === '1' || autostart === 'editor') {
      return { route: 'editor', toGuest, inviteSlug: '' };
    }
    if (autostart === 'preview' || hash === 'preview') {
      return { route: 'preview', toGuest, inviteSlug: '' };
    }
    if (hash === 'onboarding') {
      return { route: 'onboarding', toGuest, inviteSlug: '' };
    }
    if (hash === 'studio' || hash === 'editor') {
      return { route: 'editor', toGuest, inviteSlug: '' };
    }
    return { route: 'landing', toGuest, inviteSlug: '' };
  } catch {
    return { route: 'landing', toGuest: '', inviteSlug: '' };
  }
}

function KalaNikahApp() {
  const initial = readInitialRoute();

  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [guestParam, setGuestParam] = useState<string>(initial.toGuest);
  const [publicInviteSlug] = useState<string>(initial.inviteSlug);
  const [publicCloudProject, setPublicCloudProject] = useState<InvitationProject | null>(null);
  const [publicCloudWishes, setPublicCloudWishes] = useState<RsvpWish[] | null>(null);

  const [project, setProject] = useState<InvitationProject>(() => loadProject());
  const [projectsList, setProjectsList] = useState<InvitationProject[]>(() =>
    loadProjectList(loadProject())
  );
  const [guests, setGuests] = useState<GuestItem[]>(() => loadGuests());
  const [wishes, setWishes] = useState<RsvpWish[]>(() => loadWishes());
  const [giftConfirmations, setGiftConfirmations] = useState<GiftConfirmation[]>(() =>
    loadGiftConfirmations()
  );
  const [session, setSession] = useState<UserSession | null>(() => loadSession());
  const [domainMode, setDomainMode] = useState<DomainMode>(() => loadDomainMode());
  const [voucherLead, setVoucherLead] = useState<VoucherLead | null>(() => loadVoucherLead());

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);

  const [onboardingTheme, setOnboardingTheme] = useState<ThemeId>(project.draftJson.themeId);
  const [onboardingTier, setOnboardingTier] = useState<TierId>(project.tier);
  const [voucherModalTheme, setVoucherModalTheme] = useState<ThemeId | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const guestsRef = useRef<GuestItem[]>(guests);
  guestsRef.current = guests;

  const isCloudSignedIn = Boolean(firebaseUser && firebaseUser.emailVerified);
  const isViewingCloudPublicInvite = Boolean(publicInviteSlug && publicCloudProject);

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

  // Subscribe to Firebase Authentication state
  useEffect(() => {
    const unsub = subscribeFirebaseAuth((user) => {
      setFirebaseUser(user);
      setCloudAuthReady(true);
      if (user) {
        const nextSession = buildUserSessionFromFirebaseUser(user);
        setSession(nextSession);
        saveSession(nextSession);
      }
    });
    return unsub;
  }, []);

  // Load public cloud invitation if `?invite={slug}` is present in the URL
  useEffect(() => {
    if (!publicInviteSlug) return;
    let active = true;
    fetchPublicInvitationBySlug(publicInviteSlug)
      .then((cloudProj) => {
        if (!active) return;
        if (cloudProj) {
          setPublicCloudProject(cloudProj);
        } else {
          notify(
            `Undangan "${publicInviteSlug}" belum ditemukan di cloud; menampilkan pratinjau lokal.`,
            'warning'
          );
        }
      })
      .catch(() => {
        if (active) {
          notify('Gagal memuat undangan cloud; menampilkan mode lokal.', 'warning');
        }
      });

    const unsubWishes = subscribeCloudWishes(
      publicInviteSlug,
      false,
      (cloudWishes) => {
        if (active) setPublicCloudWishes(cloudWishes);
      },
      () => {
        // Silently keep local wishes fallback if public slug does not exist yet
      }
    );

    return () => {
      active = false;
      unsubWishes();
    };
  }, [publicInviteSlug, notify]);

  // Owner real-time Firestore subscriptions for wishes & private gift confirmations
  useEffect(() => {
    if (!cloudAuthReady || !isCloudSignedIn || !project.cloudSyncedAt || !project.slug) {
      return;
    }
    const unsubWishes = subscribeCloudWishes(
      project.slug,
      true,
      (cloudItems) => {
        if (cloudItems.length > 0) {
          setWishes(cloudItems);
          saveWishes(cloudItems);
        }
      },
      () => {
        // Keep local cache if offline
      }
    );

    const unsubGifts = subscribeCloudGiftConfirmations(
      project.slug,
      (cloudGifts) => {
        if (cloudGifts.length > 0) {
          setGiftConfirmations(cloudGifts);
          saveGiftConfirmations(cloudGifts);
        }
      },
      () => {
        // Keep local cache if offline
      }
    );

    return () => {
      unsubWishes();
      unsubGifts();
    };
  }, [cloudAuthReady, isCloudSignedIn, project.cloudSyncedAt, project.slug]);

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

  const handleGoogleSignIn = async () => {
    try {
      const nextSession = await signInWithGoogleCloud();
      setSession(nextSession);
      checkStorage(saveSession(nextSession));
      notify(`Berhasil masuk sebagai ${nextSession.name}. Cloud Firestore siap digunakan!`);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Login Google dibatalkan.'
          : 'Gagal masuk dengan Google. Pastikan pop-up diizinkan.';
      notify(msg, 'warning');
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await signOutFromCloud();
      notify('Anda telah keluar dari akun Cloud Google.');
    } catch {
      notify('Gagal keluar dari sesi Cloud.', 'warning');
    }
  };

  const handleSyncCloudNow = async (publish: boolean, projectOverride?: InvitationProject) => {
    const targetProject = projectOverride ?? project;
    if (!isCloudSignedIn) {
      notify('Masuk dengan Google terlebih dahulu untuk menyimpan ke Cloud.', 'warning');
      return;
    }
    setCloudSyncing(true);
    try {
      const { slug, syncedAt } = await syncInvitationToCloud(targetProject, publish);
      setProject((prev) => {
        const updated: InvitationProject = {
          ...prev,
          slug,
          ownerUid: firebaseUser?.uid ?? prev.ownerUid ?? null,
          cloudSyncedAt: syncedAt,
        };
        checkStorage(saveProject(updated));
        return updated;
      });
      notify(
        publish
          ? `Undangan berhasil tayang online di Cloud (?invite=${slug})!`
          : 'Draf undangan berhasil disinkronkan ke Cloud Firestore.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan ke Cloud.';
      notify(msg, 'warning');
    } finally {
      setCloudSyncing(false);
    }
  };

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
      ownerUid: firebaseUser?.uid ?? null,
      cloudSyncedAt: null,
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

  const persistProjectAndList = useCallback(
    (updated: InvitationProject) => {
      checkStorage(saveProject(updated));
      setProjectsList((prevList) => {
        const nextList = upsertProjectInList(prevList, updated);
        saveProjectList(nextList);
        return nextList;
      });
    },
    [checkStorage]
  );

  const handleSelectProject = (nextProj: InvitationProject) => {
    setProject(nextProj);
    persistProjectAndList(nextProj);
    notify(
      `Beralih ke undangan ${nextProj.draftJson.cover.groomNickname} & ${nextProj.draftJson.cover.brideNickname}.`
    );
  };

  const handleCreateProject = (nextProj: InvitationProject) => {
    setProject(nextProj);
    persistProjectAndList(nextProj);
    notify(
      `Proyek baru "${nextProj.draftJson.cover.groomNickname} & ${nextProj.draftJson.cover.brideNickname}" berhasil dibuat!`
    );
  };

  const handleDuplicateProject = (source: InvitationProject) => {
    const copySlug = `${source.slug}-salinan-${Math.floor(10 + Math.random() * 89)}`;
    const duplicated: InvitationProject = {
      ...JSON.parse(JSON.stringify(source)),
      id: `proj-${Date.now()}`,
      slug: copySlug,
      status: 'draft',
      publishedVersion: 0,
      publishedAt: null,
      cloudSyncedAt: null,
      updatedAt: new Date().toISOString(),
    };
    setProject(duplicated);
    persistProjectAndList(duplicated);
    notify(`Salinan undangan "${copySlug}" berhasil dibuat.`);
  };

  const handleDeleteProject = (projectId: string) => {
    setProjectsList((prev) => {
      const next = deleteProjectFromList(prev, projectId);
      saveProjectList(next);
      if (project.id === projectId && next[0]) {
        setProject(next[0]);
        saveProject(next[0]);
      }
      return next;
    });
    notify('Proyek undangan dihapus dari daftar lokal.');
  };

  const handleSyncProjectsFromCloud = async (): Promise<number> => {
    const cloudProjects = await listOwnedCloudInvitations();
    if (cloudProjects.length > 0) {
      setProjectsList((prev) => {
        let merged = [...prev];
        for (const cp of cloudProjects) {
          merged = upsertProjectInList(merged, cp);
        }
        saveProjectList(merged);
        return merged;
      });
    }
    return cloudProjects.length;
  };

  const handleUpdateDraft = (nextDraft: InvitationData, nextSlug?: string) => {
    setProject((prev) => {
      const updated: InvitationProject = {
        ...prev,
        slug: nextSlug || prev.slug,
        updatedAt: new Date().toISOString(),
        draftJson: nextDraft,
      };
      persistProjectAndList(updated);
      return updated;
    });
  };

  const handlePublishProject = () => {
    let publishedSnapshot: InvitationProject | null = null;
    setProject((prev) => {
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
      publishedSnapshot = updated;
      persistProjectAndList(updated);
      return updated;
    });

    if (isCloudSignedIn && publishedSnapshot) {
      void handleSyncCloudNow(true, publishedSnapshot);
    }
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
    const prevGuests = guestsRef.current;
    setGuests(next);
    checkStorage(saveGuests(next));

    // Sync guest diffs to Firestore when cloud-synced
    if (isCloudSignedIn && project.cloudSyncedAt) {
      const nextIds = new Set(next.map((g) => g.id));
      for (const oldGuest of prevGuests) {
        if (!nextIds.has(oldGuest.id)) {
          void deleteCloudGuestRecord(project.slug, oldGuest.id).catch(() => {});
        }
      }
      const prevMap = new Map(prevGuests.map((g) => [g.id, g]));
      for (const item of next) {
        const prevItem = prevMap.get(item.id);
        if (
          !prevItem ||
          prevItem.checkedInAt !== item.checkedInAt ||
          prevItem.sent !== item.sent ||
          prevItem.name !== item.name ||
          prevItem.tableLabel !== item.tableLabel ||
          prevItem.isVip !== item.isVip
        ) {
          void syncCloudGuestRecord(project.slug, item).catch(() => {});
        }
      }
    }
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

    if (isViewingCloudPublicInvite && publicInviteSlug) {
      setPublicCloudWishes((prev) => [newWish, ...(prev ?? [])]);
      void submitCloudWish(publicInviteSlug, wishInput).catch(() => {
        notify('Ucapan tersimpan sementara; gagal mengirim ke server.', 'warning');
      });
      return;
    }

    setWishes((prev) => {
      const next = [newWish, ...prev];
      checkStorage(saveWishes(next));
      return next;
    });

    if (project.cloudSyncedAt && project.status === 'published') {
      void submitCloudWish(project.slug, wishInput).catch(() => {});
    }
  };

  const handleToggleWishHidden = (wishId: string) => {
    let nextHiddenVal = false;
    setWishes((prev) => {
      const next = prev.map((w) => {
        if (w.id === wishId) {
          nextHiddenVal = !w.hidden;
          return { ...w, hidden: nextHiddenVal };
        }
        return w;
      });
      checkStorage(saveWishes(next));
      return next;
    });

    if (isCloudSignedIn && project.cloudSyncedAt) {
      void toggleCloudWishHidden(project.slug, wishId, nextHiddenVal).catch(() => {});
    }
  };

  const handleAddGiftConfirmation = (
    input: Omit<GiftConfirmation, 'id' | 'createdAt'>
  ) => {
    const newConfirmation: GiftConfirmation = {
      ...input,
      id: `gift-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setGiftConfirmations((prev) => {
      const next = [newConfirmation, ...prev];
      checkStorage(saveGiftConfirmations(next));
      return next;
    });
    notify(`Konfirmasi tanda kasih dari ${input.senderName} diterima!`);

    const targetSlug = isViewingCloudPublicInvite
      ? publicInviteSlug
      : project.cloudSyncedAt && project.status === 'published'
      ? project.slug
      : '';
    if (targetSlug) {
      void submitCloudGiftConfirmation(targetSlug, input).catch(() => {});
    }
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

  const activePreviewProject = isViewingCloudPublicInvite && publicCloudProject
    ? publicCloudProject
    : project;
  const activePreviewWishes = isViewingCloudPublicInvite && publicCloudWishes !== null
    ? publicCloudWishes
    : wishes;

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
          projects={projectsList}
          guests={guests}
          wishes={wishes}
          giftConfirmations={giftConfirmations}
          session={session}
          domainMode={domainMode}
          voucherLead={voucherLead}
          cloudAuthReady={cloudAuthReady}
          isCloudSignedIn={isCloudSignedIn}
          cloudSyncing={cloudSyncing}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          onSyncCloudNow={(publish) => handleSyncCloudNow(publish)}
          onSelectProject={handleSelectProject}
          onCreateProject={handleCreateProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onSyncProjectsFromCloud={handleSyncProjectsFromCloud}
          onChangeDomainMode={handleDomainModeChange}
          onUpdateDraft={handleUpdateDraft}
          onPublishProject={handlePublishProject}
          onUpgradeTier={handleUpgradeTier}
          onUpdateGuests={handleUpdateGuests}
          onToggleWishHidden={handleToggleWishHidden}
          onAddWish={handleAddWish}
          onSubmitGiftConfirmation={handleAddGiftConfirmation}
          onOpenGuestPreview={() => setRoute('preview')}
          onBackToLanding={() => setRoute('landing')}
          onNotify={notify}
        />
      ) : route === 'preview' ? (
        <GuestPreviewPage
          project={activePreviewProject}
          guests={guests}
          wishes={activePreviewWishes}
          initialGuestName={guestParam || 'Bapak Irwan & Keluarga'}
          domainMode={domainMode}
          isCloudPublicMode={isViewingCloudPublicInvite}
          onChangeDomainMode={handleDomainModeChange}
          onAddWish={handleAddWish}
          onSubmitGiftConfirmation={handleAddGiftConfirmation}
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

      {/* Global PWA Offline Status Banner */}
      <OfflineIndicator />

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

export default function App() {
  return (
    <AppErrorBoundary>
      <KalaNikahApp />
    </AppErrorBoundary>
  );
}
