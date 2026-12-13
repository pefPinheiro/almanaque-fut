import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const [albums, userStickers, claimed] = await Promise.all([
      prisma.album.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          pages: { select: { id: true } },
          stickers: { select: { id: true, rarity: true } },
        },
      }),
      prisma.userSticker.findMany({
        where: { userId, quantity: { gt: 0 } },
        select: { stickerId: true, quantity: true, pasted: true },
      }),
      prisma.albumRewardClaim.findMany({
        where: { userId },
        select: { albumId: true, claimedAt: true },
      }),
    ]);

    const ownedMap = new Map(userStickers.map((u) => [u.stickerId, u]));
    const claimedSet = new Set(claimed.map((c) => c.albumId));

    const formatted = albums.map((album) => {
      const total = album.stickers.length;
      let collected = 0;
      let unpasted = 0;
      let duplicates = 0;
      for (const s of album.stickers) {
        const entry = ownedMap.get(s.id);
        const qty = entry?.quantity ?? 0;
        if (qty >= 1) {
          if (entry?.pasted) collected += 1;
          else unpasted += 1;
        }
        if (qty > 1) duplicates += qty - 1;
      }
      return {
        id: album.id,
        name: album.name,
        slug: album.slug,
        description: album.description,
        coverUrl: album.coverUrl,
        completionReward: album.completionReward,
        pagesCount: album.pages.length,
        totalStickers: total,
        collectedCount: collected,
        unpastedCount: unpasted,
        duplicatesCount: duplicates,
        progressPercent: total > 0 ? Math.round((collected / total) * 100) : 0,
        isComplete: total > 0 && collected === total,
        rewardClaimed: claimedSet.has(album.id),
      };
    });

    return res.json({ albums: formatted });
  } catch (err) {
    console.error('Albums list error:', err);
    return res.status(500).json({ error: 'Erro ao carregar álbuns.' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const albumId = String(req.params.id);
    const album = await prisma.album.findUnique({
      where: { id: albumId },
      include: {
        pages: { orderBy: { pageNumber: 'asc' } },
        stickers: { orderBy: { number: 'asc' } },
      },
    });

    if (!album) return res.status(404).json({ error: 'Álbum não encontrado.' });

    const stickerIds = album.stickers.map((s) => s.id);
    const pageIds = album.pages.map((p) => p.id);

    const [userStickers, claim, pageClaims, globalStats] = await Promise.all([
      prisma.userSticker.findMany({
        where: {
          userId,
          stickerId: { in: stickerIds },
          quantity: { gt: 0 },
        },
      }),
      prisma.albumRewardClaim.findUnique({
        where: { userId_albumId: { userId, albumId: album.id } },
      }),
      prisma.pageRewardClaim.findMany({
        where: { userId, pageId: { in: pageIds } },
      }),
      prisma.userSticker.groupBy({
        by: ['stickerId'],
        where: {
          stickerId: { in: stickerIds },
          quantity: { gt: 0 },
        },
        _sum: { quantity: true },
        _count: { userId: true },
      }),
    ]);

    const ownedMap = new Map(userStickers.map((u) => [u.stickerId, u]));
    const pageClaimSet = new Set(pageClaims.map((pc) => pc.pageId));
    const globalStatsMap = new Map(
      globalStats.map((g) => [
        g.stickerId,
        { foundCount: g._sum.quantity ?? 0, ownersCount: g._count.userId ?? 0 },
      ])
    );

    let collectedCount = 0;
    let unpastedCount = 0;
    let duplicatesCount = 0;

    const slots = album.stickers.map((s) => {
      const entry = ownedMap.get(s.id);
      const quantity = entry?.quantity ?? 0;
      const pasted = Boolean(entry?.pasted && quantity > 0);
      if (quantity >= 1) {
        if (pasted) collectedCount += 1;
        else unpastedCount += 1;
      }
      if (quantity > 1) duplicatesCount += quantity - 1;
      const gStat = globalStatsMap.get(s.id);
      return {
        ...s,
        owned: quantity > 0,
        pasted,
        quantity,
        duplicates: Math.max(0, quantity - 1),
        globalFoundCount: gStat?.foundCount ?? 0,
        globalOwnersCount: gStat?.ownersCount ?? 0,
      };
    });

    const slotByNumber = new Map(slots.map((s) => [s.number, s]));
    const formattedPages = album.pages.map((p) => {
      const parsedSlots: Array<{ stickerNumber?: number }> = JSON.parse(p.slotsJson || '[]');
      const slotNumbers = new Set(
        parsedSlots.map((sl) => sl.stickerNumber).filter((n): n is number => typeof n === 'number')
      );
      const pageStickers = slots.filter(
        (s) => s.pageId === p.id || slotNumbers.has(s.number)
      );
      const pageTotal = pageStickers.length;
      const pageCollected = pageStickers.filter((s) => s.pasted).length;
      const pageUnpasted = pageStickers.filter((s) => s.owned && !s.pasted).length;
      return {
        ...p,
        slots: parsedSlots,
        totalStickers: pageTotal,
        collectedCount: pageCollected,
        unpastedCount: pageUnpasted,
        isComplete: pageTotal > 0 && pageCollected === pageTotal,
        rewardClaimed: pageClaimSet.has(p.id),
      };
    });

    const totalStickers = album.stickers.length;

    return res.json({
      album: {
        id: album.id,
        name: album.name,
        slug: album.slug,
        description: album.description,
        coverUrl: album.coverUrl,
        completionReward: album.completionReward,
        pagesCount: album.pages.length,
        totalStickers,
        collectedCount,
        unpastedCount,
        duplicatesCount,
        progressPercent: totalStickers > 0 ? Math.round((collectedCount / totalStickers) * 100) : 0,
        isComplete: totalStickers > 0 && collectedCount === totalStickers,
        rewardClaimed: Boolean(claim),
      },
      pages: formattedPages,
      slots,
    });
  } catch (err) {
    console.error('Album detail error:', err);
    return res.status(500).json({ error: 'Erro ao carregar álbum.' });
  }
});

router.post('/:id/paste', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const albumId = String(req.params.id);
    const { stickerId, pasteAll } = req.body as { stickerId?: string; pasteAll?: boolean };

    const album = await prisma.album.findUnique({
      where: { id: albumId },
      include: { stickers: { select: { id: true } } },
    });
    if (!album) return res.status(404).json({ error: 'Álbum não encontrado.' });

    const albumStickerIds = album.stickers.map((s) => s.id);

    let pastedNow = 0;
    if (pasteAll) {
      const upd = await prisma.userSticker.updateMany({
        where: {
          userId,
          stickerId: { in: albumStickerIds },
          quantity: { gt: 0 },
          pasted: false,
        },
        data: { pasted: true },
      });
      pastedNow = upd.count;
    } else if (stickerId) {
      if (!albumStickerIds.includes(stickerId)) {
        return res.status(400).json({ error: 'Esta figurinha não pertence a este álbum.' });
      }
      const upd = await prisma.userSticker.updateMany({
        where: {
          userId,
          stickerId,
          quantity: { gt: 0 },
        },
        data: { pasted: true },
      });
      if (upd.count === 0) {
        return res.status(400).json({ error: 'Você ainda não possui esta figurinha para colar.' });
      }
      pastedNow = upd.count;
    } else {
      return res.status(400).json({ error: 'Informe a figurinha para colar.' });
    }

    const totalPasted = await prisma.userSticker.count({
      where: {
        userId,
        stickerId: { in: albumStickerIds },
        quantity: { gt: 0 },
        pasted: true,
      },
    });

    return res.json({
      ok: true,
      pastedNow,
      totalPasted,
      albumComplete: albumStickerIds.length > 0 && totalPasted >= albumStickerIds.length,
    });
  } catch (err) {
    console.error('Paste sticker error:', err);
    return res.status(500).json({ error: 'Erro ao colar figurinha no álbum.' });
  }
});

router.post('/:id/claim-reward', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const albumId = String(req.params.id);

    const result = await prisma.$transaction(async (tx) => {
      const album = await tx.album.findUnique({
        where: { id: albumId },
        include: { stickers: { select: { id: true } } },
      });
      if (!album) throw new Error('NOT_FOUND:Álbum não encontrado.');
      if (album.stickers.length === 0) throw new Error('EMPTY:Álbum sem figurinhas.');

      const existingClaim = await tx.albumRewardClaim.findUnique({
        where: { userId_albumId: { userId, albumId } },
      });
      if (existingClaim) throw new Error('CLAIMED:Você já resgatou a recompensa deste álbum.');

      const ownedCount = await tx.userSticker.count({
        where: {
          userId,
          stickerId: { in: album.stickers.map((s) => s.id) },
          quantity: { gt: 0 },
          pasted: true,
        },
      });
      if (ownedCount < album.stickers.length) {
        throw new Error('INCOMPLETE:Complete 100% do álbum antes de resgatar a recompensa.');
      }

      await tx.albumRewardClaim.create({
        data: { userId, albumId, rewardCoins: album.completionReward },
      });

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { coins: { increment: album.completionReward } },
        select: { coins: true },
      });

      await tx.coinTransaction.create({
        data: {
          userId,
          amount: album.completionReward,
          type: 'ALBUM_REWARD',
          description: `Álbum 100% completo: ${album.name}`,
        },
      });

      return { rewardCoins: album.completionReward, coins: updatedUser.coins };
    });

    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Claim reward error:', err);
    return res.status(500).json({ error: 'Erro ao resgatar recompensa.' });
  }
});

router.post('/:id/pages/:pageId/claim-reward', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const albumId = String(req.params.id);
    const pageId = String(req.params.pageId);

    const result = await prisma.$transaction(async (tx) => {
      const page = await tx.albumPage.findFirst({
        where: { id: pageId, albumId },
        include: { album: { include: { stickers: true } } },
      });
      if (!page) throw new Error('NOT_FOUND:Página não encontrada.');

      const parsedSlots: Array<{ stickerNumber?: number }> = JSON.parse(page.slotsJson || '[]');
      const slotNumbers = new Set(
        parsedSlots.map((sl) => sl.stickerNumber).filter((n): n is number => typeof n === 'number')
      );
      const pageStickerIds = page.album.stickers
        .filter((s) => s.pageId === page.id || slotNumbers.has(s.number))
        .map((s) => s.id);

      if (pageStickerIds.length === 0) {
        throw new Error('EMPTY:Esta página não possui figurinhas cadastradas.');
      }

      const existingClaim = await tx.pageRewardClaim.findUnique({
        where: { userId_pageId: { userId, pageId: page.id } },
      });
      if (existingClaim) {
        throw new Error('CLAIMED:Você já resgatou a recompensa desta página.');
      }

      const pastedCount = await tx.userSticker.count({
        where: {
          userId,
          stickerId: { in: pageStickerIds },
          quantity: { gt: 0 },
          pasted: true,
        },
      });
      if (pastedCount < pageStickerIds.length) {
        throw new Error('INCOMPLETE:Cole todas as figurinhas desta página antes de resgatar a premiação.');
      }

      const rewardCoins = Math.max(0, page.completionReward);
      await tx.pageRewardClaim.create({
        data: { userId, pageId: page.id, rewardCoins },
      });

      let coins = 0;
      if (rewardCoins > 0) {
        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: { coins: { increment: rewardCoins } },
          select: { coins: true },
        });
        coins = updatedUser.coins;
        await tx.coinTransaction.create({
          data: {
            userId,
            amount: rewardCoins,
            type: 'PAGE_REWARD',
            description: `Página ${page.pageNumber} completa (${page.title}) — ${page.album.name}`,
          },
        });
      } else {
        const u = await tx.user.findUnique({ where: { id: userId }, select: { coins: true } });
        coins = u?.coins ?? 0;
      }

      return { rewardCoins, coins };
    });

    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Claim page reward error:', err);
    return res.status(500).json({ error: 'Erro ao resgatar recompensa da página.' });
  }
});

export default router;
