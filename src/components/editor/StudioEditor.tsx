import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Cpu,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  Layers,
  MessageCircle,
  Music,
  Palette,
  Play,
  Plus,
  QrCode,
  Redo2,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import type {
  BlockType,
  CustomColorPalette,
  DomainMode,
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
  buildWhatsAppMessage,
  buildWhatsAppShareUrl,
  createHistory,
  formatIndonesianDate,
  pushHistory,
  redoHistory,
  slugifyCouple,
  undoHistory,
} from '../../utils/validators';
import { weddingAudio } from '../../utils/audioEngine';
import { InvitationRenderer } from '../renderer/InvitationRenderer';
import { BlockEditorForm } from '../blocks/BlockEditorForm';
import { AiConciergeModal, type AiTarget } from './AiConciergeModal';
import { AiThemeMatcherModal } from './AiThemeMatcherModal';
import { BillingQrisModal } from './BillingQrisModal';

type EditorTab = 'konten' | 'tema' | 'tamu' | 'terbitkan';

interface StudioEditorProps {
  project: InvitationProject;
  guests: GuestItem[];
  wishes: RsvpWish[];
  session: UserSession | null;
  domainMode: DomainMode;
  voucherLead: VoucherLead | null;
  onChangeDomainMode: (mode: DomainMode) => void;
  onUpdateDraft: (nextDraft: InvitationData, nextSlug?: string) => void;
  onPublishProject: () => void;
  onUpgradeTier: (nextTier: TierId, paidAmount: number) => void;
  onUpdateGuests: (next: GuestItem[]) => void;
  onToggleWishHidden: (wishId: string) => void;
  onAddWish: (wish: Omit<RsvpWish, 'id' | 'createdAt' | 'hidden'>) => void;
  onOpenGuestPreview: () => void;
  onBackToLanding: () => void;
  onNotify: (message: string, variant?: 'success' | 'warning') => void;
}

export const StudioEditor: React.FC<StudioEditorProps> = ({
  project,
  guests,
  wishes,
  session,
  domainMode,
  voucherLead,
  onChangeDomainMode,
  onUpdateDraft,
  onPublishProject,
  onUpgradeTier,
  onUpdateGuests,
  onToggleWishHidden,
  onAddWish,
  onOpenGuestPreview,
  onBackToLanding,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('konten');
  const [history, setHistory] = useState(() => createHistory(project.draftJson));
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  // Contextual editing state
  const [activeBlockId, setActiveBlockId] = useState<BlockType | null>(null);
  const [mobileSheetMode, setMobileSheetMode] = useState<'none' | 'block' | 'sections'>('none');

  // AI Concierge, AI Theme Matcher & Billing QRIS modal state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTarget, setAiTarget] = useState<AiTarget>('greeting_quote');
  const [matcherOpen, setMatcherOpen] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);

  // Audio preview state inside Theme & Style drawer
  const [previewingAudio, setPreviewingAudio] = useState(false);

  // Guest add form state
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestGroup, setNewGuestGroup] = useState('Sahabat');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [copiedGuestId, setCopiedGuestId] = useState<string | null>(null);

  // Publish toast state
  const [publishToast, setPublishToast] = useState<string | null>(null);

  const AUTOSAVE_DEBOUNCE_MS = 1500;
  const autosaveTimerRef = useRef<number | null>(null);
  const currentDraft = history.present;
  const latestDraftRef = useRef<InvitationData>(currentDraft);
  const hasPendingSaveRef = useRef(false);
  const onUpdateDraftRef = useRef(onUpdateDraft);
  const isMountedRef = useRef(true);
  onUpdateDraftRef.current = onUpdateDraft;
  latestDraftRef.current = currentDraft;

  const activeThemeManifest =
    THEME_MANIFESTS[currentDraft.themeId] ?? THEME_MANIFESTS['minimalis-japandi'];

  const flushPendingAutosave = (markSaved = true) => {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    if (!hasPendingSaveRef.current) return;
    const draftToSave = latestDraftRef.current;
    const nextSlug = slugifyCouple(
      draftToSave.cover.groomNickname,
      draftToSave.cover.brideNickname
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

  // Cleanup audio & flush pending autosave on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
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
    };
    onUpdateGuests([nextGuest, ...guests]);
    setNewGuestName('');
    setNewGuestPhone('');
    onNotify(`Tamu "${clean}" ditambahkan ke daftar undangan.`);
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
      const el = document.createElement('textarea');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedGuestId(guest.id);
    onNotify(`Tautan personal untuk ${guest.name} tersalin.`);
    window.setTimeout(() => setCopiedGuestId((c) => (c === guest.id ? null : c)), 2000);
  };

  const handlePublishClick = () => {
    // Flush any pending draft immediately before publishing
    flushPendingAutosave(true);
    onPublishProject();
    setSaveState('saved');
    const msg = `Undangan berhasil diterbitkan sebagai Versi v${project.publishedVersion + 1}!`;
    setPublishToast(msg);
    onNotify(msg);
    window.setTimeout(() => setPublishToast(null), 4000);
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
          6 Tema Undangan (Ganti 1-Klik)
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500">
          Semua data acara, foto, dan rekening tetap aman saat Anda berganti tema.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5">
          {THEME_LIST.map((theme) => {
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
                  <span className="block truncate text-xs font-semibold text-neutral-950">
                    {theme.name}
                  </span>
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

        <div className="space-y-2">
          {MUSIC_TRACKS.map((track) => {
            const active = currentDraft.musicTrackId === track.id;
            return (
              <div
                key={track.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                  active ? 'border-emerald-800 bg-emerald-50/40' : 'border-neutral-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => commitDraftChange({ ...currentDraft, musicTrackId: track.id })}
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
                    if (previewingAudio && active) {
                      weddingAudio.stop();
                      setPreviewingAudio(false);
                    } else {
                      const ok = weddingAudio.start(track.id);
                      setPreviewingAudio(ok);
                    }
                    commitDraftChange({ ...currentDraft, musicTrackId: track.id });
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
    </div>
  );

  // Reusable Guest, WhatsApp & QR Check-in Panel
  const renderGuestsPanel = () => {
    const checkedInCount = guests.filter((g) => Boolean(g.checkedInAt)).length;
    const sentCount = guests.filter((g) => g.sent).length;

    return (
      <div className="space-y-5">
        {/* Summary & QR Check-in Counter */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-neutral-200 bg-white p-3.5 text-center">
          <div>
            <p className="text-[11px] text-neutral-500">Total Tamu</p>
            <p className="mt-0.5 text-base font-bold text-neutral-950 tabular-nums">
              {guests.length}
            </p>
          </div>
          <div className="border-x border-neutral-100">
            <p className="text-[11px] text-neutral-500">Terkirim WA</p>
            <p className="mt-0.5 text-base font-bold text-neutral-950 tabular-nums">
              {sentCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-800">QR Check-in</p>
            <p className="mt-0.5 text-base font-bold text-emerald-900 tabular-nums">
              {checkedInCount}/{guests.length}
            </p>
          </div>
        </div>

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

        {/* Add Guest Form */}
        <form
          onSubmit={handleAddGuest}
          className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3"
        >
          <h3 className="text-xs font-semibold text-neutral-900">Tambah Tamu Undangan</h3>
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

        {/* Guest List + QR Check-in Simulation */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-neutral-600">
            <span className="font-semibold text-neutral-900">Daftar Tamu ({guests.length})</span>
            <span className="truncate text-[11px]">Simulasi QR &amp; link ?to=</span>
          </div>
          {guests.map((guest) => {
            const inviteUrl = buildGuestInviteUrl(domainMode, project.slug, guest.name);
            const waMsg = buildWhatsAppMessage(currentDraft.whatsappTemplate, guest.name, inviteUrl);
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
                    <p className="truncate text-xs font-semibold text-neutral-950">{guest.name}</p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      {guest.group} · {guest.sent ? 'Sudah dikirim' : 'Belum dikirim'}
                      {checkedInTime && (
                        <span className="font-medium text-emerald-800 tabular-nums">
                          {' '}
                          · Hadir {checkedInTime}
                        </span>
                      )}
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
          })}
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
      </div>
    );
  };

  // Reusable Publish & WhatsApp Link Preview Simulator Panel
  const renderPublishPanel = () => {
    const simulatedHost = domainMode === 'trial' ? 'cobaundang.site' : 'undangnikah.app';
    const previewUrl = `https://${simulatedHost}/${project.slug}`;

    return (
      <div className="space-y-5">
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
            Aktifkan domain bersih <strong className="text-neutral-900">undangnikah.app</strong>,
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
              Trial (cobaundang.site)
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
              Publik (undangnikah.app)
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
      <header className="z-30 flex h-[56px] shrink-0 items-center justify-between gap-1.5 border-b border-neutral-200 bg-white px-2 sm:gap-2 sm:px-5">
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

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            disabled={history.past.length === 0}
            onClick={handleUndo}
            aria-label="Urungkan perubahan terakhir"
            title="Urungkan (Undo)"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={history.future.length === 0}
            onClick={handleRedo}
            aria-label="Ulangi perubahan"
            title="Ulangi (Redo)"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleOpenGuestPreviewClick}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-900 px-2.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap sm:px-3.5"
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
          {/* Desktop Left Header Info + Upgrade QRIS Button */}
          <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-5 py-2.5 text-xs text-neutral-600">
            <span className="truncate">
              {session ? `Akun: ${session.email}` : 'Sesi Studio Lokal'}
            </span>
            <button
              type="button"
              onClick={() => setBillingOpen(true)}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-800/25 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paket {project.tier.toUpperCase()} · Upgrade</span>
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
            {/* Mobile Quick Bar to open Section Manager */}
            <div className="mx-auto mb-3 flex w-full max-w-[375px] items-center justify-between gap-2 lg:hidden">
              <span className="truncate text-xs text-[#555A53]">Ketuk tombol Ubah pada blok</span>
              <button
                type="button"
                onClick={() => setMobileSheetMode('sections')}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#DFD8C8] bg-[#FFFEFB] px-3 text-xs font-semibold text-[#111915] shadow-xs whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0C261F]" aria-hidden="true" />
                <span>Urutan Bagian</span>
              </button>
            </div>

            {/* Live 375px Luxury Matte-Obsidian Phone Frame */}
            <div className="mx-auto w-full max-w-[375px] overflow-hidden rounded-[36px] border-[1.5px] border-white/15 bg-[#121413] p-2.5 shadow-[0_28px_60px_-20px_rgba(12,38,31,0.38)]">
              <div className="mb-1.5 flex items-center justify-between rounded-t-[26px] bg-[#1C1F1D] px-4 py-1.5 text-[11px] text-[#C8CBC7]">
                <span className="truncate font-mono">
                  {domainMode === 'trial' ? 'cobaundang.site' : 'undangnikah.app'}/{project.slug}
                </span>
                <span className="shrink-0 font-medium text-[#7AD0A8]">Live</span>
              </div>

              <div
                data-testid="studio-live-canvas"
                className="max-h-[calc(100dvh-205px)] overflow-y-auto rounded-[24px] bg-white lg:h-[680px] lg:max-h-[calc(100dvh-145px)]"
              >
                <InvitationRenderer
                  data={currentDraft}
                  mode="editor"
                  tier={project.tier}
                  domainMode={domainMode}
                  activeBlockId={activeBlockId}
                  onSelectBlock={handleSelectBlock}
                  wishes={wishes}
                  onSubmitWish={onAddWish}
                />
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Dock (>=64px + safe area) */}
      <nav
        aria-label="Navigasi bawah studio"
        className="fixed inset-x-0 bottom-0 z-30 grid min-h-[64px] grid-cols-4 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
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
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-colors ${
                active ? 'text-emerald-900' : 'text-neutral-500'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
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
      <AiConciergeModal
        open={aiOpen}
        initialTarget={aiTarget}
        data={currentDraft}
        onClose={() => setAiOpen(false)}
        onApply={handleApplyAiText}
      />

      {/* AI Theme & Palette Matcher Modal */}
      <AiThemeMatcherModal
        open={matcherOpen}
        onClose={() => setMatcherOpen(false)}
        onApplyMatch={handleApplyAiThemeMatch}
      />

      {/* Billing & QRIS Simulation Modal */}
      <BillingQrisModal
        open={billingOpen}
        currentTier={project.tier}
        voucherLead={voucherLead}
        onClose={() => setBillingOpen(false)}
        onPaymentSuccess={onUpgradeTier}
      />
    </div>
  );
};
