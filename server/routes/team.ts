import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';

const router = Router();

const updateTeamSchema = z.object({
  clubName: z.string().min(2, 'Nome do clube muito curto').max(40),
  clubTag: z.string().min(2).max(4),
  shieldCode: z.string().min(1),
  jerseyCode: z.string().min(1),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  visualConfig: z
    .object({
      shieldPattern: z.string().optional(),
      shieldIcon: z.string().optional(),
      stars: z.number().int().min(0).max(5).optional(),
      borderStyle: z.string().optional(),
      motto: z.string().max(60).optional(),
    })
    .optional(),
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const [team, molds] = await Promise.all([
      prisma.userTeam.findUnique({ where: { userId } }),
      prisma.teamMold.findMany({
        where: { active: true, type: { in: ['SHIELD', 'JERSEY'] } },
        orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }],
      }),
    ]);

    return res.json({
      team: team
        ? {
            ...team,
            visualConfig: JSON.parse(team.visualConfigJson || '{}'),
          }
        : null,
      molds: molds.map((m) => ({
        ...m,
        config: JSON.parse(m.configJson),
      })),
    });
  } catch (err) {
    console.error('Get team error:', err);
    return res.status(500).json({ error: 'Erro ao carregar Meu Time.' });
  }
});

router.put('/me', requireAuth, async (req, res) => {
  try {
    const parsed = updateTeamSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados do time inválidos.' });
    }

    const userId = req.user!.id;
    const data = parsed.data;
    const visualConfig = {
      shieldPattern: data.visualConfig?.shieldPattern || 'vertical-stripes',
      shieldIcon: data.visualConfig?.shieldIcon || 'ball',
      stars: data.visualConfig?.stars ?? 1,
      borderStyle: data.visualConfig?.borderStyle || 'ink',
      motto: (data.visualConfig?.motto || '').trim(),
    };

    const saved = await prisma.userTeam.upsert({
      where: { userId },
      update: {
        clubName: data.clubName.trim(),
        clubTag: data.clubTag.toUpperCase().trim(),
        shieldCode: data.shieldCode,
        jerseyCode: data.jerseyCode,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        accentColor: data.accentColor,
        visualConfigJson: JSON.stringify(visualConfig),
      },
      create: {
        userId,
        clubName: data.clubName.trim(),
        clubTag: data.clubTag.toUpperCase().trim(),
        shieldCode: data.shieldCode,
        jerseyCode: data.jerseyCode,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        accentColor: data.accentColor,
        visualConfigJson: JSON.stringify(visualConfig),
      },
    });

    return res.json({
      team: { ...saved, visualConfig },
    });
  } catch (err) {
    console.error('Update team error:', err);
    return res.status(500).json({ error: 'Erro ao salvar clube.' });
  }
});

router.get('/public/:username', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { username: req.params.username.toLowerCase() },
      select: {
        id: true,
        name: true,
        username: true,
        friendTag: true,
        createdAt: true,
        team: true,
        competitionScores: {
          include: { competition: true },
          orderBy: { points: 'desc' },
          take: 1,
        },
        userStickers: {
          where: { quantity: { gt: 0 } },
          include: { sticker: true },
          orderBy: { obtainedAt: 'desc' },
          take: 8,
        },
        _count: {
          select: { userStickers: true, bets: true },
        },
      },
    });

    if (!user || !user.team) {
      return res.status(404).json({ error: 'Perfil de clube não encontrado.' });
    }

    return res.json({
      profile: {
        name: user.name,
        username: user.username,
        createdAt: user.createdAt,
        team: {
          ...user.team,
          visualConfig: JSON.parse(user.team.visualConfigJson || '{}'),
        },
        topScore: user.competitionScores[0] || null,
        showcaseStickers: user.userStickers.map((u) => u.sticker),
        stats: {
          stickersCollected: user._count.userStickers,
          totalBets: user._count.bets,
        },
      },
    });
  } catch (err) {
    console.error('Public profile error:', err);
    return res.status(500).json({ error: 'Erro ao carregar perfil público.' });
  }
});

export default router;
