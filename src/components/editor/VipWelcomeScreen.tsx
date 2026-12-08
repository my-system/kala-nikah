import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Maximize2,
  Minimize2,
  QrCode,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { GuestItem } from '../../types/invitation';
import { generateGuestQrToken, parseGuestCheckInInput } from '../../utils/qrCheckIn';
import { useModalA11y } from '../../hooks/useModalA11y';

interface VipWelcomeScreenProps {
  open: boolean;
  slug: string;
  groomName: string;
  brideName: string;
  eventDateLabel: string;
  venueLabel: string;
  guests: GuestItem[];
  highlightedGuest?: GuestItem | null;
  onCheckInGuest: (guestId: string, checkedInAt: string) => void;
  onClose: () => void;
}

export const VipWelcomeScreen: React.FC<VipWelcomeScreenProps> = ({
  open,
  slug,
  groomName,
  brideName,
  eventDateLabel,
  venueLabel,
  guests,
  highlightedGuest,
  onCheckInGuest,
  onClose,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [activeGuestId, setActiveGuestId] = useState<string | null>(highlightedGuest?.id ?? null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useModalA11y(open, onClose);

  const recentArrivals = useMemo(() => {
    return guests
      .filter((g) => Boolean(g.checkedInAt))
      .sort((a, b) => (b.checkedInAt || '').localeCompare(a.checkedInAt || ''));
  }, [guests]);

  const featuredGuest = useMemo(() => {
    if (activeGuestId) {
      const found = guests.find((g) => g.id === activeGuestId);
      if (found) return found;
    }
    if (highlightedGuest) {
      const synced = guests.find((g) => g.id === highlightedGuest.id);
      if (synced) return synced;
      return highlightedGuest;
    }
    return recentArrivals[0] ?? guests.find((g) => g.isVip) ?? guests[0] ?? null;
  }, [activeGuestId, guests, highlightedGuest, recentArrivals]);

  if (!open) return null;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be restricted in iframe previews
    }
  };

  const handleQuickScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickInput.trim();
    if (!raw) return;
    const parsed = parseGuestCheckInInput(raw);
    const matched = guests.find((g) => {
      const token = (g.qrToken || generateGuestQrToken(slug, g.name)).toUpperCase();
      if (parsed.token && token === parsed.token.toUpperCase()) return true;
      if (token === raw.toUpperCase()) return true;
      return g.name.toLowerCase().includes(raw.toLowerCase());
    });
    if (matched) {
      if (!matched.checkedInAt) {
        onCheckInGuest(matched.id, new Date().toISOString());
      }
      setActiveGuestId(matched.id);
      setQuickInput('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col justify-between overflow-y-auto bg-[radial-gradient(circle_at_top,#15493A_0%,#09241C_52%,#051510_100%)] text-[#FAF6EE]"
      role="dialog"
      aria-modal="true"
      aria-label="Layar Sambutan VIP Resepsi"
      data-testid="vip-welcome-screen"
    >
      {/* Decorative hairline frame */}
      <div className="pointer-events-none fixed inset-4 rounded-3xl border border-[#C8A252]/25" />

      {/* Top Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-8 pt-7">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.28em] text-[#E5C882] uppercase">
            Layar Sambutan Tamu · The Wedding of
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-wide text-[#FAF6EE] sm:text-3xl">
            {groomName} &amp; {brideName}
          </h1>
          <p className="mt-0.5 text-xs text-white/65">
            {eventDateLabel} · {venueLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[#C8A252]/30 bg-white/5 px-3.5 py-2 text-xs">
            <Users className="h-4 w-4 text-[#E5C882]" />
            <span>
              Tamu Hadir:{' '}
              <strong className="text-[#E5C882]">
                {recentArrivals.length} / {guests.length}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Keluar Penuh' : 'Layar Penuh'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            data-testid="vip-screen-close-btn"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
            Tutup
          </button>
        </div>
      </header>

      {/* Center Hero Welcome Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-8 py-8 text-center">
        {featuredGuest ? (
          <div className="w-full rounded-[32px] border border-[#C8A252]/40 bg-white/[0.04] px-8 py-12 shadow-[0_32px_90px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {featuredGuest.isVip && (
                <span
                  data-testid="vip-welcome-badge"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E5C882] to-[#C8A252] px-4 py-1 text-xs font-bold tracking-[0.18em] text-[#11241D] uppercase shadow-lg"
                >
                  <Crown className="h-3.5 w-3.5" />
                  Tamu Kehormatan VIP
                </span>
              )}
              {featuredGuest.checkedInAt && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Check-in Terverifikasi
                </span>
              )}
            </div>

            <p className="mt-6 text-sm font-medium tracking-[0.26em] text-[#E5C882] uppercase">
              Selamat Datang &amp; Terima Kasih Atas Kehadiran Anda
            </p>

            <h2
              data-testid="vip-welcome-guest-name"
              className="mt-4 font-serif text-4xl font-semibold leading-tight text-[#FAF6EE] sm:text-6xl"
            >
              {featuredGuest.name}
            </h2>

            <p className="mt-3 text-base text-white/75">{featuredGuest.group}</p>

            {featuredGuest.tableLabel && (
              <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-[#E5C882]/50 bg-[#0F3C2F] px-6 py-3.5 shadow-xl">
                <Sparkles className="h-5 w-5 text-[#E5C882]" />
                <div className="text-left">
                  <p className="text-[10px] font-semibold tracking-[0.22em] text-[#E5C882]/85 uppercase">
                    Silakan Menuju Tempat Duduk
                  </p>
                  <p
                    data-testid="vip-welcome-table-label"
                    className="font-serif text-2xl font-semibold text-[#FAF6EE]"
                  >
                    {featuredGuest.tableLabel}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-lg text-white/70">Menunggu tamu pertama melakukan check-in...</p>
        )}
      </main>

      {/* Bottom Ticker & Quick Reception Desk Bar */}
      <footer className="relative z-10 border-t border-white/10 bg-black/25 px-8 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold tracking-wider text-[#E5C882] uppercase">
              Kedatangan Terbaru:
            </span>
            {recentArrivals.length === 0 ? (
              <span className="text-white/60">Belum ada tamu check-in hari ini.</span>
            ) : (
              recentArrivals.slice(0, 4).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGuestId(g.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 transition ${
                    featuredGuest?.id === g.id
                      ? 'border-[#E5C882] bg-[#C8A252]/20 text-[#FAF6EE]'
                      : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                  }`}
                >
                  {g.isVip && <Crown className="h-3 w-3 text-[#E5C882]" />}
                  <span>{g.name}</span>
                  {g.tableLabel && <span className="text-[#E5C882]/85">· {g.tableLabel}</span>}
                </button>
              ))
            )}
          </div>

          <form onSubmit={handleQuickScanSubmit} className="flex items-center gap-2">
            <div className="relative">
              <QrCode className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#E5C882]" />
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Scan USB barcode / ketik nama..."
                className="w-56 rounded-xl border border-white/20 bg-white/10 py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-white/50 outline-none focus:border-[#E5C882]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#C8A252] px-3.5 py-1.5 text-xs font-semibold text-[#11241D] transition hover:bg-[#D8B669]"
            >
              Sambut
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};
