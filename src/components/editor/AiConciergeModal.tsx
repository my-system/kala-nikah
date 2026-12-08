import React, { useState } from 'react';
import { Check, Loader2, Sparkles, X } from 'lucide-react';
import type { InvitationData } from '../../types/invitation';
import { formatIndonesianDate } from '../../utils/validators';
import { getCurrentAuthIdToken } from '../../utils/cloudSync';
import { useModalA11y } from '../../hooks/useModalA11y';

export type AiTarget = 'greeting_quote' | 'love_story' | 'whatsapp_copy';

interface AiConciergeModalProps {
  open: boolean;
  initialTarget: AiTarget;
  data: InvitationData;
  onClose: () => void;
  onApply: (target: AiTarget, text: string) => void;
}

const CULTURES = [
  { id: 'islami', label: 'Islami' },
  { id: 'kristen', label: 'Kristen / Katolik' },
  { id: 'hindu_bali', label: 'Hindu Bali' },
  { id: 'adat_jawa', label: 'Adat Jawa' },
  { id: 'formal_modern', label: 'Formal Modern' },
  { id: 'santai_hangat', label: 'Santai & Hangat' },
] as const;

const TARGETS: { id: AiTarget; label: string }[] = [
  { id: 'greeting_quote', label: 'Salam & Kutipan' },
  { id: 'love_story', label: 'Kisah Cinta' },
  { id: 'whatsapp_copy', label: 'Pesan Undangan WA' },
];

export const AiConciergeModal: React.FC<AiConciergeModalProps> = ({
  open,
  initialTarget,
  data,
  onClose,
  onApply,
}) => {
  const [culture, setCulture] = useState<string>('islami');
  const [target, setTarget] = useState<AiTarget>(initialTarget);
  const [extraNotes, setExtraNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useModalA11y(open, onClose);

  React.useEffect(() => {
    if (open) {
      setTarget(initialTarget);
      setErrorMsg(null);
      setNotice(null);
    }
  }, [open, initialTarget]);

  if (!open) return null;

  const handleGenerate = async () => {
    setLoading(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const idToken = await getCurrentAuthIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
      const response = await fetch('/api/ai-concierge', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          culture,
          target,
          groomName: data.cover.groomNickname,
          brideName: data.cover.brideNickname,
          eventDate: formatIndonesianDate(data.cover.eventDate),
          venue: data.cover.venueShort,
          extraNotes,
        }),
      });

      const payload = (await response.json()) as {
        text?: string;
        source?: 'gemini' | 'template';
        notice?: string;
        error?: string;
        fallbackText?: string;
      };

      if (!response.ok) {
        setErrorMsg(payload.error || 'Terjadi kendala saat membuat draf AI.');
        if (payload.fallbackText) {
          setGeneratedText(payload.fallbackText);
        }
        return;
      }

      setGeneratedText(payload.text || '');
      if (payload.notice) {
        setNotice(payload.notice);
      } else if (payload.source === 'gemini') {
        setNotice('Disusun khusus oleh Asisten AI KalaNikah (Gemini).');
      }
    } catch {
      setErrorMsg('Koneksi ke server gagal. Periksa jaringan Anda lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-concierge-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-neutral-200 bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <h2 id="ai-concierge-title" className="text-sm font-semibold text-neutral-900">
              Bantu Tulis AI — Asisten Redaksi Pernikahan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup asisten AI"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-neutral-700">
              Jenis Teks Undangan
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-neutral-100 p-1">
              {TARGETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTarget(item.id)}
                  className={`min-h-[40px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    target === item.id
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-neutral-700">
              Nuansa Budaya &amp; Adat Indonesia
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CULTURES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCulture(c.id)}
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    culture === c.id
                      ? 'border-emerald-800 bg-emerald-50 text-emerald-950'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ai-extra-notes" className="mb-1 block text-xs font-medium text-neutral-700">
              Catatan Khusus Pasangan (Opsional)
            </label>
            <input
              id="ai-extra-notes"
              type="text"
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="Contoh: Bertemu di kampus Bandung, acara berlangsung intim"
              className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyusun kalimat terbaik...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Buat Draf Kata Sekarang</span>
              </>
            )}
          </button>

          {errorMsg && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {errorMsg}
            </p>
          )}

          {notice && (
            <p className="text-xs text-emerald-800">{notice}</p>
          )}

          {generatedText && (
            <div>
              <label htmlFor="ai-output" className="mb-1 block text-xs font-medium text-neutral-700">
                Hasil Draf (Bisa disunting sebelum diterapkan)
              </label>
              <textarea
                id="ai-output"
                rows={5}
                value={generatedText}
                onChange={(e) => setGeneratedText(e.target.value)}
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 p-3 text-xs leading-relaxed text-neutral-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-neutral-200 px-4 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!generatedText.trim()}
            onClick={() => {
              onApply(target, generatedText.trim());
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Terapkan ke Blok</span>
          </button>
        </div>
      </div>
    </div>
  );
};
