import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../lib/auth';
import { imageUpload, persistUploadedImage, listUploadedImages } from '../lib/upload';
import { parseYouTubeUrl } from '../lib/youtube';
import { recalculateScores } from '../lib/ranking';
import { logActivity } from '../lib/audit';

const router = Router();
router.use(requireAuth, requireAdmin);

// =====================================
// DASHBOARD & UPLOADS
// =====================================
router.get('/dashboard', async (_req, res) => {
  try {
    const [
      usersCount,
      albumsCount,
      stickersCount,
      packsCount,
      matchesPending,
      betsPending,
      activeListings,
      pendingTrades,
      videosCount,
      promosCount,
      teamsCount,
      coinsAgg,
      users,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.album.count(),
      prisma.sticker.count(),
      prisma.packType.count(),
      prisma.match.count({ where: { status: 'SCHEDULED' } }),
      prisma.bet.count({ where: { status: 'PENDING' } }),
      prisma.marketListing.count({ where: { status: 'ACTIVE' } }),
      prisma.tradeOffer.count({ where: { status: 'PENDING' } }),
      prisma.video.count(),
      prisma.promoCode.count({ where: { active: true } }),
      prisma.team.count(),
      prisma.user.aggregate({ _sum: { coins: true } }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          role: true,
          status: true,
          coins: true,
          lastLoginAt: true,
          loginCount: true,
          createdAt: true,
          team: { select: { clubName: true, clubTag: true } },
        },
      }),
    ]);

    return res.json({
      kpis: {
        usersCount,
        albumsCount,
        stickersCount,
        packsCount,
        matchesPending,
        betsPending,
        activeListings,
        pendingTrades,
        videosCount,
        promosCount,
        teamsCount,
        totalCoinsInCirculation: coinsAgg._sum.coins ?? 0,
      },
      users,
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    return res.status(500).json({ error: 'Erro ao carregar dashboard administrativo.' });
  }
});

router.post('/upload', imageUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo de imagem enviado.' });
  try {
    const url = await persistUploadedImage(req.file);
    return res.json({ url });
  } catch (err: any) {
    console.error('Upload error:', err);
    return res.status(500).json({ error: err?.message || 'Erro ao salvar imagem.' });
  }
});

router.get('/uploads', async (_req, res) => {
  try {
    const [uploadedUrls, pageImages] = await Promise.all([
      listUploadedImages(),
      prisma.albumPage.findMany({
        select: { bgImageUrl: true, title: true },
        orderBy: { pageNumber: 'asc' },
      }),
    ]);

    const seen = new Set<string>();
    const images: Array<{ url: string; label: string; source: 'page' | 'upload' | 'asset' }> = [];

    const addImage = (url: string | null | undefined, label: string, source: 'page' | 'upload' | 'asset') => {
      const clean = (url || '').trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      images.push({ url: clean, label, source });
    };

    for (const p of pageImages) {
      const fileName = p.bgImageUrl?.split('/').pop() || p.title;
      addImage(p.bgImageUrl, p.title ? `${p.title} (${fileName})` : fileName, 'page');
    }

    for (const url of uploadedUrls) {
      const fileName = url.split('/').pop() || 'Upload';
      addImage(url, fileName, 'upload');
    }

    addImage('/assets/generated/hero-banner.jpg', 'hero-banner.jpg (Padrão)', 'asset');

    return res.json({ images });
  } catch (err: any) {
    console.error('List uploads error:', err);
    return res.status(500).json({ error: 'Erro ao listar imagens existentes.' });
  }
});

// =====================================
// GESTÃO DE USUÁRIOS, ACESSOS E TROCAS (AUDITORIA)
// =====================================
router.get('/users', async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: [{ lastLoginAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
        coins: true,
        lastLoginAt: true,
        loginCount: true,
        createdAt: true,
        team: true,
        _count: {
          select: {
            userStickers: true,
            userPacks: true,
            bets: true,
            tradesSent: true,
            tradesReceived: true,
            listingsAsSeller: true,
          },
        },
      },
    });
    return res.json({ users });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ error: 'Erro ao listar usuários.' });
  }
});

router.get('/users/:id/details', async (req, res) => {
  try {
    const userId = String(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
        coins: true,
        lastLoginAt: true,
        loginCount: true,
        createdAt: true,
        team: true,
        accessLogs: { orderBy: { createdAt: 'desc' }, take: 25 },
        coinTransactions: { orderBy: { createdAt: 'desc' }, take: 25 },
        userPacks: { where: { quantity: { gt: 0 } }, include: { packType: { select: { name: true } } } },
        _count: { select: { userStickers: true, bets: true, tradesSent: true, tradesReceived: true } },
      },
    });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.json({ user });
  } catch (err) {
    console.error('User details error:', err);
    return res.status(500).json({ error: 'Erro ao carregar dossiê do usuário.' });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const { role, status, emailVerified } = req.body;

    if (targetId === req.user!.id && (role === 'USER' || status === 'SUSPENDED')) {
      return res.status(400).json({ error: 'Você não pode rebaixar ou suspender sua própria conta Admin.' });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: {
        ...(role && ['USER', 'ADMIN'].includes(role) ? { role } : {}),
        ...(status && ['ACTIVE', 'SUSPENDED'].includes(status) ? { status } : {}),
        ...(typeof emailVerified === 'boolean' ? { emailVerified } : {}),
      },
      select: { id: true, name: true, username: true, role: true, status: true, emailVerified: true, coins: true },
    });

    await logActivity(
      req,
      req.user!.id,
      'ADMIN_ACTION',
      `Atualizou @${updated.username}: role=${updated.role}, status=${updated.status}`
    );

    return res.json({ user: updated });
  } catch (err) {
    console.error('Update user error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar usuário.' });
  }
});

router.post('/users/:id/reset-password', async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const newPassword = String(req.body.newPassword || '').trim();
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const target = await prisma.user.update({
      where: { id: targetId },
      data: { passwordHash },
      select: { username: true },
    });
    await logActivity(req, req.user!.id, 'ADMIN_ACTION', `Redefiniu a senha de @${target.username}`);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Erro ao redefinir senha.' });
  }
});

router.post('/users/:id/coins', async (req, res) => {
  try {
    const userId = String(req.params.id);
    const amount = Number(req.body.amount);
    const reason = String(req.body.reason || 'Ajuste administrativo de moedas').trim();
    if (!Number.isInteger(amount) || amount === 0) {
      return res.status(400).json({ error: 'Informe um valor inteiro diferente de zero.' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id: userId }, select: { coins: true, username: true } });
      if (!existing) throw new Error('Usuário não encontrado.');
      const nextCoins = Math.max(0, existing.coins + amount);
      const user = await tx.user.update({
        where: { id: userId },
        data: { coins: nextCoins },
        select: { id: true, name: true, username: true, coins: true },
      });
      await tx.coinTransaction.create({
        data: { userId: user.id, amount, type: 'ADMIN_BONUS', description: reason },
      });
      return user;
    });

    await logActivity(req, req.user!.id, 'ADMIN_ACTION', `Ajustou saldo de @${updated.username} em ${amount > 0 ? '+' : ''}${amount} FUT`);
    return res.json({ user: updated });
  } catch (err) {
    console.error('Grant coins error:', err);
    return res.status(500).json({ error: 'Erro ao ajustar moedas do usuário.' });
  }
});

router.post('/users/:id/reset-album', async (req, res) => {
  try {
    const userId = String(req.params.id);
    const albumId = typeof req.body?.albumId === 'string' && req.body.albumId !== 'ALL' ? req.body.albumId : null;

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, username: true } });
    if (!target) return res.status(404).json({ error: 'Usuário não encontrado.' });

    await prisma.$transaction(async (tx) => {
      if (albumId) {
        const stickers = await tx.sticker.findMany({ where: { albumId }, select: { id: true } });
        const pages = await tx.albumPage.findMany({ where: { albumId }, select: { id: true } });
        const stickerIds = stickers.map((s) => s.id);
        const pageIds = pages.map((p) => p.id);

        if (stickerIds.length > 0) {
          await tx.userSticker.deleteMany({ where: { userId, stickerId: { in: stickerIds } } });
        }
        await tx.albumRewardClaim.deleteMany({ where: { userId, albumId } });
        if (pageIds.length > 0) {
          await tx.pageRewardClaim.deleteMany({ where: { userId, pageId: { in: pageIds } } });
        }
      } else {
        await tx.userSticker.deleteMany({ where: { userId } });
        await tx.albumRewardClaim.deleteMany({ where: { userId } });
        await tx.pageRewardClaim.deleteMany({ where: { userId } });
      }
    });

    await logActivity(
      req,
      req.user!.id,
      'ADMIN_ACTION',
      `Zerou álbum${albumId ? ` (${albumId})` : 's'} de @${target.username}`
    );

    return res.json({ ok: true, message: `Álbum de @${target.username} zerado com sucesso!` });
  } catch (err) {
    console.error('Reset user album error:', err);
    return res.status(500).json({ error: 'Erro ao zerar álbum do usuário.' });
  }
});

router.get('/audit/logs', async (req, res) => {
  try {
    const action = typeof req.query.action === 'string' && req.query.action !== 'ALL' ? req.query.action : undefined;
    const logs = await prisma.accessLog.findMany({
      where: action ? { action } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 120,
      include: {
        user: { select: { id: true, name: true, username: true, role: true, status: true } },
      },
    });
    return res.json({ logs });
  } catch (err) {
    console.error('Audit logs error:', err);
    return res.status(500).json({ error: 'Erro ao carregar logs de acesso.' });
  }
});

router.get('/audit/trades', async (_req, res) => {
  try {
    const [trades, listings, stickers] = await Promise.all([
      prisma.tradeOffer.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          proposer: { select: { id: true, name: true, username: true } },
          recipient: { select: { id: true, name: true, username: true } },
        },
      }),
      prisma.marketListing.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          seller: { select: { id: true, name: true, username: true } },
          buyer: { select: { id: true, name: true, username: true } },
          sticker: { select: { id: true, name: true, number: true, rarity: true } },
          packType: { select: { id: true, name: true } },
        },
      }),
      prisma.sticker.findMany({ select: { id: true, name: true, number: true, rarity: true } }),
    ]);

    const stickerMap = new Map(stickers.map((s) => [s.id, s]));
    const hydrate = (jsonStr: string) =>
      (JSON.parse(jsonStr || '[]') as Array<{ stickerId: string; qty: number }>).map((it) => ({
        ...it,
        sticker: stickerMap.get(it.stickerId) || null,
      }));

    return res.json({
      trades: trades.map((t) => ({
        ...t,
        offeredStickers: hydrate(t.offeredStickersJson),
        requestedStickers: hydrate(t.requestedStickersJson),
      })),
      listings,
    });
  } catch (err) {
    console.error('Audit trades error:', err);
    return res.status(500).json({ error: 'Erro ao carregar monitor de trocas e mercado.' });
  }
});

router.post('/audit/trades/:id/cancel', async (req, res) => {
  try {
    const id = String(req.params.id);
    const updated = await prisma.tradeOffer.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: 'CANCELLED', resolvedAt: new Date() },
    });
    if (updated.count === 0) return res.status(400).json({ error: 'Troca não está mais pendente.' });
    await logActivity(req, req.user!.id, 'ADMIN_ACTION', `Cancelou troca pendente #${id.slice(-6)}`);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Admin cancel trade error:', err);
    return res.status(500).json({ error: 'Erro ao cancelar troca.' });
  }
});

router.post('/audit/listings/:id/cancel', async (req, res) => {
  try {
    const id = String(req.params.id);
    await prisma.$transaction(async (tx) => {
      const listing = await tx.marketListing.findUnique({ where: { id } });
      if (!listing || listing.status !== 'ACTIVE') throw new Error('Anúncio não está mais ativo.');
      const locked = await tx.marketListing.updateMany({
        where: { id, status: 'ACTIVE' },
        data: { status: 'CANCELLED' },
      });
      if (locked.count === 0) throw new Error('Não foi possível cancelar o anúncio.');

      if (listing.itemType === 'STICKER' && listing.stickerId) {
        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId: listing.sellerId, stickerId: listing.stickerId } },
          update: { quantity: { increment: 1 } },
          create: { userId: listing.sellerId, stickerId: listing.stickerId, quantity: 1 },
        });
      } else if (listing.itemType === 'PACK' && listing.packTypeId) {
        await tx.userPack.upsert({
          where: { userId_packTypeId: { userId: listing.sellerId, packTypeId: listing.packTypeId } },
          update: { quantity: { increment: 1 } },
          create: { userId: listing.sellerId, packTypeId: listing.packTypeId, quantity: 1 },
        });
      }
    });
    await logActivity(req, req.user!.id, 'ADMIN_ACTION', `Cancelou anúncio #${id.slice(-6)} e devolveu item ao vendedor`);
    return res.json({ ok: true });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Erro ao remover anúncio.' });
  }
});

// =====================================
// 1. ÁLBUNS, PÁGINAS COM SLOTS LIVRES & FIGURINHAS
// =====================================
router.get('/albums', async (_req, res) => {
  const albums = await prisma.album.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    include: {
      pages: { orderBy: { pageNumber: 'asc' } },
      stickers: { orderBy: { number: 'asc' } },
    },
  });
  return res.json({
    albums: albums.map((a) => ({
      ...a,
      pages: a.pages.map((p) => ({ ...p, slots: JSON.parse(p.slotsJson || '[]') })),
    })),
  });
});

router.post('/albums', async (req, res) => {
  try {
    const { name, description, coverUrl, completionReward, active } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Nome do álbum é obrigatório.' });
    const baseSlug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug || 'album'}-${Date.now().toString().slice(-4)}`;

    const defaultSlots = [
      { id: 'slot-1', stickerNumber: 1, x: 16, y: 50, orientation: 'PORTRAIT', angle: 0, compositeLayout: 'SINGLE' },
      { id: 'slot-2', stickerNumber: 2, x: 39, y: 50, orientation: 'PORTRAIT', angle: 0, compositeLayout: 'SINGLE' },
      { id: 'slot-3', stickerNumber: 3, x: 61, y: 50, orientation: 'PORTRAIT', angle: 0, compositeLayout: 'SINGLE' },
      { id: 'slot-4', stickerNumber: 4, x: 84, y: 50, orientation: 'PORTRAIT', angle: 0, compositeLayout: 'SINGLE' },
    ];

    const album = await prisma.album.create({
      data: {
        name: name.trim(),
        slug,
        description: String(description || '').trim(),
        coverUrl: coverUrl?.trim() || '/assets/generated/sticker-maracana.jpg',
        completionReward: Number(completionReward) || 600,
        active: active !== false,
        pages: {
          create: {
            pageNumber: 1,
            title: 'Página 1 — Abertura',
            subtitle: 'Arraste, gire e organize os espaços numerados das figurinhas.',
            bgImageUrl: '/assets/generated/hero-banner.jpg',
            bgColor: '#FAF6EB',
            bgOpacity: 18,
            themeStyle: 'EDITORIAL',
            slotsJson: JSON.stringify(defaultSlots),
          },
        },
      },
      include: { pages: true, stickers: true },
    });
    return res.status(201).json({
      album: {
        ...album,
        pages: album.pages.map((p) => ({ ...p, slots: JSON.parse(p.slotsJson || '[]') })),
      },
    });
  } catch (err) {
    console.error('Create album error:', err);
    return res.status(500).json({ error: 'Erro ao criar álbum.' });
  }
});

router.put('/albums/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const { name, description, coverUrl, completionReward, active, sortOrder } = req.body;
    const album = await prisma.album.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(description !== undefined ? { description: String(description).trim() } : {}),
        ...(coverUrl !== undefined ? { coverUrl: String(coverUrl).trim() } : {}),
        ...(completionReward !== undefined ? { completionReward: Number(completionReward) } : {}),
        ...(active !== undefined ? { active: Boolean(active) } : {}),
        ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
      },
      include: { pages: { orderBy: { pageNumber: 'asc' } }, stickers: { orderBy: { number: 'asc' } } },
    });
    return res.json({
      album: {
        ...album,
        pages: album.pages.map((p) => ({ ...p, slots: JSON.parse(p.slotsJson || '[]') })),
      },
    });
  } catch (err) {
    console.error('Update album error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar álbum.' });
  }
});

router.delete('/albums/:id', async (req, res) => {
  try {
    await prisma.album.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete album error:', err);
    return res.status(500).json({ error: 'Erro ao excluir álbum.' });
  }
});

async function syncStickersWithPageSlots(albumId: string, pageId: string, slots: any[]) {
  if (!Array.isArray(slots)) return;
  for (const slot of slots) {
    const num = Number(slot.stickerNumber);
    if (!Number.isInteger(num) || num < 1) continue;
    await prisma.sticker.updateMany({
      where: { albumId, number: num },
      data: {
        pageId,
        orientation: slot.orientation === 'LANDSCAPE' ? 'LANDSCAPE' : 'PORTRAIT',
        compositeType: slot.compositeLayout || 'SINGLE',
        compositeGroup: slot.compositeGroup || null,
        compositeIndex: slot.compositeIndex ? Number(slot.compositeIndex) : null,
      },
    });
  }
}

router.post('/album-pages', async (req, res) => {
  try {
    const { albumId, pageNumber, title, subtitle, bgImageUrl, bgColor, bgOpacity, themeStyle, completionReward, slots } = req.body;
    if (!albumId || !title?.trim()) {
      return res.status(400).json({ error: 'Álbum e título da página são obrigatórios.' });
    }
    const existingPages = await prisma.albumPage.findMany({ where: { albumId }, select: { pageNumber: true, slotsJson: true } });
    const nextNum =
      pageNumber && Number(pageNumber) > 0
        ? Number(pageNumber)
        : existingPages.reduce((m, p) => Math.max(m, p.pageNumber), 0) + 1;

    // Auto-calculate starting sticker number for default slots on a new page
    const maxSlotNum = existingPages
      .flatMap((p) => JSON.parse(p.slotsJson || '[]'))
      .reduce((m: number, s: any) => Math.max(m, Number(s.stickerNumber || 0)), 0);
    const defaultSlots = Array.isArray(slots)
      ? slots
      : [1, 2, 3, 4].map((i) => ({
          id: `p${nextNum}-s${maxSlotNum + i}`,
          stickerNumber: maxSlotNum + i,
          x: 16 + (i - 1) * 22.6,
          y: 50,
          orientation: 'PORTRAIT',
          angle: 0,
          compositeLayout: 'SINGLE',
        }));

    const page = await prisma.albumPage.create({
      data: {
        albumId,
        pageNumber: nextNum,
        title: title.trim(),
        subtitle: String(subtitle || '').trim(),
        bgImageUrl: String(bgImageUrl || '').trim(),
        bgColor: bgColor || '#FAF6EB',
        bgOpacity: Number(bgOpacity ?? 22),
        themeStyle: themeStyle || 'EDITORIAL',
        completionReward: Math.max(0, Number(completionReward ?? 100)),
        slotsJson: JSON.stringify(defaultSlots),
      },
    });

    await syncStickersWithPageSlots(albumId, page.id, defaultSlots);
    return res.status(201).json({ page: { ...page, slots: defaultSlots } });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({ error: 'Já existe uma página com esse número nesse álbum.' });
    }
    console.error('Create page error:', err);
    return res.status(500).json({ error: 'Erro ao criar página do álbum.' });
  }
});

router.put('/album-pages/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const { pageNumber, title, subtitle, bgImageUrl, bgColor, bgOpacity, themeStyle, completionReward, slots } = req.body;
    const page = await prisma.albumPage.update({
      where: { id },
      data: {
        ...(pageNumber !== undefined ? { pageNumber: Number(pageNumber) } : {}),
        ...(title !== undefined ? { title: String(title).trim() } : {}),
        ...(subtitle !== undefined ? { subtitle: String(subtitle).trim() } : {}),
        ...(bgImageUrl !== undefined ? { bgImageUrl: String(bgImageUrl).trim() } : {}),
        ...(bgColor !== undefined ? { bgColor: String(bgColor) } : {}),
        ...(bgOpacity !== undefined ? { bgOpacity: Number(bgOpacity) } : {}),
        ...(themeStyle !== undefined ? { themeStyle: String(themeStyle) } : {}),
        ...(completionReward !== undefined ? { completionReward: Math.max(0, Number(completionReward)) } : {}),
        ...(slots !== undefined ? { slotsJson: JSON.stringify(slots) } : {}),
      },
    });
    if (Array.isArray(slots)) {
      await syncStickersWithPageSlots(page.albumId, page.id, slots);
    }
    return res.json({ page: { ...page, slots: JSON.parse(page.slotsJson || '[]') } });
  } catch (err) {
    console.error('Update page error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar página.' });
  }
});

router.delete('/album-pages/:id', async (req, res) => {
  try {
    await prisma.albumPage.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete page error:', err);
    return res.status(500).json({ error: 'Erro ao excluir página.' });
  }
});

// Duplicate an album page keeping its visual theme, background & slot layout with fresh numbers!
router.post('/album-pages/:id/duplicate', async (req, res) => {
  try {
    const sourceId = String(req.params.id);
    const source = await prisma.albumPage.findUnique({ where: { id: sourceId } });
    if (!source) return res.status(404).json({ error: 'Página não encontrada.' });

    const [allPages, allStickers] = await Promise.all([
      prisma.albumPage.findMany({ where: { albumId: source.albumId }, orderBy: { pageNumber: 'asc' } }),
      prisma.sticker.findMany({ where: { albumId: source.albumId }, select: { number: true } }),
    ]);

    const nextPageNumber = allPages.reduce((m, p) => Math.max(m, p.pageNumber), 0) + 1;

    // Find next free sticker number across all pages and stickers in this album
    const usedNums = new Set<number>([
      ...allStickers.map((s) => s.number),
      ...allPages.flatMap((p) => (JSON.parse(p.slotsJson || '[]') as any[]).map((sl) => Number(sl.stickerNumber))),
    ]);
    let nextNum = (usedNums.size ? Math.max(...Array.from(usedNums)) : 0) + 1;

    const sourceSlots = JSON.parse(source.slotsJson || '[]') as any[];
    const groupRename = new Map<string, string>();
    const suffix = Date.now().toString(36);

    const clonedSlots = sourceSlots.map((sl, idx) => {
      const assignedNum = nextNum++;
      let nextGroup = sl.compositeGroup || null;
      if (nextGroup) {
        if (!groupRename.has(nextGroup)) {
          groupRename.set(nextGroup, `${nextGroup}-cp-${suffix}`);
        }
        nextGroup = groupRename.get(nextGroup)!;
      }
      return {
        ...sl,
        id: `p${nextPageNumber}-s${assignedNum}-${idx}-${suffix}`,
        stickerNumber: assignedNum,
        compositeGroup: nextGroup,
      };
    });

    const duplicated = await prisma.albumPage.create({
      data: {
        albumId: source.albumId,
        pageNumber: nextPageNumber,
        title: `${source.title} (Cópia)`,
        subtitle: source.subtitle,
        bgImageUrl: source.bgImageUrl,
        bgColor: source.bgColor,
        bgOpacity: source.bgOpacity,
        themeStyle: source.themeStyle,
        slotsJson: JSON.stringify(clonedSlots),
      },
    });

    return res.status(201).json({ page: { ...duplicated, slots: clonedSlots } });
  } catch (err) {
    console.error('Duplicate page error:', err);
    return res.status(500).json({ error: 'Erro ao duplicar página.' });
  }
});

// Helper: Locate matching slot inside Album's pages by (albumId, number)!
async function findSlotByAlbumAndNumber(albumId: string, num: number) {
  const pages = await prisma.albumPage.findMany({ where: { albumId }, orderBy: { pageNumber: 'asc' } });
  for (const p of pages) {
    const slots = JSON.parse(p.slotsJson || '[]') as any[];
    const match = slots.find((s) => Number(s.stickerNumber) === num);
    if (match) return { page: p, slot: match };
  }
  return { page: pages[0] || null, slot: null };
}

router.post('/stickers', async (req, res) => {
  try {
    const {
      albumId,
      pageId,
      number,
      name,
      category,
      description,
      imageUrl,
      curiosity,
      rarity,
      orientation,
      compositeType,
      compositeGroup,
      compositeIndex,
      compositeUseCrop,
    } = req.body;

    if (!albumId || !name?.trim()) {
      return res.status(400).json({ error: 'Álbum e nome da figurinha são obrigatórios.' });
    }
    const num = Number(number);
    if (!Number.isInteger(num) || num < 1) {
      return res.status(400).json({ error: 'Número da figurinha inválido.' });
    }

    // Point 4: Automatically associate Sticker to the exact Album Page & Slot matching `number`!
    const found = await findSlotByAlbumAndNumber(albumId, num);
    const resolvedPageId = found.slot ? found.page?.id : pageId || found.page?.id || null;
    const resolvedOrientation = found.slot?.orientation || (orientation === 'LANDSCAPE' ? 'LANDSCAPE' : 'PORTRAIT');
    const resolvedCompositeType = found.slot?.compositeLayout || compositeType || 'SINGLE';
    const resolvedCompositeGroup = found.slot?.compositeGroup || compositeGroup?.trim() || null;
    const resolvedCompositeIndex = found.slot?.compositeIndex || (compositeIndex ? Number(compositeIndex) : null);

    const sticker = await prisma.sticker.create({
      data: {
        albumId,
        pageId: resolvedPageId,
        number: num,
        name: name.trim(),
        category: String(category || 'Jogador').trim(),
        description: String(description || '').trim(),
        imageUrl: imageUrl?.trim() || '/assets/generated/sticker-joia-2027.jpg',
        curiosity: String(curiosity || '').trim(),
        rarity: rarity || 'COMMON',
        orientation: resolvedOrientation,
        compositeType: resolvedCompositeType,
        compositeGroup: resolvedCompositeGroup,
        compositeIndex: resolvedCompositeIndex,
        compositeUseCrop: Boolean(compositeUseCrop),
      },
    });
    return res.status(201).json({ sticker, matchedSlot: Boolean(found.slot), pageNumber: found.page?.pageNumber || null });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({ error: 'Já existe uma figurinha com este número nesse álbum.' });
    }
    console.error('Create sticker error:', err);
    return res.status(500).json({ error: 'Erro ao criar figurinha.' });
  }
});

// 1-Click Composite Sticker Generator (also places/syncs slots on target page if missing!)
router.post('/stickers/composite', async (req, res) => {
  try {
    const {
      albumId,
      pageId,
      startNumber,
      slotNumbers,
      compositeGroup: existingGroup,
      baseName,
      category,
      description,
      curiosity,
      rarity,
      compositeType,
      imageUrl,
      partImageUrls,
    } = req.body;

    if (!albumId || !baseName?.trim() || (!imageUrl?.trim() && !Array.isArray(partImageUrls))) {
      return res.status(400).json({ error: 'Informe álbum, nome base e imagem do painel.' });
    }

    const totalParts = compositeType === 'QUAD_2X2' ? 4 : 2;
    const orientation = compositeType === 'QUAD_2X2' ? 'LANDSCAPE' : 'PORTRAIT';
    const groupCode = existingGroup ? String(existingGroup) : `comp-${Date.now().toString(36)}`;
    const firstNum = Math.max(1, Number(startNumber) || 1);
    const targetNums: number[] =
      Array.isArray(slotNumbers) && slotNumbers.length === totalParts
        ? slotNumbers.map((n: any) => Math.max(1, Number(n) || 1))
        : Array.from({ length: totalParts }, (_, i) => firstNum + i);

    const hasSlicedParts = Array.isArray(partImageUrls) && partImageUrls.length === totalParts;

    const created = await prisma.$transaction(async (tx) => {
      const results = [];
      for (let i = 0; i < totalParts; i++) {
        const partNumber = targetNums[i];
        const partImage = hasSlicedParts ? String(partImageUrls[i]).trim() : String(imageUrl).trim();
        const partUseCrop = !hasSlicedParts;

        const existingSticker = await tx.sticker.findFirst({
          where: { albumId, number: partNumber },
        });

        const payload = {
          pageId: pageId || null,
          name: `${baseName.trim()} (Parte ${i + 1}/${totalParts})`,
          category: String(category || 'Evento').trim(),
          description: String(description || '').trim(),
          imageUrl: partImage,
          curiosity: String(curiosity || '').trim(),
          rarity: rarity || 'RARE',
          orientation,
          compositeType: compositeType || 'DUO_HORIZONTAL',
          compositeGroup: groupCode,
          compositeIndex: i + 1,
          compositeUseCrop: partUseCrop,
        };

        const partSticker = existingSticker
          ? await tx.sticker.update({
              where: { id: existingSticker.id },
              data: payload,
            })
          : await tx.sticker.create({
              data: {
                albumId,
                number: partNumber,
                ...payload,
              },
            });

        results.push(partSticker);
      }

      // Auto-add matching composite slots to the target page if not already there!
      if (pageId) {
        const page = await tx.albumPage.findUnique({ where: { id: pageId } });
        if (page) {
          const existingSlots = JSON.parse(page.slotsJson || '[]') as any[];
          const existingNums = new Set(existingSlots.map((s) => Number(s.stickerNumber)));
          const newSlots = [...existingSlots];
          const coords =
            compositeType === 'QUAD_2X2'
              ? [
                  { x: 38, y: 32 },
                  { x: 62, y: 32 },
                  { x: 38, y: 68 },
                  { x: 62, y: 68 },
                ]
              : compositeType === 'DUO_VERTICAL'
                ? [
                    { x: 50, y: 30 },
                    { x: 50, y: 70 },
                  ]
                : [
                    { x: 41, y: 50 },
                    { x: 59, y: 50 },
                  ];

          for (let i = 0; i < totalParts; i++) {
            const num = targetNums[i];
            if (!existingNums.has(num)) {
              newSlots.push({
                id: `${groupCode}-${i + 1}`,
                stickerNumber: num,
                x: coords[i].x,
                y: coords[i].y,
                orientation,
                angle: 0,
                compositeGroup: groupCode,
                compositeLayout: compositeType || 'DUO_HORIZONTAL',
                compositeIndex: i + 1,
              });
            }
          }
          await tx.albumPage.update({
            where: { id: pageId },
            data: { slotsJson: JSON.stringify(newSlots) },
          });
        }
      }
      return results;
    });

    return res.status(201).json({
      stickers: created,
      compositeGroup: groupCode,
      slicedImages: hasSlicedParts,
    });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({
        error: 'Um dos números sequenciais já está em uso neste álbum. Escolha um número inicial livre.',
      });
    }
    console.error('Composite sticker error:', err);
    return res.status(500).json({ error: 'Erro ao criar figurinha composta.' });
  }
});

router.put('/stickers/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const current = await prisma.sticker.findUnique({ where: { id } });
    if (!current) return res.status(404).json({ error: 'Figurinha não encontrada.' });

    const { albumId, number, name, category, description, imageUrl, curiosity, rarity, orientation, compositeUseCrop } =
      req.body;

    const targetAlbumId = albumId || current.albumId;
    const targetNumber = number !== undefined ? Number(number) : current.number;
    const found = await findSlotByAlbumAndNumber(targetAlbumId, targetNumber);

    const sticker = await prisma.sticker.update({
      where: { id },
      data: {
        albumId: targetAlbumId,
        number: targetNumber,
        pageId: found.slot ? found.page?.id : found.page?.id || current.pageId,
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(category !== undefined ? { category: String(category).trim() } : {}),
        ...(description !== undefined ? { description: String(description).trim() } : {}),
        ...(imageUrl !== undefined ? { imageUrl: String(imageUrl).trim() } : {}),
        ...(curiosity !== undefined ? { curiosity: String(curiosity).trim() } : {}),
        ...(rarity !== undefined ? { rarity } : {}),
        orientation: found.slot?.orientation || orientation || current.orientation,
        compositeType: found.slot?.compositeLayout || current.compositeType,
        compositeGroup: found.slot?.compositeGroup !== undefined ? found.slot.compositeGroup : current.compositeGroup,
        compositeIndex: found.slot?.compositeIndex !== undefined ? found.slot.compositeIndex : current.compositeIndex,
        ...(compositeUseCrop !== undefined ? { compositeUseCrop: Boolean(compositeUseCrop) } : {}),
      },
    });
    return res.json({ sticker });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(409).json({ error: 'Número já utilizado por outra figurinha neste álbum.' });
    }
    console.error('Update sticker error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar figurinha.' });
  }
});

router.delete('/stickers/:id', async (req, res) => {
  try {
    await prisma.sticker.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete sticker error:', err);
    return res.status(500).json({ error: 'Erro ao excluir figurinha.' });
  }
});

// =====================================
// 2. GERENCIADOR DE PACOTES (TODOS OS 4 ESCOPOS!)
// =====================================
router.get('/packs', async (_req, res) => {
  const packs = await prisma.packType.findMany({
    orderBy: { createdAt: 'desc' },
    include: { album: { select: { id: true, name: true } } },
  });
  return res.json({
    packs: packs.map((p) => ({
      ...p,
      rarityWeights: JSON.parse(p.rarityWeightsJson),
      albumIds: JSON.parse(p.albumIdsJson || '[]'),
      stickerIds: JSON.parse(p.stickerIdsJson || '[]'),
    })),
  });
});

router.post('/packs', async (req, res) => {
  try {
    const {
      name,
      description,
      imageUrl,
      price,
      stickerCount,
      scope,
      albumId,
      albumIds,
      stickerIds,
      filterCategory,
      rarityWeights,
      active,
    } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Nome do pacote é obrigatório.' });

    const validScope = ['ALBUM_SPECIFIC', 'MULTI_ALBUM', 'GENERAL', 'CUSTOM_STICKERS'].includes(scope)
      ? scope
      : 'GENERAL';

    const weights = rarityWeights || { COMMON: 40, UNCOMMON: 25, RARE: 18, EPIC_GOLD: 7, EPIC_INK: 5, LEGENDARY: 5 };
    const pack = await prisma.packType.create({
      data: {
        name: name.trim(),
        description: String(description || '').trim(),
        imageUrl: imageUrl?.trim() || '/assets/generated/pack-geral.svg',
        price: Number(price) || 120,
        stickerCount: Number(stickerCount) || 4,
        scope: validScope,
        albumId: validScope === 'ALBUM_SPECIFIC' && albumId ? albumId : null,
        albumIdsJson: validScope === 'MULTI_ALBUM' ? JSON.stringify(Array.isArray(albumIds) ? albumIds : []) : '[]',
        stickerIdsJson:
          validScope === 'CUSTOM_STICKERS' ? JSON.stringify(Array.isArray(stickerIds) ? stickerIds : []) : '[]',
        filterCategory: validScope === 'CUSTOM_STICKERS' && filterCategory ? String(filterCategory).trim() : null,
        rarityWeightsJson: JSON.stringify(weights),
        active: active !== false,
      },
      include: { album: { select: { id: true, name: true } } },
    });

    return res.status(201).json({
      pack: {
        ...pack,
        rarityWeights: weights,
        albumIds: JSON.parse(pack.albumIdsJson),
        stickerIds: JSON.parse(pack.stickerIdsJson),
      },
    });
  } catch (err) {
    console.error('Create pack error:', err);
    return res.status(500).json({ error: 'Erro ao criar pacote.' });
  }
});

router.put('/packs/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const {
      name,
      description,
      imageUrl,
      price,
      stickerCount,
      scope,
      albumId,
      albumIds,
      stickerIds,
      filterCategory,
      rarityWeights,
      active,
    } = req.body;

    const validScope = ['ALBUM_SPECIFIC', 'MULTI_ALBUM', 'GENERAL', 'CUSTOM_STICKERS'].includes(scope)
      ? scope
      : undefined;

    const pack = await prisma.packType.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(description !== undefined ? { description: String(description).trim() } : {}),
        ...(imageUrl !== undefined ? { imageUrl: String(imageUrl).trim() } : {}),
        ...(price !== undefined ? { price: Number(price) } : {}),
        ...(stickerCount !== undefined ? { stickerCount: Number(stickerCount) } : {}),
        ...(validScope
          ? {
              scope: validScope,
              albumId: validScope === 'ALBUM_SPECIFIC' && albumId ? albumId : null,
              albumIdsJson: validScope === 'MULTI_ALBUM' ? JSON.stringify(Array.isArray(albumIds) ? albumIds : []) : '[]',
              stickerIdsJson:
                validScope === 'CUSTOM_STICKERS' ? JSON.stringify(Array.isArray(stickerIds) ? stickerIds : []) : '[]',
              filterCategory:
                validScope === 'CUSTOM_STICKERS' && filterCategory ? String(filterCategory).trim() : null,
            }
          : {}),
        ...(rarityWeights !== undefined ? { rarityWeightsJson: JSON.stringify(rarityWeights) } : {}),
        ...(active !== undefined ? { active: Boolean(active) } : {}),
      },
      include: { album: { select: { id: true, name: true } } },
    });

    return res.json({
      pack: {
        ...pack,
        rarityWeights: JSON.parse(pack.rarityWeightsJson),
        albumIds: JSON.parse(pack.albumIdsJson),
        stickerIds: JSON.parse(pack.stickerIdsJson),
      },
    });
  } catch (err) {
    console.error('Update pack error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar pacote.' });
  }
});

router.delete('/packs/:id', async (req, res) => {
  try {
    await prisma.packType.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete pack error:', err);
    return res.status(500).json({ error: 'Erro ao excluir pacote.' });
  }
});

router.post('/packs/grant', async (req, res) => {
  try {
    const { packTypeId, target, userId, quantity } = req.body;
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
    if (!packTypeId) return res.status(400).json({ error: 'Selecione um pacote.' });

    const pack = await prisma.packType.findUnique({ where: { id: packTypeId } });
    if (!pack) return res.status(404).json({ error: 'Pacote não encontrado.' });

    let recipients: string[] = [];
    if (target === 'ALL') {
      const users = await prisma.user.findMany({ select: { id: true } });
      recipients = users.map((u) => u.id);
    } else if (userId) {
      recipients = [userId];
    } else {
      return res.status(400).json({ error: 'Selecione um usuário ou "Todos os Usuários".' });
    }

    await prisma.$transaction(async (tx) => {
      for (const uid of recipients) {
        await tx.userPack.upsert({
          where: { userId_packTypeId: { userId: uid, packTypeId } },
          update: { quantity: { increment: qty } },
          create: { userId: uid, packTypeId, quantity: qty },
        });
      }
    });

    await logActivity(req, req.user!.id, 'ADMIN_ACTION', `Enviou ${qty}x "${pack.name}" para ${recipients.length} usuário(s)`);
    return res.json({ ok: true, grantedTo: recipients.length, quantity: qty, packName: pack.name });
  } catch (err) {
    console.error('Grant pack error:', err);
    return res.status(500).json({ error: 'Erro ao enviar pacotes bônus.' });
  }
});

// =====================================
// 3. CÓDIGOS PROMOCIONAIS COM VALIDADE
// =====================================
router.get('/promos', async (_req, res) => {
  const promos = await prisma.promoCode.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      sticker: { select: { id: true, name: true, number: true, album: { select: { name: true } } } },
      packType: { select: { id: true, name: true } },
    },
  });
  return res.json({ promos });
});

router.post('/promos', async (req, res) => {
  try {
    const { code, description, rewardType, coinsAmount, stickerId, packTypeId, rewardQty, expiresAt, maxUses, active } =
      req.body;
    const cleanCode = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (cleanCode.length < 3) return res.status(400).json({ error: 'Informe um código com pelo menos 3 caracteres.' });
    if (!['COINS', 'STICKER', 'PACK'].includes(rewardType)) return res.status(400).json({ error: 'Tipo inválido.' });
    if (!expiresAt) return res.status(400).json({ error: 'Defina a data/hora de validade.' });

    const promo = await prisma.promoCode.create({
      data: {
        code: cleanCode,
        description: String(description || '').trim(),
        rewardType,
        coinsAmount: rewardType === 'COINS' ? Math.max(1, Number(coinsAmount) || 100) : 0,
        stickerId: rewardType === 'STICKER' ? stickerId || null : null,
        packTypeId: rewardType === 'PACK' ? packTypeId || null : null,
        rewardQty: Math.max(1, Number(rewardQty) || 1),
        expiresAt: new Date(expiresAt),
        maxUses: maxUses ? Math.max(1, Number(maxUses)) : null,
        active: active !== false,
      },
      include: {
        sticker: { select: { id: true, name: true, number: true } },
        packType: { select: { id: true, name: true } },
      },
    });
    return res.status(201).json({ promo });
  } catch (err: any) {
    if (err?.code === 'P2002') return res.status(409).json({ error: 'Já existe um código com esse texto.' });
    console.error('Create promo error:', err);
    return res.status(500).json({ error: 'Erro ao criar código promocional.' });
  }
});

router.put('/promos/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const { active, expiresAt, maxUses, description } = req.body;
    const promo = await prisma.promoCode.update({
      where: { id },
      data: {
        ...(active !== undefined ? { active: Boolean(active) } : {}),
        ...(expiresAt !== undefined ? { expiresAt: new Date(expiresAt) } : {}),
        ...(maxUses !== undefined ? { maxUses: maxUses ? Number(maxUses) : null } : {}),
        ...(description !== undefined ? { description: String(description).trim() } : {}),
      },
    });
    return res.json({ promo });
  } catch (err) {
    console.error('Update promo error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar código promocional.' });
  }
});

router.delete('/promos/:id', async (req, res) => {
  try {
    await prisma.promoCode.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete promo error:', err);
    return res.status(500).json({ error: 'Erro ao excluir código promocional.' });
  }
});

// =====================================
// 4. CATÁLOGO DE TIMES, LIGAS, RODADAS & APURAÇÃO
// =====================================
router.get('/teams', async (_req, res) => {
  const teams = await prisma.team.findMany({ orderBy: { name: 'asc' } });
  return res.json({ teams });
});

router.post('/teams', async (req, res) => {
  try {
    const { name, shortName, crestUrl, primaryColor, secondaryColor, leagueTag } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Nome do time é obrigatório.' });
    const team = await prisma.team.create({
      data: {
        name: name.trim(),
        shortName: String(shortName || name.slice(0, 3)).trim().toUpperCase().slice(0, 4),
        crestUrl: String(crestUrl || '').trim(),
        primaryColor: primaryColor || '#0E7C3A',
        secondaryColor: secondaryColor || '#F9C80E',
        leagueTag: String(leagueTag || 'Geral').trim(),
      },
    });
    return res.status(201).json({ team });
  } catch (err: any) {
    if (err?.code === 'P2002') return res.status(409).json({ error: 'Já existe um time cadastrado com este nome.' });
    console.error('Create team error:', err);
    return res.status(500).json({ error: 'Erro ao cadastrar time.' });
  }
});

router.delete('/teams/:id', async (req, res) => {
  try {
    await prisma.team.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete team error:', err);
    return res.status(500).json({ error: 'Erro ao excluir time.' });
  }
});

router.get('/competitions', async (_req, res) => {
  const competitions = await prisma.competition.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      rounds: {
        orderBy: { number: 'desc' },
        include: {
          matches: {
            orderBy: { matchDate: 'asc' },
            include: { _count: { select: { bets: true } } },
          },
        },
      },
    },
  });
  return res.json({ competitions });
});

router.post('/competitions', async (req, res) => {
  try {
    const { name, type, season, country, logoUrl, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Nome da competição/liga é obrigatório.' });
    const comp = await prisma.competition.create({
      data: {
        name: name.trim(),
        type: ['LIGA', 'COPA', 'INTERNACIONAL', 'ESPECIAL'].includes(type) ? type : 'LIGA',
        season: String(season || '2027').trim(),
        country: String(country || 'Brasil').trim(),
        logoUrl: String(logoUrl || '').trim(),
        description: String(description || '').trim(),
        active: true,
      },
    });
    return res.status(201).json({ competition: comp });
  } catch (err) {
    console.error('Create competition error:', err);
    return res.status(500).json({ error: 'Erro ao criar competição/liga.' });
  }
});

router.put('/competitions/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const { name, type, season, country, active } = req.body;
    const comp = await prisma.competition.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(type !== undefined ? { type } : {}),
        ...(season !== undefined ? { season: String(season).trim() } : {}),
        ...(country !== undefined ? { country: String(country).trim() } : {}),
        ...(active !== undefined ? { active: Boolean(active) } : {}),
      },
    });
    return res.json({ competition: comp });
  } catch (err) {
    console.error('Update competition error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar competição.' });
  }
});

router.delete('/competitions/:id', async (req, res) => {
  try {
    await prisma.competition.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete competition error:', err);
    return res.status(500).json({ error: 'Erro ao excluir competição.' });
  }
});

router.post('/rounds', async (req, res) => {
  try {
    const { competitionId, number, name, isActive } = req.body;
    if (!competitionId || !name?.trim()) return res.status(400).json({ error: 'Competição e nome são obrigatórios.' });
    const round = await prisma.$transaction(async (tx) => {
      if (isActive) await tx.round.updateMany({ where: { competitionId }, data: { isActive: false } });
      return tx.round.create({
        data: {
          competitionId,
          number: Number(number) || 1,
          name: name.trim(),
          isActive: Boolean(isActive),
          status: isActive ? 'ACTIVE' : 'UPCOMING',
        },
      });
    });
    return res.status(201).json({ round });
  } catch (err) {
    console.error('Create round error:', err);
    return res.status(500).json({ error: 'Erro ao criar rodada.' });
  }
});

router.post('/rounds/:id/activate', async (req, res) => {
  try {
    const target = await prisma.round.findUnique({ where: { id: String(req.params.id) } });
    if (!target) return res.status(404).json({ error: 'Rodada não encontrada.' });
    await prisma.$transaction(async (tx) => {
      await tx.round.updateMany({ where: { competitionId: target.competitionId }, data: { isActive: false } });
      await tx.round.update({ where: { id: target.id }, data: { isActive: true, status: 'ACTIVE' } });
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Activate round error:', err);
    return res.status(500).json({ error: 'Erro ao ativar rodada.' });
  }
});

router.post('/matches', async (req, res) => {
  try {
    const { roundId, homeTeam, homeCrestUrl, homeColor, awayTeam, awayCrestUrl, awayColor, matchDate, coinsReward, pointsReward } =
      req.body;
    if (!roundId || !homeTeam?.trim() || !awayTeam?.trim() || !matchDate) {
      return res.status(400).json({ error: 'Preencha rodada, mandante, visitante e data/hora.' });
    }
    const match = await prisma.match.create({
      data: {
        roundId,
        homeTeam: homeTeam.trim(),
        homeCrestUrl: String(homeCrestUrl || '').trim(),
        homeColor: homeColor || '#0E7C3A',
        awayTeam: awayTeam.trim(),
        awayCrestUrl: String(awayCrestUrl || '').trim(),
        awayColor: awayColor || '#0077B6',
        matchDate: new Date(matchDate),
        coinsReward: Number(coinsReward) || 50,
        pointsReward: Number(pointsReward) || 15,
        status: 'SCHEDULED',
      },
    });
    return res.status(201).json({ match });
  } catch (err) {
    console.error('Create match error:', err);
    return res.status(500).json({ error: 'Erro ao criar partida.' });
  }
});

router.delete('/matches/:id', async (req, res) => {
  try {
    await prisma.match.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete match error:', err);
    return res.status(500).json({ error: 'Erro ao excluir partida.' });
  }
});

router.post('/matches/:id/settle', async (req, res) => {
  try {
    const matchId = String(req.params.id);
    const { result, homeScore, awayScore } = req.body;
    if (!['HOME_WIN', 'DRAW', 'AWAY_WIN'].includes(result)) {
      return res.status(400).json({ error: 'Resultado inválido.' });
    }

    const summary = await prisma.$transaction(async (tx) => {
      const match = await tx.match.findUnique({
        where: { id: matchId },
        include: { round: true, bets: { where: { status: 'PENDING' } } },
      });
      if (!match) throw new Error('NOT_FOUND:Partida não encontrada.');
      if (match.status === 'FINISHED') throw new Error('ALREADY:Esta partida já foi apurada.');

      const hScore = homeScore !== undefined && homeScore !== '' ? Number(homeScore) : result === 'HOME_WIN' ? 2 : result === 'DRAW' ? 1 : 0;
      const aScore = awayScore !== undefined && awayScore !== '' ? Number(awayScore) : result === 'AWAY_WIN' ? 2 : result === 'DRAW' ? 1 : 0;

      await tx.match.update({
        where: { id: match.id },
        data: { status: 'FINISHED', result, homeScore: hScore, awayScore: aScore },
      });

      let winnersCount = 0;
      let totalPaid = 0;
      for (const bet of match.bets) {
        const won = bet.prediction === result;
        const coinsEarned = won ? match.coinsReward : 0;
        const pointsEarned = won ? match.pointsReward : 0;
        await tx.bet.update({
          where: { id: bet.id },
          data: { status: won ? 'WON' : 'LOST', coinsEarned, pointsEarned },
        });
        if (won) {
          winnersCount += 1;
          totalPaid += coinsEarned;
          await tx.user.update({ where: { id: bet.userId }, data: { coins: { increment: coinsEarned } } });
          await tx.coinTransaction.create({
            data: { userId: bet.userId, amount: coinsEarned, type: 'PICK_WIN', description: `Palpite certeiro: ${match.homeTeam} ${hScore}x${aScore} ${match.awayTeam}` },
          });
        }
      }

      const remaining = await tx.match.count({ where: { roundId: match.roundId, status: 'SCHEDULED' } });
      if (remaining === 0) await tx.round.update({ where: { id: match.roundId }, data: { status: 'FINISHED' } });
      await recalculateScores(tx, match.roundId, match.round.competitionId);

      return { settledBets: match.bets.length, winnersCount, totalPaid, homeScore: hScore, awayScore: aScore };
    });

    return res.json(summary);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Settle match error:', err);
    return res.status(500).json({ error: 'Erro ao apurar resultado.' });
  }
});

// =====================================
// 5. GERENCIADOR DE VÍDEOS
// =====================================
router.get('/videos', async (_req, res) => {
  const videos = await prisma.video.findMany({ orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }] });
  return res.json({ videos });
});

router.post('/videos', async (req, res) => {
  try {
    const { title, youtubeUrl, category, description, featured } = req.body;
    if (!title?.trim() || !youtubeUrl?.trim()) return res.status(400).json({ error: 'Título e link obrigatórios.' });
    const yt = parseYouTubeUrl(youtubeUrl);
    if (!yt) return res.status(400).json({ error: 'Link do YouTube inválido.' });

    const video = await prisma.$transaction(async (tx) => {
      if (featured) await tx.video.updateMany({ data: { featured: false } });
      return tx.video.create({
        data: {
          title: title.trim(),
          youtubeUrl: youtubeUrl.trim(),
          youtubeId: yt.youtubeId,
          embedUrl: yt.embedUrl,
          thumbnailUrl: yt.thumbnailUrl,
          category: String(category || 'História').trim(),
          description: String(description || '').trim(),
          featured: Boolean(featured),
        },
      });
    });
    return res.status(201).json({ video });
  } catch (err) {
    console.error('Create video error:', err);
    return res.status(500).json({ error: 'Erro ao cadastrar vídeo.' });
  }
});

router.put('/videos/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const { title, youtubeUrl, category, description, featured } = req.body;
    let ytPatch = {};
    if (youtubeUrl) {
      const yt = parseYouTubeUrl(youtubeUrl);
      if (!yt) return res.status(400).json({ error: 'Link do YouTube inválido.' });
      ytPatch = { youtubeUrl: youtubeUrl.trim(), youtubeId: yt.youtubeId, embedUrl: yt.embedUrl, thumbnailUrl: yt.thumbnailUrl };
    }
    const video = await prisma.$transaction(async (tx) => {
      if (featured) await tx.video.updateMany({ where: { id: { not: id } }, data: { featured: false } });
      return tx.video.update({
        where: { id },
        data: {
          ...(title !== undefined ? { title: String(title).trim() } : {}),
          ...(category !== undefined ? { category: String(category).trim() } : {}),
          ...(description !== undefined ? { description: String(description).trim() } : {}),
          ...(featured !== undefined ? { featured: Boolean(featured) } : {}),
          ...ytPatch,
        },
      });
    });
    return res.json({ video });
  } catch (err) {
    console.error('Update video error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar vídeo.' });
  }
});

router.delete('/videos/:id', async (req, res) => {
  try {
    await prisma.video.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete video error:', err);
    return res.status(500).json({ error: 'Erro ao remover vídeo.' });
  }
});

// =====================================
// 6. CMS DINÂMICO & MOLDES VISUAIS
// =====================================
router.put('/config', async (req, res) => {
  try {
    const {
      siteName,
      currencyName,
      currencySymbol,
      initialCoins,
      marketFeePercent,
      defaultMatchReward,
      defaultAlbumReward,
      primaryColor,
      secondaryColor,
      accentColor,
      heroBadge,
      heroTitle,
      heroSubtitle,
      heroCtaText,
      heroImageUrl,
      modules,
      quickSellValues,
    } = req.body;

    const updated = await prisma.siteConfig.update({
      where: { id: 1 },
      data: {
        ...(siteName !== undefined ? { siteName } : {}),
        ...(currencyName !== undefined ? { currencyName } : {}),
        ...(currencySymbol !== undefined ? { currencySymbol } : {}),
        ...(initialCoins !== undefined ? { initialCoins: Number(initialCoins) } : {}),
        ...(marketFeePercent !== undefined ? { marketFeePercent: Number(marketFeePercent) } : {}),
        ...(defaultMatchReward !== undefined ? { defaultMatchReward: Number(defaultMatchReward) } : {}),
        ...(defaultAlbumReward !== undefined ? { defaultAlbumReward: Number(defaultAlbumReward) } : {}),
        ...(primaryColor !== undefined ? { primaryColor } : {}),
        ...(secondaryColor !== undefined ? { secondaryColor } : {}),
        ...(accentColor !== undefined ? { accentColor } : {}),
        ...(heroBadge !== undefined ? { heroBadge } : {}),
        ...(heroTitle !== undefined ? { heroTitle } : {}),
        ...(heroSubtitle !== undefined ? { heroSubtitle } : {}),
        ...(heroCtaText !== undefined ? { heroCtaText } : {}),
        ...(heroImageUrl !== undefined ? { heroImageUrl } : {}),
        ...(modules !== undefined ? { modulesJson: JSON.stringify(modules) } : {}),
        ...(quickSellValues !== undefined ? { quickSellValuesJson: JSON.stringify(quickSellValues) } : {}),
      },
    });

    return res.json({
      config: {
        ...updated,
        modules: JSON.parse(updated.modulesJson),
        quickSellValues: JSON.parse(updated.quickSellValuesJson),
      },
    });
  } catch (err) {
    console.error('Update config error:', err);
    return res.status(500).json({ error: 'Erro ao salvar configurações globais.' });
  }
});

router.get('/molds', async (_req, res) => {
  const molds = await prisma.teamMold.findMany({
    where: { type: { in: ['SHIELD', 'JERSEY'] } },
    orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }],
  });
  return res.json({ molds: molds.map((m) => ({ ...m, config: JSON.parse(m.configJson) })) });
});

router.post('/molds', async (req, res) => {
  try {
    const { type, code, name, description, config, active } = req.body;
    if (!['SHIELD', 'JERSEY'].includes(type) || !code?.trim() || !name?.trim()) {
      return res.status(400).json({ error: 'Tipo (Escudo/Camisa), código e nome são obrigatórios.' });
    }
    const mold = await prisma.teamMold.create({
      data: {
        type,
        code: code.trim().toLowerCase(),
        name: name.trim(),
        description: String(description || '').trim(),
        configJson: JSON.stringify(config || {}),
        active: active !== false,
      },
    });
    return res.status(201).json({ mold: { ...mold, config: JSON.parse(mold.configJson) } });
  } catch (err: any) {
    if (err?.code === 'P2002') return res.status(409).json({ error: 'Já existe um molde com esse código.' });
    console.error('Create mold error:', err);
    return res.status(500).json({ error: 'Erro ao criar molde.' });
  }
});

router.put('/molds/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const { name, description, config, active } = req.body;
    const mold = await prisma.teamMold.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(description !== undefined ? { description: String(description).trim() } : {}),
        ...(config !== undefined ? { configJson: JSON.stringify(config) } : {}),
        ...(active !== undefined ? { active: Boolean(active) } : {}),
      },
    });
    return res.json({ mold: { ...mold, config: JSON.parse(mold.configJson) } });
  } catch (err) {
    console.error('Update mold error:', err);
    return res.status(500).json({ error: 'Erro ao atualizar molde.' });
  }
});

router.delete('/molds/:id', async (req, res) => {
  try {
    await prisma.teamMold.delete({ where: { id: String(req.params.id) } });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete mold error:', err);
    return res.status(500).json({ error: 'Erro ao excluir molde.' });
  }
});

// =====================================
// MÓDULO DE MERCADO & PROMOÇÕES (ADMIN)
// =====================================
router.get('/market', async (_req, res) => {
  try {
    const now = new Date();
    // Auto-expire past listings
    await prisma.marketListing.updateMany({
      where: { status: 'ACTIVE', expiresAt: { lte: now } },
      data: { status: 'EXPIRED' },
    });

    const [listings, stickers, albums] = await Promise.all([
      prisma.marketListing.findMany({
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 100,
        include: {
          seller: { select: { id: true, name: true, username: true } },
          sticker: { include: { album: { select: { id: true, name: true } } } },
          packType: { include: { album: { select: { id: true, name: true } } } },
        },
      }),
      prisma.sticker.findMany({
        orderBy: [{ albumId: 'asc' }, { number: 'asc' }],
        include: { album: { select: { id: true, name: true } } },
      }),
      prisma.album.findMany({
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          pages: {
            orderBy: { pageNumber: 'asc' },
            select: { id: true, pageNumber: true, title: true, slotsJson: true },
          },
        },
      }),
    ]);

    const active = listings.filter((l) => l.status === 'ACTIVE');
    return res.json({
      stats: {
        activeTotal: active.length,
        activeUnits: active.reduce((sum, l) => sum + (l.quantity || 1), 0),
        adminPromoActive: active.filter((l) => l.isAdminListing).length,
        userActive: active.filter((l) => !l.isAdminListing).length,
        expiredCount: listings.filter((l) => l.status === 'EXPIRED').length,
        soldCount: listings.filter((l) => l.status === 'SOLD').length,
      },
      listings,
      stickers,
      albums,
    });
  } catch (err) {
    console.error('Admin market error:', err);
    return res.status(500).json({ error: 'Erro ao carregar módulo de mercado.' });
  }
});

router.post('/market', async (req, res) => {
  try {
    const {
      stickerId,
      price,
      originalPrice,
      durationHours,
      quantity,
      isOfficialPromo,
      promoLabel,
    } = req.body;

    if (!stickerId) {
      return res.status(400).json({ error: 'Selecione uma figurinha.' });
    }
    const numPrice = Math.max(5, Math.min(50000, Number(price) || 100));
    const numHours = Math.max(1, Math.min(24 * 90, Number(durationHours) || 24));
    const numQty = Math.max(1, Math.min(999, Number(quantity) || 10));
    const numOrig = originalPrice ? Math.max(numPrice + 1, Number(originalPrice)) : null;

    const expiresAt = new Date(Date.now() + numHours * 60 * 60 * 1000);

    const listing = await prisma.marketListing.create({
      data: {
        sellerId: req.user!.id,
        itemType: 'STICKER',
        stickerId: String(stickerId),
        price: numPrice,
        originalPrice: numOrig,
        quantity: numQty,
        isAdminListing: true,
        isOfficialPromo: Boolean(isOfficialPromo),
        promoLabel: String(promoLabel || (isOfficialPromo ? 'PROMOÇÃO OFICIAL' : '')).trim(),
        expiresAt,
        status: 'ACTIVE',
      },
      include: {
        sticker: { include: { album: { select: { id: true, name: true } } } },
      },
    });

    await logActivity(
      req,
      req.user!.id,
      'ADMIN_ACTION',
      `Publicou figurinha no Mercado: ${listing.sticker?.name} (${numPrice} FUT, ${numHours}h)`
    );

    return res.status(201).json({ listing });
  } catch (err) {
    console.error('Admin create market listing error:', err);
    return res.status(500).json({ error: 'Erro ao incluir figurinha no mercado.' });
  }
});

router.post('/market/:id/expire', async (req, res) => {
  try {
    const id = String(req.params.id);
    const listing = await prisma.marketListing.findUnique({ where: { id } });
    if (!listing) return res.status(404).json({ error: 'Anúncio não encontrado.' });

    await prisma.$transaction(async (tx) => {
      await tx.marketListing.update({
        where: { id },
        data: { status: 'EXPIRED' },
      });
      if (!listing.isAdminListing && listing.status === 'ACTIVE') {
        if (listing.itemType === 'STICKER' && listing.stickerId) {
          await tx.userSticker.upsert({
            where: { userId_stickerId: { userId: listing.sellerId, stickerId: listing.stickerId } },
            update: { quantity: { increment: listing.quantity } },
            create: { userId: listing.sellerId, stickerId: listing.stickerId, quantity: listing.quantity },
          });
        } else if (listing.itemType === 'PACK' && listing.packTypeId) {
          await tx.userPack.upsert({
            where: { userId_packTypeId: { userId: listing.sellerId, packTypeId: listing.packTypeId } },
            update: { quantity: { increment: listing.quantity } },
            create: { userId: listing.sellerId, packTypeId: listing.packTypeId, quantity: listing.quantity },
          });
        }
      }
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error('Admin expire market error:', err);
    return res.status(500).json({ error: 'Erro ao encerrar anúncio.' });
  }
});

// =====================================
// LIMPEZA SELETIVA DE DADOS (PRÉ-LANÇAMENTO)
// =====================================
router.post('/cleanup-data', async (req, res) => {
  try {
    const { targets, confirmationText } = req.body as {
      targets?: string[];
      confirmationText?: string;
    };

    if (String(confirmationText || '').trim().toUpperCase() !== 'LIMPAR') {
      return res.status(400).json({ error: 'Digite LIMPAR para confirmar a remoção dos dados.' });
    }

    const set = new Set(Array.isArray(targets) ? targets : []);
    if (set.size === 0) {
      return res.status(400).json({ error: 'Selecione pelo menos um tipo de dado para remover.' });
    }

    const summary: Record<string, number> = {};

    await prisma.$transaction(async (tx) => {
      if (set.has('albums') || set.has('stickers')) {
        const ml = await tx.marketListing.deleteMany({});
        const tr = await tx.tradeOffer.deleteMany({});
        const us = await tx.userSticker.deleteMany({});
        const st = await tx.sticker.deleteMany({});
        summary.marketListings = ml.count;
        summary.tradeOffers = tr.count;
        summary.userStickers = us.count;
        summary.stickers = st.count;
      }

      if (set.has('albums')) {
        await tx.packType.updateMany({ where: { albumId: { not: null } }, data: { albumId: null } });
        const arc = await tx.albumRewardClaim.deleteMany({});
        const ap = await tx.albumPage.deleteMany({});
        const alb = await tx.album.deleteMany({});
        summary.albumRewards = arc.count;
        summary.albumPages = ap.count;
        summary.albums = alb.count;
      }

      if (set.has('packs')) {
        await tx.promoCode.updateMany({ where: { packTypeId: { not: null } }, data: { packTypeId: null } });
        const up = await tx.userPack.deleteMany({});
        const pt = await tx.packType.deleteMany({});
        summary.userPacks = up.count;
        summary.packTypes = pt.count;
      }

      if (set.has('competitions')) {
        const b = await tx.bet.deleteMany({});
        const m = await tx.match.deleteMany({});
        const rs = await tx.roundScore.deleteMany({});
        const r = await tx.round.deleteMany({});
        const cs = await tx.competitionScore.deleteMany({});
        const c = await tx.competition.deleteMany({});
        summary.bets = b.count;
        summary.matches = m.count;
        summary.roundScores = rs.count;
        summary.rounds = r.count;
        summary.competitionScores = cs.count;
        summary.competitions = c.count;
      }

      if (set.has('teams')) {
        const ot = await tx.team.deleteMany({});
        summary.teams = ot.count;
      }

      if (set.has('videos')) {
        const v = await tx.video.deleteMany({});
        summary.videos = v.count;
      }

      if (set.has('promos')) {
        const pr = await tx.promoRedemption.deleteMany({});
        const pc = await tx.promoCode.deleteMany({});
        summary.promoRedemptions = pr.count;
        summary.promoCodes = pc.count;
      }

      if (set.has('test_users')) {
        const u = await tx.user.deleteMany({
          where: { role: { not: 'ADMIN' } },
        });
        summary.testUsers = u.count;
      }
    });

    await logActivity(
      req,
      req.user!.id,
      'ADMIN_ACTION',
      `Limpeza seletiva executada: ${Array.from(set).join(', ')}`
    );

    return res.json({ ok: true, summary });
  } catch (err) {
    console.error('Cleanup data error:', err);
    return res.status(500).json({ error: 'Erro ao remover os dados selecionados.' });
  }
});

export default router;
