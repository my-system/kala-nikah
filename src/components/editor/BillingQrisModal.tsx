import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, QrCode, ShieldCheck, Tag, X } from 'lucide-react';
import type { TierId, VoucherLead } from '../../types/invitation';
import { PRICING_PLANS } from '../../data/themes';
import { formatRupiah } from '../../utils/colorMatcher';
import { useModalA11y } from '../../hooks/useModalA11y';

interface BillingQrisModalProps {
  open: boolean;
  currentTier: TierId;
  projectSlug: string;
  isAdmin?: boolean;
  adminContactWa?: string;
  voucherLead: VoucherLead | null;
  onClose: () => void;
  onPaymentSuccess: (nextTier: TierId, paidAmount: number) => void;
}

const PAID_PLANS = PRICING_PLANS.filter((p) => p.id !== 'trial');

function buildPaymentWaUrl(
  adminContactWa: string,
  slug: string,
  planName: string,
  finalAmount: number,
  voucherApplied: boolean
): string | null {
  const digits = adminContactWa.replace(/\D/g, '');
  if (digits.length < 8) return null;
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const voucherNote = voucherApplied ? ' (Voucher KALANIKAH20)' : '';
  const message = `Halo admin KalaNikah, saya ingin mengaktifkan paket *${planName}*${voucherNote} sebesar *${formatRupiah(
    finalAmount
  )}* untuk undangan */u/${slug}*. Berikut konfirmasi pembayaran QRIS saya.`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export const BillingQrisModal: React.FC<BillingQrisModalProps> = ({
  open,
  currentTier,
  projectSlug,
  isAdmin = false,
  adminContactWa = '',
  voucherLead,
  onClose,
  onPaymentSuccess,
}) => {
  const [selectedTier, setSelectedTier] = useState<TierId>(
    currentTier === 'trial' ? 'premium' : currentTier
  );
  const [voucherInput, setVoucherInput] = useState(voucherLead?.code || '');
  const [voucherApplied, setVoucherApplied] = useState(Boolean(voucherLead));
  const [voucherMsg, setVoucherMsg] = useState<string | null>(
    voucherLead ? `Voucher ${voucherLead.code} (Diskon 20%) aktif otomatis.` : null
  );
  const [processing, setProcessing] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useModalA11y(open, onClose);

  useEffect(() => {
    if (!open) return;
    setCopiedSummary(false);
    if (voucherLead) {
      setVoucherInput(voucherLead.code);
      setVoucherApplied(true);
      setVoucherMsg(`Voucher ${voucherLead.code} (Diskon 20%) aktif otomatis.`);
    }
  }, [open, voucherLead]);

  if (!open) return null;

  const activePlan =
    PAID_PLANS.find((p) => p.id === selectedTier) || PAID_PLANS[1];
  const discountAmount = voucherApplied ? Math.round(activePlan.priceAmount * 0.2) : 0;
  const finalAmount = Math.max(0, activePlan.priceAmount - discountAmount);
  const waConfirmUrl = buildPaymentWaUrl(
    adminContactWa,
    projectSlug,
    activePlan.name,
    finalAmount,
    voucherApplied
  );

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (code === 'KALANIKAH20') {
      setVoucherApplied(true);
      setVoucherMsg('Voucher KALANIKAH20 berhasil diterapkan · Hemat 20%!');
    } else {
      setVoucherApplied(false);
      setVoucherMsg('Kode voucher tidak dikenali. Gunakan KALANIKAH20 untuk diskon 20%.');
    }
  };

  const handleActivateTier = () => {
    setProcessing(true);
    window.setTimeout(() => {
      setProcessing(false);
      onPaymentSuccess(selectedTier, finalAmount);
      onClose();
    }, 350);
  };

  const handleCopyInvoiceDetails = async () => {
    const text = `Konfirmasi Paket KalaNikah\nUndangan: /u/${projectSlug}\nPaket: ${activePlan.name}\nTotal: ${formatRupiah(
      finalAmount
    )}${voucherApplied ? ' (Voucher KALANIKAH20)' : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="billing-qris-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-neutral-200 bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="billing-qris-title" className="truncate text-sm font-semibold text-neutral-950">
                Aktivasi Paket &amp; Pembayaran QRIS
              </h2>
              <p className="truncate text-[11px] text-neutral-500">
                Undangan /{projectSlug} · Sekali bayar aktif di Cloud
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup jendela pembayaran QRIS"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Tier Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-neutral-900">
              1. Pilih Paket Undangan
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {PAID_PLANS.map((plan) => {
                const active = selectedTier === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedTier(plan.id)}
                    className={`flex min-h-[68px] flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-emerald-800 bg-emerald-50/55 ring-1 ring-emerald-800/20'
                        : 'border-neutral-200 bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-neutral-950">{plan.name}</span>
                      {active && <Check className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />}
                    </div>
                    <div className="mt-1">
                      <span className="block text-sm font-bold text-emerald-950 tabular-nums">
                        {plan.priceLabel}
                      </span>
                      <span className="block text-[10px] text-neutral-500">{plan.period}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voucher Code */}
          <div className="rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3.5 space-y-2">
            <label htmlFor="billing-voucher-code" className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
              <Tag className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>Kode Voucher Diskon (Opsional)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="billing-voucher-code"
                type="text"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value)}
                placeholder="KALANIKAH20"
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3 font-mono text-xs uppercase text-neutral-900 focus:border-emerald-800 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyVoucher}
                className="min-h-[44px] shrink-0 rounded-xl border border-emerald-800/25 bg-white px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 whitespace-nowrap"
              >
                Pakai
              </button>
            </div>
            {voucherMsg && (
              <p className={`text-[11px] ${voucherApplied ? 'text-emerald-800' : 'text-amber-700'}`}>
                {voucherMsg}
              </p>
            )}
          </div>

          {/* QRIS Card */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {/* Crisp inline SVG QRIS */}
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3">
                <span className="mb-1.5 text-[10px] font-bold tracking-widest text-neutral-800">
                  QRIS · STANDAR NASIONAL
                </span>
                <svg
                  viewBox="0 0 100 100"
                  className="h-28 w-28 text-neutral-950"
                  role="img"
                  aria-label="Kode QRIS pembayaran KalaNikah"
                >
                  <rect width="100" height="100" fill="#FFFFFF" />
                  {/* Finder patterns */}
                  <rect x="6" y="6" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
                  <rect x="13" y="13" width="10" height="10" fill="currentColor" />
                  <rect x="70" y="6" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
                  <rect x="77" y="13" width="10" height="10" fill="currentColor" />
                  <rect x="6" y="70" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
                  <rect x="13" y="77" width="10" height="10" fill="currentColor" />
                  {/* Encoded modules */}
                  <path
                    d="M38 8h6v6h-6zm12 0h6v12h-6zm-12 12h6v6h-6zm20 6h6v6h-6zM8 38h12v6H8zm18 0h10v6H26zm16 0h12v6H42zm18 0h10v6H60zm18 0h16v6H78zM14 50h10v6H14zm18 0h6v12h-6zm12 0h12v6H44zm18 0h6v6h-6zm12 0h16v6H74zM38 68h10v6H38zm16 0h12v6H54zm18 0h12v6H72zM38 80h6v12h-6zm12 4h14v8H50zm22-4h8v12h-8zm14 4h8v8h-8z"
                    fill="currentColor"
                  />
                </svg>
                <span className="mt-1.5 text-[10px] text-neutral-500">
                  NMID: ID10260089412
                </span>
              </div>

              {/* Payment Summary */}
              <div className="w-full min-w-0 flex-1 space-y-2 text-xs">
                <p className="font-semibold text-neutral-950">Ringkasan Tagihan</p>
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Paket {activePlan.name}</span>
                  <span className="tabular-nums">{formatRupiah(activePlan.priceAmount)}</span>
                </div>
                {voucherApplied && (
                  <div className="flex items-center justify-between text-emerald-800">
                    <span>Diskon Voucher (20%)</span>
                    <span className="tabular-nums">-{formatRupiah(discountAmount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-neutral-200 pt-2 text-sm font-bold text-neutral-950">
                  <span>Total Bayar</span>
                  <span className="tabular-nums text-emerald-950">{formatRupiah(finalAmount)}</span>
                </div>
                <p className="flex items-start gap-1.5 pt-1 text-[11px] leading-relaxed text-neutral-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-800" aria-hidden="true" />
                  <span>
                    {isAdmin
                      ? 'Mode Pemilik: aktivasi langsung memperbarui paket permanen di Cloud Firestore.'
                      : 'Setelah membayar, konfirmasikan ke pemilik KalaNikah agar paket aktif permanen di Cloud dan otomatis terbuka di Studio Anda.'}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="space-y-2 border-t border-neutral-200 px-5 py-3.5">
          {isAdmin ? (
            <button
              type="button"
              disabled={processing}
              onClick={handleActivateTier}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {processing
                  ? 'Menyimpan paket ke Cloud...'
                  : `Aktifkan Paket ${activePlan.name} Permanen di Cloud`}
              </span>
            </button>
          ) : (
            <>
              {waConfirmUrl ? (
                <a
                  href={waConfirmUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Konfirmasi Pembayaran via WhatsApp ({formatRupiah(finalAmount)})
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleCopyInvoiceDetails()}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  {copiedSummary ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {copiedSummary
                      ? 'Detail Tagihan Disalin — Kirim ke Pemilik KalaNikah'
                      : `Salin Detail Konfirmasi Paket (${formatRupiah(finalAmount)})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={handleActivateTier}
                className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-[11px] font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                <span>
                  {processing
                    ? 'Membuka pratinjau paket...'
                    : `Coba Pratinjau Fitur ${activePlan.name} (Sementara di Browser)`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
