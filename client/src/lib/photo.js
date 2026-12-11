// Profile photos: either the Google account picture (a googleusercontent URL) or a picture the player
// uploads, which never leaves the browser as-is: it is centre-cropped, resized to 256 px and re-encoded,
// so EXIF data (GPS position, camera…) is dropped and the result stays small enough for the cloud save.

export const PHOTO_SIZE = 256;
export const PHOTO_MAX_CHARS = 100_000; // keep in sync with firestore.rules
export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const SAFE = /^(data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+|https:\/\/lh3\.googleusercontent\.com\/[^\s"'<>]+)$/;

/** True for photos the app produced itself or Google profile pictures. Anything else is refused. */
export function isSafePhoto(src) {
  return typeof src === 'string' && src.length <= PHOTO_MAX_CHARS && SAFE.test(src);
}

/** Centre-crop and resize an image file. Resolves to a data URL; rejects with a reason code. */
export async function preparePhoto(file) {
  if (!file || !/^image\/(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(file.type)) throw new Error('type');
  if (file.size > UPLOAD_MAX_BYTES) throw new Error('size');
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('decode'); }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  bitmap.close?.();
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    let url = canvas.toDataURL('image/webp', q);
    if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/jpeg', q); // Safari without WebP encoding
    if (url.length <= PHOTO_MAX_CHARS) return url;
  }
  throw new Error('size');
}
