import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, X } from 'lucide-react';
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
  deleteCloudInvitation,
  fetchPublicInvitationBySlug,
  listOwnedCloudInvitations,
  migrateCloudInvitationSlug,
  signInWithGoogleCloud,
  signOutFromCloud,
  submitCloudGiftConfirmation,
  submitCloudVoucherLead,
  submitCloudWish,
  subscribeCloudGiftConfirmations,
  subscribeCloudGuests,
  subscribeCloudInvitationTier,
  subscribeCloudWishes,
  subscribeFirebaseAuth,
  syncCloudGuestsBatch,
  syncInvitationToCloud,
  toggleCloudWishHidden,
} from './utils/cloudSync';
import {
  findChangedGuests,
  mergeCloudProjectsWithLocal,
  normalizeCustomSlug,
  shouldTriggerDebouncedCloudSync,
} from './utils/syncPolicy';
import {
  DEFAULT_ACCESS_CONFIG,
  isAdminEmail,
  resolveAccessDecision,
  type AccessControlConfig,
  type AccessRequestRecord,
} from './utils/accessControl';
import {
  adminUpdateInvitationTier,
  submitAccessRequest,
  subscribeAccessConfig,
  subscribeAdminAccessRequests,
  subscribeUserAccessState,
} from './utils/accessSync';
import { ASSET_IMAGES, THEME_MANIFESTS } from './data/themes';
import { createDefaultInvitationData } from './data/defaultInvitation';
import { OfflineIndicator } from './components/OfflineIndicator';

const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const OnboardingWizard = lazy(() =>
  import('./components/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard }))
);
const StudioEditor = lazy(() =>
  import('./components/editor/StudioEditor').then((m) => ({ default: m.StudioEditor }))
);
const GuestPreviewPage = lazy(() =>
  import('./components/GuestPreviewPage').then((m) => ({ default: m.GuestPreviewPage }))
);
const VoucherLeadModal = lazy(() =>
  import('./components/VoucherLeadModal').then((m) => ({ default: m.VoucherLeadModal }))
);
const AccessGateScreen = lazy(() =>
  import('./components/AccessGateScreen').then((m) => ({ default: m.AccessGateScreen }))
);
const AdminAccessModal = lazy(() =>
  import('./components/AdminAccessModal').then((m) => ({ default: m.AdminAccessModal }))
);

interface ToastState {
  id: number;
  message: string;
  variant: 'success' | 'warning';
}

const RouteLoader: React.FC<{ label?: string }> = ({ label = 'Memuat KalaNikah...' }) => (
  <div className="flex min-h-[100svh] flex-col items-center justify-center gap-3 bg-[#F8F6F1] px-6 text-center text-[#0C261F]">
    <Loader2 className="h-6 w-6 animate-spin text-emerald-800" aria-hidden="true" />
    <p className="text-xs font-medium text-neutral-600">{label}</p>
  </div>
);

function readInitialRoute(): { route: AppRoute; toGuest: string; inviteSlug: string } {
  if (typeof window === 'undefined') return { route: 'landing', toGuest: '', inviteSlug: '' };
  try {
    const params = new URLSearchParams(window.location.search);
    const toGuest = params.get('to') || '';
    const pathMatch = /^\/u\/([a-z0-9-]{2,80})\/?$/i.exec(window.location.pathname);
    const inviteSlug = (pathMatch?.[1] || params.get('invite') || '').trim().toLowerCase();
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

export default function App() {
  const initial = readInitialRoute();

  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [guestParam, setGuestParam] = useState<string>(initial.toGuest);
  const [publicInviteSlug, setPublicInviteSlug] = useState<string>(initial.inviteSlug);
  const [publicCloudProject, setPublicCloudProject] = useState<InvitationProject | null>(null);
  const [publicCloudWishes, setPublicCloudWishes] = useState<RsvpWish[] | null>(null);
  const [publicInviteStatus, setPublicInviteStatus] = useState<
    'idle' | 'loading' | 'ready' | 'not_found'
  >(initial.inviteSlug ? 'loading' : 'idle');

  const [project, setProject] = useState<InvitationProject>(() => loadProject());
  const [projectsList, setProjectsList] = useState<InvitationProject[]>(() =>
    loadProjectList(loadProject())
  );
  const [guests, setGuests] = useState<GuestItem[]>(() => loadGuests(undefined, project.id));
  const [wishes, setWishes] = useState<RsvpWish[]>(() => loadWishes(undefined, project.id));
  const [giftConfirmations, setGiftConfirmations] = useState<GiftConfirmation[]>(() =>
    loadGiftConfirmations(undefined, project.id)
  );
  const [session, setSession] = useState<UserSession | null>(() => loadSession());
  const [domainMode, setDomainMode] = useState<DomainMode>(() => loadDomainMode());
  const [voucherLead, setVoucherLead] = useState<VoucherLead | null>(() => loadVoucherLead());

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);

  const [accessConfig, setAccessConfig] = useState<AccessControlConfig>(DEFAULT_ACCESS_CONFIG);
  const [userAccessRequest, setUserAccessRequest] = useState<AccessRequestRecord | null>(null);
  const [hasEmailInvite, setHasEmailInvite] = useState(false);
  const [userAccessReady, setUserAccessReady] = useState(false);
  const [pendingAccessCount, setPendingAccessCount] = useState(0);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [gateAuthBusy, setGateAuthBusy] = useState(false);

  const [onboardingTheme, setOnboardingTheme] = useState<ThemeId>(project.draftJson.themeId);
  const [onboardingTier, setOnboardingTier] = useState<TierId>(project.tier);
  const [voucherModalTheme, setVoucherModalTheme] = useState<ThemeId | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const guestsRef = useRef<GuestItem[]>(guests);
  const projectIdRef = useRef<string>(project.id);
  const cloudSyncingRef = useRef<boolean>(cloudSyncing);
  const autoPulledUidRef = useRef<string | null>(null);
  const lastCloudFingerprintRef = useRef<string | null>(null);
  guestsRef.current = guests;
  projectIdRef.current = project.id;
  cloudSyncingRef.current = cloudSyncing;

  const isCloudSignedIn = Boolean(firebaseUser && firebaseUser.emailVerified);
  const isViewingCloudPublicInvite = Boolean(publicInviteSlug && publicCloudProject);

  const accessDecision = useMemo(
    () =>
      resolveAccessDecision({
        isSignedIn: isCloudSignedIn,
        email: firebaseUser?.email,
        emailVerified: firebaseUser?.emailVerified,
        request: userAccessRequest,
        hasEmailInvite,
        config: accessConfig,
      }),
    [
      isCloudSignedIn,
      firebaseUser?.email,
      firebaseUser?.emailVerified,
      userAccessRequest,
      hasEmailInvite,
      accessConfig,
    ]
  );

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

  const loadScopedCollections = useCallback((projectId: string) => {
    setGuests(loadGuests(undefined, projectId));
    setWishes(loadWishes(undefined, projectId));
    setGiftConfirmations(loadGiftConfirmations(undefined, projectId));
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((user) => {
      setFirebaseUser(user);
      setCloudAuthReady(true);
      if (user) {
        const nextSession = buildUserSessionFromFirebaseUser(user);
        setSession(nextSession);
        saveSession(nextSession);
      } else {
        autoPulledUidRef.current = null;
        setSession(null);
        saveSession(null);
      }
    });
    return () => {
      unsub();
    };
  }, []);

  // Subscribe to global Studio access gate configuration
  useEffect(() => {
    const unsub = subscribeAccessConfig((cfg) => {
      setAccessConfig(cfg);
    });
    return () => unsub();
  }, []);

  // Subscribe to signed-in user's personal access approval state & email allowlist
  useEffect(() => {
    if (!cloudAuthReady) return;
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setUserAccessRequest(null);
      setHasEmailInvite(false);
      setUserAccessReady(true);
      return;
    }
    if (isAdminEmail(firebaseUser.email, firebaseUser.emailVerified)) {
      setUserAccessRequest(null);
      setHasEmailInvite(false);
      setUserAccessReady(true);
      return;
    }

    setUserAccessReady(false);
    const unsub = subscribeUserAccessState(firebaseUser, (snap) => {
      setUserAccessRequest(snap.request);
      setHasEmailInvite(snap.hasEmailInvite);
      if (snap.ready) {
        setUserAccessReady(true);
      }
    });
    return () => unsub();
  }, [cloudAuthReady, firebaseUser?.uid, firebaseUser?.email, firebaseUser?.emailVerified]);

  // Auto-pull owned cloud invitations ONLY after user is verified & approved for Studio access
  useEffect(() => {
    if (
      !cloudAuthReady ||
      !isCloudSignedIn ||
      !userAccessReady ||
      !accessDecision.allowed ||
      !firebaseUser
    ) {
      return;
    }
    if (autoPulledUidRef.current === firebaseUser.uid) {
      return;
    }

    let active = true;
    autoPulledUidRef.current = firebaseUser.uid;
    void listOwnedCloudInvitations()
      .then((cloudProjects) => {
        if (!active || cloudProjects.length === 0) return;
        setProjectsList((prev) => {
          const merged = mergeCloudProjectsWithLocal(prev, cloudProjects);
          saveProjectList(merged);
          return merged;
        });
        setProject((prev) => {
          const matched = cloudProjects.find((cp) => cp.slug === prev.slug);
          if (!matched || matched.tier === prev.tier) return prev;
          const synced: InvitationProject = {
            ...prev,
            tier: matched.tier,
            cloudSyncedAt: prev.cloudSyncedAt || matched.cloudSyncedAt,
          };
          saveProject(synced);
          return synced;
        });
      })
      .catch(() => {
        // Keep local projects silently if offline
      });

    return () => {
      active = false;
    };
  }, [
    accessDecision.allowed,
    cloudAuthReady,
    firebaseUser,
    isCloudSignedIn,
    userAccessReady,
  ]);

  // Live pending access request count badge strictly for verified owner admin
  useEffect(() => {
    if (!accessDecision.isAdmin) {
      setPendingAccessCount(0);
      setAdminModalOpen(false);
      return;
    }
    const unsub = subscribeAdminAccessRequests((items) => {
      const pending = items.filter((item) => item.status === 'pending').length;
      setPendingAccessCount(pending);
    });
    return () => unsub();
  }, [accessDecision.isAdmin]);

  // Load public cloud invitation when `/u/:slug` or `?invite=:slug` is present
  useEffect(() => {
    if (!publicInviteSlug) {
      setPublicInviteStatus('idle');
      setPublicCloudProject(null);
      setPublicCloudWishes(null);
      return;
    }

    let active = true;
    setPublicInviteStatus('loading');

    fetchPublicInvitationBySlug(publicInviteSlug)
      .then((cloudProj) => {
        if (!active) return;
        if (cloudProj && cloudProj.status === 'published') {
          setPublicCloudProject(cloudProj);
          setPublicInviteStatus('ready');
        } else {
          setPublicCloudProject(null);
          setPublicInviteStatus('not_found');
        }
      })
      .catch(() => {
        if (active) {
          setPublicCloudProject(null);
          setPublicInviteStatus('not_found');
        }
      });

    const unsubWishes = subscribeCloudWishes(
      publicInviteSlug,
      false,
      (cloudWishes) => {
        if (active) setPublicCloudWishes(cloudWishes);
      },
      () => {
        // Keep empty fallback if public slug does not exist
      }
    );

    return () => {
      active = false;
      unsubWishes();
    };
  }, [publicInviteSlug]);

  // Owner real-time Firestore subscriptions for wishes, gifts, reception check-ins & authoritative tier
  useEffect(() => {
    if (
      !cloudAuthReady ||
      !isCloudSignedIn ||
      !accessDecision.allowed ||
      !project.cloudSyncedAt ||
      !project.slug
    ) {
      return;
    }

    const activeProjectId = project.id;
    const activeSlug = project.slug;
    const isCloudLoadedProject = activeProjectId.startsWith('cloud-');

    const unsubWishes = subscribeCloudWishes(
      activeSlug,
      true,
      (cloudItems) => {
        if (isCloudLoadedProject || cloudItems.length > 0) {
          setWishes(cloudItems);
          saveWishes(cloudItems, undefined, activeProjectId);
        }
      },
      () => {
        // Keep local cache if offline
      }
    );

    const unsubGifts = subscribeCloudGiftConfirmations(
      activeSlug,
      (cloudGifts) => {
        if (isCloudLoadedProject || cloudGifts.length > 0) {
          setGiftConfirmations(cloudGifts);
          saveGiftConfirmations(cloudGifts, undefined, activeProjectId);
        }
      },
      () => {
        // Keep local cache if offline
      }
    );

    const unsubGuests = subscribeCloudGuests(
      activeSlug,
      (cloudGuests) => {
        if (isCloudLoadedProject || cloudGuests.length > 0) {
          setGuests(cloudGuests);
          saveGuests(cloudGuests, undefined, activeProjectId);
        }
      },
      () => {
        // Keep local cache if offline
      }
    );

    const unsubTier = subscribeCloudInvitationTier(activeSlug, (authoritativeTier) => {
      setProject((prev) => {
        if (prev.id !== activeProjectId || prev.slug !== activeSlug || prev.tier === authoritativeTier) {
          return prev;
        }
        const updated: InvitationProject = {
          ...prev,
          tier: authoritativeTier,
        };
        saveProject(updated);
        setProjectsList((prevList) => {
          const nextList = upsertProjectInList(prevList, updated);
          saveProjectList(nextList);
          return nextList;
        });
        notify(`Paket undangan /u/${activeSlug} kini aktif sebagai ${authoritativeTier.toUpperCase()}!`);
        return updated;
      });
    });

    return () => {
      unsubWishes();
      unsubGifts();
      unsubGuests();
      unsubTier();
    };
  }, [
    accessDecision.allowed,
    cloudAuthReady,
    isCloudSignedIn,
    notify,
    project.cloudSyncedAt,
    project.slug,
    project.id,
  ]);

  // Debounced background Cloud auto-sync for already cloud-linked invitations (quota-safe)
  useEffect(() => {
    if (!cloudAuthReady || !isCloudSignedIn || !accessDecision.allowed || !project.cloudSyncedAt) {
      return;
    }

    const fingerprint = `${project.id}:${project.slug}:${JSON.stringify(project.draftJson)}`;
    if (lastCloudFingerprintRef.current === null) {
      lastCloudFingerprintRef.current = fingerprint;
      return;
    }

    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    if (
      !shouldTriggerDebouncedCloudSync({
        isCloudSignedIn,
        cloudSyncedAt: project.cloudSyncedAt,
        isOnline,
        isSyncing: cloudSyncingRef.current,
        currentFingerprint: fingerprint,
        lastSyncedFingerprint: lastCloudFingerprintRef.current,
      })
    ) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled || cloudSyncingRef.current) return;
      setCloudSyncing(true);
      cloudSyncingRef.current = true;
      void syncInvitationToCloud(project, false)
        .then(({ slug, syncedAt }) => {
          if (cancelled) return;
          lastCloudFingerprintRef.current = fingerprint;
          setProject((prev) => {
            if (prev.id !== project.id) return prev;
            const updated: InvitationProject = {
              ...prev,
              slug,
              cloudSyncedAt: syncedAt,
            };
            saveProject(updated);
            setProjectsList((prevList) => {
              const nextList = upsertProjectInList(prevList, updated);
              saveProjectList(nextList);
              return nextList;
            });
            return updated;
          });
        })
        .catch(() => {
          // Stay silent during background auto-sync; user still has local save and manual sync
        })
        .finally(() => {
          if (!cancelled) {
            setCloudSyncing(false);
          }
          cloudSyncingRef.current = false;
        });
    }, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    accessDecision.allowed,
    cloudAuthReady,
    isCloudSignedIn,
    project.cloudSyncedAt,
    project.draftJson,
    project.id,
    project.slug,
  ]);

  // Sync URL navigation safely while preserving `/u/:slug` clean public URLs
  useEffect(() => {
    if (publicInviteSlug && route === 'preview') {
      return;
    }

    const hashMap: Record<AppRoute, string> = {
      landing: '#/',
      onboarding: '#/onboarding',
      editor: '#/studio',
      preview: '#/preview',
    };
    const nextHash = hashMap[route];
    try {
      const targetUrl = `/${nextHash}`;
      if (window.location.pathname.startsWith('/u/') || window.location.hash !== nextHash) {
        window.history.replaceState(null, '', targetUrl);
      }
    } catch {
      // Safely ignore SecurityError in restricted iframe sandboxes
    }
  }, [route, publicInviteSlug]);

  useEffect(() => {
    const onLocationChange = () => {
      const parsed = readInitialRoute();
      setRoute(parsed.route);
      setPublicInviteSlug(parsed.inviteSlug);
      if (parsed.toGuest) setGuestParam(parsed.toGuest);
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, []);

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

  const handleGoogleSignIn = async (): Promise<UserSession | null> => {
    try {
      const nextSession = await signInWithGoogleCloud();
      setSession(nextSession);
      checkStorage(saveSession(nextSession));

      const isOwnerOrOpen =
        isAdminEmail(nextSession.email, true) || !accessConfig.requireApproval;
      notify(
        isOwnerOrOpen
          ? `Berhasil masuk sebagai ${nextSession.name}. Cloud Firestore siap digunakan!`
          : `Berhasil masuk sebagai ${nextSession.name}. Memeriksa status persetujuan akses Anda.`
      );
      return nextSession;
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Login Google dibatalkan.'
          : 'Gagal masuk dengan Google. Pastikan pop-up diizinkan.';
      notify(msg, 'warning');
      return null;
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await signOutFromCloud();
      autoPulledUidRef.current = null;
      setSession(null);
      checkStorage(saveSession(null));
      notify('Anda telah keluar dari akun Cloud Google.');
    } catch {
      notify('Gagal keluar dari sesi Cloud.', 'warning');
    }
  };

  const handleSyncCloudNow = async (
    publish: boolean,
    projectOverride?: InvitationProject,
    options?: { silentSuccess?: boolean }
  ) => {
    const targetProject = projectOverride ?? project;
    if (!isCloudSignedIn && !projectOverride?.ownerUid) {
      notify('Masuk dengan Google terlebih dahulu untuk menyimpan ke Cloud.', 'warning');
      return;
    }
    setCloudSyncing(true);
    cloudSyncingRef.current = true;
    try {
      const wasFirstCloudSync = !targetProject.cloudSyncedAt;
      const { slug, syncedAt, warnings, savedToPrivateDraft } = await syncInvitationToCloud(
        targetProject,
        publish
      );
      const updatedProject: InvitationProject = {
        ...targetProject,
        slug,
        ownerUid: firebaseUser?.uid ?? targetProject.ownerUid ?? null,
        cloudSyncedAt: syncedAt,
      };
      lastCloudFingerprintRef.current = `${updatedProject.id}:${updatedProject.slug}:${JSON.stringify(
        updatedProject.draftJson
      )}`;
      setProject(updatedProject);
      persistProjectAndList(updatedProject);

      if (wasFirstCloudSync && guestsRef.current.length > 0) {
        void syncCloudGuestsBatch(slug, guestsRef.current, []).catch(() => {});
      }

      if (warnings.length > 0) {
        notify(warnings[0], 'warning');
      } else if (!options?.silentSuccess) {
        notify(
          publish
            ? `Undangan berhasil tayang online di Cloud (/u/${slug})!`
            : savedToPrivateDraft
            ? 'Draf privat tersimpan ke Cloud tanpa mengubah undangan yang sedang tayang.'
            : 'Draf undangan berhasil disinkronkan ke Cloud Firestore.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan ke Cloud.';
      notify(msg, 'warning');
    } finally {
      setCloudSyncing(false);
      cloudSyncingRef.current = false;
    }
  };

  const handleDomainModeChange = (mode: DomainMode) => {
    setDomainMode(mode);
    checkStorage(saveDomainMode(mode));
  };

  const handleStartOnboarding = (themeId?: ThemeId, tier?: TierId) => {
    if (themeId) setOnboardingTheme(themeId);
    if (tier) setOnboardingTier(tier);
    setPublicInviteSlug('');
    setRoute('onboarding');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteOnboarding = (
    draftData: InvitationData,
    tier: TierId,
    nextSession: UserSession | null
  ) => {
    const resolvedOwnerUid = nextSession?.uid ?? firebaseUser?.uid ?? null;
    const nextProject: InvitationProject = {
      id: `proj-${Date.now()}`,
      slug: slugifyCouple(draftData.cover.groomNickname, draftData.cover.brideNickname),
      tier,
      status: 'draft',
      publishedVersion: 0,
      publishedAt: null,
      updatedAt: new Date().toISOString(),
      ownerUid: resolvedOwnerUid,
      cloudSyncedAt: null,
      draftJson: draftData,
      publishedJson: null,
    };

    setProject(nextProject);
    persistProjectAndList(nextProject);
    loadScopedCollections(nextProject.id);
    lastCloudFingerprintRef.current = null;
    if (nextSession) {
      setSession(nextSession);
      checkStorage(saveSession(nextSession));
    }
    setPublicInviteSlug('');
    setRoute('editor');
    notify(
      resolvedOwnerUid
        ? 'Draf undangan siap disunting & otomatis dicadangkan ke Cloud Anda!'
        : 'Draf undangan siap disunting di Studio (Mode Lokal).'
    );
    if (resolvedOwnerUid) {
      void handleSyncCloudNow(false, nextProject, { silentSuccess: true });
    }
    window.scrollTo({ top: 0 });
  };

  const handleSelectProject = (nextProj: InvitationProject) => {
    lastCloudFingerprintRef.current = null;
    setProject(nextProj);
    persistProjectAndList(nextProj);
    loadScopedCollections(nextProj.id);
    notify(
      `Beralih ke undangan ${nextProj.draftJson.cover.groomNickname} & ${nextProj.draftJson.cover.brideNickname}.`
    );
  };

  const handleCreateProject = (nextProj: InvitationProject) => {
    lastCloudFingerprintRef.current = null;
    setProject(nextProj);
    persistProjectAndList(nextProj);
    loadScopedCollections(nextProj.id);
    notify(
      isCloudSignedIn && accessDecision.allowed
        ? `Proyek baru "${nextProj.draftJson.cover.groomNickname} & ${nextProj.draftJson.cover.brideNickname}" dibuat & dicadangkan ke Cloud.`
        : `Proyek baru "${nextProj.draftJson.cover.groomNickname} & ${nextProj.draftJson.cover.brideNickname}" berhasil dibuat!`
    );
    if (isCloudSignedIn && accessDecision.allowed) {
      void handleSyncCloudNow(false, nextProj, { silentSuccess: true });
    }
  };

  const handleDuplicateProject = (source: InvitationProject) => {
    const copySlug = `${source.slug}-salinan-${Math.floor(10 + Math.random() * 89)}`;
    const duplicated: InvitationProject = {
      ...JSON.parse(JSON.stringify(source)),
      id: `proj-${Date.now()}`,
      slug: copySlug,
      tier: accessDecision.isAdmin ? source.tier : 'trial',
      status: 'draft',
      publishedVersion: 0,
      publishedAt: null,
      cloudSyncedAt: null,
      ownerUid: firebaseUser?.uid ?? source.ownerUid ?? null,
      updatedAt: new Date().toISOString(),
    };
    lastCloudFingerprintRef.current = null;
    setProject(duplicated);
    persistProjectAndList(duplicated);
    loadScopedCollections(duplicated.id);
    notify(
      isCloudSignedIn && accessDecision.allowed
        ? `Salinan undangan "${copySlug}" dibuat & dicadangkan ke Cloud.`
        : `Salinan undangan "${copySlug}" berhasil dibuat.`
    );
    if (isCloudSignedIn && accessDecision.allowed) {
      void handleSyncCloudNow(false, duplicated, { silentSuccess: true });
    }
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projectsList.find((p) => p.id === projectId);
    if (isCloudSignedIn && target?.cloudSyncedAt && target.slug) {
      void deleteCloudInvitation(target.slug).catch(() => {});
    }

    const next = deleteProjectFromList(projectsList, projectId);
    setProjectsList(next);
    saveProjectList(next);
    if (project.id === projectId && next[0]) {
      lastCloudFingerprintRef.current = null;
      setProject(next[0]);
      saveProject(next[0]);
      loadScopedCollections(next[0].id);
    }
    notify('Proyek undangan dihapus.');
  };

  const handleSyncProjectsFromCloud = async (): Promise<number> => {
    const cloudProjects = await listOwnedCloudInvitations();
    if (cloudProjects.length > 0) {
      setProjectsList((prev) => {
        const merged = mergeCloudProjectsWithLocal(prev, cloudProjects);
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

  const handleChangeCustomSlug = (rawSlug: string) => {
    const normalized = normalizeCustomSlug(rawSlug);
    if (!normalized) {
      notify('Tautan slug minimal 2 karakter (huruf kecil, angka, atau tanda hubung).', 'warning');
      return;
    }
    if (normalized === project.slug) return;

    const previousProject = project;
    const wasSynced = Boolean(previousProject.cloudSyncedAt);
    lastCloudFingerprintRef.current = null;

    if (wasSynced && isCloudSignedIn && accessDecision.allowed) {
      const candidateProject: InvitationProject = {
        ...previousProject,
        slug: normalized,
        updatedAt: new Date().toISOString(),
      };
      setCloudSyncing(true);
      cloudSyncingRef.current = true;
      notify(`Memindahkan tautan Cloud ke /u/${normalized}...`);

      void migrateCloudInvitationSlug(previousProject.slug, candidateProject)
        .then((res) => {
          const migratedProject: InvitationProject = {
            ...candidateProject,
            slug: res.slug,
            tier: res.tierResetNotice ? 'trial' : candidateProject.tier,
            cloudSyncedAt: res.syncedAt,
          };
          lastCloudFingerprintRef.current = `${migratedProject.id}:${migratedProject.slug}:${JSON.stringify(
            migratedProject.draftJson
          )}`;
          setProject(migratedProject);
          persistProjectAndList(migratedProject);

          if (res.tierResetNotice) {
            notify(res.tierResetNotice, 'warning');
          } else {
            const detailParts: string[] = [];
            if (res.migratedGuests > 0) detailParts.push(`${res.migratedGuests} tamu`);
            if (res.migratedWishes > 0) detailParts.push(`${res.migratedWishes} ucapan`);
            const extra = detailParts.length > 0 ? ` (${detailParts.join(', ')} ikut dipindahkan)` : '';
            notify(`Tautan Cloud dipindahkan ke /u/${res.slug}${extra} dan tautan lama dibersihkan.`);
          }
        })
        .catch((err) => {
          const msg =
            err instanceof Error
              ? err.message
              : 'Gagal memindahkan tautan di Cloud. Tautan lama tetap dipertahankan.';
          notify(msg, 'warning');
        })
        .finally(() => {
          setCloudSyncing(false);
          cloudSyncingRef.current = false;
        });
      return;
    }

    setProject((prev) => {
      const updated: InvitationProject = {
        ...prev,
        slug: normalized,
        cloudSyncedAt: wasSynced ? null : prev.cloudSyncedAt,
        updatedAt: new Date().toISOString(),
      };
      persistProjectAndList(updated);
      return updated;
    });

    notify(
      wasSynced
        ? `Tautan baru /u/${normalized} diterapkan. Masuk & klik Sinkron Cloud untuk menayangkannya.`
        : `Tautan undangan diperbarui menjadi /u/${normalized}.`
    );
  };

  const handlePublishProject = () => {
    const manifest =
      THEME_MANIFESTS[project.draftJson.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
    const snapshot = JSON.parse(JSON.stringify(project.draftJson)) as InvitationData;
    snapshot.themeId = manifest.id;
    snapshot.schemaVersion = snapshot.schemaVersion || 1;
    const publishedSnapshot: InvitationProject = {
      ...project,
      status: 'published',
      publishedVersion: project.publishedVersion + 1,
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publishedJson: snapshot,
    };

    setProject(publishedSnapshot);
    persistProjectAndList(publishedSnapshot);

    if (isCloudSignedIn) {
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
      persistProjectAndList(updated);
      return updated;
    });
    setDomainMode('paid');
    checkStorage(saveDomainMode('paid'));

    if (accessDecision.isAdmin && isCloudSignedIn && project.cloudSyncedAt && project.slug) {
      void adminUpdateInvitationTier(project.slug, nextTier)
        .then(() => {
          notify(`Paket ${nextTier.toUpperCase()} berhasil diaktifkan permanen di Cloud Firestore!`);
        })
        .catch((err) => {
          notify(
            err instanceof Error
              ? err.message
              : 'Paket aktif lokal, namun gagal menyimpan ke Cloud Firestore.',
            'warning'
          );
        });
      return;
    }

    notify(
      accessDecision.isAdmin
        ? `Paket ${nextTier.toUpperCase()} diterapkan. Klik Simpan/Terbitkan ke Cloud agar tersinkron.`
        : `Pratinjau paket ${nextTier.toUpperCase()} (${formatRupiah(paidAmount)}) aktif sementara di browser. Konfirmasikan pembayaran ke pemilik agar aktif permanen di Cloud.`
    );
  };

  const handleUpdateGuests = (next: GuestItem[]) => {
    const prevGuests = guestsRef.current;
    setGuests(next);
    checkStorage(saveGuests(next, undefined, projectIdRef.current));

    if (isCloudSignedIn && project.cloudSyncedAt) {
      const { upserts, removedIds } = findChangedGuests(prevGuests, next);
      if (upserts.length > 0 || removedIds.length > 0) {
        void syncCloudGuestsBatch(project.slug, upserts, removedIds).catch(() => {});
      }
    }
  };

  const handleAddWish = (
    wishInput: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'> & { hidden?: boolean }
  ) => {
    const isHidden = Boolean(wishInput.hidden);
    const newWish: RsvpWish = {
      ...wishInput,
      id: `wsh-${Date.now()}`,
      createdAt: new Date().toISOString(),
      hidden: isHidden,
    };

    if (isViewingCloudPublicInvite && publicInviteSlug) {
      if (!isHidden) {
        setPublicCloudWishes((prev) => [newWish, ...(prev ?? [])]);
      }
      void submitCloudWish(publicInviteSlug, { ...wishInput, hidden: isHidden }).catch((err) => {
        if (err instanceof Error && err.message.startsWith('Mohon tunggu')) {
          setPublicCloudWishes((prev) => (prev ? prev.filter((w) => w.id !== newWish.id) : prev));
          notify(err.message, 'warning');
          return;
        }
        notify('Ucapan tersimpan sementara; gagal mengirim ke server.', 'warning');
      });
      return;
    }

    setWishes((prev) => {
      const next = [newWish, ...prev];
      checkStorage(saveWishes(next, undefined, projectIdRef.current));
      return next;
    });

    if (project.cloudSyncedAt && project.status === 'published') {
      void submitCloudWish(project.slug, { ...wishInput, hidden: isHidden }).catch((err) => {
        if (err instanceof Error && err.message.startsWith('Mohon tunggu')) {
          notify(err.message, 'warning');
        }
      });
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
      checkStorage(saveWishes(next, undefined, projectIdRef.current));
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
      checkStorage(saveGiftConfirmations(next, undefined, projectIdRef.current));
      return next;
    });
    notify(`Konfirmasi tanda kasih dari ${input.senderName} diterima!`);

    const targetSlug = isViewingCloudPublicInvite
      ? publicInviteSlug
      : project.cloudSyncedAt && project.status === 'published'
      ? project.slug
      : '';
    if (targetSlug) {
      void submitCloudGiftConfirmation(targetSlug, input).catch((err) => {
        if (err instanceof Error && err.message.startsWith('Mohon tunggu')) {
          notify(err.message, 'warning');
        }
      });
    }
  };

  const handleClaimVoucher = (lead: VoucherLead) => {
    setVoucherLead(lead);
    checkStorage(saveVoucherLead(lead));
    notify(`Voucher ${lead.code} (Diskon ${lead.discountPercent}%) berhasil dikunci!`);
    void submitCloudVoucherLead({
      contact: lead.contact,
      code: lead.code,
      discountPercent: lead.discountPercent,
      themeId: voucherModalTheme || project.draftJson.themeId,
      sourceSlug: publicInviteSlug || project.slug,
    }).catch(() => {
      // Local voucher remains valid even when offline
    });
  };

  const handleOpenGuestDemoFromLanding = (themeId: ThemeId) => {
    const manifest = THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
    const safeThemeId = manifest.id;
    const themeDefault = createDefaultInvitationData(safeThemeId);
    const stockAssetPaths = new Set<string>(Object.values(ASSET_IMAGES));

    setProject((prev) => {
      const resolveDemoCover = (currentCover: InvitationData['cover']) =>
        stockAssetPaths.has(currentCover.coverPhoto)
          ? { ...currentCover, coverPhoto: themeDefault.cover.coverPhoto }
          : currentCover;

      const updatedDraft: InvitationData = {
        ...prev.draftJson,
        themeId: safeThemeId,
        paletteId: manifest.defaultPaletteId,
        customPalette: null,
        fontPairId: manifest.defaultFontPairId,
        musicTrackId: manifest.defaultMusicTrackId,
        hideCouplePhotos: manifest.hidePhotosByDefault,
        cover: resolveDemoCover(prev.draftJson.cover),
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
              cover: resolveDemoCover(prev.publishedJson.cover),
            }
          : null,
      };
      persistProjectAndList(updated);
      return updated;
    });
    setPublicInviteSlug('');
    setRoute('preview');
    window.scrollTo({ top: 0 });
  };

  const handleExitPublicInviteToHome = () => {
    setPublicInviteSlug('');
    setPublicCloudProject(null);
    setPublicCloudWishes(null);
    setPublicInviteStatus('idle');
    setRoute('landing');
  };

  const activePreviewProject =
    isViewingCloudPublicInvite && publicCloudProject ? publicCloudProject : project;
  const activePreviewWishes =
    isViewingCloudPublicInvite && publicCloudWishes !== null ? publicCloudWishes : wishes;

  const renderMainRoute = () => {
    if (publicInviteSlug && route === 'preview') {
      if (publicInviteStatus === 'loading') {
        return <RouteLoader label="Membuka undangan pernikahan..." />;
      }
      if (publicInviteStatus === 'not_found' || !publicCloudProject) {
        return (
          <div className="flex min-h-[100svh] items-center justify-center bg-[#F8F6F1] px-6 text-center text-[#111915]">
            <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#E3DCCB] bg-white p-7 shadow-sm">
              <AlertTriangle className="mx-auto h-9 w-9 text-amber-600" aria-hidden="true" />
              <h1 className="font-editorial text-2xl font-semibold text-[#0C261F]">
                Undangan Tidak Ditemukan
              </h1>
              <p className="text-xs leading-relaxed text-[#555A53]">
                Tautan undangan <strong className="text-neutral-800">/{publicInviteSlug}</strong>{' '}
                belum dipublikasikan atau sudah tidak aktif di Cloud KalaNikah.
              </p>
              <button
                type="button"
                onClick={handleExitPublicInviteToHome}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0C261F] px-5 text-xs font-semibold text-[#F8F6F1] hover:bg-[#14392E]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke Beranda KalaNikah</span>
              </button>
            </div>
          </div>
        );
      }
    }

    if (route === 'onboarding' || route === 'editor') {
      const waitingForAccessCheck =
        !cloudAuthReady || (isCloudSignedIn && !accessDecision.isAdmin && !userAccessReady);
      if (waitingForAccessCheck) {
        return <RouteLoader label="Memeriksa akses Studio KalaNikah..." />;
      }
      if (!accessDecision.allowed) {
        return (
          <AccessGateScreen
            decision={accessDecision}
            config={accessConfig}
            request={userAccessRequest}
            user={
              firebaseUser
                ? {
                    email: firebaseUser.email,
                    displayName: firebaseUser.displayName,
                    photoURL: firebaseUser.photoURL,
                  }
                : null
            }
            authBusy={gateAuthBusy}
            onGoogleSignIn={async () => {
              setGateAuthBusy(true);
              try {
                await handleGoogleSignIn();
              } finally {
                setGateAuthBusy(false);
              }
            }}
            onSignOut={async () => {
              setGateAuthBusy(true);
              try {
                await handleGoogleSignOut();
              } finally {
                setGateAuthBusy(false);
              }
            }}
            onSubmitRequest={async (form) => {
              await submitAccessRequest(form);
              notify('Permintaan akses berhasil dikirim ke pemilik KalaNikah.');
            }}
            onBackToLanding={() => {
              setPublicInviteSlug('');
              setRoute('landing');
            }}
            onOpenGuestDemo={() => {
              handleOpenGuestDemoFromLanding(project.draftJson.themeId);
            }}
          />
        );
      }
    }

    if (route === 'onboarding') {
      return (
        <OnboardingWizard
          initialTheme={onboardingTheme}
          initialTier={onboardingTier}
          existingSession={session}
          isCloudSignedIn={isCloudSignedIn}
          cloudAuthReady={cloudAuthReady}
          requireApproval={accessConfig.requireApproval}
          onGoogleSignIn={handleGoogleSignIn}
          onBackToLanding={() => {
            setPublicInviteSlug('');
            setRoute('landing');
          }}
          onComplete={handleCompleteOnboarding}
          onNotify={(msg) => notify(msg)}
        />
      );
    }

    if (route === 'editor') {
      return (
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
          isAdmin={accessDecision.isAdmin}
          adminContactWa={accessConfig.adminContactWa}
          pendingAccessCount={pendingAccessCount}
          onOpenAdminAccess={() => setAdminModalOpen(true)}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          onSyncCloudNow={(publish) => handleSyncCloudNow(publish)}
          onSelectProject={handleSelectProject}
          onCreateProject={handleCreateProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onSyncProjectsFromCloud={handleSyncProjectsFromCloud}
          onChangeDomainMode={handleDomainModeChange}
          onChangeSlug={handleChangeCustomSlug}
          onUpdateDraft={handleUpdateDraft}
          onPublishProject={handlePublishProject}
          onUpgradeTier={handleUpgradeTier}
          onUpdateGuests={handleUpdateGuests}
          onToggleWishHidden={handleToggleWishHidden}
          onAddWish={handleAddWish}
          onSubmitGiftConfirmation={handleAddGiftConfirmation}
          onOpenGuestPreview={() => {
            setPublicInviteSlug('');
            setRoute('preview');
          }}
          onBackToLanding={() => {
            setPublicInviteSlug('');
            setRoute('landing');
          }}
          onNotify={notify}
        />
      );
    }

    if (route === 'preview') {
      return (
        <GuestPreviewPage
          project={activePreviewProject}
          guests={isViewingCloudPublicInvite ? [] : guests}
          wishes={activePreviewWishes}
          initialGuestName={guestParam || 'Bapak Irwan & Keluarga'}
          domainMode="paid"
          isCloudPublicMode={isViewingCloudPublicInvite}
          adminContactWa={accessConfig.adminContactWa}
          onChangeDomainMode={handleDomainModeChange}
          onAddWish={handleAddWish}
          onSubmitGiftConfirmation={handleAddGiftConfirmation}
          backLabel={accessDecision.allowed ? 'Studio' : 'Beranda'}
          onBackToStudio={() => {
            setPublicInviteSlug('');
            setRoute(accessDecision.allowed ? 'editor' : 'landing');
          }}
          onOpenVoucherModal={(themeId) => handleStartOnboarding(themeId)}
        />
      );
    }

    return (
      <LandingPage
        hasSavedDraft={Boolean(session) || projectsList.length > 0}
        session={session}
        isCloudSignedIn={isCloudSignedIn}
        cloudAuthReady={cloudAuthReady}
        isAdmin={accessDecision.isAdmin}
        adminContactWa={accessConfig.adminContactWa}
        pendingAccessCount={pendingAccessCount}
        onOpenAdminAccess={() => setAdminModalOpen(true)}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onStartOnboarding={handleStartOnboarding}
        onOpenStudio={() => {
          setPublicInviteSlug('');
          setRoute('editor');
        }}
        onOpenGuestDemo={handleOpenGuestDemoFromLanding}
      />
    );
  };

  return (
    <>
      <Suspense fallback={<RouteLoader />}>{renderMainRoute()}</Suspense>

      {/* Global PWA Offline Status Banner */}
      <OfflineIndicator />

      {/* Owner-Only Website Access Control Modal */}
      {accessDecision.isAdmin && adminModalOpen && (
        <Suspense fallback={null}>
          <AdminAccessModal
            isOpen={adminModalOpen}
            adminEmail={firebaseUser?.email || ''}
            config={accessConfig}
            onClose={() => setAdminModalOpen(false)}
            onNotify={(msg) => notify(msg)}
            onInvitationTierUpdated={(updatedSlug, nextTier) => {
              setProjectsList((prevList) => {
                const nextList = prevList.map((p) =>
                  p.slug === updatedSlug ? { ...p, tier: nextTier } : p
                );
                saveProjectList(nextList);
                return nextList;
              });
              setProject((prev) => {
                if (prev.slug !== updatedSlug) return prev;
                const updated: InvitationProject = { ...prev, tier: nextTier };
                saveProject(updated);
                return updated;
              });
            }}
          />
        </Suspense>
      )}

      {/* Viral Lead-Capture Voucher Modal */}
      {voucherModalTheme && (
        <Suspense fallback={null}>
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
        </Suspense>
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
