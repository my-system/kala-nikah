import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface AiConciergeRequest {
  culture?: string;
  target?: string;
  groomName?: string;
  brideName?: string;
  eventDate?: string;
  venue?: string;
  extraNotes?: string;
}

interface AiThemeMatcherRequest {
  imageBase64?: string;
  mimeType?: string;
  extractedHexColors?: unknown;
}

const ALLOWED_CULTURES = new Set([
  'islami',
  'kristen',
  'hindu_bali',
  'adat_jawa',
  'formal_modern',
  'santai_hangat',
]);

const ALLOWED_TARGETS = new Set([
  'greeting_quote',
  'love_story',
  'whatsapp_copy',
]);

const ALLOWED_THEME_IDS = new Set([
  'minimalis-japandi',
  'keraton-jawa-25d',
  'islami-syari',
  'floral-garden-25d',
  'adat-minang-emas',
  'exclusive-3d-royal',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function sanitizeInput(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeHexList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((h) => h.trim().toUpperCase())
    .filter((h) => /^#[0-9A-F]{6}$/.test(h))
    .slice(0, 5);
}

function buildCuratedIndonesianTemplate(input: Required<AiConciergeRequest>): string {
  const { culture, target, groomName, brideName, eventDate, venue } = input;
  const couple = `${groomName} & ${brideName}`;
  const venueLabel = venue || 'lokasi acara kami';
  const dateLabel = eventDate || 'hari bahagia kami';

  if (target === 'love_story') {
    const toneMap: Record<string, string> = {
      islami: `Pertemuan kami berawal dari niat baik yang Allah pertemukan di waktu terbaik. Dari sekadar saling mengenal melalui keluarga dan sahabat, tumbuh keyakinan untuk melangkah bersama menuju ibadah terpanjang. Dengan memohon ridha Allah SWT, ${couple} siap memulai babak baru kehidupan rumah tangga yang sakinah, mawaddah, warahmah.`,
      kristen: `Tuhan merangkai pertemuan kami dengan cara yang indah pada waktu-Nya. Lewat kebersamaan, doa, dan percakapan panjang tentang masa depan, kami belajar arti kasih yang sabar dan setia. Kini ${couple} melangkah menuju altar dengan penuh syukur untuk dipersatukan dalam janji suci pernikahan.`,
      hindu_bali: `Atas Asung Kertha Wara Nugraha Ida Sang Hyang Widhi Wasa, langkah ${couple} dipertemukan dalam harmoni dan saling melengkapi. Dari persahabatan yang tulus hingga keyakinan membangun keluarga sukinah bhawantu, kami bersyukur dapat merayakan ikatan suci ini bersama seluruh keluarga tercinta.`,
      adat_jawa: `Pepatah Jawa menuturkan, witing tresna jalaran saka kulina. Berawal dari sapaan sederhana yang tumbuh menjadi rasa saling menjaga, ${couple} memantapkan hati menyatukan dua keluarga besar dalam ikatan suci penuh unggah-ungguh dan berkah.`,
      formal_modern: `Kisah ${couple} dimulai dari pertemuan yang tak disangka beberapa tahun lalu, lalu bertumbuh melalui berbagai pencapaian dan perjalanan bersama. Setelah melewati banyak musim kehidupan, kami memantapkan hati untuk merayakan awal baru bersama orang-orang terkasih.`,
      santai_hangat: `Semua berawal dari obrolan singkat yang ternyata nggak pernah benar-benar selesai. Dari teman ngopi, partner cerita, sampai akhirnya sepakat berjalan bareng seumur hidup. Terima kasih sudah menjadi bagian dari perjalanan ${couple} sampai ke hari spesial ini!`,
    };
    return toneMap[culture] || toneMap.formal_modern;
  }

  if (target === 'whatsapp_copy') {
    const waMap: Record<string, string> = {
      islami: `Assalamu'alaikum Warahmatullahi Wabarakatuh.\n\nKepada Yth. Bapak/Ibu/Saudara/i [Nama Tamu],\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri dan memberikan doa restu pada acara pernikahan kami:\n\n*${couple}*\nHari/Tanggal: ${dateLabel}\nLokasi: ${venueLabel}\n\nInformasi lengkap & peta lokasi dapat diakses melalui tautan undangan resmi berikut:\n[Link Undangan]\n\nMerupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir. Wassalamu'alaikum Warahmatullahi Wabarakatuh.`,
      kristen: `Salam Sejahtera dalam Kasih Tuhan.\n\nKepada Yth. Bapak/Ibu/Saudara/i [Nama Tamu],\n\nDengan penuh rasa syukur kepada Tuhan Yang Maha Esa, kami mengundang kehadiran serta doa restu Bapak/Ibu/Saudara/i pada Pemberkatan & Resepsi Pernikahan kami:\n\n*${couple}*\nHari/Tanggal: ${dateLabel}\nLokasi: ${venueLabel}\n\nDetail acara dan konfirmasi kehadiran tersedia pada tautan berikut:\n[Link Undangan]\n\nTuhan memberkati kita semua.`,
      hindu_bali: `Om Swastyastu.\n\nKepada Yth. Bapak/Ibu/Saudara/i [Nama Tamu],\n\nAtas Asung Kertha Wara Nugraha Ida Sang Hyang Widhi Wasa, kami mengundang Bapak/Ibu/Saudara/i untuk hadir memberikan doa restu pada Upacara Manusa Yadnya Pawiwahan kami:\n\n*${couple}*\nHari/Tanggal: ${dateLabel}\nLokasi: ${venueLabel}\n\nBuka detail acara melalui tautan berikut:\n[Link Undangan]\n\nOm Shanti Shanti Shanti Om.`,
      adat_jawa: `Sugeng Rawuh, Bapak/Ibu/Saudara/i [Nama Tamu].\n\nKanthi nyuwun berkah saha pangestu, kami bermaksud mengundang Bapak/Ibu/Saudara/i pada rangkaian prosesi pernikahan kami:\n\n*${couple}*\nHari/Tanggal: ${dateLabel}\nLokasi: ${venueLabel}\n\nDetail acara dan penunjuk arah dapat dibuka melalui tautan resmi berikut:\n[Link Undangan]\n\nMatur nuwun sanget atas kehadiran dan doa restunya.`,
      formal_modern: `Kepada Yth. Bapak/Ibu/Saudara/i [Nama Tamu],\n\nDengan penuh kebahagiaan, kami mengundang Anda untuk menghadiri perayaan pernikahan *${couple}* yang akan diselenggarakan pada ${dateLabel} di ${venueLabel}.\n\nSilakan buka undangan digital berikut untuk melihat detail jadwal, lokasi, dan konfirmasi kehadiran:\n[Link Undangan]\n\nKehadiran Anda akan sangat berarti bagi kami.`,
      santai_hangat: `Halo [Nama Tamu]!\n\nAkhirnya hari yang ditunggu datang juga. Kami mau mengundang kamu buat ikut merayakan hari bahagia *${couple}* pada ${dateLabel} di ${venueLabel}.\n\nCek jadwal lengkap, peta lokasi, dan kirim ucapan langsung di undangan digital kami ya:\n[Link Undangan]\n\nSampai jumpa di hari H!`,
    };
    return waMap[culture] || waMap.formal_modern;
  }

  const greetingMap: Record<string, string> = {
    islami: `Assalamu'alaikum Warahmatullahi Wabarakatuh. Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami. "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu cenderung dan merasa tenteram kepadanya." (QS. Ar-Rum: 21)`,
    kristen: `Dengan penuh rasa syukur atas kasih karunia Tuhan Yang Maha Esa, kami mengundang Bapak/Ibu/Saudara/i untuk menyaksikan janji suci pernikahan kami. "Demikianlah mereka bukan lagi dua, melainkan satu. Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia." (Matius 19:6)`,
    hindu_bali: `Om Swastyastu. Atas Asung Kertha Wara Nugraha Ida Sang Hyang Widhi Wasa, kami mengundang kehadiran Bapak/Ibu/Saudara/i pada upacara Pawiwahan putra-putri kami. Semoga kehidupan rumah tangga senantiasa rukun, sejahtera, dan penuh kasih.`,
    adat_jawa: `Mugi rahayu sagung dumadi. Dengan memohon rahmat Tuhan Yang Maha Esa serta doa restu keluarga besar, kami bermaksud menyatukan dua hati dalam ikatan suci pernikahan penuh kedamaian dan keluhuran budi.`,
    formal_modern: `Dengan rasa syukur dan kebahagiaan yang mendalam, kami mengundang Bapak/Ibu/Saudara/i untuk menjadi saksi awal perjalanan hidup baru kami dalam ikatan pernikahan.`,
    santai_hangat: `Dua cerita yang dipertemukan untuk melangkah bersama selamanya. Kami tidak sabar merayakan hari penuh tawa, hangatnya keluarga, dan doa terbaik bersama Anda.`,
  };
  return greetingMap[culture] || greetingMap.formal_modern;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '3mb' }));

  app.post('/api/ai-concierge', async (req, res) => {
    const body = (req.body || {}) as AiConciergeRequest;
    const culture = ALLOWED_CULTURES.has(String(body.culture)) ? String(body.culture) : 'islami';
    const target = ALLOWED_TARGETS.has(String(body.target)) ? String(body.target) : 'greeting_quote';

    const cleanInput: Required<AiConciergeRequest> = {
      culture,
      target,
      groomName: sanitizeInput(body.groomName, 60) || 'Bagas',
      brideName: sanitizeInput(body.brideName, 60) || 'Nadin',
      eventDate: sanitizeInput(body.eventDate, 80) || 'Sabtu, 16 Mei 2026',
      venue: sanitizeInput(body.venue, 120) || 'Plataran Menteng, Jakarta',
      extraNotes: sanitizeInput(body.extraNotes, 240),
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.json({
        text: buildCuratedIndonesianTemplate(cleanInput),
        source: 'template',
        notice: 'Menggunakan templat kurasi budaya KalaNikah karena kunci API Gemini belum diatur di server.',
      });
      return;
    }

    const cultureNames: Record<string, string> = {
      islami: 'Islami (sopan, hangat, sesuai adab pernikahan Muslim Indonesia)',
      kristen: 'Kristen / Katolik (penuh syukur, ayat kasih pernikahan)',
      hindu_bali: 'Hindu Bali (Om Swastyastu, Asung Kertha Wara Nugraha, Pawiwahan)',
      adat_jawa: 'Adat Jawa (sopan, halus, menyertakan nuansa unggah-ungguh Jawa)',
      formal_modern: 'Formal Modern Editorial (elegan, ringkas, universal)',
      santai_hangat: 'Santai & Hangat (akrab untuk teman dekat dan generasi muda Indonesia)',
    };

    const targetInstructions: Record<string, string> = {
      greeting_quote: 'Tulis 1 paragraf salam pembuka dan kutipan pernikahan yang indah (maksimal 55 kata) dalam Bahasa Indonesia alami.',
      love_story: 'Tulis 1 paragraf kisah cinta pasangan (maksimal 70 kata) yang tulus dan tidak klise dalam Bahasa Indonesia alami.',
      whatsapp_copy: 'Tulis pesan undangan WhatsApp siap kirim dalam Bahasa Indonesia yang rapi, gunakan placeholder [Nama Tamu] dan [Link Undangan], maksimal 110 kata.',
    };

    const prompt = [
      `Nuansa Budaya: ${cultureNames[culture]}`,
      `Pasangan: ${cleanInput.groomName} & ${cleanInput.brideName}`,
      `Tanggal Acara: ${cleanInput.eventDate}`,
      `Lokasi: ${cleanInput.venue}`,
      cleanInput.extraNotes ? `Catatan Tambahan Pasangan: ${cleanInput.extraNotes}` : '',
      `Tugas: ${targetInstructions[target]}`,
      'Aturan: Kembalikan hanya teks final tanpa tanda kutip pembungkus, tanpa markdown heading, dan tanpa penjelasan tambahan.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah kurator bahasa dan penulis undangan pernikahan profesional Indonesia untuk KalaNikah. Tulis dalam Bahasa Indonesia modern yang sopan, akurat secara budaya, bebas klise berlebihan, dan tidak pernah menyertakan tautan eksternal.',
        },
      });

      const generated = (response.text || '').trim();
      if (!generated) {
        res.status(502).json({
          error: 'Layanan AI mengembalikan respons kosong. Silakan coba lagi atau gunakan templat kurasi.',
          fallbackText: buildCuratedIndonesianTemplate(cleanInput),
        });
        return;
      }

      res.json({
        text: generated,
        source: 'gemini',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal terhubung ke layanan AI.';
      res.status(502).json({
        error: `Gagal memuat teks dari Gemini (${message}). Anda tetap dapat memakai templat kurasi budaya di bawah ini.`,
        fallbackText: buildCuratedIndonesianTemplate(cleanInput),
      });
    }
  });

  app.post('/api/ai-theme-matcher', async (req, res) => {
    const body = (req.body || {}) as AiThemeMatcherRequest;
    const hexColors = sanitizeHexList(body.extractedHexColors);
    const mimeType = ALLOWED_IMAGE_MIMES.has(String(body.mimeType))
      ? String(body.mimeType)
      : 'image/jpeg';

    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');

    if (!cleanBase64 || cleanBase64.length > 1_600_000) {
      res.status(400).json({
        error: 'Data foto tidak valid atau terlalu besar. Unggah foto berukuran maksimal 512px.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json({
        source: 'local',
        notice: 'Kunci API Gemini belum diatur di server; analisis harmoni warna lokal digunakan.',
      });
      return;
    }

    const promptText = [
      'Analisis foto pre-wedding Indonesia ini bersama 5 warna dominan hasil ekstraksi kanvas:',
      `Warna dominan: ${hexColors.join(', ') || 'Tidak tersedia'}`,
      '',
      'Daftar 6 tema yang tersedia di KalaNikah (pilih tepat 2 terbaik):',
      '1. minimalis-japandi (Minimalis Studio, gading hangat, editorial arsitektural)',
      '2. keraton-jawa-25d (Kebaya Jawa, beskap, pendopo kayu, sogan & emas)',
      '3. islami-syari (Busana Muslim/syar’i, nuansa teduh zamrud/pasir)',
      '4. floral-garden-25d (Outdoor garden, taman bunga, alam tropis, romantis)',
      '5. adat-minang-emas (Adat Minang/Sumatra, songket merah marun/emas)',
      '6. exclusive-3d-royal (Ballroom mewah, jas/gaun malam formal, glamor)',
      '',
      'Deteksi nuansa busana & lokasi (detectedVibe, singkat 2-5 kata Bahasa Indonesia), buat ringkasan 1 kalimat Bahasa Indonesia (summary), tentukan apakah tema cocok dengan kanvas gelap (preferDark boolean), buat nama palet warna puitis Bahasa Indonesia (paletteName), dan rekomendasikan tepat 2 themeId berbeda beserta alasan Bahasa Indonesia (reason) dan skor kecocokan 80-99 (score).',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            'Anda adalah kurator visual & penata gaya undangan pernikahan digital Indonesia untuk KalaNikah. Jawab ketat sesuai skema JSON dalam Bahasa Indonesia alami.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedVibe: { type: Type.STRING },
              summary: { type: Type.STRING },
              paletteName: { type: Type.STRING },
              preferDark: { type: Type.BOOLEAN },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    themeId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    score: { type: Type.INTEGER },
                  },
                  required: ['themeId', 'reason', 'score'],
                },
              },
            },
            required: ['detectedVibe', 'summary', 'paletteName', 'preferDark', 'recommendations'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        detectedVibe?: string;
        summary?: string;
        paletteName?: string;
        preferDark?: boolean;
        recommendations?: { themeId?: string; reason?: string; score?: number }[];
      };

      const validRecs = (parsed.recommendations || [])
        .filter((r) => r && ALLOWED_THEME_IDS.has(String(r.themeId)))
        .map((r) => ({
          themeId: String(r.themeId),
          reason: sanitizeInput(r.reason, 180) || 'Selaras dengan karakter warna dan busana foto Anda.',
          score: Math.max(75, Math.min(99, Number(r.score) || 92)),
        }));

      // Ensure 2 distinct valid themeIds
      const uniqueRecs: typeof validRecs = [];
      for (const r of validRecs) {
        if (!uniqueRecs.some((u) => u.themeId === r.themeId)) {
          uniqueRecs.push(r);
        }
        if (uniqueRecs.length === 2) break;
      }

      if (uniqueRecs.length < 2) {
        const fallbackId = uniqueRecs[0]?.themeId === 'minimalis-japandi' ? 'floral-garden-25d' : 'minimalis-japandi';
        uniqueRecs.push({
          themeId: fallbackId,
          reason: 'Alternatif visual yang menjaga fokus pada kehangatan foto pre-wedding Anda.',
          score: 86,
        });
      }

      res.json({
        source: 'gemini',
        detectedVibe: sanitizeInput(parsed.detectedVibe, 80) || 'Editorial Pre-wedding Indonesia',
        summary:
          sanitizeInput(parsed.summary, 220) ||
          'Komposisi busana dan cahaya foto Anda sangat harmonis dengan kurasi tema berikut.',
        paletteName: sanitizeInput(parsed.paletteName, 60) || 'Harmoni Foto Pilihan AI',
        preferDark: Boolean(parsed.preferDark),
        recommendations: uniqueRecs.slice(0, 2),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menganalisis foto via AI.';
      res.status(502).json({
        error: `Analisis AI sedang terkendala (${message}). Anda tetap dapat memakai hasil harmoni warna lokal.`,
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KalaNikah server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KalaNikah server:', err);
  process.exit(1);
});
