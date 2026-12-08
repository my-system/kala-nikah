import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  showGuideFallback?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  showGuideFallback = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-800/30 bg-emerald-50 font-semibold text-emerald-950 transition-colors hover:bg-emerald-100 whitespace-nowrap ${
          compact ? 'h-9 px-2.5 text-[11px]' : 'min-h-[42px] px-3.5 text-xs'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0 text-emerald-800" aria-hidden="true" />
        <span>Install Aplikasi</span>
      </button>
    );
  }

  if (isIOS || showGuideFallback) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-btn"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap ${
            compact ? 'h-9 px-2.5 text-[11px]' : 'min-h-[42px] px-3.5 text-xs'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0 text-emerald-800" aria-hidden="true" />
          <span>{isIOS ? 'Install di iOS' : 'Pasang Offline'}</span>
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Panduan pemasangan aplikasi KalaNikah"
            onClick={() => setShowGuide(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-2xl space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-950">
                    Pasang KalaNikah di Layar Utama
                  </h3>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Buka Studio &amp; QR Check-in lebih cepat bahkan saat sinyal gedung lemah.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup panduan"
                  onClick={() => setShowGuide(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {isIOS ? (
                <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700">
                  <li>
                    Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                  </li>
                  <li>
                    Gulir lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                  </li>
                  <li>
                    Ketuk <strong>Tambah</strong> untuk menjalankan KalaNikah seperti aplikasi native.
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700">
                  <li>
                    Buka menu browser (ikon titik tiga atau ikon pasang di bilah alamat).
                  </li>
                  <li>
                    Pilih <strong>Install KalaNikah</strong> / <strong>Tambahkan ke Layar Utama</strong>.
                  </li>
                  <li>
                    Daftar tamu &amp; QR Check-in otomatis tersimpan untuk akses offline hari-H.
                  </li>
                </ol>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] w-full rounded-xl bg-emerald-900 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
