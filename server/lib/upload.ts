import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = path.resolve(process.cwd(), 'public', 'uploads');

function hasSupabaseStorage(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function makeFileName(originalname: string): string {
  const ext = path.extname(originalname).toLowerCase() || '.png';
  const base = path
    .basename(originalname, ext)
    .replace(/[^a-zA-Z0-9-_]/g, '')
    .slice(0, 32);
  const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  return `${base || 'img'}-${unique}${ext}`;
}

const useMemory = hasSupabaseStorage() || Boolean(process.env.VERCEL);

if (!useMemory) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = useMemory
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => {
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (_req, file, cb) => {
        cb(null, makeFileName(file.originalname));
      },
    });

export const imageUpload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos de imagem (JPG, PNG, WEBP, GIF, SVG) são permitidos.'));
    }
  },
});

export async function persistUploadedImage(file: Express.Multer.File): Promise<string> {
  if (!hasSupabaseStorage()) {
    if (file.filename) {
      return `/uploads/${file.filename}`;
    }
    throw new Error(
      'Upload em produção requer SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY configurados.'
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL!.replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'almanaque-uploads';
  const fileName = makeFileName(file.originalname);

  const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${fileName}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': file.mimetype,
      'x-upsert': 'true',
    },
    body: new Uint8Array(file.buffer),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Falha ao enviar imagem para o Supabase Storage: ${errText}`);
  }

  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${fileName}`;
}

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|svg)$/i;

export async function listUploadedImages(): Promise<string[]> {
  if (!hasSupabaseStorage()) {
    try {
      if (!fs.existsSync(uploadDir)) return [];
      const entries = fs.readdirSync(uploadDir, { withFileTypes: true });
      return entries
        .filter((e) => e.isFile() && IMAGE_EXT_RE.test(e.name))
        .map((e) => ({
          name: e.name,
          mtime: fs.statSync(path.join(uploadDir, e.name)).mtimeMs,
        }))
        .sort((a, b) => b.mtime - a.mtime)
        .map((e) => `/uploads/${e.name}`);
    } catch {
      return [];
    }
  }

  try {
    const supabaseUrl = process.env.SUPABASE_URL!.replace(/\/+$/, '');
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'almanaque-uploads';

    const res = await fetch(`${supabaseUrl}/storage/v1/object/list/${bucket}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' },
      }),
    });

    if (!res.ok) return [];
    const items = (await res.json()) as Array<{ name?: string; id?: string | null }>;
    return items
      .filter((item) => item.name && item.id !== null && IMAGE_EXT_RE.test(item.name))
      .map((item) => `${supabaseUrl}/storage/v1/object/public/${bucket}/${item.name}`);
  } catch {
    return [];
  }
}
