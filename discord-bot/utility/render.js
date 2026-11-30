import { loadImage } from 'canvas';
import { existsSync } from 'node:fs';

const images = new Map();
export function cachedImage(path) {
  if (!images.has(path)) {
    const pending = loadImage(path).catch((error) => {
      images.delete(path);
      throw error;
    });
    images.set(path, pending);
  }
  return images.get(path);
}

export async function drawImage(
  ctx,
  path,
  x,
  y,
  width,
  height,
  optional = false,
) {
  if (optional && !existsSync(path)) return;
  try {
    const img = await cachedImage(path);
    ctx.drawImage(img, x, y, width ?? img.width, height ?? img.height);
  } catch (error) {
    if (!optional) throw error;
    console.warn(`Optional image unavailable: ${path}`);
  }
}

// Binary search avoids hundreds of expensive Canvas measureText calls for long names.
export function drawFitText(ctx, text, maxWidth, initialFontSize, x, y) {
  const value = String(text ?? '');
  let low = 1;
  let high = Math.max(low, Math.floor(initialFontSize));
  while (low < high) {
    const size = Math.ceil((low + high) / 2);
    ctx.font = `${size}px Akony`;
    if (ctx.measureText(value).width <= maxWidth) low = size;
    else high = size - 1;
  }
  ctx.font = `${low}px Akony`;
  ctx.fillText(value, x, y, maxWidth);
}
