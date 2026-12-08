import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Crown,
  MonitorPlay,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GuestItem } from '../../types/invitation';
import { generateGuestQrToken, parseGuestCheckInInput } from '../../utils/qrCheckIn';
import { useModalA11y } from '../../hooks/useModalA11y';

interface ReceptionScannerModalProps {
  open: boolean;
  slug: string;
  coupleLabel: string;
  guests: GuestItem[];
  onCheckInGuest: (guestId: string, checkedInAt: string) => void;
  onOpenVipScreen: (highlightGuest?: GuestItem) => void;
  onClose: () => void;
}

function playCheckInChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66]; // D5 -> A5 -> D6 warm bell triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.4);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore audio context autoplay errors
  }
}

export const ReceptionScannerModal: React.FC<ReceptionScannerModalProps> = ({
  open,
  slug,
  coupleLabel,
  guests,
  onCheckInGuest,
  onOpenVipScreen,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTokenRef = useRef<{ token: string; at: number }>({ token: '', at: 0 });

  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [manualInput, setManualInput] = useState('');
  const [scanResult, setScanResult] = useState<{
    status: 'success' | 'already' | 'not_found';
    guest?: GuestItem;
    message: string;
  } | null>(null);

  useModalA11y(open, onClose);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const processScannedPayload = useCallback(
    (rawPayload: string) => {
      const cleaned = rawPayload.trim();
      if (!cleaned) return;

      const parsed = parseGuestCheckInInput(cleaned);
      const upperRaw = cleaned.toUpperCase();
      const lowerRaw = cleaned.toLowerCase();

      const matched = guests.find((g) => {
        const expectedToken = (g.qrToken || generateGuestQrToken(slug, g.name)).toUpperCase();
        if (parsed.token && expectedToken === parsed.token.toUpperCase()) return true;
        if (expectedToken === upperRaw) return true;
        if (parsed.guestName && g.name.trim().toLowerCase() === parsed.guestName.trim().toLowerCase()) {
          return true;
        }
        return g.name.trim().toLowerCase() === lowerRaw;
      });

      if (!matched) {
        setScanResult({
          status: 'not_found',
          message: `Kode atau nama "${cleaned.slice(0, 42)}" tidak ditemukan di daftar tamu.`,
        });
        return;
      }

      if (matched.checkedInAt) {
        setScanResult({
          status: 'already',
          guest: matched,
          message: `${matched.name} sudah tercatat check-in sebelumnya.`,
        });
        return;
      }

      const checkedInAt = new Date().toISOString();
      onCheckInGuest(matched.id, checkedInAt);
      if (soundEnabled) {
        playCheckInChime();
      }
      setScanResult({
        status: 'success',
        guest: { ...matched, checkedInAt },
        message: `Check-in berhasil untuk ${matched.name}!`,
      });
    },
    [guests, onCheckInGuest, slug, soundEnabled]
  );

  const checkInExplicitGuest = useCallback(
    (guest: GuestItem) => {
      if (guest.checkedInAt) {
        setScanResult({
          status: 'already',
          guest,
          message: `${guest.name} sudah tercatat check-in sebelumnya.`,
        });
        return;
      }
      const checkedInAt = new Date().toISOString();
      onCheckInGuest(guest.id, checkedInAt);
      if (soundEnabled) {
        playCheckInChime();
      }
      setScanResult({
        status: 'success',
        guest: { ...guest, checkedInAt },
        message: `Check-in berhasil untuk ${guest.name}!`,
      });
    },
    [onCheckInGuest, soundEnabled]
  );

  const startCamera = useCallback(
    async (modeOverride?: 'environment' | 'user') => {
      const activeFacing = modeOverride ?? facingMode;
      stopCamera();
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState('error');
        setCameraError(
          'Kamera peramban tidak tersedia di perangkat ini. Gunakan pencarian manual atau simulasi QR di bawah.'
        );
        return;
      }

      setCameraState('starting');
      setCameraError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: activeFacing },
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      await video.play();
      setCameraState('active');

      const scanFrame = () => {
        const vid = videoRef.current;
        const canvas = canvasRef.current;
        if (vid && canvas && vid.readyState === vid.HAVE_ENOUGH_DATA) {
          const width = vid.videoWidth || 640;
          const height = vid.videoHeight || 480;
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vid, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (code?.data) {
              const now = Date.now();
              if (
                code.data !== lastTokenRef.current.token ||
                now - lastTokenRef.current.at > 2600
              ) {
                lastTokenRef.current = { token: code.data, at: now };
                processScannedPayload(code.data);
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraState('error');
      setCameraError(
        'Izin kamera tidak aktif atau kamera tidak terdeteksi. Anda tetap bisa scan dengan mengetik kode QR/nama tamu atau simulasi pindai.'
      );
    }
  }, [facingMode, processScannedPayload, stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCameraState('idle');
      return;
    }
    return () => {
      stopCamera();
    };
  }, [open, stopCamera]);

  if (!open) return null;

  const checkedInCount = guests.filter((g) => Boolean(g.checkedInAt)).length;
  const nextPendingGuest = guests.find((g) => !g.checkedInAt);
  const manualSearchNeedle = manualInput.trim().toLowerCase();
  const manualMatches = manualSearchNeedle
    ? guests
        .filter((g) => {
          const token = (g.qrToken || generateGuestQrToken(slug, g.name)).toLowerCase();
          return (
            g.name.toLowerCase().includes(manualSearchNeedle) ||
            token.includes(manualSearchNeedle)
          );
        })
        .slice(0, 6)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Kamera Scanner QR Resepsi"
      data-testid="reception-scanner-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#C8A252]/35 bg-[#FAF8F3] shadow-2xl">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#E7E0D3] bg-[#0C3227] px-5 py-4 text-[#FAF6EE]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C8A252]/20 text-[#E5C882]">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#E5C882] uppercase">
                Meja Penerima Tamu · {coupleLabel}
              </p>
              <h2 className="font-serif text-lg font-semibold">
                Kamera Scanner QR Check-in
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="rounded-lg border border-white/15 bg-white/10 p-2 text-[#FAF6EE] transition hover:bg-white/20"
              title={soundEnabled ? 'Matikan suara chime' : 'Aktifkan suara chime'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenVipScreen(scanResult?.guest)}
              data-testid="scanner-launch-vip-screen"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8A252] px-3 py-2 text-xs font-semibold text-[#13251E] transition hover:bg-[#D8B669]"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              Layar Sambutan VIP
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-white/75 transition hover:bg-white/10 hover:text-white"
              aria-label="Tutup scanner"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Camera Viewfinder */}
          <div className="relative overflow-hidden rounded-2xl border border-[#DDD5C7] bg-[#0B1915]">
            <div className="relative aspect-[16/10] w-full">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-0'}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {cameraState === 'active' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-44 w-44 rounded-2xl border-2 border-[#E5C882] shadow-[0_0_0_9999px_rgba(7,20,16,0.45)]">
                    <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-[#E5C882]" />
                  </div>
                </div>
              )}

              {cameraState !== 'active' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-[#FAF6EE]">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E5C882]/35 bg-[#12392D]">
                    {cameraState === 'error' ? (
                      <CameraOff className="h-7 w-7 text-[#E5C882]" />
                    ) : (
                      <QrCode className="h-7 w-7 text-[#E5C882]" />
                    )}
                  </div>
                  <p className="text-sm font-medium">
                    {cameraState === 'starting'
                      ? 'Menghubungkan ke kamera perangkat...'
                      : cameraError || 'Arahkan kamera ke E-Ticket QR milik tamu untuk check-in instan.'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      disabled={cameraState === 'starting'}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#C8A252] px-4 py-2 text-xs font-semibold text-[#10241D] transition hover:bg-[#D8B669] disabled:opacity-60"
                    >
                      <Camera className="h-4 w-4" />
                      {cameraState === 'starting' ? 'Membuka Kamera...' : 'Aktifkan Kamera QR'}
                    </button>
                    {nextPendingGuest && (
                      <button
                        type="button"
                        data-testid="scanner-demo-checkin-btn"
                        onClick={() =>
                          processScannedPayload(
                            nextPendingGuest.qrToken ||
                              generateGuestQrToken(slug, nextPendingGuest.name)
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-[#FAF6EE] transition hover:bg-white/20"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#E5C882]" />
                        Simulasi Scan: {nextPendingGuest.name}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {cameraState === 'active' && (
              <div className="flex items-center justify-between border-t border-white/10 bg-[#0A251D] px-4 py-2.5 text-xs text-white/80">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Kamera aktif — pindai QR E-Ticket tamu
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
                      setFacingMode(nextFacing);
                      void startCamera(nextFacing);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium hover:bg-white/20"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Balik Kamera
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setCameraState('idle');
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium hover:bg-white/20"
                  >
                    Hentikan
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Scan Result Feedback Card */}
          {scanResult && (
            <div
              data-testid="scanner-result-banner"
              className={`rounded-2xl border p-4 ${
                scanResult.status === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : scanResult.status === 'already'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-rose-300 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">{scanResult.message}</p>
                    {scanResult.guest && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-black/5 px-2 py-0.5 font-medium">
                          {scanResult.guest.group}
                        </span>
                        {scanResult.guest.isVip && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#C8A252] px-2 py-0.5 font-bold text-[#14251E]">
                            <Crown className="h-3 w-3" />
                            TAMU VIP
                          </span>
                        )}
                        {scanResult.guest.tableLabel && (
                          <span className="rounded-md bg-[#0C3227] px-2 py-0.5 font-semibold text-[#FAF6EE]">
                            {scanResult.guest.tableLabel}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {scanResult.guest && (
                  <button
                    type="button"
                    onClick={() => onOpenVipScreen(scanResult.guest)}
                    className="rounded-xl bg-[#0C3227] px-3 py-1.5 text-xs font-semibold text-[#FAF6EE] transition hover:bg-[#134637]"
                  >
                    Tampilkan di Layar TV
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Manual Token / Name Check-in Fallback */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualInput.trim()) return;
              if (manualMatches.length === 1) {
                checkInExplicitGuest(manualMatches[0]);
                setManualInput('');
                return;
              }
              processScannedPayload(manualInput);
              setManualInput('');
            }}
            className="rounded-2xl border border-[#E5DEC9] bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor="scanner-manual-input"
                className="text-xs font-semibold tracking-wide text-[#5C5346] uppercase"
              >
                Cari Manual Nama Tamu / Kode QR Token
              </label>
              <span className="text-xs font-semibold text-[#0C3227]">
                Hadir: {checkedInCount} / {guests.length} tamu
              </span>
            </div>
            <div className="mt-2 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8375]" />
                <input
                  id="scanner-manual-input"
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Contoh: Ibu Hj. Siti Aminah atau KN-XXXX..."
                  className="w-full rounded-xl border border-[#DFD7C8] bg-[#FAF8F3] py-2.5 pr-3 pl-9 text-sm text-[#1F1C18] outline-none focus:border-[#0C3227]"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#0C3227] px-4 py-2.5 text-xs font-semibold text-[#FAF6EE] transition hover:bg-[#134637]"
              >
                Check-in
              </button>
            </div>
            {manualMatches.length > 0 && (
              <div className="mt-2.5 divide-y divide-[#EFE9DC] rounded-xl border border-[#E5DEC9] bg-[#FAF8F3]">
                {manualMatches.map((match) => (
                  <div
                    key={match.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1F1C18]">{match.name}</p>
                      <p className="truncate text-[11px] text-[#6E6558]">
                        {match.group}
                        {match.tableLabel ? ` · ${match.tableLabel}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        checkInExplicitGuest(match);
                        setManualInput('');
                      }}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                        match.checkedInAt
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'bg-[#0C3227] text-[#FAF6EE] hover:bg-[#134637]'
                      }`}
                    >
                      {match.checkedInAt ? 'Sudah Hadir' : 'Pilih & Check-in'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
