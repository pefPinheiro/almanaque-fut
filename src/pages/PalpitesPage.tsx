import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Lock,
  Clock,
  CheckCircle2,
  XCircle,
  Coins,
  History,
  Flame,
  Check,
  Award,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

type Pick = 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';

export const PalpitesPage: React.FC = () => {
  const { user, config, notify } = useApp();
  const [competitions, setCompetitions] = useState<any[]>([]);
  const [selectedCompId, setSelectedCompId] = useState<string>('');
  const [selectedRoundId, setSelectedRoundId] = useState<string>('');
  const [history, setHistory] = useState<any[]>([]);
  const [tab, setTab] = useState<'rodada' | 'historico'>('rodada');
  const [loading, setLoading] = useState(true);
  const [savingMatchId, setSavingMatchId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [roundsRes, histRes] = await Promise.all([
        api('/api/bets/rounds'),
        api('/api/bets/history'),
      ]);
      const comps = roundsRes.competitions || [];
      setCompetitions(comps);
      setHistory(histRes.bets || []);

      if (!selectedCompId && comps.length > 0) {
        const firstComp = comps[0];
        setSelectedCompId(firstComp.id);
        const active = firstComp.rounds.find((r: any) => r.isActive) || firstComp.rounds[0];
        if (active) setSelectedRoundId(active.id);
      }
    } catch (err: any) {
      notify(err.message || 'Erro ao carregar palpites.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadData();
    else setLoading(false);
  }, [user?.id]);

  const currentComp = useMemo(
    () => competitions.find((c) => c.id === selectedCompId) || competitions[0],
    [competitions, selectedCompId]
  );

  const currentRound = useMemo(() => {
    if (!currentComp?.rounds) return null;
    return (
      currentComp.rounds.find((r: any) => r.id === selectedRoundId) ||
      currentComp.rounds.find((r: any) => r.isActive) ||
      currentComp.rounds[0]
    );
  }, [currentComp, selectedRoundId]);

  const handleSelectComp = (comp: any) => {
    setSelectedCompId(comp.id);
    const active = comp.rounds.find((r: any) => r.isActive) || comp.rounds[0];
    setSelectedRoundId(active?.id || '');
  };

  // Instant 1-click recreational pick (no odds, no stake!)
  const handlePick = async (match: any, prediction: Pick) => {
    if (match.isLocked) return;
    setSavingMatchId(match.id);
    try {
      await api('/api/bets', {
        method: 'POST',
        body: JSON.stringify({ matchId: match.id, prediction }),
      });
      const label =
        prediction === 'HOME_WIN'
          ? `Vitória ${match.homeTeam}`
          : prediction === 'DRAW'
            ? 'Empate'
            : `Vitória ${match.awayTeam}`;
      notify(`Palpite salvo: ${label}!`);
      await loadData();
    } catch (err: any) {
      notify(err.message || 'Erro ao salvar palpite.', 'error');
    } finally {
      setSavingMatchId(null);
    }
  };

  if (!user) {
    return (
      <div className="comic-card p-10 text-center max-w-lg mx-auto">
        <Trophy className="w-12 h-12 mx-auto text-[#0E7C3A] mb-3" />
        <h2 className="font-display text-3xl mb-2">FAÇA LOGIN PARA PALPITAR</h2>
        <p className="text-sm text-[#111315]/70 mb-6">
          Escolha o vencedor ou empate de forma 100% recreativa e gratuita, ganhe {config?.currencySymbol || 'FUT'} e suba nos rankings!
        </p>
        <Link
          to="/login"
          className="comic-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0E7C3A] text-white font-display text-lg"
        >
          Entrar ou Criar Conta
        </Link>
      </div>
    );
  }

  const currency = config?.currencySymbol || 'FUT';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
            <Flame className="w-4 h-4" /> Palpites 100% Recreativos & Gratuitos
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-0.5">
            {config?.modules?.palpites?.title || 'PALPITES DA RODADA'}
          </h1>
          <p className="text-sm text-[#111315]/70 max-w-2xl mt-1">
            {config?.modules?.palpites?.subtitle}
          </p>
        </div>

        <div className="flex gap-2 p-1 rounded-xl bg-white border-2 border-[#111315] self-start">
          <button
            onClick={() => setTab('rodada')}
            className={`px-4 py-2 rounded-lg text-sm font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
              tab === 'rodada' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
            }`}
          >
            <Trophy className="w-4 h-4" /> Jogos & Ligas
          </button>
          <button
            onClick={() => setTab('historico')}
            className={`px-4 py-2 rounded-lg text-sm font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
              tab === 'historico' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
            }`}
          >
            <History className="w-4 h-4" /> Meus Palpites ({history.length})
          </button>
        </div>
      </div>

      {tab === 'rodada' ? (
        <>
          {/* Competition / League Selector */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {competitions.map((comp) => {
                const isSelected = currentComp?.id === comp.id;
                return (
                  <button
                    key={comp.id}
                    onClick={() => handleSelectComp(comp)}
                    className={`px-4 py-2.5 rounded-xl border-2 border-[#111315] text-sm font-extrabold transition cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#111315] text-[#F9C80E] shadow-[3px_3px_0px_#0E7C3A]'
                        : 'bg-white text-[#111315] hover:bg-[#FAF8F2]'
                    }`}
                  >
                    <Award className="w-4 h-4" />
                    <span>{comp.name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                        isSelected ? 'bg-[#F9C80E] text-[#111315]' : 'bg-[#111315]/10 text-[#111315]/70'
                      }`}
                    >
                      {comp.type}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Rounds within Selected League */}
            {currentComp?.rounds?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {currentComp.rounds.map((r: any) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRoundId(r.id)}
                    className={`px-3.5 py-1.5 rounded-lg border-2 border-[#111315] text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                      currentRound?.id === r.id
                        ? 'bg-[#0E7C3A] text-white shadow-[2px_2px_0px_#111315]'
                        : 'bg-[#FAF8F2] text-[#111315] hover:bg-white'
                    }`}
                  >
                    <span>{r.name}</span>
                    {r.isActive && (
                      <span className="px-1.5 py-0.5 rounded bg-[#F9C80E] text-[#111315] text-[9px] font-extrabold uppercase">
                        Ativa
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-52 rounded-2xl bg-white animate-pulse border-2 border-[#111315]/10" />
              ))}
            </div>
          ) : currentRound?.matches?.length ? (
            <div className="grid md:grid-cols-2 gap-5">
              {currentRound.matches.map((match: any) => {
                const isLocked = match.isLocked;
                const existing = match.userBet;
                const selectedPick: Pick | null = existing?.prediction || null;
                const isSaving = savingMatchId === match.id;

                return (
                  <div
                    key={match.id}
                    className={`comic-card p-5 flex flex-col justify-between ${
                      isLocked ? 'bg-[#F4F2EA]' : 'bg-white'
                    }`}
                  >
                    {/* Top meta */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-4">
                        <span className="flex items-center gap-1.5 text-[#111315]/65">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(match.matchDate).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>

                        {match.status === 'FINISHED' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#111315] text-[#F9C80E] text-[11px] font-extrabold">
                            FINAL: {match.homeScore} x {match.awayScore}
                          </span>
                        ) : isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-300 text-[11px] font-extrabold">
                            <Lock className="w-3 h-3" /> Palpites Encerrados
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0E7C3A]/15 text-[#0E7C3A] text-[11px] font-extrabold">
                            <Coins className="w-3.5 h-3.5" /> Acerto: +{match.coinsReward} {currency} • +{match.pointsReward} pts
                          </span>
                        )}
                      </div>

                      {/* Teams Matchup */}
                      <div className="grid grid-cols-7 items-center gap-2 mb-5">
                        <div className="col-span-3 flex flex-col items-center text-center">
                          {match.homeCrestUrl ? (
                            <img
                              src={match.homeCrestUrl}
                              alt={match.homeTeam}
                              className="w-12 h-12 rounded-full object-cover border-2 border-[#111315] mb-1.5 bg-white"
                            />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-full border-2 border-[#111315] shadow-[2px_2px_0px_#111315] text-white font-display text-lg flex items-center justify-center mb-1.5"
                              style={{ backgroundColor: match.homeColor }}
                            >
                              {match.homeTeam.slice(0, 3).toUpperCase()}
                            </div>
                          )}
                          <p className="font-extrabold text-sm leading-tight">{match.homeTeam}</p>
                          <span className="text-[10px] font-bold text-[#111315]/50 uppercase">Mandante</span>
                        </div>

                        <div className="col-span-1 text-center">
                          {match.status === 'FINISHED' ? (
                            <span className="font-display text-2xl">
                              {match.homeScore}-{match.awayScore}
                            </span>
                          ) : (
                            <span className="font-display text-xl text-[#111315]/35">VS</span>
                          )}
                        </div>

                        <div className="col-span-3 flex flex-col items-center text-center">
                          {match.awayCrestUrl ? (
                            <img
                              src={match.awayCrestUrl}
                              alt={match.awayTeam}
                              className="w-12 h-12 rounded-full object-cover border-2 border-[#111315] mb-1.5 bg-white"
                            />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-full border-2 border-[#111315] shadow-[2px_2px_0px_#111315] text-white font-display text-lg flex items-center justify-center mb-1.5"
                              style={{ backgroundColor: match.awayColor }}
                            >
                              {match.awayTeam.slice(0, 3).toUpperCase()}
                            </div>
                          )}
                          <p className="font-extrabold text-sm leading-tight">{match.awayTeam}</p>
                          <span className="text-[10px] font-bold text-[#111315]/50 uppercase">Visitante</span>
                        </div>
                      </div>

                      {/* 3 Simple, Clean Recreational Pick Buttons (ZERO ODDS!) */}
                      <div className="grid grid-cols-3 gap-2.5">
                        {(
                          [
                            { key: 'HOME_WIN', top: 'VITÓRIA', name: match.homeTeam.split(' ')[0] },
                            { key: 'DRAW', top: 'EMPATE', name: 'Igualdade' },
                            { key: 'AWAY_WIN', top: 'VITÓRIA', name: match.awayTeam.split(' ')[0] },
                          ] as const
                        ).map((opt) => {
                          const isSelected = selectedPick === opt.key;
                          const isWinner = match.status === 'FINISHED' && match.result === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={isLocked || isSaving}
                              onClick={() => handlePick(match, opt.key)}
                              className={`relative p-3 rounded-xl border-2 text-center transition ${
                                isSelected
                                  ? 'bg-[#0E7C3A] text-white border-[#111315] shadow-[3px_3px_0px_#111315]'
                                  : isWinner
                                    ? 'bg-[#F9C80E]/30 border-[#111315] text-[#111315]'
                                    : 'bg-[#FAF8F2] border-[#111315]/25 hover:border-[#111315] hover:bg-white'
                              } ${isLocked ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              {isSelected && (
                                <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#F9C80E] border-2 border-[#111315] text-[#111315] flex items-center justify-center">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                              )}
                              <p
                                className={`text-[10px] font-extrabold uppercase tracking-wider ${
                                  isSelected ? 'text-[#F9C80E]' : 'text-[#111315]/55'
                                }`}
                              >
                                {opt.top}
                              </p>
                              <p className="font-display text-base sm:text-lg truncate mt-0.5 leading-tight">
                                {opt.name}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer Status */}
                    <div className="mt-4 pt-3 border-t border-[#111315]/10 flex items-center justify-between text-xs font-bold">
                      {existing ? (
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="truncate">
                            Seu palpite:{' '}
                            <strong className="text-[#0E7C3A]">
                              {existing.prediction === 'HOME_WIN'
                                ? `Vitória ${match.homeTeam}`
                                : existing.prediction === 'DRAW'
                                  ? 'Empate'
                                  : `Vitória ${match.awayTeam}`}
                            </strong>
                          </span>
                          {existing.status === 'WON' ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#0E7C3A] text-white font-extrabold flex items-center gap-1 shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" /> +{existing.coinsEarned} {currency}
                            </span>
                          ) : existing.status === 'LOST' ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold flex items-center gap-1 shrink-0">
                              <XCircle className="w-3.5 h-3.5" /> Não foi dessa vez
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] font-extrabold shrink-0">
                              {isLocked ? 'Aguardando Apuração' : 'Confirmado'}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#111315]/55">
                          {isLocked
                            ? 'Prazo encerrado — sem palpite nesta partida.'
                            : 'Toque em um dos 3 botões acima para registrar seu palpite grátis.'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="comic-card p-8 text-center text-sm text-[#111315]/60">
              Nenhuma partida cadastrada nesta rodada ainda.
            </div>
          )}
        </>
      ) : (
        /* Recreational Pick History Table */
        <div className="comic-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b-2 border-[#111315] bg-[#FAF8F2] flex items-center justify-between">
            <h2 className="font-display text-2xl">HISTÓRICO DE PALPITES</h2>
            <span className="text-xs font-bold text-[#111315]/60">Recompensas em {currency}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#111315] text-[#F9C80E] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Competição / Jogo</th>
                  <th className="px-4 py-3 text-left">Seu Palpite</th>
                  <th className="px-4 py-3 text-right">Recompensa</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111315]/10">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[#111315]/55">
                      Você ainda não registrou nenhum palpite.
                    </td>
                  </tr>
                ) : (
                  history.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAF8F2]">
                      <td className="px-4 py-3">
                        <p className="font-bold">
                          {b.match.homeTeam} x {b.match.awayTeam}
                        </p>
                        <p className="text-xs text-[#111315]/55">
                          {b.match.round.competition.name} • {b.match.round.name}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {b.prediction === 'HOME_WIN'
                          ? `Vitória ${b.match.homeTeam}`
                          : b.prediction === 'DRAW'
                            ? 'Empate'
                            : `Vitória ${b.match.awayTeam}`}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#0E7C3A]">
                        {b.status === 'WON'
                          ? `+${b.coinsEarned} ${currency} (+${b.pointsEarned} pts)`
                          : b.status === 'PENDING'
                            ? `Vale +${b.match.coinsReward} ${currency}`
                            : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-extrabold ${
                            b.status === 'WON'
                              ? 'bg-[#0E7C3A] text-white'
                              : b.status === 'LOST'
                                ? 'bg-red-600 text-white'
                                : 'bg-[#F9C80E] text-[#111315]'
                          }`}
                        >
                          {b.status === 'WON'
                            ? 'ACERTOU'
                            : b.status === 'LOST'
                              ? 'ERROU'
                              : 'PENDENTE'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
