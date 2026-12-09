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

    res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
    return res.json({
      config,
      molds: molds.map((m) => ({
        ...m,
        config: JSON.parse(m.configJson),
      })),
    });
  } catch (err) {
    console.error('Config error:', err);
    return res.status(500).json({ error: 'Erro ao carregar configuraÃ§Ãµes.' });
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
    let ownedStickers: any[] = [];
    if (req.user) {
      const [userStickers, totalStickers, userPacks, pendingBets, ownedShowcase] = await Promise.all([
        prisma.userSticker.count({ where: { userId: req.user.id, quantity: { gt: 0 } } }),
        prisma.sticker.count({ where: { album: { active: true } } }),
        prisma.userPack.aggregate({
          where: { userId: req.user.id, quantity: { gt: 0 } },
          _sum: { quantity: true },
        }),
        prisma.bet.count({ where: { userId: req.user.id, status: 'PENDING' } }),
        prisma.userSticker.findMany({
          where: { userId: req.user.id, quantity: { gt: 0 } },
          include: { sticker: true },
          orderBy: { obtainedAt: 'desc' },
          take: 4,
        }),
      ]);

      ownedStickers = ownedShowcase.map((u) => ({
        ...u.sticker,
        owned: true,
        quantity: u.quantity,
      }));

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
      ownedStickers,
      userSummary,
    });
  } catch (err) {
    console.error('Home error:', err);
    return res.status(500).json({ error: 'Erro ao carregar pÃ¡gina inicial.' });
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
    return res.status(500).json({ error: 'Erro ao carregar vÃ­deos.' });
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
    return res.status(500).json({ error: 'Erro ao carregar competiÃ§Ãµes.' });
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

    // Personal medals & trophies for logged-in user
    let userTrophies: Array<{
      id: string;
      kind: 'MEDAL' | 'TROPHY';
      category: 'Páginas' | 'Lendárias' | 'Palpites' | 'Coleção';
      title: string;
      description: string;
      progress: number;
      target: number;
      unlocked: boolean;
      tier: 'GOLD' | 'SILVER' | 'BRONZE' | 'LEGEND';
    }> = [];

    if (req.user) {
      const uid = req.user.id;
      const [wonPicks, completedAlbums, legendaryOwned, acceptedTrades, totalStickersOwned, activePages, userPastedStickers] = await Promise.all([
        prisma.bet.count({ where: { userId: uid, status: 'WON' } }),
        prisma.albumRewardClaim.count({ where: { userId: uid } }),
        prisma.userSticker.count({ where: { userId: uid, quantity: { gt: 0 }, sticker: { rarity: 'LEGENDARY' } } }),
        prisma.tradeOffer.count({ where: { status: 'ACCEPTED', OR: [{ proposerId: uid }, { recipientId: uid }] } }),
        prisma.userSticker.count({ where: { userId: uid, quantity: { gt: 0 }, pasted: true } }),
        prisma.albumPage.findMany({ where: { album: { active: true } }, select: { id: true, albumId: true, slotsJson: true } }),
        prisma.userSticker.findMany({ where: { userId: uid, quantity: { gt: 0 }, pasted: true }, select: { sticker: { select: { albumId: true, number: true } } } }),
      ]);
      const pastedByAlbum = new Map<string, Set<number>>();
      for (const us of userPastedStickers) {
        const set = pastedByAlbum.get(us.sticker.albumId) || new Set<number>();
        set.add(us.sticker.number);
        pastedByAlbum.set(us.sticker.albumId, set);
      }
      let completedPagesCount = 0;
      for (const pg of activePages) {
        const pgSlots = JSON.parse(pg.slotsJson || '[]') as Array<{ stickerNumber: number }>;
        if (pgSlots.length === 0) continue;
        const pastedNums = pastedByAlbum.get(pg.albumId);
        if (pastedNums && pgSlots.every((sl) => pastedNums.has(Number(sl.stickerNumber)))) completedPagesCount += 1;
      }
      const isPodium = topCompScores.slice(0, 3).some((s) => s.user.id === uid);
      const isRoundKing = roundChampions.some((rc) => rc.winner.user.id === uid);
      userTrophies = [
        { id: 'page-1', kind: 'MEDAL', category: 'Páginas', title: 'Primeira Página Fechada', description: 'Complete e cole todas as figurinhas de 1 página do álbum.', progress: completedPagesCount, target: 1, unlocked: completedPagesCount >= 1, tier: 'BRONZE' },
        { id: 'page-3', kind: 'MEDAL', category: 'Páginas', title: 'Colecionador de Páginas', description: 'Complete 3 páginas inteiras de álbuns.', progress: completedPagesCount, target: 3, unlocked: completedPagesCount >= 3, tier: 'SILVER' },
        { id: 'page-5', kind: 'TROPHY', category: 'Páginas', title: 'Mestre das Páginas', description: 'Complete 5 páginas inteiras com figurinhas coladas.', progress: completedPagesCount, target: 5, unlocked: completedPagesCount >= 5, tier: 'GOLD' },
        { id: 'album-master', kind: 'TROPHY', category: 'Páginas', title: 'Troféu Álbum 100%', description: 'Completou 100% de um álbum oficial e resgatou o prêmio.', progress: completedAlbums, target: 1, unlocked: completedAlbums >= 1, tier: 'LEGEND' },
        { id: 'legendary-1', kind: 'MEDAL', category: 'Lendárias', title: 'Brilho Lendário', description: 'Conquiste sua 1ª figurinha de raridade Lendária.', progress: legendaryOwned, target: 1, unlocked: legendaryOwned >= 1, tier: 'SILVER' },
        { id: 'legendary-3', kind: 'MEDAL', category: 'Lendárias', title: 'Caçador de Lendas', description: 'Reúna 3 figurinhas Lendárias na sua coleção.', progress: legendaryOwned, target: 3, unlocked: legendaryOwned >= 3, tier: 'GOLD' },
        { id: 'legendary-5', kind: 'TROPHY', category: 'Lendárias', title: 'Panteão das Lendas', description: 'Alcance 5 ou mais figurinhas Lendárias exclusivas.', progress: legendaryOwned, target: 5, unlocked: legendaryOwned >= 5, tier: 'LEGEND' },
        { id: 'pick-1', kind: 'MEDAL', category: 'Palpites', title: 'Primeiro Acerto', description: 'Acerte seu 1º palpite recreativo.', progress: wonPicks, target: 1, unlocked: wonPicks >= 1, tier: 'BRONZE' },
        { id: 'pick-3', kind: 'MEDAL', category: 'Palpites', title: 'Pé Quente', description: 'Acerte 3 ou mais palpites em partidas.', progress: wonPicks, target: 3, unlocked: wonPicks >= 3, tier: 'SILVER' },
        { id: 'pick-10', kind: 'MEDAL', category: 'Palpites', title: 'Olheiro Tático', description: 'Chegue a 10 acertos corretos na temporada.', progress: wonPicks, target: 10, unlocked: wonPicks >= 10, tier: 'GOLD' },
        { id: 'pick-25', kind: 'TROPHY', category: 'Palpites', title: 'Oráculo do Brasileirão', description: 'Marca histórica de 25 palpites corretos.', progress: wonPicks, target: 25, unlocked: wonPicks >= 25, tier: 'LEGEND' },
        { id: 'round-king', kind: 'TROPHY', category: 'Palpites', title: 'Rei da Rodada', description: 'Terminou uma rodada encerrada em 1º lugar.', progress: isRoundKing ? 1 : 0, target: 1, unlocked: isRoundKing, tier: 'GOLD' },
        { id: 'podium', kind: 'TROPHY', category: 'Palpites', title: 'Troféu Pódio Geral', description: 'Chegou ao Top 3 do Ranking da Competição.', progress: isPodium ? 1 : 0, target: 1, unlocked: isPodium, tier: 'LEGEND' },
        { id: 'trader', kind: 'MEDAL', category: 'Coleção', title: 'Negociador Nato', description: 'Concluiu 1 ou mais trocas com outros colecionadores.', progress: acceptedTrades, target: 1, unlocked: acceptedTrades >= 1, tier: 'SILVER' },
        { id: 'collector-20', kind: 'MEDAL', category: 'Coleção', title: 'Álbum Recheado', description: 'Cole 20 figurinhas únicas nos seus álbuns.', progress: totalStickersOwned, target: 20, unlocked: totalStickersOwned >= 20, tier: 'GOLD' },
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
    return res.status(500).json({ error: 'Erro ao carregar Sala de TrofÃ©us.' });
  }
});

export default router;
