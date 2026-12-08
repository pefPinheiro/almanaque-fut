import { createRequire } from 'module';

const require = createRequire(import.meta.url);
let cachedApp: any = null;
let loadError: any = null;

export default async function handler(req: any, res: any) {
  if (!cachedApp && !loadError) {
    try {
      const mod = require('./_server.cjs');
      cachedApp = mod.default || mod;
    } catch (err: any) {
      console.error('Vercel API boot error:', err);
      loadError = err;
    }
  }

  if (loadError) {
    return res.status(500).json({
      error: loadError?.message || String(loadError),
      code: loadError?.code || 'BOOT_ERROR',
    });
  }

  return cachedApp(req, res);
}
