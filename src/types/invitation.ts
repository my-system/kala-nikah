export type ThemeId =
  | 'minimalis-japandi'
  | 'keraton-jawa-25d'
  | 'islami-syari'
  | 'floral-garden-25d'
  | 'adat-minang-emas'
  | 'exclusive-3d-royal'
  | 'adat-sunda-melati'
  | 'adat-bali-pawiwahan'
  | 'editorial-monokrom'
  | 'pendopo-cahaya-cinematic'
  | 'layar-kisah-cinema'
  | 'ranah-minang-diorama'
  | 'istana-kaca-botani';

export type ThemeCategory = 'adat' | 'modern' | 'islami' | 'royal';

export type CinematicProfile =
  | 'none'
  | 'royal-gate'
  | 'editorial-cinema'
  | 'minang-diorama'
  | 'bali-candi-gate'
  | 'sunda-melati-veil'
  | 'glasshouse-botani';

export type AnimationTempo = 'cinematic' | 'elegant' | 'brisk';

export type FontPairId =
  | 'editorial-serif'
  | 'keraton-classic'
  | 'syari-serif'
  | 'romantic-script';

export type MusicTrackId =
  | 'piano-senja'
  | 'gamelan-lembut'
  | 'dawai-akustik'
  | 'kecapi-sunda'
  | 'rindik-bali'
  | 'talempong-minang';

export type PhotoCropMode = 'auto_face' | 'top' | 'center';

export type BlockType =
  | 'cover'
  | 'couple_profile'
  | 'event_schedule'
  | 'gallery'
  | 'love_story'
  | 'digital_envelope'
  | 'rsvp_wishes';

export type TierId = 'trial' | 'basic' | 'premium' | 'exclusive';

export type AppRoute = 'landing' | 'onboarding' | 'editor' | 'preview';

export type DomainMode = 'trial' | 'paid';

export type AttendanceStatus = 'hadir' | 'ragu' | 'tidak_hadir';

export type InvitationLanguage = 'id' | 'en';

export type RsvpSessionChoice = 'akad' | 'resepsi' | 'keduanya';

export interface CustomColorPalette {
  name: string;
  canvas: string;
  surface: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentContrast: string;
  border: string;
  extractedSwatches: string[];
}

export interface PhotoFramingConfig {
  cover: PhotoCropMode;
  groom: PhotoCropMode;
  bride: PhotoCropMode;
}

export interface BlockConfig {
  id: BlockType;
  label: string;
  description: string;
  visible: boolean;
}

export interface CoverBlockData {
  greeting: string;
  groomNickname: string;
  brideNickname: string;
  eventDate: string; // YYYY-MM-DD
  eventTime: string; // HH:mm
  venueShort: string;
  coverPhoto: string;
  ctaText: string;
}

export interface CoupleProfileData {
  openingQuote: string;
  quoteSource: string;
  groomFullName: string;
  groomParents: string;
  groomInstagram: string;
  groomPhoto: string;
  brideFullName: string;
  brideParents: string;
  brideInstagram: string;
  bridePhoto: string;
}

export interface EventSession {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  timezone: 'WIB' | 'WITA' | 'WIT';
  venueName: string;
  address: string;
  mapsUrl: string;
}

export interface EventScheduleData {
  sectionTitle: string;
  sessions: EventSession[];
}

export interface DressCodeSwatch {
  id: string;
  label: string;
  hex: string;
}

export interface DressCodeData {
  enabled: boolean;
  title: string;
  note: string;
  swatches: DressCodeSwatch[];
}

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface GalleryData {
  sectionTitle: string;
  photos: GalleryPhoto[];
  videoUrl: string;
}

export interface LoveStoryMilestone {
  id: string;
  year: string;
  title: string;
  story: string;
}

export interface LoveStoryData {
  sectionTitle: string;
  milestones: LoveStoryMilestone[];
}

export interface BankAccount {
  id: string;
  provider: 'BCA' | 'Mandiri' | 'BRI' | 'BNI' | 'BSI' | 'GoPay' | 'DANA' | 'OVO';
  accountNumber: string;
  accountHolder: string;
}

export interface DigitalEnvelopeData {
  sectionTitle: string;
  subtitle: string;
  accounts: BankAccount[];
  giftAddress: string;
}

export interface GiftConfirmation {
  id: string;
  senderName: string;
  bankOrMethod: string;
  amount: string;
  message: string;
  createdAt: string;
}

export interface RsvpWishesData {
  sectionTitle: string;
  subtitle: string;
  showAttendanceStats: boolean;
  moderationEnabled: boolean;
}

export interface InvitationData {
  schemaVersion: number;
  themeId: ThemeId;
  paletteId: string;
  customPalette?: CustomColorPalette | null;
  fontPairId: FontPairId;
  musicTrackId: MusicTrackId;
  musicEnabled: boolean;
  customAudioDataUrl?: string | null;
  customAudioName?: string | null;
  animationTempo?: AnimationTempo;
  staggerEnabled?: boolean;
  language?: InvitationLanguage;
  hideCouplePhotos: boolean;
  ecoMode3d?: boolean;
  photoFraming?: PhotoFramingConfig;
  dressCode?: DressCodeData;
  whatsappTemplate: string;
  blocks: BlockConfig[];
  cover: CoverBlockData;
  couple_profile: CoupleProfileData;
  event_schedule: EventScheduleData;
  gallery: GalleryData;
  love_story: LoveStoryData;
  digital_envelope: DigitalEnvelopeData;
  rsvp_wishes: RsvpWishesData;
}

export interface InvitationProject {
  id: string;
  slug: string;
  tier: TierId;
  status: 'draft' | 'published';
  publishedVersion: number;
  publishedAt: string | null;
  updatedAt: string;
  ownerUid?: string | null;
  cloudSyncedAt?: string | null;
  draftJson: InvitationData;
  publishedJson: InvitationData | null;
}

export interface GuestItem {
  id: string;
  name: string;
  group: string;
  phone: string;
  sent: boolean;
  qrToken?: string;
  checkedInAt?: string | null;
  tableLabel?: string;
  isVip?: boolean;
}

export interface RsvpWish {
  id: string;
  guestName: string;
  attendance: AttendanceStatus;
  guestCount: number;
  sessionChoice?: RsvpSessionChoice;
  message: string;
  createdAt: string;
  hidden: boolean;
}

export interface UserSession {
  uid?: string;
  email: string;
  name: string;
  avatarInitials: string;
  photoUrl?: string | null;
  authProvider?: 'google' | 'local';
  signedInAt: string;
}

export interface VoucherLead {
  contact: string;
  code: string;
  discountPercent: number;
  claimedAt: string;
}

export interface ThemePalettePreset {
  id: string;
  name: string;
  swatches: [string, string, string];
}

export interface ThemeManifest {
  id: ThemeId;
  name: string;
  shortName: string;
  category: ThemeCategory;
  badge?: string;
  tagline: string;
  description: string;
  motionProfile: 'fade-calm' | 'gate-open';
  cinematicProfile?: CinematicProfile;
  archShape:
    | 'soft-arch'
    | 'gunungan-arch'
    | 'islamic-dome'
    | 'botanical-arch'
    | 'gonjong-arch'
    | 'royal-arch'
    | 'siger-arch'
    | 'candi-bentar'
    | 'editorial-frame';
  patternType:
    | 'linen-botanical'
    | 'batik-parang'
    | 'arabesque-grid'
    | 'floral-vine'
    | 'songket-diamond'
    | 'royal-filigree'
    | 'mega-mendung'
    | 'patra-bali'
    | 'editorial-grid';
  particlesType?: 'none' | 'gold-dust' | 'petals';
  supports3dRoyal?: boolean;
  showBismillahHeader: boolean;
  hidePhotosByDefault: boolean;
  defaultPaletteId: string;
  defaultFontPairId: FontPairId;
  defaultMusicTrackId: MusicTrackId;
  previewImage: string;
  palettes: ThemePalettePreset[];
}
