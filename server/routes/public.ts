import { Router } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

export async function getParsedConfig() {
  const cfg = await prisma.siteConfig.findUnique({ where: { id: 1 } });
  if (!cfg) return null;
  return {
    ...cfg,
    modules: JSON.parse(cfg.modulesJson),
    quickSellValues: JSON.parse(cfg.quickSellValuesJson),
  };
}

router.get('/config', async (_req, res) => {
  try {
    const [config, molds] = await Promise.all([
      getParsedConfig(),
      prisma.teamMold.findMany({
        where: { active: true },
        orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }],
      }),
    ]);

    return res.json({
      config,
      molds: molds.map((m) => ({
        ...m,
        config: JSON.parse(m.configJson),
      })),
    });
  } catch (err) {
    console.error('Config error:', err);
    return res.status(500).json({ error: 'Erro ao carregar configurações.' });
  }
});

router.get('/home', async (req, res) => {
  try {
    const [config, featuredVideo, latestVideos, activeRound, activeComp, albums] = await Promise.all([
      getParsedConfig(),
      prisma.video.findFirst({ where: { featured: true }, orderBy: { publishedAt: 'desc' } }),
      prisma.video.findMany({ orderBy: { publishedAt: 'desc' }, take: 4 }),
      prisma.round.findFirst({
        where: { isActive: true },
        include: {
          competition: true,
          matches: { orderBy: { matchDate: 'asc' } },
        },
      }),
      prisma.competition.findFirst({ where: { active: true }, orderBy: { createdAt: 'desc' } }),
      prisma.album.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          _count: { select: { stickers: true } },
          stickers: { take: 4, orderBy: { number: 'asc' } },
        },
      }),
    ]);

    const topRanking = activeComp
      ? await prisma.competitionScore.findMany({
          where: { competitionId: activeComp.id },
          orderBy: [{ points: 'desc' }, { hits: 'desc' }, { coinsWon: 'desc' }],
          take: 5,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                team: true,
              },
            },
          },
        })
      : [];

    let userSummary = null;
    if (req.user) {
      const [userStickers, totalStickers, userPacks, pendingBets] = await Promise.all([
        prisma.userSticker.count({ where: { userId: req.user.id, quantity: { gt: 0 } } }),
        prisma.sticker.count({ where: { album: { active: true } } }),
        prisma.userPack.aggregate({
          where: { userId: req.user.id, quantity: { gt: 0 } },
          _sum: { quantity: true },
        }),
        prisma.bet.count({ where: { userId: req.user.id, status: 'PENDING' } }),
      ]);

      userSummary = {
        coins: req.user.coins,
        collectedStickers: userStickers,
        totalStickers,
        unopenedPacks: userPacks._sum.quantity ?? 0,
        pendingBets,
      };
    }

    return res.json({
      config,
      featuredVideo: featuredVideo || latestVideos[0] || null,
      latestVideos,
      activeRound,
      topRanking,
      albums,
      userSummary,
    });
  } catch (err) {
    console.error('Home error:', err);
    return res.status(500).json({ error: 'Erro ao carregar página inicial.' });
  }
});

router.get('/videos', async (req, res) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const all = await prisma.video.findMany({
      orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
    });

    const categories = Array.from(new Set(all.map((v) => v.category)));
    const filtered = all.filter((v) => {
      if (category && category !== 'Todos' && v.category !== category) return false;
      if (q && !v.title.toLowerCase().includes(q) && !v.description.toLowerCase().includes(q)) return false;
      return true;
    });

    return res.json({ videos: filtered, categories });
  } catch (err) {
    console.error('Videos error:', err);
    return res.status(500).json({ error: 'Erro ao carregar vídeos.' });
  }
});

router.get('/rankings/meta', async (_req, res) => {
  try {
    const competitions = await prisma.competition.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        rounds: {
          orderBy: { number: 'desc' },
        },
      },
    });

    return res.json({ competitions });
  } catch (err) {
    console.error('Rankings meta error:', err);
    return res.status(500).json({ error: 'Erro ao carregar competições.' });
  }
});

router.get('/rankings/competition/:competitionId', async (req, res) => {
  try {
    const scores = await prisma.competitionScore.findMany({
      where: { competitionId: req.params.competitionId },
      orderBy: [{ points: 'desc' }, { hits: 'desc' }, { coinsWon: 'desc' }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            team: true,
          },
        },
      },
    });

    return res.json({
      ranking: scores.map((s, idx) => ({
        position: idx + 1,
        ...s,
      })),
    });
  } catch (err) {
    console.error('Competition ranking error:', err);
    return res.status(500).json({ error: 'Erro ao carregar ranking geral.' });
  }
});

router.get('/rankings/round/:roundId', async (req, res) => {
  try {
    const scores = await prisma.roundScore.findMany({
      where: { roundId: req.params.roundId },
      orderBy: [{ points: 'desc' }, { hits: 'desc' }, { coinsWon: 'desc' }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            team: true,
          },
        },
      },
    });

    return res.json({
      ranking: scores.map((s, idx) => ({
        position: idx + 1,
        ...s,
      })),
    });
  } catch (err) {
    console.error('Round ranking error:', err);
    return res.status(500).json({ error: 'Erro ao carregar ranking da rodada.' });
  }
});

router.get('/rankings/trophy-room', async (req, res) => {
  try {
    const [topCompScores, roundWinnersRaw, albumChampions, legendaryHolders, totalActiveAlbums] =
      await Promise.all([
        prisma.competitionScore.findMany({
          orderBy: [{ points: 'desc' }, { hits: 'desc' }, { coinsWon: 'desc' }],
          take: 6,
          include: {
            competition: { select: { id: true, name: true, season: true } },
            user: { select: { id: true, name: true, username: true, team: true } },
          },
        }),
        prisma.round.findMany({
          where: { status: 'FINISHED' },
          orderBy: { number: 'desc' },
          take: 6,
          include: {
            competition: { select: { name: true } },
            scores: {
              orderBy: [{ points: 'desc' }, { hits: 'desc' }, { coinsWon: 'desc' }],
              take: 1,
              include: {
                user: { select: { id: true, name: true, username: true, team: true } },
              },
            },
          },
        }),
        prisma.albumRewardClaim.findMany({
          orderBy: { claimedAt: 'desc' },
          take: 10,
          include: {
            album: { select: { name: true } },
            user: { select: { id: true, name: true, username: true, team: true } },
          },
        }),
        prisma.userSticker.findMany({
          where: { quantity: { gt: 0 }, sticker: { rarity: 'LEGENDARY' } },
          include: {
            sticker: { select: { id: true, name: true, imageUrl: true } },
            user: { select: { id: true, name: true, username: true, team: true } },
          },
          take: 8,
        }),
        prisma.album.count({ where: { active: true } }),
      ]);

    const roundChampions = roundWinnersRaw
      .filter((r) => r.scores.length > 0)
      .map((r) => ({
        roundId: r.id,
        roundName: r.name,
        competitionName: r.competition.name,
        winner: r.scores[0],
      }));

    // Personal trophies for logged-in user
    let userTrophies: Array<{
      id: string;
      title: string;
      description: string;
      unlocked: boolean;
      tier: 'GOLD' | 'SILVER' | 'BRONZE' | 'LEGEND';
    }> = [];

    if (req.user) {
      const uid = req.user.id;
      const [wonPicks, completedAlbums, legendaryOwned, acceptedTrades, totalStickersOwned] =
        await Promise.all([
          prisma.bet.count({ where: { userId: uid, status: 'WON' } }),
          prisma.albumRewardClaim.count({ where: { userId: uid } }),
          prisma.userSticker.count({
            where: { userId: uid, quantity: { gt: 0 }, sticker: { rarity: 'LEGENDARY' } },
          }),
          prisma.tradeOffer.count({
            where: { status: 'ACCEPTED', OR: [{ proposerId: uid }, { recipientId: uid }] },
          }),
          prisma.userSticker.count({ where: { userId: uid, quantity: { gt: 0 } } }),
        ]);

      const isPodium = topCompScores.slice(0, 3).some((s) => s.user.id === uid);
      const isRoundKing = roundChampions.some((rc) => rc.winner.user.id === uid);

      userTrophies = [
        {
          id: 'first-win',
          title: 'Olheiro de Ouro',
          description: 'Acertou pelo menos 1 palpite recreativo.',
          unlocked: wonPicks >= 1,
          tier: 'BRONZE',
        },
        {
          id: 'hat-trick',
          title: 'Artilheiro dos Palpites',
          description: 'Acumulou 3 ou mais acertos em partidas.',
          unlocked: wonPicks >= 3,
          tier: 'SILVER',
        },
        {
          id: 'podium',
          title: 'Pódio da Temporada',
          description: 'Alcançou o Top 3 do Ranking da Competição.',
          unlocked: isPodium,
          tier: 'GOLD',
        },
        {
          id: 'round-king',
          title: 'Mito da Rodada',
          description: 'Terminou em 1º lugar em uma rodada encerrada.',
          unlocked: isRoundKing,
          tier: 'GOLD',
        },
        {
          id: 'collector-10',
          title: 'Guardião do Almanaque',
          description: 'Colecionou 10 ou mais figurinhas únicas.',
          unlocked: totalStickersOwned >= 10,
          tier: 'SILVER',
        },
        {
          id: 'legend-owner',
          title: 'Caçador de Lendas',
          description: 'Conquistou pelo menos 1 figurinha Lendária.',
          unlocked: legendaryOwned >= 1,
          tier: 'LEGEND',
        },
        {
          id: 'album-100',
          title: 'Álbum 100% Completo',
          description: 'Fechou um álbum inteiro e resgatou a recompensa.',
          unlocked: completedAlbums >= 1,
          tier: 'GOLD',
        },
        {
          id: 'trader',
          title: 'Mestre das Trocas',
          description: 'Concluiu uma troca direta P2P com outro jogador.',
          unlocked: acceptedTrades >= 1,
          tier: 'BRONZE',
        },
      ];
    }

    return res.json({
      topCompScores,
      roundChampions,
      albumChampions,
      legendaryHolders,
      totalActiveAlbums,
      userTrophies,
    });
  } catch (err) {
    console.error('Trophy room error:', err);
    return res.status(500).json({ error: 'Erro ao carregar Sala de Troféus.' });
  }
});

export default router;
