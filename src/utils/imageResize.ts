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
