import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Eye,
  Lock,
  LogOut,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  ACCESS_LIMITS,
  buildOwnerWhatsAppUrl,
  type AccessControlConfig,
  type AccessDecision,
  type AccessRequestRecord,
} from '../utils/accessControl';

interface AccessGateScreenProps {
  decision: AccessDecision;
  config: AccessControlConfig;
  request: AccessRequestRecord | null;
  user: {
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
  } | null;
  authBusy: boolean;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSubmitRequest: (input: { whatsapp: string; note: string }) => Promise<void>;
  onBackToLanding: () => void;
  onOpenGuestDemo: () => void;
}

function formatDateTimeId(iso?: string | null): string {
  if (!iso) return 'Baru saja';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export const AccessGateScreen: React.FC<AccessGateScreenProps> = ({
  decision,
  config,
  request,
  user,
  authBusy,
  onGoogleSignIn,
  onSignOut,
  onSubmitRequest,
  onBackToLanding,
  onOpenGuestDemo,
}) => {
  const [whatsapp, setWhatsapp] = useState(request?.whatsapp ?? '');
  const [note, setNote] = useState(request?.note ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedFlash, setSubmittedFlash] = useState(false);

  const ownerWaUrl = buildOwnerWhatsAppUrl(
    config.adminContactWa,
    user?.email,
    user?.displayName
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await onSubmitRequest({ whatsapp, note });
      setSubmittedFlash(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal mengirim permintaan akses.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInClick = async () => {
    setErrorMessage(null);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    }
  };

  const isPending = decision.state === 'pending';
  const isRejected = decision.state === 'rejected';
  const isRevoked = decision.state === 'revoked';
  const isUnauthenticated = decision.state === 'unauthenticated';
  const canFillForm = decision.canSubmitRequest || decision.canResubmitRequest;

  const statusTone = isPending
    ? {
        iconBg: 'bg-amber-50 border-amber-200/80 text-amber-800',
        Icon: Clock3,
        eyebrow: 'MENUNGGU PERSETUJUAN',
        title: 'Permintaan Akses Anda Sedang Ditinjau',
        subtitle:
          'Pemilik KalaNikah akan mengaktifkan akun Anda. Begitu disetujui, halaman Studio akan terbuka secara otomatis.',
      }
    : isRevoked
    ? {
        iconBg: 'bg-rose-50 border-rose-200/80 text-rose-800',
        Icon: ShieldAlert,
        eyebrow: 'AKSES DINONAKTIFKAN',
        title: 'Akses Studio Akun Ini Sedang Tidak Aktif',
        subtitle:
          'Pemilik telah menonaktifkan akses Studio untuk akun ini. Hubungi pemilik apabila Anda memerlukan aktivasi kembali.',
      }
    : isRejected
    ? {
        iconBg: 'bg-rose-50 border-rose-200/80 text-rose-800',
        Icon: ShieldAlert,
        eyebrow: 'PERLU KONFIRMASI ULANG',
        title: 'Permintaan Akses Belum Disetujui',
        subtitle:
          'Anda dapat melengkapi informasi atau catatan lalu mengajukan permintaan akses kembali.',
      }
    : isUnauthenticated
    ? {
        iconBg: 'bg-[#0C261F]/8 border-[#0C261F]/15 text-[#0C261F]',
        Icon: Lock,
        eyebrow: 'AKSES TERBATAS',
        title: 'Akses Penuh Studio Memerlukan Persetujuan',
        subtitle: config.gateMessage,
      }
    : {
        iconBg: 'bg-[#0C261F]/8 border-[#0C261F]/15 text-[#0C261F]',
        Icon: Sparkles,
        eyebrow: 'AKTIVASI AKUN STUDIO',
        title: 'Ajukan Akses Penuh ke Pemilik',
        subtitle: config.gateMessage,
      };

  const StatusIcon = statusTone.Icon;

  return (
    <div
      data-testid="access-gate-screen"
      data-gate-state={decision.state}
      className="min-h-screen bg-[#F8F6F1] text-[#0F1E1A] flex flex-col"
    >
      {/* Top minimal bar */}
      <header className="w-full border-b border-[#0C261F]/10 bg-[#F8F6F1]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#0C261F] hover:text-[#9F7B38] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <button
            type="button"
            onClick={onOpenGuestDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#0C261F] border border-[#0C261F]/15 bg-white hover:bg-[#0C261F] hover:text-white transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Lihat Contoh Tamu</span>
          </button>
        </div>
      </header>

      {/* Main centered editorial gate */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-[#0C261F]/12 shadow-[0_24px_60px_-24px_rgba(12,38,31,0.16)] overflow-hidden">
          {/* Subtle gold accent top bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0C261F] via-[#DEC087] to-[#0C261F]" />

          <div className="p-6 sm:p-8 space-y-6">
            {/* Status header */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${statusTone.iconBg}`}
                >
                  <StatusIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.18em] text-[#9F7B38] uppercase">
                    {statusTone.eyebrow}
                  </p>
                  <p className="text-xs text-[#0F1E1A]/55">KalaNikah Studio</p>
                </div>
              </div>

              <h1 className="font-serif text-2xl sm:text-[28px] leading-tight text-[#0C261F]">
                {statusTone.title}
              </h1>
              <p className="text-sm leading-relaxed text-[#0F1E1A]/70">
                {statusTone.subtitle}
              </p>
            </div>

            {/* Signed-in account summary */}
            {user?.email && (
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F8F6F1] border border-[#0C261F]/10">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Akun Google'}
                      className="w-9 h-9 rounded-full object-cover border border-[#0C261F]/15 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#0C261F] text-[#DEC087] flex items-center justify-center text-sm font-semibold shrink-0">
                      {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0C261F] truncate">
                      {user.displayName || 'Akun Google'}
                    </p>
                    <p className="text-xs text-[#0F1E1A]/60 truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#0F1E1A]/70 hover:text-rose-700 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Ganti Akun</span>
                </button>
              </div>
            )}

            {/* Admin note callout if rejected or revoked */}
            {(isRejected || isRevoked) && request?.adminNote && (
              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/70 text-sm text-rose-900">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 mb-1">
                  Catatan Pemilik
                </p>
                <p className="leading-relaxed">{request.adminNote}</p>
              </div>
            )}

            {/* Error alert */}
            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            {/* Flash confirmation */}
            {submittedFlash && isPending && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Permintaan akses terkirim. Anda akan langsung masuk ke Studio begitu pemilik menyetujuinya.</span>
              </div>
            )}

            {/* STATE 1: Unauthenticated -> Google Sign-In */}
            {isUnauthenticated && (
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleSignInClick()}
                  disabled={authBusy}
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#0C261F] hover:bg-[#13382E] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.86-3c-.98.66-2.23 1.06-3.42 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                  </svg>
                  <span>{authBusy ? 'Memverifikasi akun...' : 'Masuk dengan Google'}</span>
                </button>
                <p className="text-[11px] text-center text-[#0F1E1A]/55 leading-relaxed">
                  Sudah mendapat persetujuan dari pemilik? Masuk dengan email Google yang didaftarkan untuk langsung membuka Studio.
                </p>
              </div>
            )}

            {/* STATE 2: Signed in, needs request OR rejected (can resubmit) */}
            {canFillForm && (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="access-whatsapp"
                    className="block text-xs font-semibold text-[#0C261F]"
                  >
                    Nomor WhatsApp <span className="font-normal text-[#0F1E1A]/45">(opsional)</span>
                  </label>
                  <input
                    id="access-whatsapp"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    maxLength={ACCESS_LIMITS.whatsappMax}
                    placeholder="Contoh: 0812-3456-7890"
                    className="w-full px-4 py-3 rounded-2xl border border-[#0C261F]/15 bg-[#F8F6F1]/60 text-sm text-[#0F1E1A] placeholder:text-[#0F1E1A]/35 focus:outline-none focus:border-[#0C261F] focus:bg-white transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="access-note"
                    className="block text-xs font-semibold text-[#0C261F]"
                  >
                    Catatan untuk Pemilik <span className="font-normal text-[#0F1E1A]/45">(opsional)</span>
                  </label>
                  <textarea
                    id="access-note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={ACCESS_LIMITS.noteMax}
                    placeholder="Contoh: Nama pasangan atau kebutuhan undangan Anda..."
                    className="w-full px-4 py-3 rounded-2xl border border-[#0C261F]/15 bg-[#F8F6F1]/60 text-sm text-[#0F1E1A] placeholder:text-[#0F1E1A]/35 focus:outline-none focus:border-[#0C261F] focus:bg-white transition-colors resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#0C261F] hover:bg-[#13382E] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Mengirim permintaan...'
                      : isRejected
                      ? 'Ajukan Ulang Akses Penuh'
                      : 'Ajukan Akses Penuh'}
                  </span>
                </button>
              </form>
            )}

            {/* STATE 3: Pending waiting panel */}
            {isPending && request && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-2 text-xs text-amber-950">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-900">Status Permintaan</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                      Menunggu Persetujuan
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-amber-900/75">
                    <span>Diajukan pada</span>
                    <span>{formatDateTimeId(request.updatedAt || request.createdAt)}</span>
                  </div>
                  {request.whatsapp && (
                    <div className="flex items-center justify-between gap-2 text-amber-900/75">
                      <span>WhatsApp</span>
                      <span>{request.whatsapp}</span>
                    </div>
                  )}
                  {request.note && (
                    <div className="pt-1.5 border-t border-amber-200/60 text-amber-900/80">
                      “{request.note}”
                    </div>
                  )}
                </div>

                {ownerWaUrl && (
                  <a
                    href={ownerWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#0C261F] hover:bg-[#13382E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#DEC087]" />
                    <span>Konfirmasi ke Pemilik via WhatsApp</span>
                  </a>
                )}
              </div>
            )}

            {/* STATE 4: Revoked optional WA contact */}
            {isRevoked && ownerWaUrl && (
              <a
                href={ownerWaUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 px-5 rounded-2xl bg-[#0C261F] hover:bg-[#13382E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#DEC087]" />
                <span>Hubungi Pemilik via WhatsApp</span>
              </a>
            )}

            {/* Footer hint */}
            <div className="pt-2 border-t border-[#0C261F]/8 flex items-center justify-between gap-3 text-xs text-[#0F1E1A]/55">
              <span>Tamu undangan tetap bisa membuka tautan undangan tanpa login.</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
