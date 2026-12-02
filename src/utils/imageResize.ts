/**
 * Client-side image downscaler (max 800px, quality 0.72 JPEG) with explicit canvas
 * memory release (`canvas.width = 1; canvas.height = 1;`) to keep localStorage
 * quota safe on multi-photo uploads and prevent iOS Safari GPU/RAM crashes.
 */
export async function downscaleImageFile(
  file: File,
  maxDimension = 800,
  quality = 0.72
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca berkas gambar. Silakan coba foto lain.'));
      el.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH, 1));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Peramban tidak mendukung pemrosesan gambar.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);

    // Immediate iOS Safari memory release
    ctx.clearRect(0, 0, targetW, targetH);
    canvas.width = 1;
    canvas.height = 1;

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Generic strictly-sequential queue runner (concurrency = 1).
 * Processes each item one-by-one via `for` loop without `Promise.all`
 * so memory spikes are avoided and individual failures never abort remaining items.
 */
export async function processFilesSequentially<TInput, TResult>(
  items: readonly TInput[],
  processor: (item: TInput, index: number) => Promise<TResult>,
  onProgress?: (current: number, total: number) => void
): Promise<{ results: TResult[]; errors: string[] }> {
  const results: TResult[] = [];
  const errors: string[] = [];
  const total = items.length;

  for (let i = 0; i < total; i += 1) {
    onProgress?.(i + 1, total);
    try {
      const result = await processor(items[i], i);
      results.push(result);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : `Gagal memproses foto ke-${i + 1}.`;
      errors.push(message);
    }
  }

  return { results, errors };
}

/**
 * Compresses multiple image files strictly one-by-one (concurrency = 1)
 * to avoid GPU/RAM exhaustion on iOS Safari and mid-range mobile devices.
 */
export async function downscaleImageFilesSequential(
  files: File[],
  options?: {
    maxDimension?: number;
    quality?: number;
    onProgress?: (current: number, total: number) => void;
  }
): Promise<{ results: string[]; errors: string[] }> {
  const maxDimension = options?.maxDimension ?? 800;
  const quality = options?.quality ?? 0.72;

  return processFilesSequentially(
    files,
    (file) => downscaleImageFile(file, maxDimension, quality),
    options?.onProgress
  );
}

