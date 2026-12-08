import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Focus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BankAccount,
  BlockType,
  InvitationData,
  PhotoCropMode,
  TierId,
} from '../../types/invitation';
import { TIER_PHOTO_LIMITS } from '../../data/themes';
import { validateMapsUrl, validateVideoUrl } from '../../utils/validators';
import { downscaleImageFile, downscaleImageFilesSequential } from '../../utils/imageResize';

interface BlockEditorFormProps {
  blockId: BlockType;
  data: InvitationData;
  tier: TierId;
  onChange: (next: InvitationData) => void;
  onOpenAiConcierge: (target: 'greeting_quote' | 'love_story' | 'whatsapp_copy') => void;
}

const BANK_PROVIDERS: BankAccount['provider'][] = [
  'BCA',
  'Mandiri',
  'BRI',
  'BNI',
  'BSI',
  'GoPay',
  'DANA',
  'OVO',
];

const CROP_OPTIONS: { id: PhotoCropMode; label: string }[] = [
  { id: 'auto_face', label: 'Otomatis Fokus Wajah' },
  { id: 'top', label: 'Atas' },
  { id: 'center', label: 'Tengah' },
];

const CropPositionToggle: React.FC<{
  label: string;
  value: PhotoCropMode;
  onChange: (next: PhotoCropMode) => void;
}> = ({ label, value, onChange }) => (
  <div className="space-y-1.5">
    <span className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-700">
      <Focus className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
      <span>{label}</span>
    </span>
    <div
      role="group"
      aria-label={label}
      className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1"
    >
      {CROP_OPTIONS.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`min-h-[40px] rounded-lg px-2 text-[11px] font-medium transition-colors leading-tight ${
              active
                ? 'bg-white text-emerald-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  </div>
);

export const BlockEditorForm: React.FC<BlockEditorFormProps> = ({
  blockId,
  data,
  tier,
  onChange,
  onOpenAiConcierge,
}) => {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [mapsDrafts, setMapsDrafts] = useState<Record<string, string>>({});
  const [videoDraft, setVideoDraft] = useState(data.gallery.videoUrl);
  const prevSessionMapsRef = useRef<Record<string, string>>(
    Object.fromEntries(data.event_schedule.sessions.map((s) => [s.id, s.mapsUrl]))
  );

  // Sinkronisasi input tautan video saat Undo/Redo mengubah data dari luar
  useEffect(() => {
    setVideoDraft(data.gallery.videoUrl);
  }, [data.gallery.videoUrl]);

  // Sinkronisasi input tautan Google Maps saat Undo/Redo mengubah sesi acara dari luar
  useEffect(() => {
    const nextMap = Object.fromEntries(
      data.event_schedule.sessions.map((s) => [s.id, s.mapsUrl])
    );
    const prevMap = prevSessionMapsRef.current;

    setMapsDrafts((currentDrafts) => {
      let changed = false;
      const updated: Record<string, string> = {};
      for (const [sessionId, draftVal] of Object.entries(currentDrafts)) {
        if (!(sessionId in nextMap) || prevMap[sessionId] !== nextMap[sessionId]) {
          changed = true;
          continue;
        }
        updated[sessionId] = draftVal;
      }
      return changed ? updated : currentDrafts;
    });

    prevSessionMapsRef.current = nextMap;
  }, [data.event_schedule.sessions]);

  const photoLimit = TIER_PHOTO_LIMITS[tier];
  const framing = data.photoFraming ?? {
    cover: 'auto_face',
    groom: 'auto_face',
    bride: 'auto_face',
  };

  const handleImageUpload = async (
    file: File | null,
    onResult: (dataUrl: string) => void
  ) => {
    if (!file || uploading) return;
    setUploadError(null);
    setUploading(true);
    try {
      // Lightweight JPEG compression (max 800px, quality 0.72) to keep localStorage fast & quota-safe
      const resized = await downscaleImageFile(file, 800, 0.72);
      onResult(resized);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryBatchUpload = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0 || uploading) return;
    const g = data.gallery;
    const availableSlots = Math.max(0, photoLimit - g.photos.length);
    if (availableSlots <= 0) {
      setUploadError('Batas kuota foto paket sudah tercapai.');
      return;
    }

    const filesToProcess = selectedFiles.slice(0, availableSlots);
    const skippedCount = selectedFiles.length - filesToProcess.length;

    setUploadError(null);
    setUploading(true);
    setUploadProgress({ current: 1, total: filesToProcess.length });

    try {
      const { results, errors } = await downscaleImageFilesSequential(filesToProcess, {
        maxDimension: 800,
        quality: 0.72,
        onProgress: (current, total) => {
          setUploadProgress({ current, total });
        },
      });

      if (results.length > 0) {
        const baseTimestamp = Date.now();
        const newPhotos = results.map((url, idx) => ({
          id: `g-${baseTimestamp}-${idx}`,
          url,
          caption: `Momen ${g.photos.length + idx + 1}`,
        }));
        onChange({
          ...data,
          gallery: {
            ...g,
            photos: [...g.photos, ...newPhotos],
          },
        });
      }

      const warnings: string[] = [];
      if (skippedCount > 0) {
        warnings.push(
          `${skippedCount} foto dilewati karena melebihi sisa kuota paket (${availableSlots} slot).`
        );
      }
      if (errors.length > 0) {
        warnings.push(
          errors.length === 1
            ? errors[0]
            : `${errors.length} foto gagal diproses: ${errors[0]}`
        );
      }
      if (warnings.length > 0) {
        setUploadError(warnings.join(' '));
      }
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  if (blockId === 'cover') {
    const c = data.cover;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-xs text-neutral-500">
            Atur salam pembuka, nama panggilan, tanggal, dan pembingkaian foto sampul.
          </p>
          <button
            type="button"
            onClick={() => onOpenAiConcierge('greeting_quote')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-800/20 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bantu Tulis AI</span>
          </button>
        </div>

        <div>
          <label htmlFor="ed-cover-greeting" className="mb-1 block text-xs font-medium text-neutral-700">
            Salam Pembuka Sampul
          </label>
          <input
            id="ed-cover-greeting"
            type="text"
            value={c.greeting}
            onChange={(e) => onChange({ ...data, cover: { ...c, greeting: e.target.value } })}
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ed-cover-groom" className="mb-1 block text-xs font-medium text-neutral-700">
              Panggilan Pria
            </label>
            <input
              id="ed-cover-groom"
              type="text"
              value={c.groomNickname}
              onChange={(e) =>
                onChange({ ...data, cover: { ...c, groomNickname: e.target.value } })
              }
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ed-cover-bride" className="mb-1 block text-xs font-medium text-neutral-700">
              Panggilan Wanita
            </label>
            <input
              id="ed-cover-bride"
              type="text"
              value={c.brideNickname}
              onChange={(e) =>
                onChange({ ...data, cover: { ...c, brideNickname: e.target.value } })
              }
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ed-cover-date" className="mb-1 block text-xs font-medium text-neutral-700">
              Tanggal Utama
            </label>
            <input
              id="ed-cover-date"
              type="date"
              value={c.eventDate}
              onChange={(e) => onChange({ ...data, cover: { ...c, eventDate: e.target.value } })}
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-2.5 text-sm text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ed-cover-time" className="mb-1 block text-xs font-medium text-neutral-700">
              Jam Mulai
            </label>
            <input
              id="ed-cover-time"
              type="time"
              value={c.eventTime}
              onChange={(e) => onChange({ ...data, cover: { ...c, eventTime: e.target.value } })}
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-2.5 text-sm text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ed-cover-venue" className="mb-1 block text-xs font-medium text-neutral-700">
            Lokasi Singkat / Kota
          </label>
          <input
            id="ed-cover-venue"
            type="text"
            value={c.venueShort}
            onChange={(e) => onChange({ ...data, cover: { ...c, venueShort: e.target.value } })}
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ed-cover-cta" className="mb-1 block text-xs font-medium text-neutral-700">
            Teks Tombol Pembuka
          </label>
          <input
            id="ed-cover-cta"
            type="text"
            value={c.ctaText}
            onChange={(e) => onChange({ ...data, cover: { ...c, ctaText: e.target.value } })}
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="space-y-3 border-t border-neutral-200 pt-3">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-neutral-700">
              Foto Sampul (Otomatis kompresi ringan maks. 800px)
            </span>
            <label
              aria-disabled={uploading}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-xs font-medium ${
                uploading
                  ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 opacity-75'
                  : 'cursor-pointer border-neutral-300 bg-neutral-50 text-neutral-700 hover:border-emerald-700 hover:bg-emerald-50/40'
              }`}
            >
              <Upload className="h-4 w-4 text-emerald-800" aria-hidden="true" />
              <span>{uploading ? 'Mengompresi foto...' : 'Unggah Foto Sampul Baru'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  e.target.value = '';
                  void handleImageUpload(file, (url) =>
                    onChange({ ...data, cover: { ...c, coverPhoto: url } })
                  );
                }}
              />
            </label>
            {uploadError && <p className="mt-1.5 text-xs text-red-600">{uploadError}</p>}
          </div>

          <CropPositionToggle
            label="Posisi Fokus Foto Sampul"
            value={framing.cover}
            onChange={(nextCrop) =>
              onChange({
                ...data,
                photoFraming: { ...framing, cover: nextCrop },
              })
            }
          />
        </div>
      </div>
    );
  }

  if (blockId === 'couple_profile') {
    const p = data.couple_profile;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-xs text-neutral-500">
            Lengkapi kutipan pembuka, nama lengkap, dan posisi fokus foto kedua mempelai.
          </p>
          <button
            type="button"
            onClick={() => onOpenAiConcierge('greeting_quote')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-800/20 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bantu Tulis AI</span>
          </button>
        </div>

        <div>
          <label htmlFor="ed-quote" className="mb-1 block text-xs font-medium text-neutral-700">
            Kutipan / Ayat Pembuka
          </label>
          <textarea
            id="ed-quote"
            rows={3}
            value={p.openingQuote}
            onChange={(e) =>
              onChange({ ...data, couple_profile: { ...p, openingQuote: e.target.value } })
            }
            className="w-full rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ed-quote-src" className="mb-1 block text-xs font-medium text-neutral-700">
            Sumber Kutipan
          </label>
          <input
            id="ed-quote-src"
            type="text"
            value={p.quoteSource}
            onChange={(e) =>
              onChange({ ...data, couple_profile: { ...p, quoteSource: e.target.value } })
            }
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="space-y-3 border-t border-neutral-200 pt-4">
          <h4 className="text-xs font-semibold text-neutral-900">Mempelai Pria</h4>
          <div>
            <label htmlFor="ed-groom-full" className="mb-1 block text-xs text-neutral-600">
              Nama Lengkap &amp; Gelar
            </label>
            <input
              id="ed-groom-full"
              type="text"
              value={p.groomFullName}
              onChange={(e) =>
                onChange({ ...data, couple_profile: { ...p, groomFullName: e.target.value } })
              }
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ed-groom-parents" className="mb-1 block text-xs text-neutral-600">
              Keterangan Orang Tua
            </label>
            <input
              id="ed-groom-parents"
              type="text"
              value={p.groomParents}
              onChange={(e) =>
                onChange({ ...data, couple_profile: { ...p, groomParents: e.target.value } })
              }
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <label
            aria-disabled={uploading}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-200 px-3.5 text-xs font-medium ${
              uploading
                ? 'cursor-not-allowed bg-neutral-100 text-neutral-400 opacity-75'
                : 'cursor-pointer bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {uploading ? 'Mengompresi foto...' : 'Ganti Foto Mempelai Pria (Maks. 800px)'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                e.target.value = '';
                void handleImageUpload(file, (url) =>
                  onChange({ ...data, couple_profile: { ...p, groomPhoto: url } })
                );
              }}
            />
          </label>
          <CropPositionToggle
            label="Fokus Foto Mempelai Pria"
            value={framing.groom}
            onChange={(nextCrop) =>
              onChange({
                ...data,
                photoFraming: { ...framing, groom: nextCrop },
              })
            }
          />
        </div>

        <div className="space-y-3 border-t border-neutral-200 pt-4">
          <h4 className="text-xs font-semibold text-neutral-900">Mempelai Wanita</h4>
          <div>
            <label htmlFor="ed-bride-full" className="mb-1 block text-xs text-neutral-600">
              Nama Lengkap &amp; Gelar
            </label>
            <input
              id="ed-bride-full"
              type="text"
              value={p.brideFullName}
              onChange={(e) =>
                onChange({ ...data, couple_profile: { ...p, brideFullName: e.target.value } })
              }
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ed-bride-parents" className="mb-1 block text-xs text-neutral-600">
              Keterangan Orang Tua
            </label>
            <input
              id="ed-bride-parents"
              type="text"
              value={p.brideParents}
              onChange={(e) =>
                onChange({ ...data, couple_profile: { ...p, brideParents: e.target.value } })
              }
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <label
            aria-disabled={uploading}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-200 px-3.5 text-xs font-medium ${
              uploading
                ? 'cursor-not-allowed bg-neutral-100 text-neutral-400 opacity-75'
                : 'cursor-pointer bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {uploading ? 'Mengompresi foto...' : 'Ganti Foto Mempelai Wanita (Maks. 800px)'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                e.target.value = '';
                void handleImageUpload(file, (url) =>
                  onChange({ ...data, couple_profile: { ...p, bridePhoto: url } })
                );
              }}
            />
          </label>
          <CropPositionToggle
            label="Fokus Foto Mempelai Wanita"
            value={framing.bride}
            onChange={(nextCrop) =>
              onChange({
                ...data,
                photoFraming: { ...framing, bride: nextCrop },
              })
            }
          />
          {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
        </div>
      </div>
    );
  }

  if (blockId === 'event_schedule') {
    const ev = data.event_schedule;
    const updateSession = (
      id: string,
      patch: Partial<InvitationData['event_schedule']['sessions'][number]>
    ) => {
      onChange({
        ...data,
        event_schedule: {
          ...ev,
          sessions: ev.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        },
      });
    };

    const addSession = () => {
      onChange({
        ...data,
        event_schedule: {
          ...ev,
          sessions: [
            ...ev.sessions,
            {
              id: `sesi-${Date.now()}`,
              title: 'Ngunduh Mantu',
              date: data.cover.eventDate,
              startTime: '10:00',
              endTime: '13:00',
              timezone: 'WIB',
              venueName: 'Pendopo Keluarga',
              address: 'Jl. Malioboro No. 18, Yogyakarta',
              mapsUrl: 'https://maps.google.com/?q=Yogyakarta',
            },
          ],
        },
      });
    };

    return (
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-neutral-500">
          Validator Anti-Phishing aktif otomatis: hanya tautan resmi Google Maps yang dapat disimpan.
          Tautan <span className="font-mono">.apk</span>, <span className="font-mono">.exe</span>,{' '}
          <span className="font-mono">.zip</span>, dan <span className="font-mono">bit.ly</span>{' '}
          ditolak demi keamanan tamu Anda.
        </p>

        {ev.sessions.map((session, idx) => {
          const currentMapsInput =
            mapsDrafts[session.id] !== undefined ? mapsDrafts[session.id] : session.mapsUrl;
          const validation = validateMapsUrl(currentMapsInput);

          return (
            <div
              key={session.id}
              className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-neutral-900">
                  Sesi {idx + 1}: {session.title}
                </span>
                {ev.sessions.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Hapus sesi ${session.title}`}
                    onClick={() =>
                      onChange({
                        ...data,
                        event_schedule: {
                          ...ev,
                          sessions: ev.sessions.filter((s) => s.id !== session.id),
                        },
                      })
                    }
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor={`ses-title-${session.id}`}
                  className="mb-1 block text-xs text-neutral-600"
                >
                  Nama Sesi Acara
                </label>
                <input
                  id={`ses-title-${session.id}`}
                  type="text"
                  value={session.title}
                  onChange={(e) => updateSession(session.id, { title: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="col-span-2 sm:col-span-1">
                  <label
                    htmlFor={`ses-date-${session.id}`}
                    className="mb-1 block text-xs text-neutral-600"
                  >
                    Tanggal
                  </label>
                  <input
                    id={`ses-date-${session.id}`}
                    type="date"
                    value={session.date}
                    onChange={(e) => updateSession(session.id, { date: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`ses-start-${session.id}`}
                    className="mb-1 block text-xs text-neutral-600"
                  >
                    Mulai
                  </label>
                  <input
                    id={`ses-start-${session.id}`}
                    type="time"
                    value={session.startTime}
                    onChange={(e) => updateSession(session.id, { startTime: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`ses-end-${session.id}`}
                    className="mb-1 block text-xs text-neutral-600"
                  >
                    Selesai
                  </label>
                  <input
                    id={`ses-end-${session.id}`}
                    type="time"
                    value={session.endTime}
                    onChange={(e) => updateSession(session.id, { endTime: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`ses-venue-${session.id}`}
                  className="mb-1 block text-xs text-neutral-600"
                >
                  Nama Gedung / Tempat
                </label>
                <input
                  id={`ses-venue-${session.id}`}
                  type="text"
                  value={session.venueName}
                  onChange={(e) => updateSession(session.id, { venueName: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`ses-addr-${session.id}`}
                  className="mb-1 block text-xs text-neutral-600"
                >
                  Alamat Lengkap
                </label>
                <textarea
                  id={`ses-addr-${session.id}`}
                  rows={2}
                  value={session.address}
                  onChange={(e) => updateSession(session.id, { address: e.target.value })}
                  className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-sm text-neutral-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`ses-maps-${session.id}`}
                  className="mb-1 block text-xs font-medium text-neutral-700"
                >
                  Tautan Google Maps (Wajib Terverifikasi)
                </label>
                <input
                  id={`ses-maps-${session.id}`}
                  type="url"
                  value={currentMapsInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setMapsDrafts((prev) => ({ ...prev, [session.id]: nextVal }));
                    const res = validateMapsUrl(nextVal);
                    if (res.valid && res.normalizedUrl) {
                      updateSession(session.id, { mapsUrl: res.normalizedUrl });
                    }
                  }}
                  placeholder="https://maps.google.com/?q=..."
                  aria-invalid={!validation.valid}
                  className={`w-full min-h-[44px] rounded-xl border bg-white px-3 text-xs text-neutral-900 focus:outline-none ${
                    validation.valid
                      ? 'border-neutral-200 focus:border-emerald-700'
                      : 'border-red-400 bg-red-50/40 focus:border-red-600'
                  }`}
                />
                {validation.valid ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Tautan Google Maps aman dan terverifikasi.</span>
                  </p>
                ) : (
                  <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{validation.reason}</span>
                  </p>
                )}
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={addSession}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Sesi Acara</span>
        </button>

        {/* Dress Code Guide Editor */}
        {(() => {
          const dc = data.dressCode ?? {
            enabled: false,
            title: 'Panduan Busana (Dress Code)',
            note: 'Kenakan busana bernuansa lembut yang selaras dengan suasana acara kami.',
            swatches: [
              { id: 'dc-1', label: 'Ivory', hex: '#F4EFE6' },
              { id: 'dc-2', label: 'Sage', hex: '#7D8E7A' },
              { id: 'dc-3', label: 'Emas', hex: '#C6A358' },
            ],
          };

          const updateDressCode = (patch: Partial<typeof dc>) => {
            onChange({
              ...data,
              dressCode: { ...dc, ...patch },
            });
          };

          return (
            <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-semibold text-neutral-900">
                    Panduan Dress Code Tamu
                  </span>
                  <span className="block text-[11px] text-neutral-500">
                    Tampilkan palet warna busana di bawah jadwal acara
                  </span>
                </div>
                <input
                  type="checkbox"
                  aria-label="Aktifkan panduan dress code"
                  checked={dc.enabled}
                  onChange={(e) => updateDressCode({ enabled: e.target.checked })}
                  className="h-5 w-5 accent-emerald-800"
                />
              </div>

              {dc.enabled && (
                <div className="space-y-3 border-t border-neutral-200 pt-3">
                  <div>
                    <label
                      htmlFor="ed-dresscode-title"
                      className="mb-1 block text-xs text-neutral-600"
                    >
                      Judul Dress Code
                    </label>
                    <input
                      id="ed-dresscode-title"
                      type="text"
                      value={dc.title}
                      onChange={(e) => updateDressCode({ title: e.target.value })}
                      className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ed-dresscode-note"
                      className="mb-1 block text-xs text-neutral-600"
                    >
                      Catatan Busana
                    </label>
                    <textarea
                      id="ed-dresscode-note"
                      rows={2}
                      value={dc.note}
                      onChange={(e) => updateDressCode({ note: e.target.value })}
                      className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs text-neutral-900 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-neutral-700">
                      Swatch Warna Busana ({dc.swatches.length}/6)
                    </span>
                    {dc.swatches.map((swatch, sIdx) => (
                      <div key={swatch.id} className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={`Warna swatch ${sIdx + 1}`}
                          value={swatch.hex}
                          onChange={(e) =>
                            updateDressCode({
                              swatches: dc.swatches.map((item) =>
                                item.id === swatch.id ? { ...item, hex: e.target.value } : item
                              ),
                            })
                          }
                          className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-neutral-200 bg-white p-1"
                        />
                        <input
                          type="text"
                          aria-label={`Label swatch ${sIdx + 1}`}
                          value={swatch.label}
                          onChange={(e) =>
                            updateDressCode({
                              swatches: dc.swatches.map((item) =>
                                item.id === swatch.id ? { ...item, label: e.target.value } : item
                              ),
                            })
                          }
                          placeholder="Nama warna"
                          className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-emerald-700 focus:outline-none"
                        />
                        {dc.swatches.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Hapus swatch ${swatch.label}`}
                            onClick={() =>
                              updateDressCode({
                                swatches: dc.swatches.filter((item) => item.id !== swatch.id),
                              })
                            }
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-neutral-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                    {dc.swatches.length < 6 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDressCode({
                            swatches: [
                              ...dc.swatches,
                              {
                                id: `dc-${Date.now()}`,
                                label: 'Champagne',
                                hex: '#E3D4BC',
                              },
                            ],
                          })
                        }
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:border-emerald-700"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tambah Warna Dress Code</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    );
  }

  if (blockId === 'gallery') {
    const g = data.gallery;
    const videoValidation = validateVideoUrl(videoDraft);
    const remainingSlots = Math.max(0, photoLimit - g.photos.length);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-neutral-600">
          <span>
            Kuota foto paket: <strong className="tabular-nums">{g.photos.length}/{photoLimit}</strong>
          </span>
          <span>Tersisa {remainingSlots} slot</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {g.photos.map((photo) => (
            <div
              key={photo.id}
              className="relative overflow-hidden rounded-xl border border-neutral-200 bg-white"
            >
              <img
                src={photo.url}
                alt={photo.caption}
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover object-top"
              />
              <button
                type="button"
                aria-label={`Hapus foto ${photo.caption}`}
                onClick={() =>
                  onChange({
                    ...data,
                    gallery: { ...g, photos: g.photos.filter((p) => p.id !== photo.id) },
                  })
                }
                className="absolute top-1.5 right-1.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-red-600 shadow-xs hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <label
          aria-disabled={remainingSlots === 0 || uploading}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-xs font-medium ${
            remainingSlots > 0 && !uploading
              ? 'cursor-pointer border-neutral-300 bg-neutral-50 text-neutral-700 hover:border-emerald-700'
              : 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400'
          }`}
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span role={uploading ? 'status' : undefined}>
            {uploading
              ? uploadProgress
                ? `Mengompresi foto ${uploadProgress.current} dari ${uploadProgress.total}...`
                : 'Mengompresi foto...'
              : remainingSlots > 0
                ? 'Tambah Foto Galeri (Bisa Pilih Banyak, Maks. 800px)'
                : 'Batas kuota foto paket tercapai'}
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={remainingSlots === 0 || uploading}
            className="sr-only"
            onChange={(e) => {
              const selected = Array.from(e.target.files ?? []);
              e.target.value = '';
              void handleGalleryBatchUpload(selected);
            }}
          />
        </label>
        {uploadError && (
          <p role="alert" className="text-xs text-red-600">
            {uploadError}
          </p>
        )}

        <div className="border-t border-neutral-200 pt-4">
          <label htmlFor="ed-video-url" className="mb-1 block text-xs font-medium text-neutral-700">
            Tautan Video / Live Streaming (YouTube, Instagram, Zoom)
          </label>
          <input
            id="ed-video-url"
            type="url"
            value={videoDraft}
            onChange={(e) => {
              const val = e.target.value;
              setVideoDraft(val);
              const res = validateVideoUrl(val);
              if (res.valid) {
                onChange({ ...data, gallery: { ...g, videoUrl: res.normalizedUrl || '' } });
              }
            }}
            placeholder="https://youtu.be/... atau https://zoom.us/j/..."
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-emerald-700 focus:outline-none"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-500">
            Pemendek tautan (<span className="font-mono">bit.ly</span>) dan berkas{' '}
            <span className="font-mono">.apk</span> otomatis diblokir demi keamanan tamu.
          </p>
          {!videoValidation.valid && (
            <p role="alert" className="mt-1.5 text-xs text-red-600">
              {videoValidation.reason}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (blockId === 'love_story') {
    const ls = data.love_story;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-xs text-neutral-500">
            Bagikan perjalanan kisah cinta Anda secara ringkas dan hangat.
          </p>
          <button
            type="button"
            onClick={() => onOpenAiConcierge('love_story')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-800/20 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bantu Tulis AI</span>
          </button>
        </div>

        {ls.milestones.map((ms, idx) => (
          <div key={ms.id} className="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-800">Momen {idx + 1}</span>
              {ls.milestones.length > 1 && (
                <button
                  type="button"
                  aria-label={`Hapus momen ${ms.title}`}
                  onClick={() =>
                    onChange({
                      ...data,
                      love_story: {
                        ...ls,
                        milestones: ls.milestones.filter((m) => m.id !== ms.id),
                      },
                    })
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-neutral-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                aria-label={`Tahun momen ${idx + 1}`}
                type="text"
                value={ms.year}
                onChange={(e) =>
                  onChange({
                    ...data,
                    love_story: {
                      ...ls,
                      milestones: ls.milestones.map((m) =>
                        m.id === ms.id ? { ...m, year: e.target.value } : m
                      ),
                    },
                  })
                }
                placeholder="2024"
                className="min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs tabular-nums focus:border-emerald-700 focus:outline-none"
              />
              <input
                aria-label={`Judul momen ${idx + 1}`}
                type="text"
                value={ms.title}
                onChange={(e) =>
                  onChange({
                    ...data,
                    love_story: {
                      ...ls,
                      milestones: ls.milestones.map((m) =>
                        m.id === ms.id ? { ...m, title: e.target.value } : m
                      ),
                    },
                  })
                }
                placeholder="Judul momen"
                className="col-span-2 min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <textarea
              aria-label={`Cerita momen ${idx + 1}`}
              rows={2}
              value={ms.story}
              onChange={(e) =>
                onChange({
                  ...data,
                  love_story: {
                    ...ls,
                    milestones: ls.milestones.map((m) =>
                      m.id === ms.id ? { ...m, story: e.target.value } : m
                    ),
                  },
                })
              }
              className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs focus:border-emerald-700 focus:outline-none"
            />
          </div>
        ))}

        <button
          type="button"
          onClick={() =>
            onChange({
              ...data,
              love_story: {
                ...ls,
                milestones: [
                  ...ls.milestones,
                  {
                    id: `ms-${Date.now()}`,
                    year: '2026',
                    title: 'Babak Baru',
                    story: 'Melangkah bersama dengan doa dan restu keluarga.',
                  },
                ],
              },
            })
          }
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Linimasa Kisah</span>
        </button>
      </div>
    );
  }

  if (blockId === 'digital_envelope') {
    const env = data.digital_envelope;
    return (
      <div className="space-y-4">
        <div>
          <label htmlFor="ed-env-sub" className="mb-1 block text-xs font-medium text-neutral-700">
            Pengantar Tanda Kasih
          </label>
          <textarea
            id="ed-env-sub"
            rows={2}
            value={env.subtitle}
            onChange={(e) =>
              onChange({ ...data, digital_envelope: { ...env, subtitle: e.target.value } })
            }
            className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs focus:border-emerald-700 focus:outline-none"
          />
        </div>

        {env.accounts.map((acc, idx) => (
          <div
            key={acc.id}
            className="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-800">
                Rekening / Dompet {idx + 1}
              </span>
              {env.accounts.length > 1 && (
                <button
                  type="button"
                  aria-label={`Hapus rekening ${acc.provider}`}
                  onClick={() =>
                    onChange({
                      ...data,
                      digital_envelope: {
                        ...env,
                        accounts: env.accounts.filter((a) => a.id !== acc.id),
                      },
                    })
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-neutral-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label={`Bank atau e-wallet ${idx + 1}`}
                value={acc.provider}
                onChange={(e) =>
                  onChange({
                    ...data,
                    digital_envelope: {
                      ...env,
                      accounts: env.accounts.map((a) =>
                        a.id === acc.id
                          ? { ...a, provider: e.target.value as BankAccount['provider'] }
                          : a
                      ),
                    },
                  })
                }
                className="min-h-[44px] rounded-xl border border-neutral-200 bg-white px-2 text-xs focus:border-emerald-700 focus:outline-none"
              >
                {BANK_PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                aria-label={`Nomor rekening ${idx + 1}`}
                type="text"
                value={acc.accountNumber}
                onChange={(e) =>
                  onChange({
                    ...data,
                    digital_envelope: {
                      ...env,
                      accounts: env.accounts.map((a) =>
                        a.id === acc.id ? { ...a, accountNumber: e.target.value } : a
                      ),
                    },
                  })
                }
                placeholder="Nomor Rekening"
                className="col-span-2 min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 font-mono text-xs tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <input
              aria-label={`Atas nama rekening ${idx + 1}`}
              type="text"
              value={acc.accountHolder}
              onChange={(e) =>
                onChange({
                  ...data,
                  digital_envelope: {
                    ...env,
                    accounts: env.accounts.map((a) =>
                      a.id === acc.id ? { ...a, accountHolder: e.target.value } : a
                    ),
                  },
                })
              }
              placeholder="Atas Nama Pemilik Rekening"
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs focus:border-emerald-700 focus:outline-none"
            />
          </div>
        ))}

        <button
          type="button"
          onClick={() =>
            onChange({
              ...data,
              digital_envelope: {
                ...env,
                accounts: [
                  ...env.accounts,
                  {
                    id: `acc-${Date.now()}`,
                    provider: 'BRI',
                    accountNumber: '023401009918502',
                    accountHolder: data.couple_profile.groomFullName,
                  },
                ],
              },
            })
          }
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Rekening / E-Wallet</span>
        </button>

        <div>
          <label htmlFor="ed-gift-addr" className="mb-1 block text-xs font-medium text-neutral-700">
            Alamat Pengiriman Kado Fisik (Opsional)
          </label>
          <input
            id="ed-gift-addr"
            type="text"
            value={env.giftAddress}
            onChange={(e) =>
              onChange({ ...data, digital_envelope: { ...env, giftAddress: e.target.value } })
            }
            className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </div>
    );
  }

  // rsvp_wishes
  const rsvp = data.rsvp_wishes;
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="ed-rsvp-title" className="mb-1 block text-xs font-medium text-neutral-700">
          Judul Bagian RSVP
        </label>
        <input
          id="ed-rsvp-title"
          type="text"
          value={rsvp.sectionTitle}
          onChange={(e) =>
            onChange({ ...data, rsvp_wishes: { ...rsvp, sectionTitle: e.target.value } })
          }
          className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-emerald-700 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="ed-rsvp-sub" className="mb-1 block text-xs font-medium text-neutral-700">
          Keterangan Pengantar
        </label>
        <textarea
          id="ed-rsvp-sub"
          rows={2}
          value={rsvp.subtitle}
          onChange={(e) =>
            onChange({ ...data, rsvp_wishes: { ...rsvp, subtitle: e.target.value } })
          }
          className="w-full rounded-xl border border-neutral-200 bg-white p-3 text-xs focus:border-emerald-700 focus:outline-none"
        />
      </div>

      <div className="space-y-3 border-t border-neutral-200 pt-3">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
          <div>
            <span className="block text-xs font-medium text-neutral-900">
              Tampilkan Statistik Kehadiran
            </span>
            <span className="block text-[11px] text-neutral-500">
              Menampilkan ringkasan jumlah tamu Hadir, Ragu, dan Berhalangan.
            </span>
          </div>
          <input
            type="checkbox"
            checked={rsvp.showAttendanceStats}
            onChange={(e) =>
              onChange({
                ...data,
                rsvp_wishes: { ...rsvp, showAttendanceStats: e.target.checked },
              })
            }
            className="h-5 w-5 accent-emerald-800"
          />
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
          <div>
            <span className="block text-xs font-medium text-neutral-900">
              Filter Anti-Spam &amp; Moderasi Ucapan
            </span>
            <span className="block text-[11px] text-neutral-500">
              Otomatis menghapus tautan mencurigakan dan mengaktifkan honeypot.
            </span>
          </div>
          <input
            type="checkbox"
            checked={rsvp.moderationEnabled}
            onChange={(e) =>
              onChange({
                ...data,
                rsvp_wishes: { ...rsvp, moderationEnabled: e.target.checked },
              })
            }
            className="h-5 w-5 accent-emerald-800"
          />
        </label>
      </div>
    </div>
  );
};
