import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Gift, Sparkles, X } from 'lucide-react';
import type { ThemeId, VoucherLead } from '../types/invitation';
import { THEME_MANIFESTS } from '../data/themes';
import { useModalA11y } from '../hooks/useModalA11y';

interface VoucherLeadModalProps {
  open: boolean;
  themeId: ThemeId;
  existingLead: VoucherLead | null;
  onClose: () => void;
  onClaimVoucher: (lead: VoucherLead) => void;
  onUseVoucherForNewInvite: (themeId: ThemeId) => void;
}

export const VoucherLeadModal: React.FC<VoucherLeadModalProps> = ({
  open,
  themeId,
  existingLead,
  onClose,
  onClaimVoucher,
  onUseVoucherForNewInvite,
}) => {
  const [contact, setContact] = useState(existingLead?.contact || '');
  const [error, setError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState<VoucherLead | null>(existingLead);
  const [copied, setCopied] = useState(false);

  useModalA11y(open, onClose);

  if (!open) return null;

  const theme = THEME_MANIFESTS[themeId] ?? THEME_MANIFESTS['minimalis-japandi'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = contact.trim();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
    const digits = clean.replace(/\D/g, '');
    const looksLikeWa = digits.length >= 9 && digits.length <= 15;

    if (!looksLikeEmail && !looksLikeWa) {
      setError('Masukkan nomor WhatsApp (misal 0812xxxx) atau email aktif Anda.');
      return;
    }

    setError(null);
    const nextLead: VoucherLead = {
      contact: clean,
      code: 'KALANIKAH20',
      discountPercent: 20,
      claimedAt: new Date().toISOString(),
    };
    setClaimed(nextLead);
    onClaimVoucher(nextLead);
  };

  const handleCopyCode = async () => {
    const code = claimed?.code || 'KALANIKAH20';
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = code;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        // Safely ignore clipboard failure in restricted browsers
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voucher-lead-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-3xl border border-neutral-200 bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <Gift className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="voucher-lead-title" className="text-sm font-semibold text-neutral-950">
                Simpan Tema &amp; Kunci Voucher 20%
              </h2>
              <p className="truncate text-[11px] text-neutral-500">
                Terinspirasi dari tema {theme.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup jendela voucher 20 persen"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {!claimed ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs leading-relaxed text-neutral-600">
                Suka tampilan undangan ini? Simpan tema{' '}
                <strong className="text-neutral-900">{theme.name}</strong> untuk rencana hari
                bahagia Anda dan kunci potongan harga <strong className="text-emerald-900">20%</strong>{' '}
                untuk semua paket KalaNikah.
              </p>

              <div>
                <label
                  htmlFor="voucher-lead-contact"
                  className="mb-1.5 block text-xs font-medium text-neutral-800"
                >
                  Nomor WhatsApp atau Email Anda
                </label>
                <input
                  id="voucher-lead-contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Contoh: 081234567890 atau nama@gmail.com"
                  className="w-full min-h-[46px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 text-sm text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                />
                {error && (
                  <p role="alert" className="mt-1.5 text-xs text-red-600">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Simpan Tema &amp; Ambil Voucher 20%</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-center">
                <p className="text-xs font-medium text-emerald-900">
                  Voucher 20% Anda Sudah Terkunci!
                </p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="font-mono text-xl font-bold tracking-wider text-emerald-950">
                    {claimed.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    aria-label="Salin kode voucher"
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-800/25 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-neutral-600">
                  Tersimpan untuk <strong className="text-neutral-800">{claimed.contact}</strong> ·
                  Tema {theme.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUseVoucherForNewInvite(themeId);
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                <span>Buat Undangan Pakai Tema &amp; Voucher Ini</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
