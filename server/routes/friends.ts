import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';

const router = Router();

function generateTag(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FUT-${suffix}`;
}

async function ensureUserFriendTag(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { friendTag: true },
  });
  if (user?.friendTag) return user.friendTag;

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateTag();
    try {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { friendTag: candidate },
        select: { friendTag: true },
      });
      if (updated.friendTag) return updated.friendTag;
    } catch {
      // retry on unique collision
    }
  }
  const fallback = `FUT-${userId.slice(-6).toUpperCase()}`;
  await prisma.user.update({ where: { id: userId }, data: { friendTag: fallback } });
  return fallback;
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const myTag = await ensureUserFriendTag(userId);

    const [friendships, stickerStats] = await Promise.all([
      prisma.friendship.findMany({
        where: {
          OR: [{ requesterId: userId }, { addresseeId: userId }],
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          requester: {
            select: {
              id: true,
              name: true,
              username: true,
              friendTag: true,
              team: true,
            },
          },
          addressee: {
            select: {
              id: true,
              name: true,
              username: true,
              friendTag: true,
              team: true,
            },
          },
        },
      }),
      prisma.userSticker.groupBy({
        by: ['userId'],
        where: { quantity: { gt: 0 } },
        _count: { stickerId: true },
      }),
    ]);

    const stickerCountMap = new Map(stickerStats.map((s) => [s.userId, s._count.stickerId]));

    const accepted = friendships
      .filter((f) => f.status === 'ACCEPTED')
      .map((f) => {
        const friend = f.requesterId === userId ? f.addressee : f.requester;
        return {
          friendshipId: f.id,
          id: friend.id,
          name: friend.name,
          username: friend.username,
          friendTag: friend.friendTag,
          team: friend.team,
          uniqueStickersCount: stickerCountMap.get(friend.id) ?? 0,
        };
      });

    const incomingRequests = friendships
      .filter((f) => f.status === 'PENDING' && f.addresseeId === userId)
      .map((f) => ({
        friendshipId: f.id,
        createdAt: f.createdAt,
        user: f.requester,
      }));

    const outgoingRequests = friendships
      .filter((f) => f.status === 'PENDING' && f.requesterId === userId)
      .map((f) => ({
        friendshipId: f.id,
        createdAt: f.createdAt,
        user: f.addressee,
      }));

    return res.json({
      myTag,
      friends: accepted,
      incomingRequests,
      outgoingRequests,
    });
  } catch (err) {
    console.error('Friends list error:', err);
    return res.status(500).json({ error: 'Erro ao carregar grupo de amigos.' });
  }
});

router.post('/request', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const raw = String(req.body?.tagOrUsername || '').trim();
    if (!raw) {
      return res.status(400).json({ error: 'Informe a TAG ou @usuario do jogador.' });
    }

    const cleaned = raw.replace(/^@/, '');
    const target = await prisma.user.findFirst({
      where: {
        OR: [
          { friendTag: { equals: cleaned, mode: 'insensitive' } },
          { username: { equals: cleaned, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, username: true, friendTag: true },
    });

    if (!target) {
      return res.status(404).json({ error: 'Nenhum jogador encontrado com esta TAG ou @usuário.' });
    }
    if (target.id === userId) {
      return res.status(400).json({ error: 'Você não pode adicionar a si mesmo como amigo.' });
    }

    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: userId, addresseeId: target.id },
          { requesterId: target.id, addresseeId: userId },
        ],
      },
    });

    if (existing) {
      if (existing.status === 'ACCEPTED') {
        return res.status(400).json({ error: `@${target.username} já faz parte do seu Grupo de Amigos.` });
      }
      if (existing.status === 'PENDING') {
        // If target already sent us a request, accept it automatically!
        if (existing.requesterId === target.id && existing.addresseeId === userId) {
          await prisma.friendship.update({
            where: { id: existing.id },
            data: { status: 'ACCEPTED' },
          });
          return res.json({ ok: true, autoAccepted: true, message: `Amizade com @${target.username} aceita!` });
        }
        return res.status(400).json({ error: `Já existe uma solicitação pendente para @${target.username}.` });
      }
      // If previously rejected, re-open as pending from current user
      await prisma.friendship.update({
        where: { id: existing.id },
        data: { requesterId: userId, addresseeId: target.id, status: 'PENDING' },
      });
      return res.json({ ok: true, message: `Solicitação de amizade enviada para @${target.username}!` });
    }

    await prisma.friendship.create({
      data: {
        requesterId: userId,
        addresseeId: target.id,
        status: 'PENDING',
      },
    });

    return res.status(201).json({
      ok: true,
      message: `Solicitação de amizade enviada para @${target.username}!`,
    });
  } catch (err) {
    console.error('Friend request error:', err);
    return res.status(500).json({ error: 'Erro ao enviar solicitação de amizade.' });
  }
});

router.post('/:id/accept', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const upd = await prisma.friendship.updateMany({
      where: { id, addresseeId: userId, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    });

    if (upd.count === 0) {
      return res.status(404).json({ error: 'Solicitação de amizade não encontrada.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Accept friend error:', err);
    return res.status(500).json({ error: 'Erro ao aceitar amizade.' });
  }
});

router.post('/:id/reject', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const del = await prisma.friendship.deleteMany({
      where: { id, addresseeId: userId, status: 'PENDING' },
    });

    if (del.count === 0) {
      return res.status(404).json({ error: 'Solicitação não encontrada.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Reject friend error:', err);
    return res.status(500).json({ error: 'Erro ao recusar solicitação.' });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const del = await prisma.friendship.deleteMany({
      where: {
        id,
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
    });

    if (del.count === 0) {
      return res.status(404).json({ error: 'Vínculo de amizade não encontrado.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Remove friend error:', err);
    return res.status(500).json({ error: 'Erro ao remover amigo.' });
  }
});

export default router;
