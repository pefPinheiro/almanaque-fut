import { api } from './api';
import type { CompositeType } from '../types';

/**
 * Slices a single composite image into 2 or 4 separate image files using an offscreen canvas
 * and uploads each piece to `/api/admin/upload`, returning the resulting URLs.
 * Returns null if the source image cannot be exported (e.g. strict external CORS).
 */
export async function sliceCompositeImage(
  imageUrl: string,
  layout: CompositeType
): Promise<string[] | null> {
  if (!imageUrl || layout === 'SINGLE') return null;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Falha ao carregar imagem para fatiamento.'));
      el.src = imageUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return null;

    const rects: Array<{ sx: number; sy: number; sw: number; sh: number }> =
      layout === 'QUAD_2X2'
        ? [
            { sx: 0, sy: 0, sw: Math.floor(w / 2), sh: Math.floor(h / 2) },
            { sx: Math.floor(w / 2), sy: 0, sw: w - Math.floor(w / 2), sh: Math.floor(h / 2) },
            { sx: 0, sy: Math.floor(h / 2), sw: Math.floor(w / 2), sh: h - Math.floor(h / 2) },
            {
              sx: Math.floor(w / 2),
              sy: Math.floor(h / 2),
              sw: w - Math.floor(w / 2),
              sh: h - Math.floor(h / 2),
            },
          ]
        : layout === 'DUO_VERTICAL'
          ? [
              { sx: 0, sy: 0, sw: w, sh: Math.floor(h / 2) },
              { sx: 0, sy: Math.floor(h / 2), sw: w, sh: h - Math.floor(h / 2) },
            ]
          : [
              { sx: 0, sy: 0, sw: Math.floor(w / 2), sh: h },
              { sx: Math.floor(w / 2), sy: 0, sw: w - Math.floor(w / 2), sh: h },
            ];

    const uploadedUrls: string[] = [];
    for (let i = 0; i < rects.length; i++) {
      const { sx, sy, sw, sh } = rects[i];
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, sw);
      canvas.height = Math.max(1, sh);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
      );
      if (!blob) return null;

      const fd = new FormData();
      fd.append('file', blob, `parte-${i + 1}-de-${rects.length}.jpg`);
      const res = await api<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      uploadedUrls.push(res.url);
    }

    return uploadedUrls;
  } catch {
    return null;
  }
}
