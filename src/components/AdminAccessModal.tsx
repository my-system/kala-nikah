import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock3,
  Crown,
  Lock,
  MailPlus,
  MessageCircle,
  Settings2,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type { TierId } from '../types/invitation';
import {
  ACCESS_LIMITS,
  formatAccessStatusLabel,
  normalizeEmail,
  type AccessControlConfig,
  type AccessInviteRecord,
  type AccessRequestRecord,
  type AccessRequestStatus,
} from '../utils/accessControl';
import {
  adminUpdateInvitationTier,
  deleteAccessRequest,
  grantEmailPreAccess,
  reviewAccessRequest,
  revokeEmailPreAccess,
  subscribeAdminAccessRequests,
  subscribeAdminEmailInvites,
  subscribeAdminInvitations,
  updateAccessConfig,
  type AdminInvitationSummary,
} from '../utils/accessSync';

interface AdminAccessModalProps {
  isOpen: boolean;
  adminEmail: string;
  config: AccessControlConfig;
  onClose: () => void;
  onNotify: (message: string) => void;
  onInvitationTierUpdated?: (slug: string, tier: TierId) => void;
}

type AdminTab = 'requests' | 'invites' | 'packages' | 'settings';
type RequestFilter = 'pending' | 'approved' | 'blocked' | 'all';

function formatShortDate(iso?: string | null): string {
  if (!iso) return 'Baru saja';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function buildDirectWaLink(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  adminEmail,
  config,
  onClose,
  onNotify,
  onInvitationTierUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('requests');
  const [filter, setFilter] = useState<RequestFilter>('pending');
  const [requests, setRequests] = useState<AccessRequestRecord[]>([]);
  const [invites, setInvites] = useState<AccessInviteRecord[]>([]);
  const [cloudInvitations, setCloudInvitations] = useState<AdminInvitationSummary[]>([]);
  const [tierDrafts, setTierDrafts] = useState<Record<string, TierId>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Per-request optional admin note draft
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Pre-approve email form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLabel, setInviteLabel] = useState('');
  const [inviteNote, setInviteNote] = useState('');
  const [inviteSubmitting, setInviteSubmitting] = useState(false);

  // Global lock settings form
  const [requireApprovalDraft, setRequireApprovalDraft] = useState(config.requireApproval);
  const [gateMessageDraft, setGateMessageDraft] = useState(config.gateMessage);
  const [adminWaDraft, setAdminWaDraft] = useState(config.adminContactWa);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setRequireApprovalDraft(config.requireApproval);
    setGateMessageDraft(config.gateMessage);
    setAdminWaDraft(config.adminContactWa);
  }, [config.requireApproval, config.gateMessage, config.adminContactWa]);

  useEffect(() => {
    if (!isOpen) return;
    setLoadError(null);
    const unsubReq = subscribeAdminAccessRequests(
      (items) => setRequests(items),
      (msg) => setLoadError(msg)
    );
    const unsubInv = subscribeAdminEmailInvites(
      (items) => setInvites(items),
      (msg) => setLoadError(msg)
    );
    const unsubCloudInvitations = subscribeAdminInvitations(
      (items) => setCloudInvitations(items),
      (msg) => setLoadError(msg)
    );
    return () => {
      unsubReq();
      unsubInv();
      unsubCloudInvitations();
    };
  }, [isOpen]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let blocked = 0;
    for (const r of requests) {
      if (r.status === 'pending') pending += 1;
      else if (r.status === 'approved') approved += 1;
      else blocked += 1;
    }
    return { pending, approved, blocked, total: requests.length };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    if (filter === 'pending') return requests.filter((r) => r.status === 'pending');
    if (filter === 'approved') return requests.filter((r) => r.status === 'approved');
    return requests.filter((r) => r.status === 'rejected' || r.status === 'revoked');
  }, [requests, filter]);

  const emailByUid = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of requests) {
      map.set(r.uid, r.email);
    }
    return map;
  }, [requests]);

  if (!isOpen) return null;

  const handleToggleLockImmediate = async () => {
    const nextLocked = !config.requireApproval;
    setSavingConfig(true);
    try {
      await updateAccessConfig({
        requireApproval: nextLocked,
        gateMessage: gateMessageDraft,
        adminContactWa: adminWaDraft,
      });
      setRequireApprovalDraft(nextLocked);
      onNotify(
        nextLocked
          ? 'Website dikunci: pengguna baru wajib mendapat persetujuan Anda.'
          : 'Kunci dimatikan: Studio terbuka untuk semua pengunjung.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui status kunci.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await updateAccessConfig({
        requireApproval: requireApprovalDraft,
        gateMessage: gateMessageDraft,
        adminContactWa: adminWaDraft,
      });
      onNotify('Pengaturan kunci akses berhasil disimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleReview = async (
    item: AccessRequestRecord,
    nextStatus: AccessRequestStatus
  ) => {
    setBusyId(item.uid);
    try {
      const note = noteDrafts[item.uid] ?? item.adminNote ?? '';
      await reviewAccessRequest(item.uid, nextStatus, note, item.email);
      const label =
        nextStatus === 'approved'
          ? `Akses disetujui untuk ${item.email}`
          : nextStatus === 'rejected'
          ? `Permintaan ${item.email} ditolak`
          : `Akses ${item.email} berhasil dicabut`;
      onNotify(label);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses perubahan status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRequest = async (item: AccessRequestRecord) => {
    setBusyId(item.uid);
    try {
      await deleteAccessRequest(item.uid);
      onNotify(`Data permintaan ${item.email} dihapus.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus data.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteSubmitting(true);
    try {
      const created = await grantEmailPreAccess({
        email: inviteEmail,
        label: inviteLabel,
        note: inviteNote,
      });

      // If this email already has an existing request doc, approve it automatically too
      const normalizedTarget = normalizeEmail(created.email);
      const existingReq = requests.find((r) => normalizeEmail(r.email) === normalizedTarget);
      if (existingReq && existingReq.status !== 'approved') {
        await reviewAccessRequest(existingReq.uid, 'approved', inviteNote || 'Disetujui melalui pra-akses email');
      }

      setInviteEmail('');
      setInviteLabel('');
      setInviteNote('');
      onNotify(`Akses langsung diberikan ke ${created.email}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menambahkan email.');
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleRevokeInvite = async (invite: AccessInviteRecord) => {
    setBusyId(invite.emailKey);
    try {
      await revokeEmailPreAccess(invite.emailKey);
      onNotify(`Pra-akses email ${invite.email} dihapus.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus pra-akses email.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveInvitationTier = async (inv: AdminInvitationSummary) => {
    const nextTier = tierDrafts[inv.slug] ?? inv.tier;
    if (nextTier === inv.tier) return;
    setBusyId(`tier:${inv.slug}`);
    try {
      await adminUpdateInvitationTier(inv.slug, nextTier);
      onInvitationTierUpdated?.(inv.slug, nextTier);
      onNotify(`Paket undangan /${inv.slug} diperbarui menjadi ${nextTier.toUpperCase()}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui paket undangan.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kelola Akses Website"
      className="fixed inset-0 z-[120] bg-[#061410]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] bg-[#F8F6F1] text-[#0F1E1A] rounded-t-3xl sm:rounded-3xl border border-[#0C261F]/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0C261F] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#DEC087]/15 border border-[#DEC087]/35 flex items-center justify-center text-[#DEC087] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl leading-tight">
                Kelola Akses Website
              </h2>
              <p className="text-[11px] text-white/65 truncate">Pemilik: {adminEmail}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel akses"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Instant Global Lock Banner */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-b border-[#0C261F]/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {config.requireApproval ? (
              <Lock className="w-4 h-4 text-[#0C261F] shrink-0" />
            ) : (
              <Unlock className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0C261F]">
                {config.requireApproval
                  ? 'Mode Terkunci Aktif — Wajib Persetujuan Pemilik'
                  : 'Mode Terbuka — Semua Pengunjung Bisa Masuk Studio'}
              </p>
              <p className="text-[11px] text-[#0F1E1A]/55 truncate">
                Tamu undangan yang sudah dipublikasikan tetap bisa mengakses link undangan.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={savingConfig}
            onClick={() => void handleToggleLockImmediate()}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
              config.requireApproval
                ? 'bg-[#0C261F] text-[#DEC087] hover:bg-[#13382E]'
                : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
            }`}
          >
            {savingConfig
              ? 'Menyimpan...'
              : config.requireApproval
              ? 'Terkunci (Aktif)'
              : 'Aktifkan Kunci'}
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="px-5 sm:px-6 pt-3 bg-white border-b border-[#0C261F]/10 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'requests'
                ? 'border-[#0C261F] text-[#0C261F]'
                : 'border-transparent text-[#0F1E1A]/55 hover:text-[#0C261F]'
            }`}
          >
            <Clock3 className="w-3.5 h-3.5" />
            <span>Permintaan</span>
            {counts.pending > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                {counts.pending}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('invites')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'invites'
                ? 'border-[#0C261F] text-[#0C261F]'
                : 'border-transparent text-[#0F1E1A]/55 hover:text-[#0C261F]'
            }`}
          >
            <MailPlus className="w-3.5 h-3.5" />
            <span>Akses Email ({invites.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('packages')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'packages'
                ? 'border-[#0C261F] text-[#0C261F]'
                : 'border-transparent text-[#0F1E1A]/55 hover:text-[#0C261F]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Paket Undangan ({cloudInvitations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'settings'
                ? 'border-[#0C261F] text-[#0C261F]'
                : 'border-transparent text-[#0F1E1A]/55 hover:text-[#0C261F]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>Pengaturan Kunci</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {loadError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {loadError}
            </div>
          )}

          {/* TAB 1: ACCESS REQUESTS */}
          {activeTab === 'requests' && (
            <div className="space-y-4">
              {/* Filter strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'pending', label: `Menunggu (${counts.pending})` },
                    { id: 'approved', label: `Disetujui (${counts.approved})` },
                    { id: 'blocked', label: `Ditolak/Dicabut (${counts.blocked})` },
                    { id: 'all', label: `Semua (${counts.total})` },
                  ] as { id: RequestFilter; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      filter === item.id
                        ? 'bg-[#0C261F] text-white'
                        : 'bg-white text-[#0F1E1A]/65 border border-[#0C261F]/12 hover:border-[#0C261F]/30'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {filteredRequests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#0C261F]/10 p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#0C261F]">
                    Belum ada data pada kategori ini
                  </p>
                  <p className="text-xs text-[#0F1E1A]/55">
                    Permintaan baru dari pengguna yang login akan otomatis muncul di sini secara real-time.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRequests.map((item) => {
                    const isBusy = busyId === item.uid;
                    const waLink = item.whatsapp ? buildDirectWaLink(item.whatsapp) : null;
                    const badgeClass =
                      item.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : item.status === 'pending'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200';

                    return (
                      <div
                        key={item.uid}
                        className="bg-white rounded-2xl border border-[#0C261F]/10 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {item.photoUrl ? (
                              <img
                                src={item.photoUrl}
                                alt={item.displayName}
                                className="w-10 h-10 rounded-full object-cover border border-[#0C261F]/15 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-[#0C261F] text-[#DEC087] flex items-center justify-center text-sm font-semibold shrink-0">
                                {item.displayName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0C261F] truncate">
                                {item.displayName}
                              </p>
                              <p className="text-xs text-[#0F1E1A]/65 truncate">{item.email}</p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[#0F1E1A]/55">
                                <span>{formatShortDate(item.updatedAt || item.createdAt)}</span>
                                {item.whatsapp && (
                                  waLink ? (
                                    <a
                                      href={waLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-medium"
                                    >
                                      <MessageCircle className="w-3 h-3" />
                                      <span>{item.whatsapp}</span>
                                    </a>
                                  ) : (
                                    <span>WA: {item.whatsapp}</span>
                                  )
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${badgeClass}`}
                          >
                            {formatAccessStatusLabel(item.status)}
                          </span>
                        </div>

                        {item.note && (
                          <div className="px-3 py-2 rounded-xl bg-[#F8F6F1] text-xs text-[#0F1E1A]/75 leading-relaxed">
                            “{item.note}”
                          </div>
                        )}

                        {/* Optional admin note input */}
                        <input
                          type="text"
                          value={noteDrafts[item.uid] ?? item.adminNote ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [item.uid]: e.target.value }))
                          }
                          maxLength={ACCESS_LIMITS.adminNoteMax}
                          placeholder="Catatan pemilik (opsional, terlihat oleh pengguna jika ditolak/dicabut)..."
                          className="w-full px-3 py-2 rounded-xl border border-[#0C261F]/12 bg-[#F8F6F1]/50 text-xs text-[#0F1E1A] placeholder:text-[#0F1E1A]/35 focus:outline-none focus:border-[#0C261F] focus:bg-white"
                        />

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReview(item, 'approved')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C261F] hover:bg-[#13382E] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-[#DEC087]" />
                                <span>
                                  {item.status === 'pending' ? 'Setujui Akses' : 'Aktifkan Lagi'}
                                </span>
                              </button>
                            )}

                            {item.status === 'pending' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReview(item, 'rejected')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-800 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                <span>Tolak</span>
                              </button>
                            )}

                            {item.status === 'approved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReview(item, 'revoked')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-800 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                <span>Cabut Akses</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteRequest(item)}
                            aria-label={`Hapus permintaan ${item.email}`}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs text-[#0F1E1A]/45 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PRE-APPROVED EMAIL ALLOWLIST */}
          {activeTab === 'invites' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => void handleAddInvite(e)}
                className="bg-white rounded-2xl border border-[#0C261F]/12 p-4 sm:p-5 space-y-3"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#0C261F]">
                    Berikan Akses Berdasarkan Email Google
                  </h3>
                  <p className="text-xs text-[#0F1E1A]/60 mt-0.5">
                    Tambahkan email klien sebelum mereka login — begitu mereka masuk dengan Google, Studio langsung terbuka.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="invite-email"
                      className="block text-[11px] font-semibold text-[#0C261F]"
                    >
                      Email Google *
                    </label>
                    <input
                      id="invite-email"
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="klien@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0C261F]/15 bg-[#F8F6F1]/50 text-sm focus:outline-none focus:border-[#0C261F] focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="invite-label"
                      className="block text-[11px] font-semibold text-[#0C261F]"
                    >
                      Nama / Label Klien (opsional)
                    </label>
                    <input
                      id="invite-label"
                      type="text"
                      value={inviteLabel}
                      onChange={(e) => setInviteLabel(e.target.value)}
                      maxLength={ACCESS_LIMITS.labelMax}
                      placeholder="Contoh: Bagas & Nadin"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0C261F]/15 bg-[#F8F6F1]/50 text-sm focus:outline-none focus:border-[#0C261F] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="invite-note"
                    className="block text-[11px] font-semibold text-[#0C261F]"
                  >
                    Catatan (opsional)
                  </label>
                  <input
                    id="invite-note"
                    type="text"
                    value={inviteNote}
                    onChange={(e) => setInviteNote(e.target.value)}
                    maxLength={ACCESS_LIMITS.noteMax}
                    placeholder="Contoh: Paket Premium lunas"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0C261F]/15 bg-[#F8F6F1]/50 text-sm focus:outline-none focus:border-[#0C261F] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0C261F] hover:bg-[#13382E] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4 text-[#DEC087]" />
                  <span>{inviteSubmitting ? 'Menyimpan...' : 'Berikan Akses Email'}</span>
                </button>
              </form>

              {/* List of pre-approved emails */}
              <div className="space-y-2.5">
                {invites.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#0C261F]/10 p-6 text-center text-xs text-[#0F1E1A]/55">
                    Belum ada email di daftar pra-akses.
                  </div>
                ) : (
                  invites.map((inv) => (
                    <div
                      key={inv.emailKey}
                      className="bg-white rounded-2xl border border-[#0C261F]/10 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0C261F] truncate">
                          {inv.email}
                        </p>
                        <p className="text-xs text-[#0F1E1A]/60 truncate">
                          {[inv.label, inv.note].filter(Boolean).join(' • ') ||
                            `Ditambahkan ${formatShortDate(inv.updatedAt || inv.createdAt)}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === inv.emailKey}
                        onClick={() => void handleRevokeInvite(inv)}
                        aria-label={`Cabut pra-akses ${inv.email}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CLOUD INVITATION PACKAGES / TIER MANAGEMENT */}
          {activeTab === 'packages' && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-[#0C261F]/12 p-4">
                <h3 className="text-sm font-semibold text-[#0C261F]">
                  Aktivasi &amp; Upgrade Paket Undangan Klien
                </h3>
                <p className="text-xs text-[#0F1E1A]/60 mt-0.5 leading-relaxed">
                  Setelah klien mengonfirmasi pembayaran, ubah paket undangannya di sini. Perubahan langsung tersimpan di Cloud Firestore dan otomatis membuka fitur paket di Studio klien secara real-time.
                </p>
              </div>

              {cloudInvitations.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#0C261F]/10 p-8 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#0C261F]">
                    Belum ada undangan tersinkron di Cloud
                  </p>
                  <p className="text-xs text-[#0F1E1A]/55">
                    Undangan yang sudah disimpan ke Cloud oleh Anda maupun klien akan tampil di sini.
                  </p>
                </div>
              ) : (
                cloudInvitations.map((inv) => {
                  const selectedTier = tierDrafts[inv.slug] ?? inv.tier;
                  const dirty = selectedTier !== inv.tier;
                  const isBusy = busyId === `tier:${inv.slug}`;
                  const ownerLabel = emailByUid.get(inv.ownerUid) || `UID: ${inv.ownerUid.slice(0, 12)}…`;

                  return (
                    <div
                      key={inv.slug}
                      className="bg-white rounded-2xl border border-[#0C261F]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#0C261F] truncate">
                            {inv.coupleTitle}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              inv.status === 'published'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {inv.status === 'published' ? 'Tayang' : 'Draf'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#0C261F]/8 text-[#0C261F]">
                            {inv.tier}
                          </span>
                        </div>
                        <p className="text-xs text-[#0F1E1A]/60 truncate">
                          /u/{inv.slug} · {ownerLabel} · {formatShortDate(inv.updatedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Pilih paket untuk ${inv.slug}`}
                          value={selectedTier}
                          disabled={isBusy}
                          onChange={(e) =>
                            setTierDrafts((prev) => ({
                              ...prev,
                              [inv.slug]: e.target.value as TierId,
                            }))
                          }
                          className="px-3 py-2 rounded-xl border border-[#0C261F]/15 bg-[#F8F6F1] text-xs font-semibold text-[#0C261F] focus:outline-none focus:border-[#0C261F]"
                        >
                          <option value="trial">Trial (Gratis)</option>
                          <option value="basic">Basic</option>
                          <option value="premium">Premium</option>
                          <option value="exclusive">Exclusive</option>
                        </select>
                        <button
                          type="button"
                          disabled={!dirty || isBusy}
                          onClick={() => void handleSaveInvitationTier(inv)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C261F] hover:bg-[#13382E] disabled:opacity-45 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 text-[#DEC087]" />
                          <span>{isBusy ? 'Menyimpan...' : 'Simpan'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 4: GATE SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="bg-white rounded-2xl border border-[#0C261F]/12 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#0C261F]/10">
                <div>
                  <p className="text-sm font-semibold text-[#0C261F]">
                    Kunci Akses Penuh Website
                  </p>
                  <p className="text-xs text-[#0F1E1A]/60 mt-0.5 leading-relaxed">
                    Saat aktif, pengunjung hanya bisa melihat halaman depan, demo tamu, dan undangan yang sudah terbit. Studio & penyimpanan data terkunci hingga Anda menyetujuinya.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={requireApprovalDraft}
                    onChange={(e) => setRequireApprovalDraft(e.target.checked)}
                    className="w-5 h-5 accent-[#0C261F] rounded cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#0C261F]">
                    {requireApprovalDraft ? 'Aktif' : 'Nonaktif'}
                  </span>
                </label>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="config-wa"
                  className="block text-xs font-semibold text-[#0C261F]"
                >
                  Nomor WhatsApp Pemilik (untuk tombol konfirmasi)
                </label>
                <input
                  id="config-wa"
                  type="tel"
                  value={adminWaDraft}
                  onChange={(e) => setAdminWaDraft(e.target.value)}
                  maxLength={ACCESS_LIMITS.adminContactWaMax}
                  placeholder="Contoh: 0812-3456-7890"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0C261F]/15 bg-[#F8F6F1]/50 text-sm focus:outline-none focus:border-[#0C261F] focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="config-message"
                  className="block text-xs font-semibold text-[#0C261F]"
                >
                  Pesan di Halaman Kunci Akses
                </label>
                <textarea
                  id="config-message"
                  rows={3}
                  value={gateMessageDraft}
                  onChange={(e) => setGateMessageDraft(e.target.value)}
                  maxLength={ACCESS_LIMITS.gateMessageMax}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0C261F]/15 bg-[#F8F6F1]/50 text-sm focus:outline-none focus:border-[#0C261F] focus:bg-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0C261F] hover:bg-[#13382E] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4 text-[#DEC087]" />
                <span>{savingConfig ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
