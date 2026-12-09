import type { NameMask } from './kinds';

/**
 * Draws "RAHUL BHIMANI" to an offscreen canvas and returns its lit pixels, normalised.
 * Runs on the main thread (fonts live here; the worker can't see @fontsource faces), cost ~2–4 ms.
 * Two lines on portrait screens so the name stays readable on phones.
 */
export async function buildNameMask(text: string, portrait: boolean): Promise<NameMask> {
  const font = '700 160px "Space Grotesk", system-ui, sans-serif';
  try {
    await Promise.race([document.fonts.load(font, text), new Promise((r) => setTimeout(r, 800))]);
  } catch {
    /* fall back to system font */
  }
  const lines = portrait ? text.split(' ') : [text];
  const W = portrait ? 760 : 1500;
  const lineH = 170;
  const H = lineH * lines.length + 40;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { pts: new Float32Array(0), aspect: H / W };

  ctx.font = font;
  // Shrink to fit the canvas width.
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const scale = Math.min(1, (W * 0.96) / widest);
  ctx.font = `700 ${Math.floor(160 * scale)}px "Space Grotesk", system-ui, sans-serif`;
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-2px';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 20 + lineH * (i + 0.5)));

  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  const step = 2;
  let minY = H;
  let maxY = 0;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 128) {
        pts.push(x, y);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  // Normalise to the mask width, centred on the ink's vertical extent.
  const cy = (minY + maxY) / 2;
  const out = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    out[i] = pts[i] / W - 0.5;
    out[i + 1] = (pts[i + 1] - cy) / W;
  }
  return { pts: out, aspect: (maxY - minY + step) / W };
}
