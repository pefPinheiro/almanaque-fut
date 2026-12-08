import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';

const router = Router();

// 100% Recreational Pick: Choose Winner or Draw (no odds, no stake loss!)
const pickSchema = z.object({
  matchId: z.string().min(1),
  prediction: z.enum(['HOME_WIN', 'DRAW', 'AWAY_WIN']),
});

router.get('/rounds', requireAuth, async (req, res) => {
  try {
    const competitions = await prisma.competition.findMany({
      where: { active: true },
      orderBy: { createdAt: 'asc' },
      include: {
        rounds: {
          orderBy: { number: 'desc' },
          include: {
            matches: {
              orderBy: { matchDate: 'asc' },
              include: {
                bets: {
                  where: { userId: req.user!.id },
                },
                _count: {
                  select: { bets: true },
                },
              },
            },
          },
        },
      },
    });

    const now = new Date();
    const formatted = competitions.map((comp) => ({
      ...comp,
      rounds: comp.rounds.map((round) => ({
        ...round,
        matches: round.matches.map((match) => ({
          ...match,
          userBet: match.bets[0] || null,
          totalCommunityBets: match._count.bets,
          isLocked: match.status !== 'SCHEDULED' || now >= new Date(match.matchDate),
          bets: undefined,
          _count: undefined,
        })),
      })),
    }));

    return res.json({ competitions: formatted });
  } catch (err) {
    console.error('Bets rounds error:', err);
    return res.status(500).json({ error: 'Erro ao carregar competições e partidas.' });
  }
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    const bets = await prisma.bet.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        match: {
          include: {
            round: {
              include: { competition: true },
            },
          },
        },
      },
    });

    return res.json({ bets });
  } catch (err) {
    console.error('Bet history error:', err);
    return res.status(500).json({ error: 'Erro ao carregar histórico de palpites.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const parsed = pickSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Escolha Vitória do Mandante, Empate ou Vitória do Visitante.' });
    }

    const { matchId, prediction } = parsed.data;
    const userId = req.user!.id;

    const bet = await prisma.$transaction(async (tx) => {
      const match = await tx.match.findUnique({ where: { id: matchId } });
      if (!match) throw new Error('NOT_FOUND:Partida não encontrada.');

      // STRICT RULE: Cannot create or modify pick after Match.matchDate
      const now = new Date();
      if (match.status !== 'SCHEDULED' || now >= match.matchDate) {
        throw new Error('LOCKED:Palpites encerrados! Esta partida já atingiu o horário de início.');
      }

      return tx.bet.upsert({
        where: { userId_matchId: { userId, matchId } },
        update: { prediction },
        create: {
          userId,
          matchId,
          prediction,
          status: 'PENDING',
        },
      });
    });

    return res.json({ bet });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.startsWith('NOT_FOUND:')) return res.status(404).json({ error: msg.slice(10) });
    if (msg.startsWith('LOCKED:')) return res.status(400).json({ error: msg.slice(7) });
    console.error('Place pick error:', err);
    return res.status(500).json({ error: 'Erro interno ao salvar palpite.' });
  }
});

export default router;
