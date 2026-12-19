export interface PreparedImage {
  blob: Blob;
  mime: string;
}

const MAX_SIDE = 1920;
const KEEP_ORIGINAL_UP_TO = 1_400_000; // ~1.4 MB — small enough to store as-is

/**
 * Prepares an image for local storage: small images are kept untouched, while
 * big photos are downscaled and re-encoded to JPEG to save space in IndexedDB.
 * If anything fails, the original file is returned.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const original: PreparedImage = { blob: file, mime: file.type || 'image/jpeg' };
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo no es una imagen.');
  }
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return original;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      return original;
    }
  }

  try {
    const maxSide = Math.max(bitmap.width, bitmap.height);
    if (maxSide <= MAX_SIDE && file.size <= KEEP_ORIGINAL_UP_TO) {
      return original;
    }
    const scale = Math.min(1, MAX_SIDE / maxSide);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return original;
    // JPEG has no alpha channel: paint a neutral background first.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const out = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.86),
    );
    if (!out) return original;
    if (out.size >= file.size && file.type === 'image/jpeg') return original;
    return { blob: out, mime: 'image/jpeg' };
  } catch {
    return original;
  } finally {
    bitmap.close();
  }
}
