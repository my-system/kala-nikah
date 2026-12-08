import type {
  AnimationTempo,
  BlockConfig,
  BlockType,
  CustomColorPalette,
  DomainMode,
  DressCodeData,
  FontPairId,
  GiftConfirmation,
  GuestItem,
  InvitationData,
  InvitationProject,
  MusicTrackId,
  PhotoCropMode,
  RsvpWish,
  ThemeId,
  TierId,
  UserSession,
  VoucherLead,
} from '../types/invitation';
import {
  createDefaultInvitationData,
  createDefaultProject,
  DEFAULT_BLOCKS,
  DEFAULT_GIFT_CONFIRMATIONS,
  DEFAULT_GUESTS,
  DEFAULT_WISHES,
} from '../data/defaultInvitation';
import { ASSET_IMAGES, THEME_MANIFESTS } from '../data/themes';
import { validateMapsUrl, validateVideoUrl } from './validators';

export const CURRENT_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  project: 'kalanikah_project_v1',
  projectsList: 'kalanikah_projects_list_v1',
  guests: 'kalanikah_guests_v1',
  wishes: 'kalanikah_wishes_v1',
  giftConfirmations: 'kalanikah_gifts_v1',
  session: 'kalanikah_session_v1',
  domainMode: 'kalanikah_domain_mode_v1',
  voucher: 'kalanikah_voucher_v1',
} as const;

export interface StorageResult {
  ok: boolean;
  error?: string;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): StorageResult;
  removeItem(key: string): StorageResult;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { name?: string; code?: number };
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  );
}

export function createBrowserStorageAdapter(
  getStorage?: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
): StorageAdapter {
  const memoryStore = new Map<string, string>();

  const resolveNativeStorage = (): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null => {
    try {
      if (getStorage) {
        return getStorage();
      }
      if (typeof window === 'undefined') return null;
      return window.localStorage;
    } catch {
      return null;
    }
  };

  return {
    getItem(key: string): string | null {
      try {
        const nativeStorage = resolveNativeStorage();
        if (nativeStorage) {
          return nativeStorage.getItem(key);
        }
      } catch {
        // Fallback to in-memory Map when localStorage is blocked (e.g. sandboxed iframe / private mode)
      }
      return memoryStore.get(key) ?? null;
    },

    setItem(key: string, value: string): StorageResult {
      try {
        const nativeStorage = resolveNativeStorage();
        if (nativeStorage) {
          nativeStorage.setItem(key, value);
          memoryStore.set(key, value);
          return { ok: true };
        }
      } catch (err) {
        if (isQuotaExceededError(err)) {
          return {
            ok: false,
            error:
              'Penyimpanan lokal peramban penuh. Hapus beberapa foto galeri atau gunakan foto berukuran lebih ringan.',
          };
        }
        // Fallback to in-memory Map on SecurityError or restricted storage access
      }
      memoryStore.set(key, value);
      return { ok: true };
    },

    removeItem(key: string): StorageResult {
      memoryStore.delete(key);
      try {
        const nativeStorage = resolveNativeStorage();
        if (nativeStorage) {
          nativeStorage.removeItem(key);
        }
      } catch {
        // Ignore restricted storage removal error; in-memory entry already cleared
      }
      return { ok: true };
    },
  };
}

export const browserStorageAdapter: StorageAdapter = createBrowserStorageAdapter();
export const storageAdapter: StorageAdapter = browserStorageAdapter;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

const VALID_BLOCK_IDS = new Set<BlockType>(DEFAULT_BLOCKS.map((b) => b.id));
const VALID_TIERS = new Set<TierId>(['trial', 'basic', 'premium', 'exclusive']);
const VALID_CROP_MODES = new Set<PhotoCropMode>(['auto_face', 'top', 'center']);
const VALID_TEMPOS = new Set<AnimationTempo>(['cinematic', 'elegant', 'brisk']);

function resolveValidThemeId(rawThemeId: unknown): ThemeId {
  if (
    typeof rawThemeId === 'string' &&
    Object.prototype.hasOwnProperty.call(THEME_MANIFESTS, rawThemeId)
  ) {
    return rawThemeId as ThemeId;
  }
  return 'minimalis-japandi';
}

function sanitizeSafeMediaUrl(url: unknown, fallback: string): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (/^(javascript|vbscript|file):/i.test(trimmed)) return fallback;
  if (trimmed.startsWith('data:')) {
    return /^data:image\/(?:png|jpe?g|webp|gif|avif);base64,/i.test(trimmed) ? trimmed : fallback;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return fallback;
}

function sanitizeSafeAudioUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^data:audio\/(?:mpeg|mp3|mp4|x-m4a|aac|wav|ogg|webm);base64,/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function normalizeCropMode(value: unknown, fallback: PhotoCropMode): PhotoCropMode {
  if (typeof value === 'string' && VALID_CROP_MODES.has(value as PhotoCropMode)) {
    return value as PhotoCropMode;
  }
  return fallback;
}

function normalizeBlocks(rawBlocks: unknown, fallback: BlockConfig[]): BlockConfig[] {
  if (!Array.isArray(rawBlocks) || rawBlocks.length === 0) {
    return fallback.map((b) => ({ ...b }));
  }

  const seen = new Set<BlockType>();
  const normalized: BlockConfig[] = [];

  for (const item of rawBlocks) {
    if (!isRecord(item) || typeof item.id !== 'string') continue;
    const blockId = item.id as BlockType;
    if (!VALID_BLOCK_IDS.has(blockId) || seen.has(blockId)) continue;
    seen.add(blockId);
    const defaultBlock = DEFAULT_BLOCKS.find((b) => b.id === blockId)!;
    normalized.push({
      id: blockId,
      label: typeof item.label === 'string' && item.label.trim() ? item.label : defaultBlock.label,
      description:
        typeof item.description === 'string' ? item.description : defaultBlock.description,
      visible: typeof item.visible === 'boolean' ? item.visible : defaultBlock.visible,
    });
  }

  // Ensure any missing standard blocks are appended safely
  for (const defaultBlock of DEFAULT_BLOCKS) {
    if (!seen.has(defaultBlock.id)) {
      normalized.push({ ...defaultBlock });
    }
  }

  return normalized.length > 0 ? normalized : fallback.map((b) => ({ ...b }));
}

export function normalizeInvitationData(raw: unknown): InvitationData {
  const source = isRecord(raw) ? raw : {};
  const validThemeId = resolveValidThemeId(source.themeId);
  const defaults = createDefaultInvitationData(validThemeId);

  const rawCover = isRecord(source.cover) ? source.cover : {};
  const rawCouple = isRecord(source.couple_profile) ? source.couple_profile : {};
  const rawSchedule = isRecord(source.event_schedule) ? source.event_schedule : {};
  const rawGallery = isRecord(source.gallery) ? source.gallery : {};
  const rawStory = isRecord(source.love_story) ? source.love_story : {};
  const rawEnvelope = isRecord(source.digital_envelope) ? source.digital_envelope : {};
  const rawRsvp = isRecord(source.rsvp_wishes) ? source.rsvp_wishes : {};
  const rawFraming = isRecord(source.photoFraming) ? source.photoFraming : {};

  const schemaVersion =
    typeof source.schemaVersion === 'number' &&
    Number.isFinite(source.schemaVersion) &&
    source.schemaVersion >= CURRENT_SCHEMA_VERSION
      ? source.schemaVersion
      : CURRENT_SCHEMA_VERSION;

  const customPalette =
    isRecord(source.customPalette) &&
    typeof source.customPalette.canvas === 'string' &&
    typeof source.customPalette.ink === 'string' &&
    typeof source.customPalette.accent === 'string'
      ? (source.customPalette as unknown as CustomColorPalette)
      : null;

  return {
    schemaVersion,
    themeId: validThemeId,
    paletteId:
      typeof source.paletteId === 'string' && source.paletteId.trim()
        ? source.paletteId
        : defaults.paletteId,
    customPalette,
    fontPairId:
      typeof source.fontPairId === 'string' && source.fontPairId.trim()
        ? (source.fontPairId as FontPairId)
        : defaults.fontPairId,
    musicTrackId:
      typeof source.musicTrackId === 'string' && source.musicTrackId.trim()
        ? (source.musicTrackId as MusicTrackId)
        : defaults.musicTrackId,
    musicEnabled:
      typeof source.musicEnabled === 'boolean' ? source.musicEnabled : defaults.musicEnabled,
    customAudioDataUrl: sanitizeSafeAudioUrl(source.customAudioDataUrl),
    customAudioName:
      typeof source.customAudioName === 'string' && source.customAudioName.trim()
        ? source.customAudioName
        : null,
    animationTempo:
      typeof source.animationTempo === 'string' &&
      VALID_TEMPOS.has(source.animationTempo as AnimationTempo)
        ? (source.animationTempo as AnimationTempo)
        : defaults.animationTempo,
    staggerEnabled:
      typeof source.staggerEnabled === 'boolean' ? source.staggerEnabled : defaults.staggerEnabled,
    language: source.language === 'en' ? 'en' : 'id',
    hideCouplePhotos:
      typeof source.hideCouplePhotos === 'boolean'
        ? source.hideCouplePhotos
        : defaults.hideCouplePhotos,
    ecoMode3d: typeof source.ecoMode3d === 'boolean' ? source.ecoMode3d : defaults.ecoMode3d,
    photoFraming: {
      cover: normalizeCropMode(rawFraming.cover, defaults.photoFraming?.cover ?? 'auto_face'),
      groom: normalizeCropMode(rawFraming.groom, defaults.photoFraming?.groom ?? 'auto_face'),
      bride: normalizeCropMode(rawFraming.bride, defaults.photoFraming?.bride ?? 'auto_face'),
    },
    dressCode: isRecord(source.dressCode)
      ? ({
          enabled:
            typeof source.dressCode.enabled === 'boolean'
              ? source.dressCode.enabled
              : (defaults.dressCode?.enabled ?? true),
          title:
            typeof source.dressCode.title === 'string' && source.dressCode.title.trim()
              ? source.dressCode.title
              : (defaults.dressCode?.title ?? 'Panduan Busana (Dress Code)'),
          note:
            typeof source.dressCode.note === 'string'
              ? source.dressCode.note
              : (defaults.dressCode?.note ?? ''),
          swatches: Array.isArray(source.dressCode.swatches)
            ? source.dressCode.swatches
            : (defaults.dressCode?.swatches ?? []),
        } as DressCodeData)
      : defaults.dressCode,
    whatsappTemplate:
      typeof source.whatsappTemplate === 'string'
        ? source.whatsappTemplate
        : defaults.whatsappTemplate,
    blocks: normalizeBlocks(source.blocks, defaults.blocks),
    cover: {
      ...defaults.cover,
      ...rawCover,
      coverPhoto: sanitizeSafeMediaUrl(rawCover.coverPhoto, defaults.cover.coverPhoto),
    },
    couple_profile: {
      ...defaults.couple_profile,
      ...rawCouple,
      groomPhoto: sanitizeSafeMediaUrl(rawCouple.groomPhoto, defaults.couple_profile.groomPhoto),
      bridePhoto: sanitizeSafeMediaUrl(rawCouple.bridePhoto, defaults.couple_profile.bridePhoto),
    },
    event_schedule: {
      ...defaults.event_schedule,
      ...rawSchedule,
      sessions: (Array.isArray(rawSchedule.sessions)
        ? rawSchedule.sessions
        : defaults.event_schedule.sessions
      ).map((sess, idx) => {
        const rec = isRecord(sess) ? sess : {};
        const rawMaps = typeof rec.mapsUrl === 'string' ? rec.mapsUrl : '';
        const mapsCheck = rawMaps.trim() ? validateMapsUrl(rawMaps) : { valid: false };
        const fallbackSession = defaults.event_schedule.sessions[idx];
        return {
          ...(fallbackSession || {
            id: `sess-${idx + 1}`,
            title: 'Acara',
            date: defaults.cover.eventDate,
            startTime: '09:00',
            endTime: '11:00',
            timezone: 'WIB' as const,
            venueName: defaults.cover.venueShort,
            address: '',
            mapsUrl: '',
          }),
          ...rec,
          mapsUrl: mapsCheck.valid
            ? mapsCheck.normalizedUrl || rawMaps.trim()
            : rawMaps.trim()
            ? ''
            : fallbackSession?.mapsUrl || '',
        };
      }),
    },
    gallery: {
      ...defaults.gallery,
      ...rawGallery,
      photos: (Array.isArray(rawGallery.photos)
        ? rawGallery.photos
        : defaults.gallery.photos
      ).map((photo, idx) => {
        const rec = isRecord(photo) ? photo : {};
        const url = sanitizeSafeMediaUrl(rec.url, ASSET_IMAGES.galleryVenue);
        return {
          id: typeof rec.id === 'string' && rec.id.trim() ? rec.id : `g-${idx + 1}`,
          url,
          caption: typeof rec.caption === 'string' ? rec.caption : '',
        };
      }),
      videoUrl: (() => {
        const rawVideo = typeof rawGallery.videoUrl === 'string' ? rawGallery.videoUrl.trim() : '';
        if (!rawVideo) return '';
        const check = validateVideoUrl(rawVideo);
        return check.valid ? check.normalizedUrl || rawVideo : '';
      })(),
    },
    love_story: {
      ...defaults.love_story,
      ...rawStory,
      milestones: Array.isArray(rawStory.milestones)
        ? rawStory.milestones
        : defaults.love_story.milestones,
    },
    digital_envelope: {
      ...defaults.digital_envelope,
      ...rawEnvelope,
      accounts: Array.isArray(rawEnvelope.accounts)
        ? rawEnvelope.accounts
        : defaults.digital_envelope.accounts,
    },
    rsvp_wishes: {
      ...defaults.rsvp_wishes,
      ...rawRsvp,
    },
  };
}

export function loadProject(adapter: StorageAdapter = storageAdapter): InvitationProject {
  const stored = safeParse<unknown>(adapter.getItem(STORAGE_KEYS.project));
  if (isRecord(stored) && isRecord(stored.draftJson)) {
    const normalizedDraft = normalizeInvitationData(stored.draftJson);
    const normalizedPublished = isRecord(stored.publishedJson)
      ? normalizeInvitationData(stored.publishedJson)
      : null;
    const defaults = createDefaultProject(normalizedDraft.themeId);

    const tier =
      typeof stored.tier === 'string' && VALID_TIERS.has(stored.tier as TierId)
        ? (stored.tier as TierId)
        : defaults.tier;
    const status = stored.status === 'published' ? 'published' : 'draft';

    return {
      id: typeof stored.id === 'string' && stored.id.trim() ? stored.id : defaults.id,
      slug: typeof stored.slug === 'string' && stored.slug.trim() ? stored.slug : defaults.slug,
      tier,
      status,
      publishedVersion:
        typeof stored.publishedVersion === 'number' && Number.isFinite(stored.publishedVersion)
          ? stored.publishedVersion
          : defaults.publishedVersion,
      publishedAt: typeof stored.publishedAt === 'string' ? stored.publishedAt : null,
      updatedAt:
        typeof stored.updatedAt === 'string' && stored.updatedAt.trim()
          ? stored.updatedAt
          : defaults.updatedAt,
      draftJson: normalizedDraft,
      publishedJson: normalizedPublished,
    };
  }
  return createDefaultProject();
}

export function saveProject(
  project: InvitationProject,
  adapter: StorageAdapter = storageAdapter
): StorageResult {
  return adapter.setItem(STORAGE_KEYS.project, JSON.stringify(project));
}

export function normalizeProjectRecord(stored: unknown): InvitationProject | null {
  if (!isRecord(stored) || !isRecord(stored.draftJson)) return null;
  const normalizedDraft = normalizeInvitationData(stored.draftJson);
  const normalizedPublished = isRecord(stored.publishedJson)
    ? normalizeInvitationData(stored.publishedJson)
    : null;
  const defaults = createDefaultProject(normalizedDraft.themeId);

  const tier =
    typeof stored.tier === 'string' && VALID_TIERS.has(stored.tier as TierId)
      ? (stored.tier as TierId)
      : defaults.tier;
  const status = stored.status === 'published' ? 'published' : 'draft';

  return {
    id: typeof stored.id === 'string' && stored.id.trim() ? stored.id : defaults.id,
    slug: typeof stored.slug === 'string' && stored.slug.trim() ? stored.slug : defaults.slug,
    tier,
    status,
    publishedVersion:
      typeof stored.publishedVersion === 'number' && Number.isFinite(stored.publishedVersion)
        ? stored.publishedVersion
        : defaults.publishedVersion,
    publishedAt: typeof stored.publishedAt === 'string' ? stored.publishedAt : null,
    updatedAt:
      typeof stored.updatedAt === 'string' && stored.updatedAt.trim()
        ? stored.updatedAt
        : defaults.updatedAt,
    ownerUid: typeof stored.ownerUid === 'string' ? stored.ownerUid : null,
    cloudSyncedAt: typeof stored.cloudSyncedAt === 'string' ? stored.cloudSyncedAt : null,
    draftJson: normalizedDraft,
    publishedJson: normalizedPublished,
  };
}

export function loadProjectList(
  activeProject?: InvitationProject,
  adapter: StorageAdapter = storageAdapter
): InvitationProject[] {
  const stored = safeParse<unknown[]>(adapter.getItem(STORAGE_KEYS.projectsList));
  const list: InvitationProject[] = [];
  const seenIds = new Set<string>();

  if (Array.isArray(stored)) {
    for (const item of stored) {
      const normalized = normalizeProjectRecord(item);
      if (normalized && !seenIds.has(normalized.id)) {
        seenIds.add(normalized.id);
        list.push(normalized);
      }
    }
  }

  if (activeProject && !seenIds.has(activeProject.id)) {
    list.unshift(activeProject);
  } else if (list.length === 0) {
    list.push(loadProject(adapter));
  }

  return list;
}

export function saveProjectList(
  projects: InvitationProject[],
  adapter: StorageAdapter = storageAdapter
): StorageResult {
  // Cap local multi-project list to 12 most recently updated projects to protect localStorage quota
  const trimmed = [...projects]
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    .slice(0, 12);
  return adapter.setItem(STORAGE_KEYS.projectsList, JSON.stringify(trimmed));
}

export function upsertProjectInList(
  projects: InvitationProject[],
  project: InvitationProject
): InvitationProject[] {
  const exists = projects.some((p) => p.id === project.id || p.slug === project.slug);
  if (exists) {
    return projects.map((p) =>
      p.id === project.id || p.slug === project.slug ? project : p
    );
  }
  return [project, ...projects];
}

export function deleteProjectFromList(
  projects: InvitationProject[],
  projectId: string
): InvitationProject[] {
  const remaining = projects.filter((p) => p.id !== projectId);
  return remaining.length > 0 ? remaining : [createDefaultProject()];
}

const DEFAULT_PROJECT_ID = 'proj-kalanikah-1';

function resolveScopedKey(baseKey: string, projectKey?: string): string {
  const clean = projectKey?.trim();
  return clean ? `${baseKey}:${clean}` : baseKey;
}

export function loadGuests(
  adapter: StorageAdapter = storageAdapter,
  projectKey?: string
): GuestItem[] {
  if (projectKey) {
    const scoped = safeParse<GuestItem[]>(adapter.getItem(resolveScopedKey(STORAGE_KEYS.guests, projectKey)));
    if (Array.isArray(scoped)) return scoped;
    if (projectKey !== DEFAULT_PROJECT_ID) return [];
  }
  const stored = safeParse<GuestItem[]>(adapter.getItem(STORAGE_KEYS.guests));
  if (Array.isArray(stored)) return stored;
  return DEFAULT_GUESTS;
}

export function saveGuests(
  guests: GuestItem[],
  adapter: StorageAdapter = storageAdapter,
  projectKey?: string
): StorageResult {
  return adapter.setItem(resolveScopedKey(STORAGE_KEYS.guests, projectKey), JSON.stringify(guests));
}

export function loadWishes(
  adapter: StorageAdapter = storageAdapter,
  projectKey?: string
): RsvpWish[] {
  if (projectKey) {
    const scoped = safeParse<RsvpWish[]>(adapter.getItem(resolveScopedKey(STORAGE_KEYS.wishes, projectKey)));
    if (Array.isArray(scoped)) return scoped;
    if (projectKey !== DEFAULT_PROJECT_ID) return [];
  }
  const stored = safeParse<RsvpWish[]>(adapter.getItem(STORAGE_KEYS.wishes));
  if (Array.isArray(stored)) return stored;
  return DEFAULT_WISHES;
}

export function saveWishes(
  wishes: RsvpWish[],
  adapter: StorageAdapter = storageAdapter,
  projectKey?: string
): StorageResult {
  return adapter.setItem(resolveScopedKey(STORAGE_KEYS.wishes, projectKey), JSON.stringify(wishes));
}

export function loadSession(adapter: StorageAdapter = storageAdapter): UserSession | null {
  return safeParse<UserSession>(adapter.getItem(STORAGE_KEYS.session));
}

export function saveSession(
  session: UserSession | null,
  adapter: StorageAdapter = storageAdapter
): StorageResult {
  if (!session) {
    return adapter.removeItem(STORAGE_KEYS.session);
  }
  return adapter.setItem(STORAGE_KEYS.session, JSON.stringify(session));
}

export function loadDomainMode(adapter: StorageAdapter = storageAdapter): DomainMode {
  const raw = adapter.getItem(STORAGE_KEYS.domainMode);
  return raw === 'paid' ? 'paid' : 'trial';
}

export function saveDomainMode(
  mode: DomainMode,
  adapter: StorageAdapter = storageAdapter
): StorageResult {
  return adapter.setItem(STORAGE_KEYS.domainMode, mode);
}

export function loadVoucherLead(adapter: StorageAdapter = storageAdapter): VoucherLead | null {
  return safeParse<VoucherLead>(adapter.getItem(STORAGE_KEYS.voucher));
}

export function saveVoucherLead(
  lead: VoucherLead,
  adapter: StorageAdapter = storageAdapter
): StorageResult {
  return adapter.setItem(STORAGE_KEYS.voucher, JSON.stringify(lead));
}

export function loadGiftConfirmations(
  adapter: StorageAdapter = storageAdapter,
  projectKey?: string
): GiftConfirmation[] {
  if (projectKey) {
    const scoped = safeParse<GiftConfirmation[]>(
      adapter.getItem(resolveScopedKey(STORAGE_KEYS.giftConfirmations, projectKey))
    );
    if (Array.isArray(scoped)) return scoped;
    if (projectKey !== DEFAULT_PROJECT_ID) return [];
  }
  const stored = safeParse<GiftConfirmation[]>(adapter.getItem(STORAGE_KEYS.giftConfirmations));
  if (Array.isArray(stored)) return stored;
  return DEFAULT_GIFT_CONFIRMATIONS;
}

export function saveGiftConfirmations(
  confirmations: GiftConfirmation[],
  adapter: StorageAdapter = storageAdapter,
  projectKey?: string
): StorageResult {
  return adapter.setItem(
    resolveScopedKey(STORAGE_KEYS.giftConfirmations, projectKey),
    JSON.stringify(confirmations)
  );
}
