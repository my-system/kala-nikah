import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  Leaf,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { ThemeId, TierId } from '../types/invitation';
import { PRICING_PLANS, THEME_LIST, THEME_MANIFESTS } from '../data/themes';
import { createDefaultInvitationData } from '../data/defaultInvitation';
import { calculateInvitationSavings, formatRupiah } from '../utils/colorMatcher';
import { InvitationRenderer } from './renderer/InvitationRenderer';

interface LandingPageProps {
  hasSavedDraft: boolean;
  onStartOnboarding: (themeId?: ThemeId, tier?: TierId) => void;
  onOpenStudio: () => void;
  onOpenGuestDemo: (themeId: ThemeId) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  hasSavedDraft,
  onStartOnboarding,
  onOpenStudio,
  onOpenGuestDemo,
}) => {
  const [sandboxGroom, setSandboxGroom] = useState('Bagas');
  const [sandboxBride, setSandboxBride] = useState('Nadin');
  const [sandboxTheme, setSandboxTheme] = useState<ThemeId>('minimalis-japandi');
  const [guestSliderCount, setGuestSliderCount] = useState(350);

  const savings = useMemo(
    () => calculateInvitationSavings(guestSliderCount, 149_000),
    [guestSliderCount]
  );

  const sandboxData = useMemo(() => {
    const base = createDefaultInvitationData(sandboxTheme);
    return {
      ...base,
      cover: {
        ...base.cover,
        groomNickname: sandboxGroom.trim() || 'Bagas',
        brideNickname: sandboxBride.trim() || 'Nadin',
      },
      blocks: base.blocks.filter((b) =>
        ['cover', 'couple_profile', 'event_schedule'].includes(b.id)
      ),
    };
  }, [sandboxGroom, sandboxBride, sandboxTheme]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FAFAFA] text-neutral-900">
      {/* Top Bar: Exactly 3 zones */}
      <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          <a
            href="#/"
            className="font-editorial text-2xl tracking-tight text-emerald-950 whitespace-nowrap shrink-0"
          >
            KalaNikah
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm font-medium text-neutral-600 md:flex"
          >
            <a
              href="#tema"
              className="transition-colors hover:text-emerald-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Tema
            </a>
            <a
              href="#kalkulator"
              className="transition-colors hover:text-emerald-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Kalkulator Hemat
            </a>
            <a
              href="#harga"
              className="transition-colors hover:text-emerald-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Harga
            </a>
            <button
              type="button"
              onClick={() => onOpenGuestDemo(sandboxTheme)}
              className="transition-colors hover:text-emerald-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Contoh Tamu
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => (hasSavedDraft ? onOpenStudio() : onStartOnboarding(sandboxTheme))}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              {hasSavedDraft ? 'Lanjut ke Studio' : 'Buat Undangan'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Hero + Interactive Live Sandbox */}
        <section className="mx-auto max-w-6xl px-4 pt-6 pb-12 sm:px-6 lg:pt-8 lg:pb-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy & Sandbox Controls */}
            <div className="min-w-0 lg:col-span-6 lg:pt-2">
              <p className="text-xs font-medium tracking-wide text-emerald-800">
                kalanikah.id · Studio Undangan Pernikahan Mandiri
              </p>

              <h1
                className="mt-2.5 font-editorial text-[clamp(2rem,3.8vw,3.4rem)] leading-[1.06] tracking-tight text-neutral-950"
                style={{ textWrap: 'balance' }}
              >
                Undangan pernikahan digital yang tenang, cepat dibuka, dan rapi di WhatsApp.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
                Susun sendiri undangan elegan Anda dalam 3 menit langsung dari ponsel. Cocokkan
                warna otomatis dari foto pre-wedding dengan AI, lengkap dengan validasi peta
                anti-phishing dan 6 karakter tema Indonesia.
              </p>

              {/* Interactive Live Sandbox Card */}
              <div className="mt-5 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-neutral-900">
                    Coba Langsung Nama Anda
                  </h2>
                  <span className="text-xs text-neutral-500">Pratinjau langsung</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="sandbox-groom"
                      className="mb-1 block text-xs font-medium text-neutral-700"
                    >
                      Nama Pria
                    </label>
                    <input
                      id="sandbox-groom"
                      type="text"
                      value={sandboxGroom}
                      onChange={(e) => setSandboxGroom(e.target.value)}
                      placeholder="Bagas"
                      className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-sm text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sandbox-bride"
                      className="mb-1 block text-xs font-medium text-neutral-700"
                    >
                      Nama Wanita
                    </label>
                    <input
                      id="sandbox-bride"
                      type="text"
                      value={sandboxBride}
                      onChange={(e) => setSandboxBride(e.target.value)}
                      placeholder="Nadin"
                      className="w-full min-h-[44px] rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 text-sm text-neutral-900 focus:border-emerald-800 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3.5">
                  <span className="mb-1.5 block text-xs font-medium text-neutral-700">
                    Pilih Tema Instan (6 Karakter)
                  </span>
                  <div
                    role="tablist"
                    aria-label="Pilihan tema pratinjau langsung"
                    className="grid grid-cols-2 gap-1.5 rounded-xl bg-neutral-100 p-1 sm:grid-cols-3"
                  >
                    {THEME_LIST.map((t) => {
                      const active = sandboxTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setSandboxTheme(t.id)}
                          className={`min-h-[44px] rounded-lg px-2 text-xs font-medium transition-colors truncate ${
                            active
                              ? 'bg-white text-emerald-950 shadow-xs'
                              : 'text-neutral-600 hover:text-neutral-900'
                          }`}
                        >
                          {t.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => onStartOnboarding(sandboxTheme)}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                  >
                    <span>Buat Undangan Gratis (3 Menit)</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGuestDemo(sandboxTheme)}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 whitespace-nowrap"
                  >
                    Buka Layar Tamu
                  </button>
                </div>
              </div>

              {/* Trust Strip — Clean unboxed typography */}
              <div className="mt-5 flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-neutral-200 pt-4 text-xs font-medium text-neutral-700">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  Muat &lt;2 Detik di HP Android
                </span>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  Preview Link WA Rapi
                </span>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  Aman Bukan File .APK
                </span>
              </div>
            </div>

            {/* Right Column: Live 375px Phone Frame */}
            <div className="flex min-w-0 flex-col items-center lg:col-span-6">
              <div className="w-full max-w-[375px] overflow-hidden rounded-[34px] border border-neutral-300 bg-neutral-900 p-2.5 shadow-xl">
                <div className="mb-2 flex items-center justify-between gap-2 rounded-t-[24px] bg-neutral-800 px-4 py-2 text-[11px] text-neutral-300">
                  <span className="truncate font-mono">
                    undangnikah.app/{(sandboxGroom || 'bagas').toLowerCase()}-
                    {(sandboxBride || 'nadin').toLowerCase()}
                  </span>
                  <span className="shrink-0 text-emerald-400">HTTPS</span>
                </div>

                <div
                  data-testid="landing-sandbox-phone"
                  className="h-[580px] overflow-y-auto rounded-[22px] bg-white"
                >
                  <InvitationRenderer
                    data={sandboxData}
                    mode="sandbox"
                    guestName="Bapak Irwan & Keluarga"
                  />
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-neutral-500">
                Tema aktif:{' '}
                <strong className="text-neutral-800">{THEME_MANIFESTS[sandboxTheme].name}</strong> ·
                Gulir di dalam layar ponsel untuk melihat detail
              </p>
            </div>
          </div>
        </section>

        {/* Kalkulator Hemat Undangan (Interactive Slider 100 - 1000 guests) */}
        <section id="kalkulator" className="border-t border-neutral-200 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kalkulator Hemat Undangan</span>
                </p>
                <h2
                  className="mt-2 font-editorial text-3xl text-neutral-950 sm:text-4xl"
                  style={{ textWrap: 'balance' }}
                >
                  Hitung berapa juta rupiah yang bisa dialihkan untuk bulan madu.
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                  Geser estimasi jumlah tamu undangan Anda untuk membandingkan biaya cetak undangan
                  fisik (rata-rata Rp6.500/lembar + amplop) dibanding satu kali bayar paket Premium
                  KalaNikah.
                </p>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-5 sm:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="savings-guest-slider"
                      className="text-xs font-semibold text-neutral-800"
                    >
                      Estimasi Jumlah Tamu Undangan
                    </label>
                    <span
                      data-testid="savings-guest-value"
                      className="font-editorial text-2xl text-emerald-950 tabular-nums"
                    >
                      {savings.guestCount.toLocaleString('id-ID')} Tamu
                    </span>
                  </div>

                  <div className="mt-4">
                    <input
                      id="savings-guest-slider"
                      type="range"
                      min={100}
                      max={1000}
                      step={50}
                      value={guestSliderCount}
                      onChange={(e) => setGuestSliderCount(Number(e.target.value))}
                      className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-neutral-200 accent-emerald-900"
                    />
                    <div className="mt-2 flex justify-between text-[11px] text-neutral-500 tabular-nums">
                      <span>100 tamu</span>
                      <span>500 tamu</span>
                      <span>1.000 tamu</span>
                    </div>
                  </div>

                  {/* Comparison Numbers */}
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                      <p className="text-[11px] text-neutral-500">Estimasi Cetak Fisik</p>
                      <p
                        data-testid="savings-print-cost"
                        className="mt-1 text-lg font-bold text-neutral-500 line-through tabular-nums"
                      >
                        {formatRupiah(savings.printTotalCost)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-400">
                        ±{formatRupiah(savings.printUnitCost)} / tamu
                      </p>
                    </div>

                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                      <p className="text-[11px] text-neutral-500">KalaNikah Premium</p>
                      <p className="mt-1 text-lg font-bold text-neutral-950 tabular-nums">
                        {formatRupiah(savings.kalanikahCost)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-800">Tamu tanpa batas</p>
                    </div>

                    <div className="rounded-xl border border-emerald-800 bg-emerald-900 p-4 text-white">
                      <p className="text-[11px] text-emerald-100">Total Penghematan Anda</p>
                      <p
                        data-testid="savings-total-amount"
                        className="mt-1 text-lg font-bold tabular-nums"
                      >
                        {formatRupiah(savings.savingsAmount)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-200 tabular-nums">
                        Hemat {savings.savingsPercent}% anggaran
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-neutral-200 pt-4 sm:flex-row sm:items-center">
                    <p className="inline-flex items-center gap-1.5 text-xs text-neutral-600 tabular-nums">
                      <Leaf className="h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
                      <span>
                        Sekaligus menyelamatkan{' '}
                        <strong className="text-neutral-900">
                          {savings.paperSheetsSaved.toLocaleString('id-ID')} lembar
                        </strong>{' '}
                        kertas cetak.
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onStartOnboarding(sandboxTheme, 'premium')}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white hover:bg-emerald-800 sm:w-auto whitespace-nowrap"
                    >
                      <span>Mulai Hemat Sekarang</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Curated 6 Themes Showcase */}
        <section id="tema" className="border-t border-neutral-200 bg-[#FAFAFA] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-800">Koleksi 6 Tema Editorial</p>
              <h2
                className="mt-2 font-editorial text-3xl text-neutral-950 sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Enam karakter tema Indonesia, satu mesin desain yang fleksibel.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Pindah dari Japandi ke Keraton Jawa, Floral Garden, Islami Syar&apos;i, Adat
                Minang, hingga Exclusive 3D Royal dengan satu ketukan tanpa mengetik ulang jadwal,
                rekening, maupun daftar tamu.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {THEME_LIST.map((theme) => (
                <article
                  key={theme.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                    {theme.id === 'islami-syari' ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#18312A] p-6 text-center text-[#F4EFE4]">
                        <span className="text-2xl text-[#C8A963]">
                          بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم
                        </span>
                        <span className="mt-3 font-dmserif text-2xl">Bagas &amp; Nadin</span>
                        <span className="mt-1 text-xs text-[#F4EFE4]/75">
                          Tanpa foto mempelai secara bawaan
                        </span>
                      </div>
                    ) : theme.id === 'exclusive-3d-royal' ? (
                      <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#131823] p-6 text-center text-[#F6F1E5]">
                        <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#D4AF37]/40" />
                        <span className="text-[10px] tracking-[0.2em] text-[#D4AF37]">
                          ROYAL 3D BALLROOM
                        </span>
                        <span className="mt-2 font-cinzel text-2xl tracking-wide">
                          Bagas &amp; Nadin
                        </span>
                        <span className="mt-1.5 text-[11px] text-[#F6F1E5]/70">
                          Interaktif 3D + Auto-Fallback Mode Hemat HP
                        </span>
                      </div>
                    ) : (
                      <img
                        src={theme.previewImage}
                        alt={`Pratinjau tema ${theme.name}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-[50%_20%]"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-neutral-500">{theme.tagline}</p>
                    <h3 className="mt-1 text-lg font-semibold text-neutral-950">{theme.name}</h3>
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-neutral-600">
                      {theme.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-200 pt-4">
                      <div className="flex items-center gap-1.5" aria-label="Palet warna bawaan">
                        {theme.palettes[0].swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-4 w-4 rounded-full border border-neutral-300"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartOnboarding(theme.id)}
                        className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-emerald-900 hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>Pakai Tema Ini</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Core Capabilities for Indonesian Couples */}
        <section id="keunggulan" className="border-t border-neutral-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-xs font-medium text-emerald-800">Dirancang untuk Kebutuhan Nyata</p>
                <h2
                  className="mt-2 font-editorial text-3xl text-neutral-950"
                  style={{ textWrap: 'balance' }}
                >
                  Menjawab kekhawatiran tamu dan keluarga di Indonesia.
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
                {[
                  {
                    num: '01.',
                    title: 'AI Pencocok Tema & Palet Foto',
                    desc: 'Unggah 1 foto pre-wedding, AI mengekstrak 5 warna dominan lokal dan merekomendasikan 2 tema terbaik beserta palet kontras WCAG AA.',
                  },
                  {
                    num: '02.',
                    title: 'Validator Tautan Anti-Phishing',
                    desc: 'Setiap tautan lokasi diverifikasi otomatis agar hanya menerima Google Maps resmi. Berkas .apk, .exe, .zip, dan pemendek bit.ly diblokir sejak di editor.',
                  },
                  {
                    num: '03.',
                    title: 'Editor Blok Terstruktur dari HP',
                    desc: 'Ketuk langsung bagian yang ingin diubah pada pratinjau. Urutkan bagian dengan tombol Naik/Turun 44px dan fokus wajah foto yang presisi.',
                  },
                  {
                    num: '04.',
                    title: 'Isolasi Draf, QR Check-in & QRIS',
                    desc: 'Draf editor tidak mengganggu undangan tamu sebelum diterbitkan. Dilengkapi simulasi QR Check-in tamu dan aktivasi paket via QRIS.',
                  },
                ].map((item) => (
                  <div
                    key={item.num}
                    className="rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-5"
                  >
                    <p className="text-xs font-semibold text-emerald-800 tabular-nums">
                      {item.num}
                    </p>
                    <h3 className="mt-1.5 text-base font-semibold text-neutral-950">{item.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Transparent Pricing Cards */}
        <section id="harga" className="border-t border-neutral-200 bg-[#FAFAFA] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-800">Harga Transparan Sekali Bayar</p>
              <h2
                className="mt-2 font-editorial text-3xl text-neutral-950 sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Mulai gratis 14 hari, bayar hanya saat siap dibagikan ke tamu.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PRICING_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`flex flex-col rounded-2xl border p-5 ${
                    plan.highlight
                      ? 'border-emerald-800 bg-white ring-1 ring-emerald-800/15'
                      : 'border-neutral-200 bg-white'
                  }`}
                >
                  <div className="text-xs text-neutral-500">{plan.audience}</div>
                  <h3 className="mt-1 text-lg font-semibold text-neutral-950">{plan.name}</h3>

                  <div className="mt-4 flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-2xl font-bold text-neutral-950">{plan.priceLabel}</span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">{plan.period}</p>

                  <ul className="mt-5 flex-1 space-y-2.5 border-t border-neutral-200 pt-4 text-xs text-neutral-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-800"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => onStartOnboarding(sandboxTheme, plan.id)}
                    className={`mt-6 min-h-[44px] w-full rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                      plan.highlight
                        ? 'bg-emerald-900 text-white hover:bg-emerald-800'
                        : 'border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50'
                    }`}
                  >
                    Pilih Paket {plan.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-neutral-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-neutral-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-editorial text-lg text-emerald-950">KalaNikah</span>
            <span className="mx-2 text-neutral-300" aria-hidden="true">
              ·
            </span>
            <span>Studio Undangan Pernikahan Digital Indonesia</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartOnboarding(sandboxTheme)}
              className="min-h-[40px] hover:text-emerald-900"
            >
              Mulai Buat Undangan
            </button>
            <button
              type="button"
              onClick={() => onOpenGuestDemo(sandboxTheme)}
              className="min-h-[40px] hover:text-emerald-900"
            >
              Lihat Contoh Undangan
            </button>
            <span className="inline-flex items-center gap-1 text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              kalanikah.id
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
