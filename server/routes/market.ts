import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';
import { logActivity } from '../lib/audit';

const router = Router();

const listStickerSchema = z.object({
  stickerId: z.string().min(1),
  price: z.number().int().min(5).max(50000),
  confirmUnique: z.boolean().optional(),
  password: z.string().optional(),
});

const listPackSchema = z.object({
  packTypeId: z.string().min(1),
  price: z.number().int().min(5).max(50000),
});

const quickSellSchema = z.object({
  stickerId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).default(1),
  confirmUnique: z.boolean().optional(),
  password: z.string().optional(),
});

router.get('/listings', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const now = new Date();

    // Auto-expire any ACTIVE listings past expiresAt (returning user-escrowed items if not admin)
    const expiredListings = await prisma.marketListing.findMany({
      where: { status: 'ACTIVE', expiresAt: { lte: now } },
    });
    if (expiredListings.length > 0) {
      await prisma.$transaction(async (tx) => {
        for (const item of expiredListings) {
          const upd = await tx.marketListing.updateMany({
            where: { id: item.id, status: 'ACTIVE' },
            data: { status: 'EXPIRED' },
          });
          if (upd.count > 0 && !item.isAdminListing) {
            if (item.itemType === 'STICKER' && item.stickerId) {
              await tx.userSticker.upsert({
                where: { userId_stickerId: { userId: item.sellerId, stickerId: item.stickerId } },
                update: { quantity: { increment: item.quantity } },
                create: { userId: item.sellerId, stickerId: item.stickerId, quantity: item.quantity },
              });
            } else if (item.itemType === 'PACK' && item.packTypeId) {
              await tx.userPack.upsert({
                where: { userId_packTypeId: { userId: item.sellerId, packTypeId: item.packTypeId } },
                update: { quantity: { increment: item.quantity } },
                create: { userId: item.sellerId, packTypeId: item.packTypeId, quantity: item.quantity },
              });
            }
          }
        }
      });
    }

    const [activeListings, myListings, myAllStickers, myPacks, config, albums] = await Promise.all([
      prisma.marketListing.findMany({
        where: {
          status: 'ACTIVE',
          quantity: { gt: 0 },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        orderBy: [{ isOfficialPromo: 'desc' }, { createdAt: 'desc' }],
        include: {
          seller: { select: { id: true, name: true, username: true, team: true } },
          sticker: { include: { album: { select: { id: true, name: true } } } },
          packType: { include: { album: { select: { id: true, name: true } } } },
        },
      }),
      prisma.marketListing.findMany({
        where: { sellerId: userId, isAdminListing: false, status: { in: ['ACTIVE', 'SOLD', 'EXPIRED'] } },
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: {
          buyer: { select: { id: true, name: true, username: true } },
          sticker: { include: { album: { select: { id: true, name: true } } } },
          packType: true,
        },
      }),
      prisma.userSticker.findMany({
        where: { userId, quantity: { gte: 1 } },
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
      prisma.album.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, name: true },
      }),
    ]);

    const myDuplicates = myAllStickers.filter((s) => s.quantity >= 2);

    return res.json({
      listings: activeListings,
      myListings,
      myDuplicates: myDuplicates.map((d) => ({
        ...d,
        availableDuplicates: d.quantity - 1,
      })),
      myStickers: myAllStickers.map((d) => ({
        ...d,
        availableDuplicates: Math.max(0, d.quantity - 1),
        isUnique: d.quantity === 1,
      })),
      myPacks,
      albums,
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

    const { stickerId, price, confirmUnique, password } = parsed.data;
    const userId = req.user!.id;

    const listing = await prisma.$transaction(async (tx) => {
      const own = await tx.userSticker.findUnique({
        where: { userId_stickerId: { userId, stickerId } },
      });
      if (!own || own.quantity < 1) {
        throw new Error('NO_STICKER:Você não possui esta figurinha para anunciar.');
      }

      if (own.quantity === 1) {
        if (!confirmUnique || !password) {
          throw new Error('UNIQUE_CONFIRM:Esta é sua única cópia! Confirme com sua senha para anunciar.');
        }
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { passwordHash: true },
        });
        const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
        if (!ok) {
          throw new Error('BAD_PASSWORD:Senha incorreta. Venda de carta única cancelada.');
        }
        const dec = await tx.userSticker.updateMany({
          where: { userId, stickerId, quantity: 1 },
          data: { quantity: 0, pasted: false },
        });
        if (dec.count === 0) {
          throw new Error('NO_STICKER:Não foi possível atualizar seu inventário.');
        }
      } else {
        const dec = await tx.userSticker.updateMany({
          where: { userId, stickerId, quantity: { gte: 2 } },
          data: { quantity: { decrement: 1 } },
        });
        if (dec.count === 0) {
          throw new Error('NO_DUP:Você não possui cópias suficientes para anunciar.');
        }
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
    if (msg.startsWith('BAD_PASSWORD:')) return res.status(401).json({ error: msg.slice(13) });
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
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

      if (!listing || listing.status !== 'ACTIVE' || listing.quantity < 1) {
        throw new Error('UNAVAILABLE:Este anúncio não está mais disponível.');
      }
      if (listing.expiresAt && listing.expiresAt <= new Date()) {
        await tx.marketListing.update({ where: { id: listingId }, data: { status: 'EXPIRED' } });
        throw new Error('UNAVAILABLE:Este anúncio expirou e saiu do mercado.');
      }
      if (!listing.isAdminListing && listing.sellerId === buyerId) {
        throw new Error('SELF:Você não pode comprar o seu próprio anúncio.');
      }

      // Atomic stock/status update on listing
      const locked =
        listing.quantity > 1
          ? await tx.marketListing.updateMany({
              where: { id: listingId, status: 'ACTIVE', quantity: { gte: 2 } },
              data: { quantity: { decrement: 1 } },
            })
          : await tx.marketListing.updateMany({
              where: { id: listingId, status: 'ACTIVE', quantity: 1 },
              data: { status: 'SOLD', quantity: 0, buyerId, soldAt: new Date() },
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

      if (!listing.isAdminListing) {
        await tx.user.update({
          where: { id: listing.sellerId },
          data: { coins: { increment: sellerNet } },
        });
      }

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

      const txs: any[] = [
        {
          userId: buyerId,
          amount: -listing.price,
          type: 'MARKET_BUY',
          description: `Compra no Mercado: ${itemName}`,
        },
      ];
      if (!listing.isAdminListing) {
        txs.push({
          userId: listing.sellerId,
          amount: sellerNet,
          type: 'MARKET_SELL',
          description: `Venda no Mercado (taxa ${feePct}%): ${itemName}`,
        });
      }
      await tx.coinTransaction.createMany({ data: txs });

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

    const { stickerId, quantity, confirmUnique, password } = parsed.data;
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const [config, sticker, own] = await Promise.all([
        tx.siteConfig.findUnique({ where: { id: 1 } }),
        tx.sticker.findUnique({ where: { id: stickerId } }),
        tx.userSticker.findUnique({
          where: { userId_stickerId: { userId, stickerId } },
        }),
      ]);
      if (!sticker) throw new Error('NOT_FOUND:Figurinha não encontrada.');
      if (!own || own.quantity < quantity) {
        throw new Error('NO_DUP:Você não possui cópias suficientes desta figurinha.');
      }

      const willEmpty = own.quantity - quantity <= 0;
      if (willEmpty) {
        if (!confirmUnique || !password) {
          throw new Error('UNIQUE_CONFIRM:Esta é sua única cópia! Confirme com sua senha para vender.');
        }
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { passwordHash: true },
        });
        const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
        if (!ok) {
          throw new Error('BAD_PASSWORD:Senha incorreta. Venda de carta única cancelada.');
        }
        const dec = await tx.userSticker.updateMany({
          where: { userId, stickerId, quantity: { gte: quantity } },
          data: { quantity: { decrement: quantity }, pasted: false },
        });
        if (dec.count === 0) {
          throw new Error('NO_DUP:Você não possui cópias suficientes desta figurinha.');
        }
      } else {
        const dec = await tx.userSticker.updateMany({
          where: { userId, stickerId, quantity: { gte: quantity + 1 } },
          data: { quantity: { decrement: quantity } },
        });
        if (dec.count === 0) {
          throw new Error('NO_DUP:Você não possui cópias repetidas suficientes desta figurinha.');
        }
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
    if (msg.startsWith('BAD_PASSWORD:')) return res.status(401).json({ error: msg.slice(13) });
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Quick sell error:', err);
    return res.status(500).json({ error: 'Erro na venda rápida.' });
  }
});

export default router;
