import React, { useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Copy,
  FolderKanban,
  Globe,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { InvitationProject, ThemeId, UserSession } from '../../types/invitation';
import { THEME_LIST, THEME_MANIFESTS } from '../../data/themes';
import { createDefaultInvitationData } from '../../data/defaultInvitation';
import { sanitizeCloudSlug } from '../../utils/cloudSync';
import { useModalA11y } from '../../hooks/useModalA11y';

interface ProjectsDashboardModalProps {
  open: boolean;
  activeProject: InvitationProject;
  projects: InvitationProject[];
  session: UserSession | null;
  onSelectProject: (project: InvitationProject) => void;
  onCreateProject: (project: InvitationProject) => void;
  onDuplicateProject: (project: InvitationProject) => void;
  onDeleteProject: (projectId: string) => void;
  onSyncFromCloud: () => Promise<number>;
  onClose: () => void;
}

type EventPreset = 'resepsi-utama' | 'akad-nikah' | 'ngunduh-mantu';

export const ProjectsDashboardModal: React.FC<ProjectsDashboardModalProps> = ({
  open,
  activeProject,
  projects,
  session,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onSyncFromCloud,
  onClose,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [eventPreset, setEventPreset] = useState<EventPreset>('resepsi-utama');
  const [themeId, setThemeId] = useState<ThemeId>('pendopo-cahaya-cinematic');
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  useModalA11y(open, onClose);

  if (!open) return null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const groom = groomName.trim() || 'Raka';
    const bride = brideName.trim() || 'Alya';
    const baseData = createDefaultInvitationData(themeId);
    const suffix =
      eventPreset === 'ngunduh-mantu'
        ? '-ngunduh-mantu'
        : eventPreset === 'akad-nikah'
        ? '-akad'
        : '';

    baseData.cover.groomNickname = groom;
    baseData.cover.brideNickname = bride;
    baseData.couple_profile.groomFullName = `${groom} Pratama`;
    baseData.couple_profile.brideFullName = `${bride} Kirana`;

    if (eventPreset === 'ngunduh-mantu') {
      baseData.cover.greeting = 'Undangan Ngunduh Mantu';
      baseData.event_schedule.sectionTitle = 'Rangkaian Ngunduh Mantu';
    } else if (eventPreset === 'akad-nikah') {
      baseData.cover.greeting = 'Walimatul Ursy & Akad Nikah';
      baseData.event_schedule.sectionTitle = 'Prosesi Akad Nikah';
    }

    const baseSlug = sanitizeCloudSlug(`${groom}-${bride}${suffix}`) || `undangan-${Date.now()}`;
    const existingSlugs = new Set(projects.map((p) => p.slug));
    const uniqueSlug = existingSlugs.has(baseSlug)
      ? `${baseSlug}-${Math.floor(100 + Math.random() * 899)}`
      : baseSlug;

    const now = new Date().toISOString();
    const nextProject: InvitationProject = {
      id: `proj-${Date.now()}`,
      slug: uniqueSlug,
      tier: 'premium',
      status: 'draft',
      publishedVersion: 0,
      publishedAt: null,
      updatedAt: now,
      ownerUid: session?.uid ?? null,
      draftJson: baseData,
      publishedJson: null,
    };

    onCreateProject(nextProject);
    setGroomName('');
    setBrideName('');
    setShowCreateForm(false);
    onClose();
  };

  const handlePullCloud = async () => {
    setLoadingCloud(true);
    setCloudNotice(null);
    try {
      const count = await onSyncFromCloud();
      setCloudNotice(
        count > 0
          ? `${count} undangan berhasil disinkronkan dari Cloud Firestore.`
          : 'Belum ada undangan tersimpan di akun Google ini.'
      );
    } catch (err) {
      setCloudNotice(
        err instanceof Error ? err.message : 'Gagal memuat daftar undangan dari cloud.'
      );
    } finally {
      setLoadingCloud(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Dasbor Multi-Proyek Undangan"
      data-testid="projects-dashboard-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#DFD7C8] bg-[#FAF8F3] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0C3227] text-[#E5C882]">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8C7A5B] uppercase">
                Dasbor Studio &amp; Wedding Organizer
              </p>
              <h2 className="font-serif text-lg font-semibold text-[#1A1815]">
                Kelola Semua Undangan ({projects.length})
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {session?.authProvider === 'google' && (
              <button
                type="button"
                onClick={() => void handlePullCloud()}
                disabled={loadingCloud}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0C3227]/25 bg-[#0C3227]/5 px-3 py-2 text-xs font-semibold text-[#0C3227] transition hover:bg-[#0C3227]/10 disabled:opacity-60"
              >
                {loadingCloud ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CloudDownload className="h-3.5 w-3.5" />
                )}
                Muat dari Cloud
              </button>
            )}

            <button
              type="button"
              data-testid="projects-toggle-create-btn"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C3227] px-3.5 py-2 text-xs font-semibold text-[#FAF6EE] transition hover:bg-[#144738]"
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Undangan Baru
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-[#6B6358] transition hover:bg-[#F2EDE2]"
              aria-label="Tutup dasbor proyek"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {cloudNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
              {cloudNotice}
            </div>
          )}

          {showCreateForm && (
            <form
              onSubmit={handleCreateSubmit}
              data-testid="projects-create-form"
              className="space-y-4 rounded-2xl border border-[#C8A252]/40 bg-white p-5 shadow-sm"
            >
              <h3 className="font-serif text-base font-semibold text-[#1A1815]">
                Proyek Undangan Baru (Misal: Ngunduh Mantu / Klien WO)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#5E5549]">Nama Panggilan Pria</label>
                  <input
                    type="text"
                    required
                    value={groomName}
                    onChange={(e) => setGroomName(e.target.value)}
                    placeholder="Contoh: Dimas"
                    className="mt-1 w-full rounded-xl border border-[#DFD7C8] bg-[#FAF8F3] px-3 py-2 text-sm outline-none focus:border-[#0C3227]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5E5549]">Nama Panggilan Wanita</label>
                  <input
                    type="text"
                    required
                    value={brideName}
                    onChange={(e) => setBrideName(e.target.value)}
                    placeholder="Contoh: Kirana"
                    className="mt-1 w-full rounded-xl border border-[#DFD7C8] bg-[#FAF8F3] px-3 py-2 text-sm outline-none focus:border-[#0C3227]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#5E5549]">Jenis Rangkaian Acara</label>
                  <select
                    value={eventPreset}
                    onChange={(e) => setEventPreset(e.target.value as EventPreset)}
                    className="mt-1 w-full rounded-xl border border-[#DFD7C8] bg-[#FAF8F3] px-3 py-2 text-sm outline-none focus:border-[#0C3227]"
                  >
                    <option value="resepsi-utama">Resepsi &amp; Akad Utama</option>
                    <option value="ngunduh-mantu">Ngunduh Mantu</option>
                    <option value="akad-nikah">Akad Nikah / Intimate</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5E5549]">Tema Awal</label>
                  <select
                    value={themeId}
                    onChange={(e) => setThemeId(e.target.value as ThemeId)}
                    className="mt-1 w-full rounded-xl border border-[#DFD7C8] bg-[#FAF8F3] px-3 py-2 text-sm outline-none focus:border-[#0C3227]"
                  >
                    {THEME_LIST.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-xl border border-[#DFD7C8] px-4 py-2 text-xs font-semibold text-[#5E5549]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  data-testid="projects-submit-create-btn"
                  className="rounded-xl bg-[#0C3227] px-4 py-2 text-xs font-semibold text-[#FAF6EE] hover:bg-[#144738]"
                >
                  Buat &amp; Buka di Studio
                </button>
              </div>
            </form>
          )}

          {/* Project Cards */}
          <div className="grid grid-cols-1 gap-3">
            {projects.map((proj) => {
              const isActive = proj.id === activeProject.id;
              const manifest = THEME_MANIFESTS[proj.draftJson.themeId];
              const coupleTitle = `${proj.draftJson.cover.groomNickname} & ${proj.draftJson.cover.brideNickname}`;

              return (
                <div
                  key={proj.id}
                  data-testid={`project-card-${proj.slug}`}
                  className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition sm:flex-row sm:items-center ${
                    isActive
                      ? 'border-[#0C3227] bg-[#0C3227]/[0.04] shadow-sm'
                      : 'border-[#E5DEC9] bg-white hover:border-[#C8A252]/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-serif text-base font-semibold text-[#1A1815]">
                        {coupleTitle}
                      </h4>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0C3227] px-2.5 py-0.5 text-[10px] font-semibold text-[#FAF6EE]">
                          <CheckCircle2 className="h-3 w-3" />
                          Aktif
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          proj.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {proj.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      {proj.cloudSyncedAt && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                          <Globe className="h-2.5 w-2.5" />
                          Cloud
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-[#6B6358]">
                      /{proj.slug} · Tema: <strong>{manifest?.name || proj.draftJson.themeId}</strong>{' '}
                      · Bahasa: <strong>{(proj.draftJson.language || 'id').toUpperCase()}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(proj);
                          onClose();
                        }}
                        className="rounded-xl bg-[#0C3227] px-3.5 py-2 text-xs font-semibold text-[#FAF6EE] transition hover:bg-[#144738]"
                      >
                        Buka Proyek
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDuplicateProject(proj)}
                      title="Duplikasi undangan (misal untuk versi Inggris / Ngunduh Mantu)"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DFD7C8] bg-white px-3 py-2 text-xs font-semibold text-[#4B443B] transition hover:bg-[#F5F1E8]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplikasi
                    </button>

                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Hapus proyek lokal ini"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100"
                        aria-label={`Hapus proyek ${coupleTitle}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
