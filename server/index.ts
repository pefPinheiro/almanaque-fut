import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { attachUser } from './lib/auth';
import authRoutes from './routes/auth';
import publicRoutes from './routes/public';
import betsRoutes from './routes/bets';
import albumsRoutes from './routes/albums';
import packsRoutes from './routes/packs';
import marketRoutes from './routes/market';
import tradesRoutes from './routes/trades';
import teamRoutes from './routes/team';
import promosRoutes from './routes/promos';
import adminRoutes from './routes/admin';
import friendsRoutes from './routes/friends';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());
app.use(attachUser);

// Static uploads & public assets
app.use('/uploads', express.static(path.resolve(process.cwd(), 'public', 'uploads')));
app.use('/assets', express.static(path.resolve(process.cwd(), 'public', 'assets')));

// API Routes
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'Almanaque Fut API', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);
app.use('/api/bets', betsRoutes);
app.use('/api/albums', albumsRoutes);
app.use('/api/packs', packsRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/trades', tradesRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/promos', promosRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/friends', friendsRoutes);

// Production SPA serving if dist exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(err?.status || 500).json({ error: err?.message || 'Erro interno no servidor.' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`⚽ Almanaque Fut API rodando em http://localhost:${PORT}`);
  });
}

export default app;
