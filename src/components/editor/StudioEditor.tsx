import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Cpu,
  CreditCard,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Gift,
  Globe,
  Image as ImageIcon,
  Languages,
  Layers,
  Link2,
  LogIn,
  LogOut,
  MessageCircle,
  MonitorPlay,
  Music,
  Palette,
  Play,
  Plus,
  QrCode,
  Redo2,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AnimationTempo,
  BlockType,
  CustomColorPalette,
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
} from '../../types/invitation';
import {
  FONT_PAIRINGS,
  MUSIC_TRACKS,
  THEME_LIST,
  THEME_MANIFESTS,
} from '../../data/themes';
import {
  buildGuestInviteUrl,
  buildGuestsCsv,
  buildWhatsAppMessage,
  buildWhatsAppShareUrl,
  createHistory,
  formatIndonesianDate,
  parseBulkGuestLines,
  pushHistory,
  redoHistory,
  undoHistory,
} from '../../utils/validators';
import { weddingAudio } from '../../utils/audioEngine';
import { findGuestForCheckIn, generateGuestQrToken } from '../../utils/qrCheckIn';
import { buildPublicShareUrl } from '../../utils/cloudSync';
import { normalizeCustomSlug, resolveAutosaveSlug } from '../../utils/syncPolicy';
import { buildCommitteeReportHtml, computeWeddingAnalytics } from '../../utils/analytics';
import { InvitationRenderer } from '../renderer/InvitationRenderer';
import { BlockEditorForm } from '../blocks/BlockEditorForm';
import type { AiTarget } from './AiConciergeModal';
import { PWAInstallButton } from '../PWAInstallButton';

const AiConciergeModal = lazy(() =>
  import('./AiConciergeModal').then((m) => ({ default: m.AiConciergeModal }))
);
const AiThemeMatcherModal = lazy(() =>
  import('./AiThemeMatcherModal').then((m) => ({ default: m.AiThemeMatcherModal }))
);
const BillingQrisModal = lazy(() =>
  import('./BillingQrisModal').then((m) => ({ default: m.BillingQrisModal }))
);
const ReceptionScannerModal = lazy(() =>
  import('./ReceptionScannerModal').then((m) => ({ default: m.ReceptionScannerModal }))
);
const VipWelcomeScreen = lazy(() =>
  import('./VipWelcomeScreen').then((m) => ({ default: m.VipWelcomeScreen }))
);
const SaveTheDateModal = lazy(() =>
  import('./SaveTheDateModal').then((m) => ({ default: m.SaveTheDateModal }))
);
const WaBroadcastQueueModal = lazy(() =>
  import('./WaBroadcastQueueModal').then((m) => ({ default: m.WaBroadcastQueueModal }))
);
const ProjectsDashboardModal = lazy(() =>
  import('./ProjectsDashboardModal').then((m) => ({ default: m.ProjectsDashboardModal }))
);

type EditorTab = 'konten' | 'tema' | 'tamu' | 'terbitkan';

interface StudioEditorProps {
  project: InvitationProject;
  projects: InvitationProject[];
  guests: GuestItem[];
  wishes: RsvpWish[];
  giftConfirmations: GiftConfirmation[];
  session: UserSession | null;
  domainMode: DomainMode;
  voucherLead: VoucherLead | null;
  cloudAuthReady: boolean;
  isCloudSignedIn: boolean;
  cloudSyncing: boolean;
  isAdmin?: boolean;
  pendingAccessCount?: number;
  onOpenAdminAccess?: () => void;
  onGoogleSignIn: () => Promise<UserSession | null | void>;
  onGoogleSignOut: () => Promise<void>;
  onSyncCloudNow: (publish: boolean) => Promise<void>;
  onSelectProject: (project: InvitationProject) => void;
  onCreateProject: (project: InvitationProject) => void;
  onDuplicateProject: (project: InvitationProject) => void;
  onDeleteProject: (projectId: string) => void;
  onSyncProjectsFromCloud: () => Promise<number>;
  onChangeDomainMode: (mode: DomainMode) => void;
  onChangeSlug?: (nextSlug: string) => void;
  onUpdateDraft: (nextDraft: InvitationData, nextSlug?: string) => void;
  onPublishProject: () => void;
  onUpgradeTier: (nextTier: TierId, paidAmount: number) => void;
  onUpdateGuests: (next: GuestItem[]) => void;
  onToggleWishHidden: (wishId: string) => void;
  onAddWish: (wish: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'> & { hidden?: boolean }) => void;
  onSubmitGiftConfirmation: (confirmation: Omit<GiftConfirmation, 'id' | 'createdAt'>) => void;
  onOpenGuestPreview: () => void;
  onBackToLanding: () => void;
  onNotify: (message: string, variant?: 'success' | 'warning') => void;
}

export const StudioEditor: React.FC<StudioEditorProps> = ({
  project,
  projects,
  guests,
  wishes,
  giftConfirmations,
  session,
  domainMode,
  voucherLead,
  cloudAuthReady,
  isCloudSignedIn,
  cloudSyncing,
  isAdmin = false,
  pendingAccessCount = 0,
  onOpenAdminAccess,
  onGoogleSignIn,
  onGoogleSignOut,
  onSyncCloudNow,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onSyncProjectsFromCloud,
  onChangeDomainMode,
  onChangeSlug,
  onUpdateDraft,
  onPublishProject,
  onUpgradeTier,
  onUpdateGuests,
  onToggleWishHidden,
  onAddWish,
  onSubmitGiftConfirmation,
  onOpenGuestPreview,
  onBackToLanding,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('konten');
  const [history, setHistory] = useState(() => createHistory(project.draftJson));
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [slugInput, setSlugInput] = useState(project.slug);

  // Contextual editing state
  const [activeBlockId, setActiveBlockId] = useState<BlockType | null>(null);
  const [mobileSheetMode, setMobileSheetMode] = useState<'none' | 'block' | 'sections'>('none');
  const liveCanvasScrollRef = useRef<HTMLDivElement>(null);
  const [replayIntroNonce, setReplayIntroNonce] = useState(0);

  // Studio Pro Modals
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTarget, setAiTarget] = useState<AiTarget>('greeting_quote');
  const [matcherOpen, setMatcherOpen] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [vipScreenOpen, setVipScreenOpen] = useState(false);
  const [vipHighlightedGuest, setVipHighlightedGuest] = useState<GuestItem | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);
  const [waQueueOpen, setWaQueueOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);

  // Audio preview & custom MP3 state inside Theme & Style drawer
  const [previewingAudio, setPreviewingAudio] = useState(false);
  const [audioUploadError, setAudioUploadError] = useState<string | null>(null);

  // Guest add, bulk import, search, QR check-in desk & filter state
  const [guestAddMode, setGuestAddMode] = useState<'single' | 'bulk'>('single');
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestGroup, setNewGuestGroup] = useState('Sahabat');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [newGuestTable, setNewGuestTable] = useState('');
  const [newGuestVip, setNewGuestVip] = useState(false);
  const [bulkGuestText, setBulkGuestText] = useState('');
  const [bulkGuestGroup, setBulkGuestGroup] = useState('Tamu Undangan');
  const [guestSearchQuery, setGuestSearchQuery] = useState('');
  const [guestStatusFilter, setGuestStatusFilter] = useState<'all' | 'unsent' | 'checked-in'>(
    'all'
  );
  const [copiedGuestId, setCopiedGuestId] = useState<string | null>(null);
  const [qrScanInput, setQrScanInput] = useState('');
  const [qrScanFeedback, setQrScanFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);

  // Publish toast state
  const [publishToast, setPublishToast] = useState<string | null>(null);
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<
    'semua' | 'adat' | 'modern' | 'islami-royal'
  >('semua');

  const AUTOSAVE_DEBOUNCE_MS = 1500;
  const autosaveTimerRef = useRef<number | null>(null);
  const copiedGuestTimerRef = useRef<number | null>(null);
  const publishToastTimerRef = useRef<number | null>(null);
  const currentDraft = history.present;
  const latestDraftRef = useRef<InvitationData>(currentDraft);
  const hasPendingSaveRef = useRef(false);
  const onUpdateDraftRef = useRef(onUpdateDraft);
  const isMountedRef = useRef(true);
  onUpdateDraftRef.current = onUpdateDraft;
  latestDraftRef.current = currentDraft;

  const activeThemeManifest =
    THEME_MANIFESTS[currentDraft.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];

  // Reset editor history whenever user switches active project in Multi-Project Dashboard
  const loadedProjectIdRef = useRef(project.id);
  useEffect(() => {
    if (loadedProjectIdRef.current !== project.id) {
      loadedProjectIdRef.current = project.id;
      hasPendingSaveRef.current = false;
      setHistory(createHistory(project.draftJson));
      setSaveState('saved');
    }
  }, [project.id, project.draftJson]);

  useEffect(() => {
    setSlugInput(project.slug);
  }, [project.slug, project.id]);

  const flushPendingAutosave = (markSaved = true) => {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    if (!hasPendingSaveRef.current) return;
    const draftToSave = latestDraftRef.current;
    const isSlugLocked = project.status === 'published' || Boolean(project.cloudSyncedAt);
    const nextSlug = resolveAutosaveSlug(
      project.slug,
      draftToSave.cover.groomNickname,
      draftToSave.cover.brideNickname,
      isSlugLocked
    );
    hasPendingSaveRef.current = false;
    onUpdateDraftRef.current(draftToSave, nextSlug);
    if (markSaved && isMountedRef.current) {
      setSaveState('saved');
    }
  };

  const scheduleAutosave = (nextDraft: InvitationData, delayMs: number) => {
    latestDraftRef.current = nextDraft;
    hasPendingSaveRef.current = true;
    setSaveState('saving');

    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = window.setTimeout(() => {
      autosaveTimerRef.current = null;
      flushPendingAutosave(true);
    }, delayMs);
  };

  // Sync external project replacement (e.g. fresh onboarding)
  useEffect(() => {
    if (project.draftJson !== history.present) {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      hasPendingSaveRef.current = false;
      latestDraftRef.current = project.draftJson;
      setHistory(createHistory(project.draftJson));
      setSaveState('saved');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // Sync audio preview state with global audio engine (e.g. visibilitychange auto-pause)
  useEffect(() => {
    setPreviewingAudio(weddingAudio.isPlaying());
    return weddingAudio.subscribe(setPreviewingAudio);
  }, []);

  // Cleanup audio, UI timers & flush pending autosave on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copiedGuestTimerRef.current !== null) {
        window.clearTimeout(copiedGuestTimerRef.current);
        copiedGuestTimerRef.current = null;
      }
      if (publishToastTimerRef.current !== null) {
        window.clearTimeout(publishToastTimerRef.current);
        publishToastTimerRef.current = null;
      }
      flushPendingAutosave(false);
      weddingAudio.stop();
    };
  }, []);

  const commitDraftChange = (nextDraft: InvitationData) => {
    setHistory((prev) => pushHistory(prev, nextDraft, 30));
    scheduleAutosave(nextDraft, AUTOSAVE_DEBOUNCE_MS);
  };

  const handleUndo = () => {
    if (history.past.length === 0) return;
    const nextHist = undoHistory(history);
    setHistory(nextHist);
    scheduleAutosave(nextHist.present, 300);
  };

  const handleRedo = () => {
    if (history.future.length === 0) return;
    const nextHist = redoHistory(history);
    setHistory(nextHist);
    scheduleAutosave(nextHist.present, 300);
  };

  const handleOpenGuestPreviewClick = () => {
    flushPendingAutosave(true);
    onOpenGuestPreview();
  };

  const handleBackToLandingClick = () => {
    flushPendingAutosave(true);
    onBackToLanding();
  };

  const handleSelectBlock = (blockId: BlockType) => {
    setActiveTab('konten');
    setActiveBlockId(blockId);
    setMobileSheetMode('block');
  };

  const handleMoveBlock = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= currentDraft.blocks.length) return;
    const nextBlocks = [...currentDraft.blocks];
    const [moved] = nextBlocks.splice(index, 1);
    nextBlocks.splice(targetIdx, 0, moved);
    commitDraftChange({ ...currentDraft, blocks: nextBlocks });
  };

  const handleToggleBlockVisibility = (blockId: BlockType) => {
    const nextBlocks = currentDraft.blocks.map((b) =>
      b.id === blockId ? { ...b, visible: !b.visible } : b
    );
    commitDraftChange({ ...currentDraft, blocks: nextBlocks });
  };

  const handleSwitchTheme = (themeId: ThemeId) => {
    const manifest = THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
    // Preserve all user data; update only theme tokens & defaults cleanly
    commitDraftChange({
      ...currentDraft,
      themeId: manifest.id,
      paletteId: manifest.defaultPaletteId,
      customPalette: null,
      fontPairId: manifest.defaultFontPairId,
      musicTrackId: manifest.defaultMusicTrackId,
      hideCouplePhotos: manifest.hidePhotosByDefault,
    });
  };

  const handleApplyAiThemeMatch = ({
    themeId,
    customPalette,
  }: {
    themeId: ThemeId;
    customPalette: CustomColorPalette;
    previewPhoto?: string;
  }) => {
    const manifest = THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi'];
    commitDraftChange({
      ...currentDraft,
      themeId: manifest.id,
      paletteId: manifest.defaultPaletteId,
      customPalette,
      fontPairId: manifest.defaultFontPairId,
      musicTrackId: manifest.defaultMusicTrackId,
      hideCouplePhotos: manifest.hidePhotosByDefault,
    });
    onNotify(
      `Tema ${manifest.name} & palet "${customPalette.name}" berhasil diterapkan!`
    );
  };

  const handleApplyAiText = (target: AiTarget, text: string) => {
    if (target === 'greeting_quote') {
      commitDraftChange({
        ...currentDraft,
        couple_profile: {
          ...currentDraft.couple_profile,
          openingQuote: text,
        },
      });
    } else if (target === 'love_story') {
      const updatedMilestones =
        currentDraft.love_story.milestones.length > 0
          ? currentDraft.love_story.milestones.map((m, idx) =>
              idx === 0 ? { ...m, story: text } : m
            )
          : [{ id: `ms-${Date.now()}`, year: '2026', title: 'Kisah Kami', story: text }];
      commitDraftChange({
        ...currentDraft,
        love_story: {
          ...currentDraft.love_story,
          milestones: updatedMilestones,
        },
      });
    } else if (target === 'whatsapp_copy') {
      commitDraftChange({
        ...currentDraft,
        whatsappTemplate: text,
      });
    }
  };

  const handleReplayIntro = () => {
    setReplayIntroNonce((n) => n + 1);
    liveCanvasScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    onNotify('Animasi pembuka diputar ulang pada kanvas pratinjau.');
  };

  const handleCustomAudioUpload = (file: File | null) => {
    if (!file) return;
    setAudioUploadError(null);
    if (!file.type.startsWith('audio/')) {
      setAudioUploadError('Pilih berkas audio MP3, M4A, atau WAV yang valid.');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setAudioUploadError('Ukuran lagu maksimal 2,5 MB agar undangan tetap cepat dibuka di HP.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) {
        setAudioUploadError('Gagal membaca berkas audio.');
        return;
      }
      weddingAudio.setCustomAudioUrl(dataUrl);
      commitDraftChange({
        ...currentDraft,
        musicEnabled: true,
        customAudioDataUrl: dataUrl,
        customAudioName: file.name,
      });
      onNotify(`Lagu "${file.name}" berhasil dipasang sebagai musik latar.`);
    };
    reader.onerror = () => {
      setAudioUploadError('Gagal memuat berkas audio. Coba pilih berkas lain.');
    };
    reader.readAsDataURL(file);
  };

  const handleClearCustomAudio = () => {
    weddingAudio.stop();
    weddingAudio.setCustomAudioUrl(null);
    setPreviewingAudio(false);
    setAudioUploadError(null);
    commitDraftChange({
      ...currentDraft,
      customAudioDataUrl: null,
      customAudioName: null,
    });
    onNotify('Lagu kustom dihapus. Kembali menggunakan musik instrumen bawaan.');
  };

  const handleQrDeskCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = qrScanInput.trim();
    if (!raw) return;
    const match = findGuestForCheckIn(guests, project.slug, raw);
    if (!match) {
      setQrScanFeedback({
        ok: false,
        message: `Kode atau nama "${raw}" belum ditemukan di daftar tamu.`,
      });
      return;
    }
    const nowIso = new Date().toISOString();
    const timeLabel = new Date(nowIso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    if (!match.checkedInAt) {
      onUpdateGuests(
        guests.map((g) => (g.id === match.id ? { ...g, checkedInAt: nowIso } : g))
      );
    }
    setQrScanFeedback({
      ok: true,
      message: `${match.name} (${match.group}) terverifikasi hadir · ${timeLabel} WIB.`,
    });
    setQrScanInput('');
    onNotify(`Check-in QR berhasil: ${match.name} hadir pukul ${timeLabel} WIB.`);
  };

  const handleCopyPublicShareUrl = async () => {
    const shareUrl = buildPublicShareUrl(project.slug);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback safely ignored in restricted contexts
    }
    setCopiedPublicUrl(true);
    onNotify('Tautan publik undangan cloud berhasil disalin.');
    window.setTimeout(() => {
      if (isMountedRef.current) setCopiedPublicUrl(false);
    }, 2200);
  };

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newGuestName.trim();
    if (!clean) return;
    const nextGuest: GuestItem = {
      id: `gst-${Date.now()}`,
      name: clean,
      group: newGuestGroup.trim() || 'Tamu Undangan',
      phone: newGuestPhone.trim(),
      sent: false,
      checkedInAt: null,
      qrToken: generateGuestQrToken(project.slug, clean),
      tableLabel: newGuestTable.trim() || undefined,
      isVip: newGuestVip,
    };
    onUpdateGuests([nextGuest, ...guests]);
    setNewGuestName('');
    setNewGuestPhone('');
    setNewGuestTable('');
    setNewGuestVip(false);
    onNotify(`Tamu "${clean}" ditambahkan ke daftar undangan.`);
  };

  const handleDownloadCommitteeReport = () => {
    const html = buildCommitteeReportHtml(project, guests, wishes, giftConfirmations);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-panitia-${project.slug}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Laporan Panitia & Katering (siap cetak PDF) berhasil diunduh.');
  };

  const handleBulkImportGuests = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseBulkGuestLines(bulkGuestText, bulkGuestGroup);
    if (parsed.length === 0) {
      onNotify('Tempel minimal satu nama tamu untuk diimpor.', 'warning');
      return;
    }

    const existingNames = new Set(guests.map((g) => g.name.trim().toLowerCase()));
    const freshEntries = parsed.filter((item) => !existingNames.has(item.name.toLowerCase()));
    const skippedDuplicates = parsed.length - freshEntries.length;

    if (freshEntries.length === 0) {
      onNotify(
        `Semua ${skippedDuplicates} nama yang ditempel sudah ada di daftar tamu.`,
        'warning'
      );
      return;
    }

    const baseTs = Date.now();
    const nextItems: GuestItem[] = freshEntries.map((entry, idx) => ({
      id: `gst-${baseTs}-${idx}`,
      name: entry.name,
      group: entry.group,
      phone: entry.phone,
      sent: false,
      checkedInAt: null,
      qrToken: generateGuestQrToken(project.slug, entry.name),
    }));

    onUpdateGuests([...nextItems, ...guests]);
    setBulkGuestText('');
    if (skippedDuplicates > 0) {
      onNotify(
        `${nextItems.length} tamu baru berhasil diimpor (${skippedDuplicates} duplikat dilewati).`
      );
    } else {
      onNotify(`${nextItems.length} tamu baru berhasil diimpor ke daftar undangan.`);
    }
  };

  const handleDownloadGuestsCsv = () => {
    const csvContent = buildGuestsCsv(guests, wishes);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeSlug = (project.slug || 'undangan').replace(/[^a-z0-9-_]/gi, '-');
    const link = document.createElement('a');
    link.href = url;
    link.download = `daftar-tamu-${safeSlug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`File daftar-tamu-${safeSlug}.csv berhasil diunduh.`);
  };

  const handleToggleGuestCheckIn = (guest: GuestItem) => {
    const isNowCheckedIn = !guest.checkedInAt;
    const nowIso = new Date().toISOString();
    onUpdateGuests(
      guests.map((g) =>
        g.id === guest.id ? { ...g, checkedInAt: isNowCheckedIn ? nowIso : null } : g
      )
    );
    if (isNowCheckedIn) {
      const timeLabel = new Date(nowIso).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      onNotify(`QR Check-in berhasil: ${guest.name} tercatat hadir pukul ${timeLabel} WIB.`);
    } else {
      onNotify(`Status check-in ${guest.name} dibatalkan.`);
    }
  };

  const handleCopyGuestLink = async (guest: GuestItem) => {
    const url = buildGuestInviteUrl(domainMode, project.slug, guest.name);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        // Safely ignore clipboard failure in restricted browsers
      }
    }
    setCopiedGuestId(guest.id);
    onNotify(`Tautan personal untuk ${guest.name} tersalin.`);
    if (copiedGuestTimerRef.current !== null) {
      window.clearTimeout(copiedGuestTimerRef.current);
    }
    copiedGuestTimerRef.current = window.setTimeout(() => {
      copiedGuestTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedGuestId((c) => (c === guest.id ? null : c));
      }
    }, 2000);
  };

  const handlePublishClick = () => {
    // Flush any pending draft immediately before publishing
    flushPendingAutosave(true);
    onPublishProject();
    setSaveState('saved');
    const msg = `Undangan berhasil diterbitkan sebagai Versi v${project.publishedVersion + 1}!`;
    setPublishToast(msg);
    onNotify(msg);
    if (publishToastTimerRef.current !== null) {
      window.clearTimeout(publishToastTimerRef.current);
    }
    publishToastTimerRef.current = window.setTimeout(() => {
      publishToastTimerRef.current = null;
      if (isMountedRef.current) {
        setPublishToast(null);
      }
    }, 4000);
  };

  const hasUnpublishedChanges = useMemo(() => {
    if (!project.publishedJson) return true;
    return JSON.stringify(currentDraft) !== JSON.stringify(project.publishedJson);
  }, [currentDraft, project.publishedJson]);

  const coupleTitle = `${currentDraft.cover.groomNickname} & ${currentDraft.cover.brideNickname}`;
  const activeBlockMeta = currentDraft.blocks.find((b) => b.id === activeBlockId);

  const openAi = (target: AiTarget) => {
    setAiTarget(target);
    setAiOpen(true);
  };

  // Reusable Section Manager list
  const renderSectionManager = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">Urutan &amp; Bagian Undangan</h2>
          <p className="text-xs text-neutral-500">
            Ketuk nama bagian untuk menyunting atau gunakan tombol Naik/Turun.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAi('greeting_quote')}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-800/20 bg-emerald-50 px-3 text-xs font-medium text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Bantu Tulis AI</span>
        </button>
      </div>

      <ul className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {currentDraft.blocks.map((block, index) => (
          <li
            key={block.id}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5"
          >
            <button
              type="button"
              onClick={() => {
                setActiveBlockId(block.id);
                setMobileSheetMode('block');
              }}
              className="min-w-0 flex-1 py-1 text-left"
            >
              <span
                className={`block truncate text-xs font-semibold ${
                  block.visible ? 'text-neutral-900' : 'text-neutral-400 line-through'
                }`}
              >
                {block.label}
              </span>
              <span className="block truncate text-[11px] text-neutral-500">
                {block.description}
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={index === 0}
                aria-label={`Naikkan bagian ${block.label}`}
                onClick={() => handleMoveBlock(index, -1)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-35"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={index === currentDraft.blocks.length - 1}
                aria-label={`Turunkan bagian ${block.label}`}
                onClick={() => handleMoveBlock(index, 1)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-35"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`${block.visible ? 'Sembunyikan' : 'Tampilkan'} bagian ${block.label}`}
                aria-pressed={block.visible}
                onClick={() => handleToggleBlockVisibility(block.id)}
                className={`flex h-11 min-w-[52px] items-center justify-center rounded-xl border px-2 text-[11px] font-semibold transition-colors ${
                  block.visible
                    ? 'border-emerald-800/25 bg-emerald-50 text-emerald-900'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-500'
                }`}
              >
                {block.visible ? 'ON' : 'OFF'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  // Reusable Theme & Style Panel
  const renderThemePanel = () => (
    <div className="space-y-6">
      {/* Prominent AI Theme & Palette Matcher CTA */}
      <div className="rounded-2xl border border-emerald-800/25 bg-emerald-50/55 p-4 space-y-3">
        <div>
          <p className="text-[11px] font-semibold text-emerald-900">
            Fitur Unggulan · Pencocok Warna AI
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-neutral-700">
            Unggah foto pre-wedding untuk rekomendasi 2 tema terbaik dan palet warna otomatis
            standar baca WCAG AA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMatcherOpen(true)}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>✨ Cocokkan Tema dari Foto Pre-wedding</span>
        </button>
      </div>

      {/* Active Custom Photo Palette Strip */}
      {currentDraft.customPalette && (
        <div className="rounded-2xl border border-emerald-800/30 bg-white p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block truncate text-xs font-semibold text-emerald-950">
                Palet Kustom Aktif: {currentDraft.customPalette.name}
              </span>
              <span className="block text-[11px] text-neutral-500">
                Dihasilkan otomatis dari 5 warna dominan foto Anda
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {[
                currentDraft.customPalette.canvas,
                currentDraft.customPalette.surface,
                currentDraft.customPalette.accent,
                currentDraft.customPalette.ink,
              ].map((hex, i) => (
                <span
                  key={`${hex}-${i}`}
                  className="h-4 w-4 rounded-full border border-neutral-300"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              commitDraftChange({ ...currentDraft, customPalette: null });
              onNotify('Palet warna dikembalikan ke bawaan tema.');
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset ke Palet Bawaan Tema</span>
          </button>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-neutral-950">
          13 Tema Undangan (Ganti 1-Klik)
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500">
          Semua data acara, foto, dan rekening tetap aman saat Anda berganti tema.
        </p>

        <div
          role="tablist"
          aria-label="Filter kategori tema studio"
          className="mt-3 grid grid-cols-2 gap-1.5"
        >
          {(
            [
              { id: 'semua', label: 'Semua' },
              { id: 'adat', label: 'Adat Nusantara' },
              { id: 'modern', label: 'Modern' },
              { id: 'islami-royal', label: 'Islami & Royal' },
            ] as const
          ).map((tab) => {
            const active = themeCategoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setThemeCategoryFilter(tab.id)}
                className={`min-h-[44px] rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#0C261F] bg-[#0C261F] text-[#F4F0E6]'
                    : 'border-[#E2DACA] bg-[#F4F0E6]/70 text-[#3F453E] hover:border-[#C5B79B] hover:bg-[#F4F0E6] hover:text-[#0C261F]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5">
          {THEME_LIST.filter((theme) => {
            if (themeCategoryFilter === 'semua') return true;
            if (themeCategoryFilter === 'islami-royal') {
              return theme.category === 'islami' || theme.category === 'royal';
            }
            return theme.category === themeCategoryFilter;
          }).map((theme) => {
            const active = currentDraft.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSwitchTheme(theme.id)}
                className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-emerald-800 bg-emerald-50/50'
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-neutral-950">
                      {theme.name}
                    </span>
                    {theme.badge && (
                      <span className="shrink-0 rounded-md border border-[#DFC187]/60 bg-[#0C1C17] px-1.5 py-0.5 text-[10px] font-semibold text-[#DFC187]">
                        {theme.badge}
                      </span>
                    )}
                  </div>
                  <span className="block truncate text-[11px] text-neutral-500">
                    {theme.tagline}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {theme.palettes[0].swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-4 w-4 rounded-full border border-neutral-300"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Curated Palettes per theme */}
      <div>
        <h3 className="text-xs font-semibold text-neutral-900">
          Palet Warna — {activeThemeManifest.name}
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          {activeThemeManifest.palettes.map((pal) => {
            const active = !currentDraft.customPalette && currentDraft.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  commitDraftChange({
                    ...currentDraft,
                    paletteId: pal.id,
                    customPalette: null,
                  })
                }
                className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                  active
                    ? 'border-emerald-800 bg-emerald-50/50 text-emerald-950'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
                }`}
              >
                <span className="truncate">{pal.name}</span>
                <span className="flex shrink-0 items-center gap-1">
                  {pal.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Pairing */}
      <div>
        <h3 className="text-xs font-semibold text-neutral-900">Pasangan Tipografi</h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          {FONT_PAIRINGS.map((fp) => {
            const active = currentDraft.fontPairId === fp.id;
            return (
              <button
                key={fp.id}
                type="button"
                aria-pressed={active}
                onClick={() => commitDraftChange({ ...currentDraft, fontPairId: fp.id })}
                className={`min-h-[54px] rounded-xl border p-3 text-left ${
                  active
                    ? 'border-emerald-800 bg-emerald-50/50'
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <span className="block truncate text-xs font-semibold text-neutral-900">
                  {fp.name}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-neutral-500">
                  {fp.sample}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Auto-Fallback (Mode Hemat HP) for 3D Royal & Floating Particles */}
      <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-neutral-900">
              Auto-Fallback (Mode Hemat HP)
            </span>
            <span className="block text-[11px] leading-snug text-neutral-500">
              Ubah kartu 3D Royal Ballroom ke 2.5D ringan &amp; matikan partikel untuk ponsel hemat
              baterai.
            </span>
          </div>
        </div>
        <input
          type="checkbox"
          checked={Boolean(currentDraft.ecoMode3d)}
          onChange={(e) => {
            commitDraftChange({ ...currentDraft, ecoMode3d: e.target.checked });
            onNotify(
              e.target.checked
                ? 'Mode Hemat HP diaktifkan (2.5D ringan).'
                : 'Efek penuh 3D Royal & partikel diaktifkan.'
            );
          }}
          className="h-5 w-5 shrink-0 accent-emerald-800"
        />
      </label>

      {/* Privacy toggle (photo hiding) */}
      <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-neutral-900">
            Mode Tanpa Foto Mempelai (Syar&apos;i)
          </span>
          <span className="block text-[11px] text-neutral-500">
            Mengganti foto mempelai dengan monogram kaligrafi elegan.
          </span>
        </div>
        <input
          type="checkbox"
          checked={currentDraft.hideCouplePhotos}
          onChange={(e) =>
            commitDraftChange({ ...currentDraft, hideCouplePhotos: e.target.checked })
          }
          className="h-5 w-5 shrink-0 accent-emerald-800"
        />
      </label>

      {/* Animation Rhythm & Replay Intro Controls */}
      <div
        data-testid="animation-rhythm-panel"
        className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <span className="text-xs font-semibold text-neutral-900">
              Ritme Animasi &amp; Panggung Intro
            </span>
          </div>
          <button
            type="button"
            data-testid="replay-intro-btn"
            onClick={handleReplayIntro}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-800/25 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Putar Ulang Intro</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Pilih ritme animasi scroll"
          className="grid grid-cols-3 gap-1.5 rounded-xl bg-neutral-100 p-1"
        >
          {(
            [
              { id: 'cinematic' as AnimationTempo, label: 'Sinematik', desc: 'Megah' },
              { id: 'elegant' as AnimationTempo, label: 'Elegan', desc: 'Seimbang' },
              { id: 'snappy' as AnimationTempo, label: 'Ringkas', desc: 'Cepat' },
            ]
          ).map((opt) => {
            const active = (currentDraft.animationTempo ?? 'cinematic') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  commitDraftChange({ ...currentDraft, animationTempo: opt.id })
                }
                className={`min-h-[44px] rounded-lg px-2 py-1.5 text-center transition-colors ${
                  active
                    ? 'bg-white text-emerald-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span className="block text-xs font-semibold">{opt.label}</span>
                <span className="block text-[10px] opacity-70">{opt.desc}</span>
              </button>
            );
          })}
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-2 pt-1 text-xs text-neutral-700">
          <span>Urutan muncul bertahap per elemen (Stagger)</span>
          <input
            type="checkbox"
            checked={currentDraft.staggerEnabled ?? true}
            onChange={(e) =>
              commitDraftChange({ ...currentDraft, staggerEnabled: e.target.checked })
            }
            className="h-5 w-5 accent-emerald-800"
          />
        </label>
      </div>

      {/* Background Music */}
      <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <span className="text-xs font-semibold text-neutral-900">Musik Latar Undangan</span>
          </div>
          <input
            type="checkbox"
            aria-label="Aktifkan musik latar undangan"
            checked={currentDraft.musicEnabled}
            onChange={(e) => {
              if (!e.target.checked) {
                weddingAudio.stop();
                setPreviewingAudio(false);
              }
              commitDraftChange({ ...currentDraft, musicEnabled: e.target.checked });
            }}
            className="h-5 w-5 accent-emerald-800"
          />
        </div>

        {/* Custom MP3 Audio Uploader */}
        <div className="rounded-xl border border-dashed border-neutral-300 bg-[#FAFAFA] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-neutral-900">
                Lagu Kustom (MP3 / M4A)
              </p>
              <p className="truncate text-[11px] text-neutral-500">
                {currentDraft.customAudioName
                  ? `Aktif: ${currentDraft.customAudioName}`
                  : 'Opsional · unggah lagu favorit Anda (maks. 2,5 MB)'}
              </p>
            </div>
            {currentDraft.customAudioDataUrl && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label="Putar pratinjau lagu kustom"
                  onClick={() => {
                    if (previewingAudio) {
                      weddingAudio.stop();
                      setPreviewingAudio(false);
                    } else {
                      weddingAudio.setCustomAudioUrl(currentDraft.customAudioDataUrl ?? null);
                      const ok = weddingAudio.start(currentDraft.musicTrackId);
                      setPreviewingAudio(ok);
                    }
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-emerald-900 hover:bg-emerald-50"
                >
                  {previewingAudio ? (
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Hapus lagu kustom"
                  onClick={handleClearCustomAudio}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          <label className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 hover:border-emerald-700 hover:bg-emerald-50/40">
            <Upload className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
            <span>{currentDraft.customAudioName ? 'Ganti Berkas MP3' : 'Unggah Lagu MP3'}</span>
            <input
              type="file"
              accept="audio/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                e.target.value = '';
                handleCustomAudioUpload(file);
              }}
            />
          </label>
          {audioUploadError && (
            <p role="alert" className="text-[11px] text-red-600">
              {audioUploadError}
            </p>
          )}
        </div>

        <div className="space-y-2">
          {MUSIC_TRACKS.map((track) => {
            const active =
              !currentDraft.customAudioDataUrl && currentDraft.musicTrackId === track.id;
            return (
              <div
                key={track.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                  active ? 'border-emerald-800 bg-emerald-50/40' : 'border-neutral-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    weddingAudio.setCustomAudioUrl(null);
                    commitDraftChange({
                      ...currentDraft,
                      musicTrackId: track.id,
                      customAudioDataUrl: null,
                      customAudioName: null,
                    });
                  }}
                  className="min-h-[44px] min-w-0 flex-1 text-left"
                >
                  <span className="block truncate text-xs font-medium text-neutral-900">
                    {track.name}
                  </span>
                  <span className="block truncate text-[11px] text-neutral-500">{track.mood}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Putar pratinjau ${track.name}`}
                  onClick={() => {
                    weddingAudio.setCustomAudioUrl(null);
                    if (previewingAudio && active) {
                      weddingAudio.stop();
                      setPreviewingAudio(false);
                    } else {
                      const ok = weddingAudio.start(track.id);
                      setPreviewingAudio(ok);
                    }
                    commitDraftChange({
                      ...currentDraft,
                      musicTrackId: track.id,
                      customAudioDataUrl: null,
                      customAudioName: null,
                    });
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-emerald-900 hover:bg-emerald-50"
                >
                  {previewingAudio && active ? (
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Default Bilingual Language Selector */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-emerald-800" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-neutral-900">
            Bahasa Bawaan Undangan (ID / EN)
          </h3>
        </div>
        <p className="text-[11px] leading-relaxed text-neutral-500">
          Tamu juga dapat mengganti bahasa secara langsung saat membuka tautan undangan.
        </p>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-neutral-100 p-1">
          {(
            [
              { id: 'id', label: 'Bahasa Indonesia (ID)' },
              { id: 'en', label: 'English (EN)' },
            ] as const
          ).map((langOpt) => {
            const active = (currentDraft.language ?? 'id') === langOpt.id;
            return (
              <button
                key={langOpt.id}
                type="button"
                onClick={() =>
                  commitDraftChange({
                    ...currentDraft,
                    language: langOpt.id,
                  })
                }
                className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-emerald-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {langOpt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Reusable Guest, WhatsApp & QR Check-in Panel
  const renderGuestsPanel = () => {
    const checkedInCount = guests.filter((g) => Boolean(g.checkedInAt)).length;
    const sentCount = guests.filter((g) => g.sent).length;

    const existingNameSet = new Set(guests.map((g) => g.name.trim().toLowerCase()));
    const parsedBulkPreview = parseBulkGuestLines(bulkGuestText, bulkGuestGroup);
    const bulkNewCount = parsedBulkPreview.filter(
      (item) => !existingNameSet.has(item.name.toLowerCase())
    ).length;
    const bulkDuplicateCount = parsedBulkPreview.length - bulkNewCount;

    const normalizedQuery = guestSearchQuery.trim().toLowerCase();
    const filteredGuests = guests.filter((guest) => {
      if (guestStatusFilter === 'unsent' && guest.sent) return false;
      if (guestStatusFilter === 'checked-in' && !guest.checkedInAt) return false;
      if (!normalizedQuery) return true;
      return (
        guest.name.toLowerCase().includes(normalizedQuery) ||
        guest.group.toLowerCase().includes(normalizedQuery)
      );
    });

    const isGuestListFiltered =
      normalizedQuery.length > 0 || guestStatusFilter !== 'all';

    const analytics = computeWeddingAnalytics(guests, wishes, giftConfirmations);
    const unsentCount = guests.filter((g) => !g.sent).length;

    return (
      <div className="space-y-5">
        {/* Catering, Seating & RSVP Analytics Dashboard */}
        <div
          data-testid="catering-analytics-panel"
          className="rounded-2xl border border-[#DFD7C8] bg-white p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-800" aria-hidden="true" />
              <h2 className="text-xs font-semibold text-neutral-950">
                Analitik Katering, Sesi &amp; Meja VIP
              </h2>
            </div>
            <button
              type="button"
              data-testid="download-committee-report-btn"
              onClick={handleDownloadCommitteeReport}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-900/20 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Laporan Panitia</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/55 p-3">
              <p className="text-[10px] font-semibold tracking-wider text-emerald-900 uppercase">
                Rekomendasi Katering (+10%)
              </p>
              <p
                data-testid="analytics-catering-portions"
                className="mt-1 text-lg font-bold text-emerald-950 tabular-nums"
              >
                {analytics.recommendedCateringPortions} porsi
              </p>
              <p className="text-[10px] text-emerald-900/75 tabular-nums">
                Dari {analytics.confirmedTotalPax} pax terkonfirmasi hadir
              </p>
            </div>
            <div className="rounded-xl border border-amber-700/20 bg-amber-50/55 p-3">
              <p className="text-[10px] font-semibold tracking-wider text-amber-900 uppercase">
                Breakdown Sesi Hadir
              </p>
              <p className="mt-1 text-sm font-bold text-amber-950 tabular-nums">
                Akad {analytics.akadPax} · Resepsi {analytics.resepsiPax}
              </p>
              <p className="text-[10px] text-amber-900/80 tabular-nums">
                {analytics.vipGuestCount} VIP · {analytics.assignedTableCount} tamu bermeja
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-neutral-100 bg-[#FAFAFA] p-2.5 text-center">
            <div>
              <p className="text-[10px] text-neutral-500">Total Tamu</p>
              <p className="text-sm font-bold text-neutral-950 tabular-nums">{guests.length}</p>
            </div>
            <div className="border-x border-neutral-200/70">
              <p className="text-[10px] text-neutral-500">Siaran WA</p>
              <p className="text-sm font-bold text-neutral-950 tabular-nums">
                {sentCount} ({analytics.waSentRatePercent}%)
              </p>
            </div>
            <div>
              <p className="text-[10px] text-emerald-800">QR Check-in</p>
              <p
                data-testid="qr-checkin-counter"
                className="text-sm font-bold text-emerald-900 tabular-nums"
              >
                {checkedInCount}/{guests.length}
              </p>
            </div>
          </div>
        </div>

        {/* Hari-H Command Center: Camera Scanner, VIP TV Screen, 1-Click WA Broadcast Queue */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            data-testid="open-camera-scanner-btn"
            onClick={() => setScannerOpen(true)}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#0C3227] px-3 py-2.5 text-xs font-semibold text-[#FAF6EE] shadow-xs transition hover:bg-[#144738]"
          >
            <Camera className="h-4 w-4 text-[#E5C882]" aria-hidden="true" />
            <span>Kamera QR</span>
          </button>
          <button
            type="button"
            data-testid="open-vip-screen-btn"
            onClick={() => {
              setVipHighlightedGuest(null);
              setVipScreenOpen(true);
            }}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#C8A252]/50 bg-[#FDF9F0] px-3 py-2.5 text-xs font-semibold text-[#5E4514] transition hover:bg-[#F7EED8]"
          >
            <MonitorPlay className="h-4 w-4 text-[#B18936]" aria-hidden="true" />
            <span>Layar VIP TV</span>
          </button>
          <button
            type="button"
            data-testid="open-wa-queue-btn"
            onClick={() => setWaQueueOpen(true)}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-emerald-800/30 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-100"
          >
            <MessageCircle className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Antrean WA ({unsentCount})</span>
          </button>
        </div>

        {/* Reception QR Check-In Desk */}
        <form
          onSubmit={handleQrDeskCheckIn}
          data-testid="qr-checkin-desk"
          className="rounded-2xl border border-emerald-800/20 bg-emerald-50/40 p-4 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-neutral-950">
              Meja Check-in QR Hari-H (Ketik / USB Scanner)
            </h2>
          </div>
          <p className="text-[11px] leading-relaxed text-neutral-600">
            Tempel hasil scan QR tamu (<span className="font-mono">KN-...</span> / URI) atau ketik nama tamu untuk mencatat kehadiran secara instan.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              data-testid="qr-desk-input"
              aria-label="Kode QR atau nama tamu untuk check-in"
              value={qrScanInput}
              onChange={(e) => setQrScanInput(e.target.value)}
              placeholder="KN-... atau nama tamu"
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-emerald-800 focus:outline-none"
            />
            <button
              type="submit"
              data-testid="qr-desk-submit"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-emerald-900 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              Check-in
            </button>
          </div>
          {qrScanFeedback && (
            <p
              role="status"
              data-testid="qr-desk-feedback"
              className={`rounded-lg px-2.5 py-2 text-[11px] font-medium ${
                qrScanFeedback.ok
                  ? 'bg-emerald-100/80 text-emerald-950'
                  : 'bg-amber-100/80 text-amber-950'
              }`}
            >
              {qrScanFeedback.message}
            </p>
          )}
        </form>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-neutral-950">Templat Pesan WhatsApp</h2>
            <button
              type="button"
              onClick={() => openAi('whatsapp_copy')}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-800/20 bg-emerald-50 px-3 text-xs font-medium text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bantu Tulis AI</span>
            </button>
          </div>
          <textarea
            aria-label="Templat pesan siaran WhatsApp"
            rows={4}
            value={currentDraft.whatsappTemplate}
            onChange={(e) =>
              commitDraftChange({ ...currentDraft, whatsappTemplate: e.target.value })
            }
            className="w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3 text-xs leading-relaxed text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
          />
          <p className="text-[11px] text-neutral-500">
            Gunakan <span className="font-mono">[Nama Tamu]</span> dan{' '}
            <span className="font-mono">[Link Undangan]</span> untuk pengisian otomatis.
          </p>
        </div>

        {/* Add Guest Card (Single + Bulk Import Mode Switcher) */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3">
          <div
            role="tablist"
            aria-label="Mode tambah tamu undangan"
            className="grid grid-cols-2 gap-1.5 rounded-xl bg-neutral-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={guestAddMode === 'single'}
              onClick={() => setGuestAddMode('single')}
              className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
                guestAddMode === 'single'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Tambah 1 Tamu
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={guestAddMode === 'bulk'}
              onClick={() => setGuestAddMode('bulk')}
              className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold transition-colors ${
                guestAddMode === 'bulk'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Impor Massal
            </button>
          </div>

          {guestAddMode === 'single' ? (
            <form onSubmit={handleAddGuest} className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  aria-label="Nama tamu baru"
                  type="text"
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Contoh: Bapak Hendra & Ibu"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
                <input
                  aria-label="Nomor WhatsApp tamu"
                  type="tel"
                  value={newGuestPhone}
                  onChange={(e) => setNewGuestPhone(e.target.value)}
                  placeholder="0812xxxxxxxx (opsional)"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs tabular-nums focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  aria-label="Nomor meja resepsi tamu"
                  type="text"
                  value={newGuestTable}
                  onChange={(e) => setNewGuestTable(e.target.value)}
                  placeholder="Nomor Meja (mis. Meja VIP 01)"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs font-medium text-neutral-800">
                  <input
                    type="checkbox"
                    checked={newGuestVip}
                    onChange={(e) => setNewGuestVip(e.target.checked)}
                    className="h-4 w-4 accent-[#0C3227]"
                  />
                  <Crown className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  <span>Tandai sebagai Tamu VIP</span>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Kategori grup tamu"
                  type="text"
                  value={newGuestGroup}
                  onChange={(e) => setNewGuestGroup(e.target.value)}
                  placeholder="Grup (Keluarga / Kantor)"
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambah</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleBulkImportGuests} className="space-y-2.5">
              <p className="text-[11px] leading-relaxed text-neutral-500">
                Tempel banyak nama sekaligus (1 tamu per baris). Bisa pakai format nama saja atau{' '}
                <span className="font-medium text-neutral-700">Nama, Nomor WA, Grup</span>.
              </p>
              <textarea
                aria-label="Daftar nama tamu massal"
                rows={5}
                value={bulkGuestText}
                onChange={(e) => setBulkGuestText(e.target.value)}
                placeholder={'Bapak Hendra & Ibu\nIbu Sari, 081234567890, Keluarga'}
                className="w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3 text-xs leading-relaxed text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
              <input
                aria-label="Grup bawaan impor massal"
                type="text"
                value={bulkGuestGroup}
                onChange={(e) => setBulkGuestGroup(e.target.value)}
                placeholder="Grup bawaan (misal: Tamu Undangan / Kantor)"
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-xs focus:border-emerald-800 focus:bg-white focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <p className="text-[11px] font-medium text-neutral-600 tabular-nums">
                  {parsedBulkPreview.length === 0 ? (
                    'Belum ada nama terdeteksi'
                  ) : (
                    <>
                      <span className="font-semibold text-emerald-900">
                        {bulkNewCount} tamu baru
                      </span>{' '}
                      terdeteksi
                      {bulkDuplicateCount > 0 ? ` (${bulkDuplicateCount} duplikat)` : ''}
                    </>
                  )}
                </p>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Impor ke Daftar Tamu</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Search & Status Filter Bar */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 space-y-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            />
            <input
              aria-label="Cari tamu berdasarkan nama atau grup"
              type="text"
              value={guestSearchQuery}
              onChange={(e) => setGuestSearchQuery(e.target.value)}
              placeholder="Cari nama atau grup tamu..."
              className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] pl-9 pr-10 text-xs text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
            />
            {guestSearchQuery && (
              <button
                type="button"
                aria-label="Bersihkan pencarian tamu"
                onClick={() => setGuestSearchQuery('')}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div
            role="tablist"
            aria-label="Filter status tamu"
            className="grid grid-cols-3 gap-1.5"
          >
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'unsent', label: 'Belum Dikirim' },
                { id: 'checked-in', label: 'Sudah Check-in' },
              ] as const
            ).map((filterTab) => {
              const active = guestStatusFilter === filterTab.id;
              return (
                <button
                  key={filterTab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGuestStatusFilter(filterTab.id)}
                  className={`min-h-[44px] rounded-xl border px-2 text-[11px] font-semibold leading-tight transition-colors ${
                    active
                      ? 'border-emerald-900 bg-emerald-900 text-white'
                      : 'border-neutral-200 bg-[#FAFAFA] text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  {filterTab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Guest List + QR Check-in Simulation */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
            <div className="min-w-0">
              <span className="font-semibold text-neutral-900 tabular-nums">
                Daftar Tamu (
                {isGuestListFiltered
                  ? `${filteredGuests.length} dari ${guests.length}`
                  : guests.length}
                )
              </span>
              <span className="block truncate text-[11px] text-neutral-500">
                Simulasi QR &amp; link ?to=
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadGuestsCsv}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 hover:border-emerald-800/40 hover:bg-emerald-50/40 hover:text-emerald-950 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh CSV</span>
            </button>
          </div>

          {filteredGuests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-6 text-center space-y-2.5">
              <p className="text-xs font-medium text-neutral-700">
                {guests.length === 0
                  ? 'Belum ada tamu di daftar undangan Anda.'
                  : 'Tidak ada tamu yang cocok dengan pencarian atau filter ini.'}
              </p>
              {isGuestListFiltered && (
                <button
                  type="button"
                  onClick={() => {
                    setGuestSearchQuery('');
                    setGuestStatusFilter('all');
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                >
                  Tampilkan Semua Tamu
                </button>
              )}
            </div>
          ) : (
            filteredGuests.map((guest) => {
              const inviteUrl = buildGuestInviteUrl(domainMode, project.slug, guest.name);
              const waMsg = buildWhatsAppMessage(
                currentDraft.whatsappTemplate,
                guest.name,
                inviteUrl
              );
              const waHref = buildWhatsAppShareUrl(guest.phone, waMsg);
              const checkedInTime = guest.checkedInAt
                ? new Date(guest.checkedInAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : null;

              return (
                <div
                  key={guest.id}
                  className="rounded-xl border border-neutral-200 bg-white p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-xs font-semibold text-neutral-950">
                          {guest.name}
                        </p>
                        {guest.isVip && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                            VIP
                          </span>
                        )}
                        {guest.tableLabel && (
                          <span className="rounded-full bg-emerald-900/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-950">
                            {guest.tableLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {guest.group} · {guest.sent ? 'Sudah dikirim' : 'Belum dikirim'}
                        {checkedInTime && (
                          <span className="font-medium text-emerald-800 tabular-nums">
                            {' '}
                            · Hadir {checkedInTime}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-neutral-400">
                        Pass: {guest.qrToken || generateGuestQrToken(project.slug, guest.name)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus tamu ${guest.name}`}
                      onClick={() => {
                        onUpdateGuests(guests.filter((g) => g.id !== guest.id));
                        onNotify(`Tamu "${guest.name}" dihapus dari daftar.`);
                      }}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyGuestLink(guest)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-2.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100 whitespace-nowrap"
                    >
                      {copiedGuestId === guest.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Salin Link</span>
                        </>
                      )}
                    </button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onUpdateGuests(
                          guests.map((g) => (g.id === guest.id ? { ...g, sent: true } : g))
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-2.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kirim WA</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleGuestCheckIn(guest)}
                    className={`mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                      guest.checkedInAt
                        ? 'border-emerald-800/30 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {guest.checkedInAt
                        ? `Tercatat Hadir (${checkedInTime}) · Batalkan`
                        : 'Scan QR Check-in (Simulasi)'}
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Wishes Moderation */}
        <div className="border-t border-neutral-200 pt-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-neutral-900">
            Moderasi Buku Ucapan ({wishes.length})
          </h3>
          {wishes.map((w) => (
            <div
              key={w.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-neutral-900">
                  {w.guestName}{' '}
                  <span className="font-normal text-neutral-500">
                    ·{' '}
                    {w.attendance === 'hadir'
                      ? 'Hadir'
                      : w.attendance === 'ragu'
                      ? 'Ragu'
                      : 'Berhalangan'}
                  </span>
                </p>
                <p
                  className={`mt-1 text-xs ${
                    w.hidden ? 'text-neutral-400 line-through' : 'text-neutral-600'
                  }`}
                >
                  {w.message}
                </p>
              </div>
              <button
                type="button"
                aria-label={`${w.hidden ? 'Tampilkan' : 'Sembunyikan'} ucapan ${w.guestName}`}
                onClick={() => onToggleWishHidden(w.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
              >
                {w.hidden ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Incoming Gift Confirmations Inbox */}
        <div
          data-testid="gift-confirmations-panel"
          className="border-t border-neutral-200 pt-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
              <Gift className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>Konfirmasi Tanda Kasih ({giftConfirmations.length})</span>
            </h3>
            <span className="text-[10px] text-neutral-500">Khusus Pemilik</span>
          </div>
          {giftConfirmations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-200 bg-white px-3 py-4 text-center text-[11px] text-neutral-500">
              Belum ada konfirmasi kiriman tanda kasih yang masuk.
            </p>
          ) : (
            giftConfirmations.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-neutral-200 bg-white p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-neutral-900">
                    {item.senderName}
                  </p>
                  {item.amount && (
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-emerald-800">
                      {item.amount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-500">Via {item.bankOrMethod}</p>
                {item.message && (
                  <p className="text-xs leading-relaxed text-neutral-600">{item.message}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // Reusable Publish & WhatsApp Link Preview Simulator Panel
  const renderPublishPanel = () => {
    const simulatedHost = domainMode === 'trial' ? 'preview.kalanikah.id' : 'kalanikah.id';
    const previewUrl = `https://${simulatedHost}/u/${project.slug}`;
    const publicShareUrl = buildPublicShareUrl(project.slug);
    const isLiveSlugLocked = project.status === 'published' || Boolean(project.cloudSyncedAt);
    const normalizedSlugCandidate = normalizeCustomSlug(slugInput);
    const hasSlugDraftChange =
      Boolean(normalizedSlugCandidate) && normalizedSlugCandidate !== project.slug;

    return (
      <div className="space-y-5">
        {/* Firebase Cloud Account & Shareable Link Card */}
        <div
          data-testid="cloud-sync-card"
          className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-neutral-950">
                {isCloudSignedIn ? (
                  <Cloud className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <CloudOff className="h-4 w-4 text-neutral-400" aria-hidden="true" />
                )}
                <span>
                  {isCloudSignedIn ? 'Sinkronisasi Cloud Aktif' : 'Akun Cloud Firebase'}
                </span>
              </p>
              <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                {isCloudSignedIn && session
                  ? `${session.name} (${session.email})`
                  : 'Masuk dengan Google agar RSVP, ucapan, dan tautan undangan tersimpan online.'}
              </p>
            </div>
            {isCloudSignedIn ? (
              <button
                type="button"
                onClick={() => void onGoogleSignOut()}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-neutral-200 bg-[#FAFAFA] px-2.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="google-signin-btn"
                disabled={!cloudAuthReady}
                onClick={() => void onGoogleSignIn()}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-emerald-900 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Masuk Google</span>
              </button>
            )}
          </div>

          {isCloudSignedIn && (
            <div className="space-y-2 border-t border-neutral-100 pt-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-600">
                <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {project.cloudSyncedAt
                      ? `Tersinkron ${new Date(project.cloudSyncedAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'Siap disinkronkan ke Firestore'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={cloudSyncing}
                  onClick={() => {
                    flushPendingAutosave(true);
                    void onSyncCloudNow(project.status === 'published');
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-800/25 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${cloudSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{cloudSyncing ? 'Menyinkron...' : 'Sinkron Cloud'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-2.5 py-2">
                <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-neutral-700">
                  {publicShareUrl}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyPublicShareUrl()}
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg bg-white px-2 text-[11px] font-semibold text-emerald-900 border border-neutral-200 hover:bg-emerald-50"
                >
                  {copiedPublicUrl ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Salin Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Custom Invitation Link (Slug) & Live Protection Card */}
        {onChangeSlug && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-2.5">
            <label
              htmlFor="studio-custom-slug-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-neutral-950"
            >
              <Link2 className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>Alamat Tautan Undangan (Slug)</span>
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-neutral-200 bg-[#FAFAFA] focus-within:border-emerald-800 focus-within:bg-white">
              <span className="shrink-0 border-r border-neutral-200 bg-neutral-100/80 px-2.5 py-2.5 font-mono text-[11px] text-neutral-500">
                kalanikah.id/u/
              </span>
              <input
                id="studio-custom-slug-input"
                data-testid="custom-slug-input"
                type="text"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                placeholder="bagas-nadin"
                className="min-h-[40px] min-w-0 flex-1 bg-transparent px-2.5 font-mono text-xs text-neutral-900 focus:outline-none"
              />
            </div>

            {hasSlugDraftChange && isLiveSlugLocked && (
              <div
                role="alert"
                data-testid="slug-change-warning"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  Undangan ini sudah aktif di <strong>/u/{project.slug}</strong>. Mengubah slug akan
                  membuat tautan baru <strong>/u/{normalizedSlugCandidate}</strong> dan tautan lama
                  tidak lagi terhubung dengan draf ini.
                </span>
              </div>
            )}

            {!normalizedSlugCandidate && slugInput.trim().length > 0 && (
              <p className="text-[11px] text-amber-700">
                Gunakan minimal 2 karakter huruf kecil, angka, atau tanda hubung (-).
              </p>
            )}

            {hasSlugDraftChange && normalizedSlugCandidate && (
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  data-testid="apply-slug-btn"
                  onClick={() => onChangeSlug(normalizedSlugCandidate)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-xl bg-emerald-900 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  {isLiveSlugLocked ? 'Terapkan Tautan Baru' : 'Simpan Tautan'}
                </button>
                <button
                  type="button"
                  onClick={() => setSlugInput(project.slug)}
                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        )}

        {/* Draft vs Published Isolation Card */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-neutral-500">Status Publikasi Undangan</p>
              <h2 className="mt-1 text-base font-semibold text-neutral-950">
                {project.status === 'published'
                  ? `Tayang v${project.publishedVersion}`
                  : 'Draf Belum Tayang'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                {project.status === 'published' && !hasUnpublishedChanges
                  ? 'Seluruh perubahan terbaru sudah tayang untuk tamu undangan Anda.'
                  : 'Suntingan di editor hanya mengubah Draf. Klik tombol di bawah untuk memperbarui versi publik.'}
              </p>
            </div>
          </div>

          {publishToast && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
            >
              {publishToast}
            </div>
          )}

          <button
            type="button"
            onClick={handlePublishClick}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>
              {project.status === 'published'
                ? 'Perbarui Undangan Publik'
                : 'Terbitkan / Perbarui Undangan'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenGuestPreviewClick}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-4 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <Globe className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <span>Buka Halaman Tamu ({simulatedHost})</span>
          </button>
        </div>

        {/* Save-the-Date Story & WA Status Poster Generator */}
        <div className="rounded-2xl border border-[#C8A252]/40 bg-[#FDF9F0] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#A47D2D]" aria-hidden="true" />
            <h3 className="text-xs font-semibold text-neutral-950">
              Generator Poster Save-the-Date (IG Story &amp; WA Status)
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-neutral-600">
            Ekspor poster pengumuman hari bahagia beresolusi HD (<strong>9:16</strong> &amp;{' '}
            <strong>4:5</strong>) lengkap dengan foto sampul dan tautan{' '}
            <span className="font-mono text-[11px]">kalanikah.id/u/{project.slug}</span>.
          </p>
          <button
            type="button"
            data-testid="open-save-the-date-btn"
            onClick={() => setPosterOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0C3227] px-4 text-xs font-semibold text-[#FAF6EE] transition hover:bg-[#144738]"
          >
            <ImageIcon className="h-4 w-4 text-[#E5C882]" aria-hidden="true" />
            <span>Buat &amp; Unduh Poster Save-the-Date</span>
          </button>
        </div>

        {/* Billing & QRIS Upgrade Card */}
        <div className="rounded-2xl border border-emerald-800/25 bg-emerald-50/45 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-900">Paket Aktif Anda</p>
              <p className="text-sm font-semibold text-neutral-950">
                Paket {project.tier.toUpperCase()}
              </p>
            </div>
            {voucherLead && (
              <span className="shrink-0 font-mono text-[11px] font-semibold text-emerald-800">
                {voucherLead.code} (-20%)
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-neutral-600">
            Aktifkan domain bersih <strong className="text-neutral-900">kalanikah.id</strong>,
            bebas watermark, dan buka fitur QR Check-in / 3D Royal dengan sekali bayar via QRIS.
          </p>
          <button
            type="button"
            onClick={() => setBillingOpen(true)}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-900 bg-white px-4 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-900 hover:text-white"
          >
            <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Upgrade Paket &amp; Bayar QRIS</span>
          </button>
        </div>

        {/* Domain Simulator Toggle */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3">
          <span className="block text-xs font-semibold text-neutral-900">
            Mode Domain Pratinjau
          </span>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => onChangeDomainMode('trial')}
              className={`min-h-[44px] rounded-lg px-2 text-xs font-medium transition-colors ${
                domainMode === 'trial'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Trial (preview.kalanikah.id)
            </button>
            <button
              type="button"
              onClick={() => onChangeDomainMode('paid')}
              className={`min-h-[44px] rounded-lg px-2 text-xs font-medium transition-colors ${
                domainMode === 'paid'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Publik (kalanikah.id)
            </button>
          </div>
        </div>

        {/* WhatsApp Link Preview Simulator (1200x630 Progressive JPEG OG Card) */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-900">
              Simulator Preview Tautan WhatsApp
            </span>
            <span className="text-[11px] text-neutral-500 tabular-nums">OG 1200×630</span>
          </div>

          <div className="rounded-2xl bg-[#ECE5DD] p-3.5">
            <div className="ml-auto max-w-[300px] overflow-hidden rounded-xl rounded-tr-none bg-[#DCF8C6] p-1.5 shadow-xs">
              {/* OG 1200x630 Aspect Card */}
              <div className="overflow-hidden rounded-lg border border-black/10 bg-white">
                <div className="relative aspect-[1200/630] w-full overflow-hidden bg-neutral-100">
                  {currentDraft.hideCouplePhotos ? (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[#18312A] text-[#F4EFE4]">
                      <span className="text-lg text-[#C8A963]">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم</span>
                      <span className="mt-1 font-dmserif text-xl">{coupleTitle}</span>
                    </div>
                  ) : (
                    <img
                      src={currentDraft.cover.coverPhoto}
                      alt={`Thumbnail OG WhatsApp ${coupleTitle}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </div>
                <div className="bg-neutral-50 px-3 py-2">
                  <p className="truncate text-xs font-semibold text-neutral-900">
                    Undangan Pernikahan {coupleTitle}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-neutral-600">
                    {formatIndonesianDate(currentDraft.cover.eventDate)} ·{' '}
                    {currentDraft.cover.venueShort}
                  </p>
                  <p className="mt-1 text-[10px] text-neutral-400">{simulatedHost}</p>
                </div>
              </div>

              <div className="px-2 pt-2 pb-1 text-[11px] leading-relaxed text-neutral-800">
                <p className="break-all text-emerald-900 underline">{previewUrl}?to=Bapak+Irwan</p>
                <p className="mt-1">
                  Kepada Yth. Bapak Irwan, kami mengundang kehadiran Anda di hari bahagia{' '}
                  <strong>{coupleTitle}</strong>.
                </p>
                <div className="mt-1 text-right text-[10px] text-neutral-500 tabular-nums">
                  10.42 ✓✓
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500">
            Thumbnail otomatis dikompresi ke Progressive JPEG 1200×630 (&lt;180KB) agar langsung
            muncul rapi saat dibagikan di grup keluarga WhatsApp.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#FAFAFA] text-neutral-900">
      {/* Sticky Top Bar (56px, 360px overflow-safe with >=44px tap targets) */}
      <header className="z-30 flex h-[56px] shrink-0 items-center justify-between gap-2 border-b border-neutral-200 bg-white px-2.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleBackToLandingClick}
            aria-label="Kembali ke beranda KalaNikah"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold leading-tight text-neutral-950">
              {coupleTitle}
            </h1>
            <div className="flex items-center gap-1 text-[11px] text-neutral-500">
              <span className="truncate">
                {project.status === 'published'
                  ? `Tayang v${project.publishedVersion}`
                  : 'Draf'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-emerald-800" role="status">
                {saveState === 'saving' ? 'Menyimpan...' : 'Tersimpan ✓'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isCloudSignedIn ? (
            <button
              type="button"
              data-testid="header-google-signin-btn"
              disabled={!cloudAuthReady}
              onClick={() => void onGoogleSignIn()}
              aria-label="Masuk dengan akun Google"
              title="Masuk dengan akun Google untuk Cloud & RSVP online"
              className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 hover:border-emerald-700 hover:text-emerald-900 disabled:opacity-50 whitespace-nowrap sm:w-auto sm:px-3 lg:hidden"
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
              <span className="hidden sm:inline">Masuk Google</span>
            </button>
          ) : (
            <span
              title={session?.email || 'Cloud Aktif'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-900 sm:w-auto sm:px-2.5 lg:hidden"
            >
              <Cloud className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            </span>
          )}
          {isAdmin && onOpenAdminAccess && (
            <button
              type="button"
              data-testid="studio-admin-access-btn"
              onClick={onOpenAdminAccess}
              aria-label="Kelola akses pengguna website"
              title="Kelola Akses Website"
              className="relative inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border border-[#DEC087] bg-[#FAF4E8] text-xs font-semibold text-[#0C261F] hover:bg-[#F2E6CC] whitespace-nowrap sm:w-auto sm:px-3"
            >
              <ShieldCheck className="h-4 w-4 text-[#9F7B38] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Akses</span>
              {pendingAccessCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white">
                  {pendingAccessCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            data-testid="open-projects-dashboard-btn"
            onClick={() => setProjectsOpen(true)}
            aria-label="Kelola semua proyek undangan"
            title="Kelola Semua Undangan (Multi-Proyek)"
            className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50 whitespace-nowrap sm:w-auto sm:px-3"
          >
            <FolderKanban className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Proyek ({projects.length})</span>
          </button>
          <PWAInstallButton compact />
          <button
            type="button"
            disabled={history.past.length === 0}
            onClick={handleUndo}
            aria-label="Urungkan perubahan terakhir"
            title="Urungkan (Undo)"
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-35 sm:flex"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={history.future.length === 0}
            onClick={handleRedo}
            aria-label="Ulangi perubahan"
            title="Ulangi (Redo)"
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-35 sm:flex"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleOpenGuestPreviewClick}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-900 px-3 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap sm:px-3.5"
          >
            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Pratinjau</span>
          </button>
        </div>
      </header>

      {/* Main Workspace: Desktop Split-View / Mobile Single Column */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Editor Column */}
        <aside className="hidden w-[440px] shrink-0 flex-col border-r border-neutral-200 bg-[#FAFAFA] lg:flex xl:w-[480px]">
          {/* Desktop Left Header Info + Cloud Sign-In + Upgrade QRIS Button */}
          <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-4 py-2.5 text-xs text-neutral-600">
            <div className="flex min-w-0 items-center gap-1.5">
              {isCloudSignedIn ? (
                <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  data-testid="sidebar-google-signin"
                  disabled={!cloudAuthReady}
                  onClick={() => void onGoogleSignIn()}
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#FAFAFA] px-2.5 text-[11px] font-semibold text-neutral-800 hover:border-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                >
                  <LogIn className="h-3 w-3 text-emerald-800" aria-hidden="true" />
                  <span>Masuk Google</span>
                </button>
              )}
              <span className="truncate text-[11px]">
                {isCloudSignedIn && session ? session.email : 'Mode Lokal'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBillingOpen(true)}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-800/25 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paket {project.tier.toUpperCase()}</span>
            </button>
          </div>

          {/* Desktop Left Scrollable Controls */}
          <div className="flex-1 overflow-y-auto p-5">
            {activeTab === 'konten' && (
              <div className="space-y-5">
                {activeBlockId ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBlockId(null);
                            setMobileSheetMode('none');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:underline"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Semua Bagian</span>
                        </button>
                        <h2 className="mt-1 text-base font-semibold text-neutral-950">
                          Sunting {activeBlockMeta?.label}
                        </h2>
                      </div>
                    </div>

                    <BlockEditorForm
                      blockId={activeBlockId}
                      data={currentDraft}
                      tier={project.tier}
                      onChange={commitDraftChange}
                      onOpenAiConcierge={openAi}
                    />
                  </div>
                ) : (
                  renderSectionManager()
                )}
              </div>
            )}

            {activeTab === 'tema' && renderThemePanel()}
            {activeTab === 'tamu' && renderGuestsPanel()}
            {activeTab === 'terbitkan' && renderPublishPanel()}
          </div>

          {/* Desktop Dock Navigation inside Left Rail */}
          <nav
            aria-label="Menu studio desktop"
            className="grid h-16 shrink-0 grid-cols-4 border-t border-neutral-200 bg-white"
          >
            {[
              { id: 'konten' as const, label: 'Konten', icon: Layers },
              { id: 'tema' as const, label: 'Tema & Gaya', icon: Palette },
              { id: 'tamu' as const, label: 'Tamu & WA', icon: Users },
              { id: 'terbitkan' as const, label: 'Terbitkan', icon: Send },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileSheetMode('none');
                  }}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                    active ? 'text-emerald-900' : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Preview Frame on Desktop / Main Content Viewport on Mobile */}
        <main className="bg-atelier-dots relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Mobile Tab Content when not on Konten */}
          <div
            className={`flex-1 overflow-y-auto overflow-x-hidden bg-[#F8F6F1] p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:hidden ${
              activeTab === 'konten' ? 'hidden' : 'block'
            }`}
          >
            {activeTab === 'tema' && renderThemePanel()}
            {activeTab === 'tamu' && renderGuestsPanel()}
            {activeTab === 'terbitkan' && renderPublishPanel()}
          </div>

          {/* Tap-to-Edit Live Canvas (Always visible on desktop; visible on mobile when activeTab === 'konten') */}
          <div
            className={`flex-1 overflow-y-auto overflow-x-hidden px-3 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:flex lg:flex-col lg:items-center lg:py-6 ${
              activeTab === 'konten' ? 'block' : 'hidden lg:flex'
            }`}
          >
            {/* Mobile Quick Bar: Ergonomic Undo/Redo + Section Manager */}
            <div className="mx-auto mb-3 flex w-full max-w-[375px] items-center justify-between gap-2 lg:hidden">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={history.past.length === 0}
                  onClick={handleUndo}
                  aria-label="Urungkan perubahan terakhir"
                  title="Urungkan (Undo)"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8C8] bg-[#FFFEFB] text-[#111915] shadow-xs transition-colors hover:bg-neutral-50 disabled:opacity-35 sm:hidden"
                >
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={history.future.length === 0}
                  onClick={handleRedo}
                  aria-label="Ulangi perubahan"
                  title="Ulangi (Redo)"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8C8] bg-[#FFFEFB] text-[#111915] shadow-xs transition-colors hover:bg-neutral-50 disabled:opacity-35 sm:hidden"
                >
                  <Redo2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="ml-1 hidden truncate text-xs text-[#555A53] sm:inline">
                  Ketuk tombol Ubah pada blok
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetMode('sections')}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#DFD8C8] bg-[#FFFEFB] px-3.5 text-xs font-semibold text-[#111915] shadow-xs whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0C261F]" aria-hidden="true" />
                <span>Urutan Bagian</span>
              </button>
            </div>

            {/* Live 375px Luxury Matte-Obsidian Phone Frame */}
            <div className="mx-auto w-full max-w-[375px] overflow-hidden rounded-[30px] border-[1.5px] border-white/15 bg-[#121413] p-2 shadow-[0_24px_52px_-20px_rgba(12,38,31,0.36)] sm:rounded-[36px] sm:p-2.5">
              <div className="mb-1.5 flex items-center justify-between rounded-t-[22px] bg-[#1C1F1D] px-3.5 py-1.5 text-[11px] text-[#C8CBC7] sm:rounded-t-[26px] sm:px-4">
                <span className="truncate font-mono">
                  {domainMode === 'trial' ? 'preview.kalanikah.id' : 'kalanikah.id'}/u/{project.slug}
                </span>
                <span className="shrink-0 font-medium text-[#7AD0A8]">Live</span>
              </div>

              <div
                ref={liveCanvasScrollRef}
                data-testid="studio-live-canvas"
                className="phone-screen-scroll max-h-[calc(100dvh-210px)] overflow-y-auto overflow-x-hidden rounded-[22px] bg-[#0B0F0E] sm:rounded-[24px] lg:h-[680px] lg:max-h-[calc(100dvh-145px)]"
              >
                <InvitationRenderer
                  data={currentDraft}
                  mode="editor"
                  tier={project.tier}
                  domainMode={domainMode}
                  slug={project.slug}
                  replayIntroNonce={replayIntroNonce}
                  activeBlockId={activeBlockId}
                  onSelectBlock={handleSelectBlock}
                  wishes={wishes}
                  scrollContainerRef={liveCanvasScrollRef}
                  onSubmitWish={onAddWish}
                  onSubmitGiftConfirmation={onSubmitGiftConfirmation}
                />
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Dock (>=64px + safe area) */}
      <nav
        aria-label="Navigasi bawah studio"
        className="fixed inset-x-0 bottom-0 z-30 grid min-h-[64px] grid-cols-4 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(12,38,31,0.18)] backdrop-blur-md lg:hidden"
      >
        {[
          { id: 'konten' as const, label: 'Konten', icon: Layers },
          { id: 'tema' as const, label: 'Tema & Gaya', icon: Palette },
          { id: 'tamu' as const, label: 'Tamu & WA', icon: Users },
          { id: 'terbitkan' as const, label: 'Terbitkan', icon: Send },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setActiveTab(tab.id);
                setMobileSheetMode('none');
              }}
              className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-colors ${
                active ? 'text-emerald-950' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-9 rounded-b-full bg-emerald-900"
                />
              )}
              <Icon className={`h-5 w-5 ${active ? 'text-emerald-900' : ''}`} aria-hidden="true" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Contextual Bottom Sheet (72dvh) for Block Editor & Section Manager */}
      {(mobileSheetMode === 'sections' ||
        (mobileSheetMode === 'block' && activeBlockId !== null)) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            mobileSheetMode === 'sections'
              ? 'Atur Urutan Bagian Undangan'
              : `Sunting ${activeBlockMeta?.label || 'Blok'}`
          }
          className="fixed inset-0 z-40 flex items-end bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheetMode('none');
          }}
        >
          <div className="flex h-[72dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl">
            <div
              className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-neutral-300"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2.5">
              <h2 className="truncate text-sm font-semibold text-neutral-950">
                {mobileSheetMode === 'sections'
                  ? 'Kelola Urutan Bagian'
                  : `Sunting ${activeBlockMeta?.label || 'Konten'}`}
              </h2>
              <button
                type="button"
                aria-label="Tutup panel sunting"
                onClick={() => setMobileSheetMode('none')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4">
              {mobileSheetMode === 'sections' ? (
                renderSectionManager()
              ) : activeBlockId ? (
                <BlockEditorForm
                  blockId={activeBlockId}
                  data={currentDraft}
                  tier={project.tier}
                  onChange={commitDraftChange}
                  onOpenAiConcierge={openAi}
                />
              ) : null}
            </div>

            <div className="border-t border-neutral-200 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setMobileSheetMode('none')}
                className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-emerald-900 text-xs font-semibold text-white"
              >
                Selesai Menyunting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real AI Wedding Concierge Modal */}
      {aiOpen && (
        <Suspense fallback={null}>
          <AiConciergeModal
            open={aiOpen}
            initialTarget={aiTarget}
            data={currentDraft}
            onClose={() => setAiOpen(false)}
            onApply={handleApplyAiText}
          />
        </Suspense>
      )}

      {/* AI Theme & Palette Matcher Modal */}
      {matcherOpen && (
        <Suspense fallback={null}>
          <AiThemeMatcherModal
            open={matcherOpen}
            onClose={() => setMatcherOpen(false)}
            onApplyMatch={handleApplyAiThemeMatch}
          />
        </Suspense>
      )}

      {/* Billing & QRIS Simulation Modal */}
      {billingOpen && (
        <Suspense fallback={null}>
          <BillingQrisModal
            open={billingOpen}
            currentTier={project.tier}
            voucherLead={voucherLead}
            onClose={() => setBillingOpen(false)}
            onPaymentSuccess={onUpgradeTier}
          />
        </Suspense>
      )}

      {/* Live Camera QR Reception Scanner Modal */}
      {scannerOpen && (
        <Suspense fallback={null}>
          <ReceptionScannerModal
            open={scannerOpen}
            slug={project.slug}
            coupleLabel={coupleTitle}
            guests={guests}
            onCheckInGuest={(guestId, checkedInAt) => {
              onUpdateGuests(
                guests.map((g) => (g.id === guestId ? { ...g, checkedInAt } : g))
              );
            }}
            onOpenVipScreen={(highlight) => {
              setVipHighlightedGuest(highlight ?? null);
              setScannerOpen(false);
              setVipScreenOpen(true);
            }}
            onClose={() => setScannerOpen(false)}
          />
        </Suspense>
      )}

      {/* Fullscreen VIP Reception Welcome TV Screen */}
      {vipScreenOpen && (
        <Suspense fallback={null}>
          <VipWelcomeScreen
            open={vipScreenOpen}
            slug={project.slug}
            groomName={currentDraft.cover.groomNickname}
            brideName={currentDraft.cover.brideNickname}
            eventDateLabel={formatIndonesianDate(currentDraft.cover.eventDate)}
            venueLabel={currentDraft.cover.venueShort}
            guests={guests}
            highlightedGuest={vipHighlightedGuest}
            onCheckInGuest={(guestId, checkedInAt) => {
              onUpdateGuests(
                guests.map((g) => (g.id === guestId ? { ...g, checkedInAt } : g))
              );
            }}
            onClose={() => setVipScreenOpen(false)}
          />
        </Suspense>
      )}

      {/* Save-the-Date Story & WA Status Poster Generator Modal */}
      {posterOpen && (
        <Suspense fallback={null}>
          <SaveTheDateModal
            open={posterOpen}
            project={{ ...project, draftJson: currentDraft }}
            onClose={() => setPosterOpen(false)}
          />
        </Suspense>
      )}

      {/* 1-Click WhatsApp Broadcast Queue Modal */}
      {waQueueOpen && (
        <Suspense fallback={null}>
          <WaBroadcastQueueModal
            open={waQueueOpen}
            slug={project.slug}
            template={currentDraft.whatsappTemplate}
            guests={guests}
            onMarkGuestSent={(guestId) => {
              onUpdateGuests(
                guests.map((g) => (g.id === guestId ? { ...g, sent: true } : g))
              );
            }}
            onClose={() => setWaQueueOpen(false)}
          />
        </Suspense>
      )}

      {/* Multi-Project Dashboard Modal */}
      {projectsOpen && (
        <Suspense fallback={null}>
          <ProjectsDashboardModal
            open={projectsOpen}
            activeProject={project}
            projects={projects}
            session={session}
            onSelectProject={(nextProj) => {
              flushPendingAutosave(false);
              onSelectProject(nextProj);
            }}
            onCreateProject={(nextProj) => {
              flushPendingAutosave(false);
              onCreateProject(nextProj);
            }}
            onDuplicateProject={onDuplicateProject}
            onDeleteProject={onDeleteProject}
            onSyncFromCloud={onSyncProjectsFromCloud}
            onClose={() => setProjectsOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
