import type { Prisma } from '@prisma/client';

/**
 * Recalculates both RoundScore and CompetitionScore from settled recreational picks inside a transaction.
 */
export async function recalculateScores(
  tx: Prisma.TransactionClient,
  roundId: string,
  competitionId: string
) {
  const roundBets = await tx.bet.findMany({
    where: {
      match: { roundId },
      status: { in: ['WON', 'LOST'] },
    },
    select: {
      userId: true,
      status: true,
      coinsEarned: true,
      pointsEarned: true,
    },
  });

  const roundAgg = new Map<string, { points: number; hits: number; totalBets: number; coinsWon: number }>();
  for (const b of roundBets) {
    const cur = roundAgg.get(b.userId) ?? { points: 0, hits: 0, totalBets: 0, coinsWon: 0 };
    cur.totalBets += 1;
    if (b.status === 'WON') {
      cur.hits += 1;
      cur.points += b.pointsEarned;
      cur.coinsWon += b.coinsEarned;
    }
    roundAgg.set(b.userId, cur);
  }

  await tx.roundScore.deleteMany({ where: { roundId } });
  for (const [userId, data] of roundAgg.entries()) {
    await tx.roundScore.create({
      data: {
        userId,
        roundId,
        points: data.points,
        hits: data.hits,
        totalBets: data.totalBets,
        coinsWon: data.coinsWon,
      },
    });
  }

  const compBets = await tx.bet.findMany({
    where: {
      match: { round: { competitionId } },
      status: { in: ['WON', 'LOST'] },
    },
    select: {
      userId: true,
      status: true,
      coinsEarned: true,
      pointsEarned: true,
    },
  });

  const compAgg = new Map<string, { points: number; hits: number; totalBets: number; coinsWon: number }>();
  for (const b of compBets) {
    const cur = compAgg.get(b.userId) ?? { points: 0, hits: 0, totalBets: 0, coinsWon: 0 };
    cur.totalBets += 1;
    if (b.status === 'WON') {
      cur.hits += 1;
      cur.points += b.pointsEarned;
      cur.coinsWon += b.coinsEarned;
    }
    compAgg.set(b.userId, cur);
  }

  await tx.competitionScore.deleteMany({ where: { competitionId } });
  for (const [userId, data] of compAgg.entries()) {
    await tx.competitionScore.create({
      data: {
        userId,
        competitionId,
        points: data.points,
        hits: data.hits,
        totalBets: data.totalBets,
        coinsWon: data.coinsWon,
      },
    });
  }
}
