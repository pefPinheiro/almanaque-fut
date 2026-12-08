import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';
import { logActivity } from '../lib/audit';

const router = Router();

const redeemSchema = z.object({
  code: z.string().min(2, 'Informe o código promocional.').max(40),
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    const redemptions = await prisma.promoRedemption.findMany({
      where: { userId: req.user!.id },
      orderBy: { redeemedAt: 'desc' },
      include: {
        promoCode: {
          include: {
            sticker: { select: { id: true, name: true, imageUrl: true, rarity: true } },
            packType: { select: { id: true, name: true, imageUrl: true } },
          },
        },
      },
    });
    return res.json({ redemptions });
  } catch (err) {
    console.error('Promo history error:', err);
    return res.status(500).json({ error: 'Erro ao carregar códigos resgatados.' });
  }
});

router.post('/redeem', requireAuth, async (req, res) => {
  try {
    const parsed = redeemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Código inválido.' });
    }

    const code = parsed.data.code.trim().toUpperCase();
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const promo = await tx.promoCode.findUnique({
        where: { code },
        include: {
          sticker: { include: { album: { select: { id: true, name: true } } } },
          packType: true,
        },
      });

      if (!promo || !promo.active) {
        throw new Error('INVALID:Código promocional inválido ou desativado.');
      }

      if (new Date() > promo.expiresAt) {
        throw new Error('EXPIRED:Este código promocional expirou.');
      }

      const already = await tx.promoRedemption.findUnique({
        where: { promoCodeId_userId: { promoCodeId: promo.id, userId } },
      });
      if (already) {
        throw new Error('USED:Você já resgatou este código promocional.');
      }

      // Optimistic maxUses guard
      if (promo.maxUses !== null) {
        const inc = await tx.promoCode.updateMany({
          where: { id: promo.id, usedCount: { lt: promo.maxUses } },
          data: { usedCount: { increment: 1 } },
        });
        if (inc.count === 0) {
          throw new Error('LIMIT:Este código já atingiu o limite máximo de resgates.');
        }
      } else {
        await tx.promoCode.update({
          where: { id: promo.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      await tx.promoRedemption.create({
        data: { promoCodeId: promo.id, userId },
      });

      let rewardSummary = '';

      if (promo.rewardType === 'COINS') {
        await tx.user.update({
          where: { id: userId },
          data: { coins: { increment: promo.coinsAmount } },
        });
        await tx.coinTransaction.create({
          data: {
            userId,
            amount: promo.coinsAmount,
            type: 'PROMO_CODE',
            description: `Código promocional resgatado: ${promo.code}`,
          },
        });
        rewardSummary = `+${promo.coinsAmount} moedas`;
      } else if (promo.rewardType === 'STICKER' && promo.stickerId && promo.sticker) {
        await tx.userSticker.upsert({
          where: { userId_stickerId: { userId, stickerId: promo.stickerId } },
          update: { quantity: { increment: promo.rewardQty } },
          create: { userId, stickerId: promo.stickerId, quantity: promo.rewardQty },
        });
        rewardSummary = `${promo.rewardQty}x Figurinha "${promo.sticker.name}"`;
      } else if (promo.rewardType === 'PACK' && promo.packTypeId && promo.packType) {
        await tx.userPack.upsert({
          where: { userId_packTypeId: { userId, packTypeId: promo.packTypeId } },
          update: { quantity: { increment: promo.rewardQty } },
          create: { userId, packTypeId: promo.packTypeId, quantity: promo.rewardQty },
        });
        rewardSummary = `${promo.rewardQty}x ${promo.packType.name}`;
      } else {
        throw new Error('BROKEN:Este código não possui um prêmio configurado.');
      }

      const freshUser = await tx.user.findUnique({
        where: { id: userId },
        select: { coins: true },
      });

      return {
        code: promo.code,
        rewardType: promo.rewardType,
        coinsAmount: promo.coinsAmount,
        rewardQty: promo.rewardQty,
        sticker: promo.sticker,
        packType: promo.packType,
        rewardSummary,
        coins: freshUser?.coins ?? 0,
      };
    });

    await logActivity(req, userId, 'PROMO_REDEEM', `Resgatou código ${result.code} (${result.rewardSummary})`);
    return res.json(result);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes(':')) return res.status(400).json({ error: msg.split(':').slice(1).join(':') });
    console.error('Redeem promo error:', err);
    return res.status(500).json({ error: 'Erro ao resgatar código promocional.' });
  }
});

export default router;
