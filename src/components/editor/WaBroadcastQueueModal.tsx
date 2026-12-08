import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  MessageCircle,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import type { GuestItem } from '../../types/invitation';
import { buildPublicShareUrl } from '../../utils/cloudSync';
import { buildWhatsAppMessage, buildWhatsAppShareUrl } from '../../utils/validators';
import { useModalA11y } from '../../hooks/useModalA11y';

interface WaBroadcastQueueModalProps {
  open: boolean;
  slug: string;
  template: string;
  guests: GuestItem[];
  onMarkGuestSent: (guestId: string) => void;
  onClose: () => void;
}

export const WaBroadcastQueueModal: React.FC<WaBroadcastQueueModalProps> = ({
  open,
  slug,
  template,
  guests,
  onMarkGuestSent,
  onClose,
}) => {
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useModalA11y(open, onClose);

  const pendingGuests = useMemo(() => {
    const unsent = guests.filter((g) => !g.sent && !skippedIds.includes(g.id));
    if (unsent.length > 0) return unsent;
    return guests.filter((g) => !g.sent);
  }, [guests, skippedIds]);

  const sentCount = guests.filter((g) => g.sent).length;
  const progressPercent = guests.length > 0 ? Math.round((sentCount / guests.length) * 100) : 100;
  const currentGuest = pendingGuests[0] ?? null;

  if (!open) return null;

  const currentShareUrl = currentGuest
    ? buildPublicShareUrl(slug, currentGuest.name, {
        tableLabel: currentGuest.tableLabel,
        isVip: currentGuest.isVip,
      })
    : '';

  const baseMessage = currentGuest
    ? buildWhatsAppMessage(template, currentGuest.name, currentShareUrl)
    : '';

  const personalizedMessage =
    currentGuest && (currentGuest.tableLabel || currentGuest.isVip)
      ? `${baseMessage}\n\n${
          currentGuest.isVip ? '⭐ Status: Tamu Kehormatan VIP\n' : ''
        }${currentGuest.tableLabel ? `🪑 Penempatan Tempat Duduk: ${currentGuest.tableLabel}` : ''}`.trim()
      : baseMessage;

  const waUrl = currentGuest
    ? buildWhatsAppShareUrl(currentGuest.phone, personalizedMessage)
    : '#';

  const handleCopyAndMarkSent = async () => {
    if (!currentGuest) return;
    try {
      await navigator.clipboard.writeText(personalizedMessage);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedId(currentGuest.id);
    onMarkGuestSent(currentGuest.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Antrean Siaran WhatsApp 1-Klik"
      data-testid="wa-broadcast-queue-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#DFD7C8] bg-[#FAF8F3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5DEC9] bg-[#0C3227] px-6 py-4 text-[#FAF6EE]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#E5C882] uppercase">
                Distribusi Undangan Personal
              </p>
              <h2 className="font-serif text-lg font-semibold">
                Antrean Siaran WhatsApp 1-Klik
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/75 transition hover:bg-white/10 hover:text-white"
            aria-label="Tutup antrean WA"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="border-b border-[#E5DEC9] bg-white px-6 py-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A5247]">
            <span>
              Terkirim: <strong className="text-[#0C3227]">{sentCount}</strong> dari{' '}
              <strong>{guests.length}</strong> tamu
            </span>
            <span className="font-semibold text-[#0C3227]">{progressPercent}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ECE6D9]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0C3227] to-[#C8A252] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {!currentGuest ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-serif text-xl font-semibold text-[#1A1815]">
                Semua Undangan Sudah Terkirim!
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-[#6B6358]">
                Seluruh {guests.length} tamu di daftar Anda sudah ditandai terkirim. Anda dapat menambah tamu baru kapan saja.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-xl bg-[#0C3227] px-5 py-2.5 text-sm font-semibold text-[#FAF6EE] transition hover:bg-[#144738]"
              >
                Kembali ke Studio
              </button>
            </div>
          ) : (
            <>
              {/* Active Guest Card */}
              <div className="rounded-2xl border border-[#DFD7C8] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#8B7D68] uppercase">
                      Tamu Berikutnya ({pendingGuests.length} tersisa)
                    </p>
                    <h3
                      data-testid="wa-queue-guest-name"
                      className="mt-0.5 font-serif text-xl font-semibold text-[#1A1815]"
                    >
                      {currentGuest.name}
                    </h3>
                    <p className="text-xs text-[#6B6358]">
                      {currentGuest.group} · {currentGuest.phone || 'Nomor belum diisi'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {currentGuest.isVip && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C8A252]/20 px-2.5 py-1 text-[11px] font-bold text-[#7D5B1A]">
                        <Crown className="h-3 w-3" />
                        VIP
                      </span>
                    )}
                    {currentGuest.tableLabel && (
                      <span className="rounded-full bg-[#0C3227]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0C3227]">
                        {currentGuest.tableLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Message Preview */}
              <div className="rounded-2xl border border-[#DFD7C8] bg-[#F3F8F5] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#0C3227] uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-[#C8A252]" />
                  Pratinjau Pesan WhatsApp Personal
                </div>
                <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#222B26]">
                  {personalizedMessage}
                </pre>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="wa-queue-send-next"
                  onClick={() => onMarkGuestSent(currentGuest.id)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16794B] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#12623D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Buka WhatsApp &amp; Lanjut Tamu Berikutnya
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="wa-queue-copy-sent"
                    onClick={() => void handleCopyAndMarkSent()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0C3227]/25 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0C3227] transition hover:bg-[#0C3227]/5"
                  >
                    {copiedId === currentGuest.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Salin &amp; Tandai Terkirim
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSkippedIds((prev) =>
                        prev.includes(currentGuest.id) ? prev : [...prev, currentGuest.id]
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD7C8] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#5E5549] transition hover:bg-[#F3EFE6]"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Lewati Sementara
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
