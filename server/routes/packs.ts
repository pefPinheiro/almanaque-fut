import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';
import { logActivity } from '../lib/audit';

const router = Router();

const buyPackSchema = z.object({
  packTypeId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

const openPackSchema = z.object({
  packTypeId: z.string().min(1),
});

function pickWeightedRarity(weights: Record<string, number>, availableRarities: string[]): string {
  const entries = availableRarities
    .map((r) => ({ rarity: r, weight: Math.max(0, Number(weights[r] ?? 0)) }))
    .filter((e) => e.weight > 0);

  if (entries.length === 0) {
    return availableRarities[Math.floor(Math.random() * availableRarities.length)];
  }

  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.rarity;
  }
  return entries[entries.length - 1].rarity;
}

router.get('/store', requireAuth, async (req, res) => {
  try {
    const [packs, inventory, albums] = await Promise.all([
      prisma.packType.findMany({
        where: { active: true },
        orderBy: { price: 'asc' },
        include: {
          album: { select: { id: true, name: true, slug: true, coverUrl: true } },
        },
      }),
      prisma.userPack.findMany({
        where: { userId: req.user!.id, quantity: { gt: 0 } },
        include: {
          packType: {
            include: { album: { select: { id: true, name: true, coverUrl: true } } },
          },
        },
      }),
      prisma.album.findMany({ select: { id: true, name: true } }),
    ]);

    const albumMap = new Map(albums.map((a) => [a.id, a.name]));

    const formatPack = (p: any) => {
      const albumIds: string[] = JSON.parse(p.albumIdsJson || '[]');
      const stickerIds: string[] = JSON.parse(p.stickerIdsJson || '[]');
      return {
        ...p,
        rarityWeights: JSON.parse(p.rarityWeightsJson),
        albumIds,
        albumNames: albumIds.map((id) => albumMap.get(id)).filter(Boolean),
        stickerIds,
      };
    };

    return res.json({
      packs: packs.map(formatPack),
      inventory: inventory.map((inv) => ({
        ...inv,
        packType: formatPack(inv.packType),
      })),
    });
  } catch (err) {
    console.error('Packs store error:', err);
    return res.status(500).json({ error: 'Erro ao carregar loja de pacotes.' });
  }
});

router.post('/buy', requireAuth, async (req, res) => {
  try {
    const parsed = buyPackSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Quantidade ou pacote inválido.' });

    const { packTypeId, quantity } = parsed.data;
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const pack = await tx.packType.findUnique({ where: { id: packTypeId } });
      if (!pack || !pack.active) throw new Error('NOT_FOUND:Pacote indisponível na loja.');

      const totalCost = pack.price * quantity;
      const deducted = await tx.user.updateMany({
        where: { id: userId, coins: { gte: totalCost } },
        data: { coins: { decrement: totalCost } },
      });
      if (deducted.count === 0) throw new Error('BALANCE:Saldo insuficiente de moedas virtuais.');

      const userPack = await tx.userPack.upsert({
        where: { userId_packTypeId: { userId, packTypeId } },
        update: { quantity: { increment: quantity } },
        create: { userId, packTypeId, quantity },
      });

      await tx.coinTransaction.create({
        data: {
          userId,
          amount: -totalCost,
          type: 'PACK_BUY',
          description: `Compra de ${quantity}x ${pack.name}`,
        },
      });

      const user = await tx.user.findUnique({ where: { id: userId }, select: { coins: true } });
      return { userPack, coins: user?.coins ?? 0, packName: pack.name };
    });

    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.startsWith('NOT_FOUND:')) return res.status(404).json({ error: msg.slice(10) });
    if (msg.startsWith('BALANCE:')) return res.status(400).json({ error: msg.slice(8) });
    console.error('Buy pack error:', err);
    return res.status(500).json({ error: 'Erro ao comprar pacote.' });
  }
});

router.post('/open', requireAuth, async (req, res) => {
  try {
    const parsed = openPackSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Pacote inválido.' });

    const { packTypeId } = parsed.data;
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const dec = await tx.userPack.updateMany({
        where: { userId, packTypeId, quantity: { gte: 1 } },
        data: { quantity: { decrement: 1 } },
      });
      if (dec.count === 0) throw new Error('EMPTY:Você não possui este pacote fechado no inventário.');

      const pack = await tx.packType.findUnique({ where: { id: packTypeId } });
      if (!pack) throw new Error('NOT_FOUND:Pacote não encontrado.');

      // Build eligible sticker pool across ALL 4 Pack Scopes!
      let whereClause: any = { album: { active: true } };
      if (pack.scope === 'ALBUM_SPECIFIC' && pack.albumId) {
        whereClause = { albumId: pack.albumId };
      } else if (pack.scope === 'MULTI_ALBUM') {
        const albumIds: string[] = JSON.parse(pack.albumIdsJson || '[]');
        if (albumIds.length > 0) whereClause = { albumId: { in: albumIds } };
      } else if (pack.scope === 'CUSTOM_STICKERS') {
        const stickerIds: string[] = JSON.parse(pack.stickerIdsJson || '[]');
        if (stickerIds.length > 0) {
          whereClause = { id: { in: stickerIds } };
        } else if (pack.filterCategory) {
          whereClause = { category: pack.filterCategory };
        }
      }

      const pool = await tx.sticker.findMany({
        where: whereClause,
        include: { album: { select: { id: true, name: true } } },
      });

      if (pool.length === 0) {
        throw new Error('EMPTY_POOL:Não há figurinhas cadastradas compatíveis com este pacote.');
      }

      const byRarity = new Map<string, typeof pool>();
      for (const s of pool) {
        const list = byRarity.get(s.rarity) ?? [];
        list.push(s);
        byRarity.set(s.rarity, list);
      }
      const availableRarities = Array.from(byRarity.keys());
      const weights = JSON.parse(pack.rarityWeightsJson) as Record<string, number>;

      const existingOwned = await tx.userSticker.findMany({
        where: { userId, quantity: { gt: 0 } },
        select: { stickerId: true, quantity: true },
      });
      const ownedMap = new Map(existingOwned.map((u) => [u.stickerId, u.quantity]));

      const drawn: Array<{ sticker: (typeof pool)[number]; isNew: boolean; newQuantity: number }> = [];

      for (let i = 0; i < pack.stickerCount; i++) {
        const chosenRarity = pickWeightedRarity(weights, availableRarities);
        const bucket = byRarity.get(chosenRarity) ?? pool;
        const picked = bucket[Math.floor(Math.random() * bucket.length)];

        const prevQty = ownedMap.get(picked.id) ?? 0;
        const isNew = prevQty === 0;
        const nextQty = prevQty + 1;
        ownedMap.set(picked.id, nextQty);

        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId, stickerId: picked.id } },
          update: { quantity: { increment: 1 } },
          create: { userId, stickerId: picked.id, quantity: 1 },
        });

        drawn.push({ sticker: picked, isNew, newQuantity: nextQty });
      }

      const remainingPack = await tx.userPack.findUnique({
        where: { userId_packTypeId: { userId, packTypeId } },
      });

      return {
        packName: pack.name,
        drawn,
        remainingQuantity: remainingPack?.quantity ?? 0,
      };
    });

    await logActivity(req, userId, 'PACK_OPEN', `Abriu ${result.packName} (${result.drawn.length} figurinhas)`);
    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Open pack error:', err);
    return res.status(500).json({ error: 'Erro ao abrir pacote.' });
  }
});

router.post('/quick-sell', requireAuth, async (req, res) => {
  try {
    const packTypeId = String(req.body?.packTypeId || '');
    const quantity = Math.max(1, Math.min(20, Number(req.body?.quantity || 1)));
    const userId = req.user!.id;

    if (!packTypeId) return res.status(400).json({ error: 'Pacote inválido.' });

    const result = await prisma.$transaction(async (tx) => {
      const pack = await tx.packType.findUnique({ where: { id: packTypeId } });
      if (!pack) throw new Error('NOT_FOUND:Pacote não encontrado.');

      const dec = await tx.userPack.updateMany({
        where: { userId, packTypeId, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      });
      if (dec.count === 0) {
        throw new Error('NO_PACK:Você não possui pacotes suficientes para vender.');
      }

      const unitPrice = Math.max(5, Math.round(pack.price * 0.7));
      const earned = unitPrice * quantity;

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { coins: { increment: earned } },
        select: { coins: true },
      });

      await tx.coinTransaction.create({
        data: {
          userId,
          amount: earned,
          type: 'PACK_SELL',
          description: `Venda rápida de ${quantity}x ${pack.name}`,
        },
      });

      return { earned, coins: updatedUser.coins, packName: pack.name };
    });

    await logActivity(req, userId, 'MARKET_BUY', `Venda rápida de ${quantity}x ${result.packName} (+${result.earned} FUT)`);
    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Quick sell pack error:', err);
    return res.status(500).json({ error: 'Erro ao vender pacote.' });
  }
});

export default router;
