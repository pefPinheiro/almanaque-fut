import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';
import { logActivity } from '../lib/audit';

const router = Router();

const listStickerSchema = z.object({
  stickerId: z.string().min(1),
  price: z.number().int().min(5).max(50000),
});

const listPackSchema = z.object({
  packTypeId: z.string().min(1),
  price: z.number().int().min(5).max(50000),
});

const quickSellSchema = z.object({
  stickerId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).default(1),
});

router.get('/listings', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    const [activeListings, myListings, myDuplicates, myPacks, config] = await Promise.all([
      prisma.marketListing.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
        include: {
          seller: { select: { id: true, name: true, username: true, team: true } },
          sticker: { include: { album: { select: { id: true, name: true } } } },
          packType: { include: { album: { select: { id: true, name: true } } } },
        },
      }),
      prisma.marketListing.findMany({
        where: { sellerId: userId, status: { in: ['ACTIVE', 'SOLD'] } },
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: {
          buyer: { select: { id: true, name: true, username: true } },
          sticker: { include: { album: { select: { id: true, name: true } } } },
          packType: true,
        },
      }),
      prisma.userSticker.findMany({
        where: { userId, quantity: { gte: 2 } },
        include: {
          sticker: { include: { album: { select: { id: true, name: true } } } },
        },
        orderBy: { sticker: { number: 'asc' } },
      }),
      prisma.userPack.findMany({
        where: { userId, quantity: { gte: 1 } },
        include: { packType: true },
      }),
      prisma.siteConfig.findUnique({ where: { id: 1 } }),
    ]);

    return res.json({
      listings: activeListings,
      myListings,
      myDuplicates: myDuplicates.map((d) => ({
        ...d,
        availableDuplicates: d.quantity - 1,
      })),
      myPacks,
      marketFeePercent: config?.marketFeePercent ?? 5,
      quickSellValues: config ? JSON.parse(config.quickSellValuesJson) : {},
    });
  } catch (err) {
    console.error('Market listings error:', err);
    return res.status(500).json({ error: 'Erro ao carregar mercado.' });
  }
});

router.post('/list-sticker', requireAuth, async (req, res) => {
  try {
    const parsed = listStickerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Informe uma figurinha válida e preço entre 5 e 50.000 moedas.' });
    }

    const { stickerId, price } = parsed.data;
    const userId = req.user!.id;

    const listing = await prisma.$transaction(async (tx) => {
      // Atomic check: must have >= 2 copies (so only duplicates are sold) and escrow 1 copy
      const dec = await tx.userSticker.updateMany({
        where: { userId, stickerId, quantity: { gte: 2 } },
        data: { quantity: { decrement: 1 } },
      });

      if (dec.count === 0) {
        throw new Error('NO_DUP:Você precisa ter figurinha repetida (2 ou mais cópias) para anunciar no mercado.');
      }

      return tx.marketListing.create({
        data: {
          sellerId: userId,
          itemType: 'STICKER',
          stickerId,
          price,
          status: 'ACTIVE',
        },
        include: { sticker: true },
      });
    });

    return res.status(201).json({ listing });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.startsWith('NO_DUP:')) return res.status(400).json({ error: msg.slice(7) });
    console.error('List sticker error:', err);
    return res.status(500).json({ error: 'Erro ao anunciar figurinha.' });
  }
});

router.post('/list-pack', requireAuth, async (req, res) => {
  try {
    const parsed = listPackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Informe um pacote válido e preço entre 5 e 50.000 moedas.' });
    }

    const { packTypeId, price } = parsed.data;
    const userId = req.user!.id;

    const listing = await prisma.$transaction(async (tx) => {
      const dec = await tx.userPack.updateMany({
        where: { userId, packTypeId, quantity: { gte: 1 } },
        data: { quantity: { decrement: 1 } },
      });

      if (dec.count === 0) {
        throw new Error('NO_PACK:Você não possui este pacote fechado no inventário.');
      }

      return tx.marketListing.create({
        data: {
          sellerId: userId,
          itemType: 'PACK',
          packTypeId,
          price,
          status: 'ACTIVE',
        },
        include: { packType: true },
      });
    });

    return res.status(201).json({ listing });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.startsWith('NO_PACK:')) return res.status(400).json({ error: msg.slice(8) });
    console.error('List pack error:', err);
    return res.status(500).json({ error: 'Erro ao anunciar pacote.' });
  }
});

router.post('/buy/:listingId', requireAuth, async (req, res) => {
  try {
    const buyerId = req.user!.id;
    const listingId = String(req.params.listingId);

    const result = await prisma.$transaction(async (tx) => {
      const listing = await tx.marketListing.findUnique({
        where: { id: listingId },
        include: { sticker: true, packType: true },
      });

      if (!listing || listing.status !== 'ACTIVE') {
        throw new Error('UNAVAILABLE:Este anúncio não está mais disponível.');
      }
      if (listing.sellerId === buyerId) {
        throw new Error('SELF:Você não pode comprar o seu próprio anúncio.');
      }

      // Atomic optimistic lock on listing status
      const locked = await tx.marketListing.updateMany({
        where: { id: listingId, status: 'ACTIVE' },
        data: { status: 'SOLD', buyerId, soldAt: new Date() },
      });
      if (locked.count === 0) {
        throw new Error('UNAVAILABLE:Este item acabou de ser comprado por outro jogador.');
      }

      // Atomic balance deduction on buyer
      const deducted = await tx.user.updateMany({
        where: { id: buyerId, coins: { gte: listing.price } },
        data: { coins: { decrement: listing.price } },
      });
      if (deducted.count === 0) {
        throw new Error('BALANCE:Saldo insuficiente para concluir esta compra.');
      }

      const config = await tx.siteConfig.findUnique({ where: { id: 1 } });
      const feePct = Math.min(50, Math.max(0, config?.marketFeePercent ?? 5));
      const sellerNet = Math.max(1, Math.round(listing.price * (1 - feePct / 100)));

      // Credit seller
      await tx.user.update({
        where: { id: listing.sellerId },
        data: { coins: { increment: sellerNet } },
      });

      // Deliver item to buyer
      if (listing.itemType === 'STICKER' && listing.stickerId) {
        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId: buyerId, stickerId: listing.stickerId } },
          update: { quantity: { increment: 1 } },
          create: { userId: buyerId, stickerId: listing.stickerId, quantity: 1 },
        });
      } else if (listing.itemType === 'PACK' && listing.packTypeId) {
        await tx.userPack.upsert({
          where: { userId_packTypeId: { userId: buyerId, packTypeId: listing.packTypeId } },
          update: { quantity: { increment: 1 } },
          create: { userId: buyerId, packTypeId: listing.packTypeId, quantity: 1 },
        });
      }

      const itemName = listing.sticker?.name || listing.packType?.name || 'Item do Mercado';

      await tx.coinTransaction.createMany({
        data: [
          {
            userId: buyerId,
            amount: -listing.price,
            type: 'MARKET_BUY',
            description: `Compra no Mercado: ${itemName}`,
          },
          {
            userId: listing.sellerId,
            amount: sellerNet,
            type: 'MARKET_SELL',
            description: `Venda no Mercado (taxa ${feePct}%): ${itemName}`,
          },
        ],
      });

      const freshBuyer = await tx.user.findUnique({ where: { id: buyerId }, select: { coins: true } });
      return { coins: freshBuyer?.coins ?? 0, itemName, price: listing.price };
    });

    await logActivity(req, buyerId, 'MARKET_BUY', `Comprou "${result.itemName}" por ${result.price} FUT`);
    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Market buy error:', err);
    return res.status(500).json({ error: 'Erro ao concluir compra.' });
  }
});

router.post('/cancel/:listingId', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const listingId = String(req.params.listingId);

    await prisma.$transaction(async (tx) => {
      const listing = await tx.marketListing.findUnique({ where: { id: listingId } });
      if (!listing || listing.sellerId !== userId || listing.status !== 'ACTIVE') {
        throw new Error('INVALID:Anúncio não encontrado ou já finalizado.');
      }

      const cancelled = await tx.marketListing.updateMany({
        where: { id: listingId, sellerId: userId, status: 'ACTIVE' },
        data: { status: 'CANCELLED' },
      });
      if (cancelled.count === 0) {
        throw new Error('INVALID:Não foi possível cancelar o anúncio.');
      }

      // Return escrowed item back to seller
      if (listing.itemType === 'STICKER' && listing.stickerId) {
        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId, stickerId: listing.stickerId } },
          update: { quantity: { increment: 1 } },
          create: { userId, stickerId: listing.stickerId, quantity: 1 },
        });
      } else if (listing.itemType === 'PACK' && listing.packTypeId) {
        await tx.userPack.upsert({
          where: { userId_packTypeId: { userId, packTypeId: listing.packTypeId } },
          update: { quantity: { increment: 1 } },
          create: { userId, packTypeId: listing.packTypeId, quantity: 1 },
        });
      }
    });

    return res.json({ ok: true });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Cancel listing error:', err);
    return res.status(500).json({ error: 'Erro ao cancelar anúncio.' });
  }
});

router.post('/quick-sell', requireAuth, async (req, res) => {
  try {
    const parsed = quickSellSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dados inválidos para venda rápida.' });
    }

    const { stickerId, quantity } = parsed.data;
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const [config, sticker] = await Promise.all([
        tx.siteConfig.findUnique({ where: { id: 1 } }),
        tx.sticker.findUnique({ where: { id: stickerId } }),
      ]);
      if (!sticker) throw new Error('NOT_FOUND:Figurinha não encontrada.');

      // Keep at least 1 copy in user's album
      const dec = await tx.userSticker.updateMany({
        where: { userId, stickerId, quantity: { gte: quantity + 1 } },
        data: { quantity: { decrement: quantity } },
      });
      if (dec.count === 0) {
        throw new Error('NO_DUP:Você não possui cópias repetidas suficientes desta figurinha.');
      }

      const values = config ? (JSON.parse(config.quickSellValuesJson) as Record<string, number>) : {};
      const unitValue = values[sticker.rarity] ?? 20;
      const totalEarned = unitValue * quantity;

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { coins: { increment: totalEarned } },
        select: { coins: true },
      });

      await tx.coinTransaction.create({
        data: {
          userId,
          amount: totalEarned,
          type: 'QUICK_SELL',
          description: `Venda rápida (${quantity}x): ${sticker.name}`,
        },
      });

      return { earned: totalEarned, coins: updatedUser.coins };
    });

    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Quick sell error:', err);
    return res.status(500).json({ error: 'Erro na venda rápida.' });
  }
});

export default router;
