import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Crown, Download, QrCode, X } from 'lucide-react';
import type { InvitationLanguage } from '../../types/invitation';
import { buildGuestCheckInPayload, generateGuestQrToken } from '../../utils/qrCheckIn';
import { formatIndonesianDate } from '../../utils/validators';
import { getGuestCopy } from '../../utils/i18n';
import { useModalA11y } from '../../hooks/useModalA11y';

interface GuestQrPassModalProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  guestName: string;
  coupleTitle: string;
  eventDate: string;
  venueShort: string;
  tableLabel?: string;
  isVip?: boolean;
  language?: InvitationLanguage;
}

export const GuestQrPassModal: React.FC<GuestQrPassModalProps> = ({
  open,
  onClose,
  slug,
  guestName,
  coupleTitle,
  eventDate,
  venueShort,
  tableLabel,
  isVip = false,
  language = 'id',
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useModalA11y(open, onClose);

  const copy = getGuestCopy(language).qrPass;
  const token = useMemo(() => generateGuestQrToken(slug, guestName), [slug, guestName]);
  const qrPayload = useMemo(
    () => buildGuestCheckInPayload({ slug, guestName, token }),
    [slug, guestName, token]
  );

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#141A17',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [open, qrPayload]);

  if (!open) return null;

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleDownloadTicketPng = async () => {
    if (!qrDataUrl) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 1040;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No canvas');

      // Luxury ivory card background
      ctx.fillStyle = '#FAF8F3';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Emerald header band
      ctx.fillStyle = '#0C3227';
      ctx.fillRect(0, 0, canvas.width, 230);

      // Gold hairline border
      ctx.strokeStyle = '#C8A252';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

      ctx.fillStyle = '#E5C882';
      ctx.textAlign = 'center';
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(copy.eyebrow.toUpperCase(), canvas.width / 2, 84);

      ctx.fillStyle = '#FAF6EE';
      ctx.font = '600 50px Georgia, "Times New Roman", serif';
      ctx.fillText(coupleTitle, canvas.width / 2, 146);

      ctx.fillStyle = '#D5CFC3';
      ctx.font = '400 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `${formatIndonesianDate(eventDate)} · ${venueShort}`.slice(0, 56),
        canvas.width / 2,
        192
      );

      // QR image
      const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('QR load error'));
        el.src = qrDataUrl;
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(210, 278, 340, 340);
      ctx.drawImage(qrImg, 230, 298, 300, 300);

      // Guest info
      let curY = 678;
      if (isVip) {
        ctx.fillStyle = '#C8A252';
        ctx.fillRect(275, curY - 30, 210, 38);
        ctx.fillStyle = '#14251E';
        ctx.font = '700 18px system-ui, -apple-system, sans-serif';
        ctx.fillText(`★ ${copy.vipBadge}`, canvas.width / 2, curY - 5);
        curY += 42;
      }

      ctx.fillStyle = '#6A716C';
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(copy.guestLabel, canvas.width / 2, curY);

      ctx.fillStyle = '#14231C';
      ctx.font = '700 34px Georgia, "Times New Roman", serif';
      ctx.fillText(guestName.slice(0, 36), canvas.width / 2, curY + 46);

      if (tableLabel) {
        ctx.fillStyle = '#0C3227';
        ctx.font = '700 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${copy.tableLabel}: ${tableLabel}`, canvas.width / 2, curY + 94);
        curY += 44;
      }

      ctx.fillStyle = '#0C261F';
      ctx.font = '700 24px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(token, canvas.width / 2, curY + 106);

      ctx.fillStyle = '#626B65';
      ctx.font = '400 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(copy.subtitle.slice(0, 68), canvas.width / 2, canvas.height - 56);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `eticket-${slug}-${token.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Fallback: download raw QR PNG
      const link = document.createElement('a');
      link.href = qrDataUrl;
      link.download = `eticket-${slug}-${token.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.eyebrow}
      data-qr-pass-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#E5DEC9] bg-[#FAF8F3] p-6 text-center text-[#1B241F] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-[#5B635E] transition-colors hover:bg-black/5"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0C261F] text-[#E6C783]">
          <QrCode className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="mt-3 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A6331]">
          {copy.eyebrow}
        </p>
        <h3 className="mt-1 font-serif text-2xl font-semibold text-[#15241D]">
          {coupleTitle}
        </h3>
        <p className="mt-0.5 text-xs text-[#59635D]">
          {formatIndonesianDate(eventDate)} · {venueShort}
        </p>

        <div className="mt-4 rounded-2xl border border-[#E6DFCE] bg-white p-4 shadow-sm">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR check-in ${guestName}`}
              className="mx-auto h-44 w-44 rounded-lg"
            />
          ) : (
            <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-lg bg-[#F5F2EA] text-xs text-[#6F756F]">
              ...
            </div>
          )}

          {(isVip || tableLabel) && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {isVip && (
                <span
                  data-testid="qr-pass-vip-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-[#C8A252] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#14251E] uppercase"
                >
                  <Crown className="h-3 w-3" aria-hidden="true" />
                  {copy.vipBadge}
                </span>
              )}
              {tableLabel && (
                <span
                  data-testid="qr-pass-table-badge"
                  className="rounded-full bg-[#0C3227] px-2.5 py-0.5 text-[10px] font-semibold text-[#FAF6EE]"
                >
                  {tableLabel}
                </span>
              )}
            </div>
          )}

          <p className="mt-2.5 text-[11px] text-[#6A716C]">{copy.guestLabel}</p>
          <p className="mt-0.5 text-base font-semibold text-[#14231C]">{guestName}</p>
          <p
            data-qr-token={token}
            className="mt-1 font-mono text-xs font-semibold tracking-wider text-[#0C261F]"
          >
            {token}
          </p>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[#626B65]">
          {copy.instruction}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyToken}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D8D0BE] bg-white px-3 text-xs font-semibold text-[#1E2B24] transition-colors hover:bg-[#F3EFE6]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>{language === 'en' ? 'Copied' : 'Tersalin'}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'en' ? 'Copy Code' : 'Salin Kode'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadTicketPng()}
            disabled={!qrDataUrl || downloading}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0C261F] px-3 text-xs font-semibold text-[#FAF6EC] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{downloading ? '...' : copy.downloadButton.split(' ')[0] + ' PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
