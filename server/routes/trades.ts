import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';
import { logActivity } from '../lib/audit';

const router = Router();

const tradeItemSchema = z.object({
  stickerId: z.string().min(1),
  qty: z.number().int().min(1).max(10).default(1),
});

const createTradeSchema = z.object({
  recipientId: z.string().optional(),
  offeredStickers: z.array(tradeItemSchema).min(1).max(5),
  requestedStickers: z.array(tradeItemSchema).min(1).max(5),
  message: z.string().max(240).optional(),
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    const [trades, allStickers, traders, myDuplicates, friendships] = await Promise.all([
      prisma.tradeOffer.findMany({
        where: {
          OR: [{ proposerId: userId }, { recipientId: userId }],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          proposer: { select: { id: true, name: true, username: true, team: true } },
          recipient: { select: { id: true, name: true, username: true, team: true } },
        },
      }),
      prisma.sticker.findMany({
        include: { album: { select: { id: true, name: true } } },
      }),
      prisma.user.findMany({
        where: { id: { not: userId } },
        select: {
          id: true,
          name: true,
          username: true,
          friendTag: true,
          team: true,
          userStickers: {
            where: { quantity: { gte: 2 } },
            include: {
              sticker: { include: { album: { select: { id: true, name: true } } } },
            },
          },
        },
      }),
      prisma.userSticker.findMany({
        where: { userId, quantity: { gte: 2 } },
        include: {
          sticker: { include: { album: { select: { id: true, name: true } } } },
        },
      }),
      prisma.friendship.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [{ requesterId: userId }, { addresseeId: userId }],
        },
        select: { requesterId: true, addresseeId: true },
      }),
    ]);

    const friendIds = friendships.map((f) =>
      f.requesterId === userId ? f.addresseeId : f.requesterId
    );
    const friendSet = new Set(friendIds);

    const stickerMap = new Map(allStickers.map((s) => [s.id, s]));

    const enrich = (jsonStr: string) => {
      const items = JSON.parse(jsonStr) as Array<{ stickerId: string; qty: number }>;
      return items
        .map((it) => ({
          ...it,
          sticker: stickerMap.get(it.stickerId) || null,
        }))
        .filter((it) => it.sticker !== null);
    };

    const formattedTrades = trades.map((t) => ({
      ...t,
      offeredStickers: enrich(t.offeredStickersJson),
      requestedStickers: enrich(t.requestedStickersJson),
    }));

    // Flatten available duplicate stickers across all other users (no user filter needed)
    const availableMap = new Map<
      string,
      { sticker: any; availableCount: number; ownerIds: string[] }
    >();
    for (const u of traders) {
      for (const us of u.userStickers) {
        const prev = availableMap.get(us.stickerId);
        if (prev) {
          prev.availableCount += Math.max(1, us.quantity - 1);
          prev.ownerIds.push(u.id);
        } else {
          availableMap.set(us.stickerId, {
            sticker: us.sticker,
            availableCount: Math.max(1, us.quantity - 1),
            ownerIds: [u.id],
          });
        }
      }
    }

    return res.json({
      incoming: formattedTrades.filter((t) => t.recipientId === userId),
      outgoing: formattedTrades.filter((t) => t.proposerId === userId),
      friendIds,
      availableTradeStickers: Array.from(availableMap.values()).sort(
        (a, b) => (a.sticker.number || 0) - (b.sticker.number || 0)
      ),
      traders: traders
        .filter((u) => u.userStickers.length > 0 || friendSet.has(u.id))
        .map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          friendTag: u.friendTag,
          isFriend: friendSet.has(u.id),
          team: u.team,
          duplicates: u.userStickers.map((us) => ({
            stickerId: us.stickerId,
            availableDuplicates: us.quantity - 1,
            sticker: us.sticker,
          })),
        })),
      myDuplicates: myDuplicates.map((d) => ({
        stickerId: d.stickerId,
        availableDuplicates: d.quantity - 1,
        sticker: d.sticker,
      })),
    });
  } catch (err) {
    console.error('Trades list error:', err);
    return res.status(500).json({ error: 'Erro ao carregar trocas.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const parsed = createTradeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Selecione pelo menos 1 figurinha para oferecer e 1 para pedir.' });
    }

    const { recipientId: rawRecipientId, offeredStickers, requestedStickers, message } = parsed.data;
    const proposerId = req.user!.id;

    let recipientId = rawRecipientId && rawRecipientId !== 'AUTO' ? rawRecipientId : '';
    if (!recipientId) {
      // Auto-match an owner who currently holds duplicates for the first requested sticker
      const firstReq = requestedStickers[0];
      const candidate = await prisma.userSticker.findFirst({
        where: {
          userId: { not: proposerId },
          stickerId: firstReq.stickerId,
          quantity: { gte: firstReq.qty + 1 },
        },
        select: { userId: true },
      });
      if (!candidate) {
        return res.status(400).json({ error: 'Nenhum jogador possui repetidas desta figurinha no momento.' });
      }
      recipientId = candidate.userId;
    }

    if (recipientId === proposerId) {
      return res.status(400).json({ error: 'Você não pode propor troca consigo mesmo.' });
    }

    const recipient = await prisma.user.findUnique({ where: { id: recipientId } });
    if (!recipient) return res.status(404).json({ error: 'Jogador destinatário não encontrado.' });

    // Validate proposer currently owns duplicates for every offered sticker
    for (const item of offeredStickers) {
      const own = await prisma.userSticker.findUnique({
        where: { userId_stickerId: { userId: proposerId, stickerId: item.stickerId } },
      });
      if (!own || own.quantity < item.qty + 1) {
        return res.status(400).json({
          error: 'Você só pode oferecer figurinhas repetidas que possui em quantidade suficiente.',
        });
      }
    }

    // Validate recipient owns duplicates for every requested sticker
    for (const item of requestedStickers) {
      const recOwn = await prisma.userSticker.findUnique({
        where: { userId_stickerId: { userId: recipientId, stickerId: item.stickerId } },
      });
      if (!recOwn || recOwn.quantity < item.qty + 1) {
        return res.status(400).json({
          error: 'O outro jogador não possui repetidas suficientes de uma das figurinhas solicitadas.',
        });
      }
    }

    const trade = await prisma.tradeOffer.create({
      data: {
        proposerId,
        recipientId,
        offeredStickersJson: JSON.stringify(offeredStickers),
        requestedStickersJson: JSON.stringify(requestedStickers),
        message: message?.trim() || '',
        status: 'PENDING',
      },
    });

    return res.status(201).json({ trade });
  } catch (err) {
    console.error('Create trade error:', err);
    return res.status(500).json({ error: 'Erro ao propor troca.' });
  }
});

router.post('/:id/accept', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const tradeId = String(req.params.id);

    await prisma.$transaction(async (tx) => {
      const trade = await tx.tradeOffer.findUnique({ where: { id: tradeId } });
      if (!trade || trade.recipientId !== userId || trade.status !== 'PENDING') {
        throw new Error('INVALID:Proposta de troca não encontrada ou já encerrada.');
      }

      // Optimistic lock on trade status
      const locked = await tx.tradeOffer.updateMany({
        where: { id: tradeId, recipientId: userId, status: 'PENDING' },
        data: { status: 'ACCEPTED', resolvedAt: new Date() },
      });
      if (locked.count === 0) {
        throw new Error('INVALID:Esta troca já foi processada.');
      }

      const offered = JSON.parse(trade.offeredStickersJson) as Array<{ stickerId: string; qty: number }>;
      const requested = JSON.parse(trade.requestedStickersJson) as Array<{ stickerId: string; qty: number }>;

      // Atomically deduct offered duplicates from proposer & grant to recipient
      for (const item of offered) {
        const dec = await tx.userSticker.updateMany({
          where: { userId: trade.proposerId, stickerId: item.stickerId, quantity: { gte: item.qty + 1 } },
          data: { quantity: { decrement: item.qty } },
        });
        if (dec.count === 0) {
          throw new Error('MISSING_OFFER:O proponente não possui mais uma das figurinhas repetidas oferecidas.');
        }

        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId: trade.recipientId, stickerId: item.stickerId } },
          update: { quantity: { increment: item.qty } },
          create: { userId: trade.recipientId, stickerId: item.stickerId, quantity: item.qty },
        });
      }

      // Atomically deduct requested duplicates from recipient & grant to proposer
      for (const item of requested) {
        const dec = await tx.userSticker.updateMany({
          where: { userId: trade.recipientId, stickerId: item.stickerId, quantity: { gte: item.qty + 1 } },
          data: { quantity: { decrement: item.qty } },
        });
        if (dec.count === 0) {
          throw new Error('MISSING_REQ:Você precisa ter repetidas suficientes da figurinha solicitada para aceitar.');
        }

        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId: trade.proposerId, stickerId: item.stickerId } },
          update: { quantity: { increment: item.qty } },
          create: { userId: trade.proposerId, stickerId: item.stickerId, quantity: item.qty },
        });
      }
    });

    await logActivity(req, userId, 'TRADE_ACCEPT', `Aceitou proposta de troca #${tradeId.slice(-6)}`);
    return res.json({ ok: true });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Accept trade error:', err);
    return res.status(500).json({ error: 'Erro ao aceitar troca.' });
  }
});

router.post('/:id/reject', requireAuth, async (req, res) => {
  try {
    const updated = await prisma.tradeOffer.updateMany({
      where: { id: String(req.params.id), recipientId: req.user!.id, status: 'PENDING' },
      data: { status: 'REJECTED', resolvedAt: new Date() },
    });
    if (updated.count === 0) {
      return res.status(400).json({ error: 'Proposta não encontrada ou já processada.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Reject trade error:', err);
    return res.status(500).json({ error: 'Erro ao recusar troca.' });
  }
});

router.post('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const updated = await prisma.tradeOffer.updateMany({
      where: { id: String(req.params.id), proposerId: req.user!.id, status: 'PENDING' },
      data: { status: 'CANCELLED', resolvedAt: new Date() },
    });
    if (updated.count === 0) {
      return res.status(400).json({ error: 'Proposta não encontrada ou já processada.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Cancel trade error:', err);
    return res.status(500).json({ error: 'Erro ao cancelar troca.' });
  }
});

export default router;
