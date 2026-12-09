import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Medal,
  Flame,
  ExternalLink,
  Award,
  Crown,
  Sparkles,
  Lock,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ClubCrest } from '../components/ClubVisuals';

export const RankingsPage: React.FC = () => {
  const { config, user } = useApp();
  const [mode, setMode] = useState<'geral' | 'rodada' | 'trofeus'>('geral');
  const [competitions, setCompetitions] = useState<any[]>([]);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [selectedRoundId, setSelectedRoundId] = useState('');
  const [rows, setRows] = useState<any[]>([]);
  const [trophyRoom, setTrophyRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/rankings/meta')
      .then((res) => {
        const comps = res.competitions || [];
        setCompetitions(comps);
        if (comps.length > 0) {
          setSelectedCompId(comps[0].id);
          const finishedOrActive =
            comps[0].rounds.find((r: any) => r.status === 'FINISHED') || comps[0].rounds[0];
          if (finishedOrActive) setSelectedRoundId(finishedOrActive.id);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (mode === 'geral' && selectedCompId) {
      setLoading(true);
      api(`/api/rankings/competition/${selectedCompId}`)
        .then((res) => setRows(res.ranking || []))
        .finally(() => setLoading(false));
    } else if (mode === 'rodada' && selectedRoundId) {
      setLoading(true);
      api(`/api/rankings/round/${selectedRoundId}`)
        .then((res) => setRows(res.ranking || []))
        .finally(() => setLoading(false));
    } else if (mode === 'trofeus') {
      setLoading(true);
      api('/api/rankings/trophy-room')
        .then(setTrophyRoom)
        .finally(() => setLoading(false));
    }
  }, [mode, selectedCompId, selectedRoundId, user?.id]);

  const currentComp = competitions.find((c) => c.id === selectedCompId);
  const currency = config?.currencySymbol || 'FUT';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
            <Medal className="w-4 h-4" /> Classificação & Conquistas da Comunidade
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-0.5">
            {config?.modules?.rankings?.title || 'RANKINGS OFICIAIS'}
          </h1>
          <p className="text-sm text-[#111315]/70 max-w-2xl mt-1">
            {config?.modules?.rankings?.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white border-2 border-[#111315] self-start">
          <button
            onClick={() => setMode('geral')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer ${
              mode === 'geral' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
            }`}
          >
            <Trophy className="w-4 h-4" /> Ranking da Competição
          </button>
          <button
            onClick={() => setMode('rodada')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer ${
              mode === 'rodada' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
            }`}
          >
            <Flame className="w-4 h-4" /> Ranking da Rodada
          </button>
          <button
            onClick={() => setMode('trofeus')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer ${
              mode === 'trofeus' ? 'bg-[#F9C80E] text-[#111315] border border-[#111315]' : 'text-[#111315]/80 hover:bg-[#FAF8F2]'
            }`}
          >
            <Award className="w-4 h-4" /> Sala de Troféus
          </button>
        </div>
      </div>

      {/* SALA DE TROFÉUS */}
      {mode === 'trofeus' ? (
        loading || !trophyRoom ? (
          <div className="h-72 comic-card bg-white animate-pulse" />
        ) : (
          <div className="space-y-6">
            {/* Galeria de Campeões da Temporada */}
            <div className="comic-card p-6 bg-[#111315] text-white relative overflow-hidden">
              <div className="absolute inset-0 halftone-light opacity-15 pointer-events-none" />
              <div className="relative z-10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-widest text-[#F9C80E] flex items-center gap-1.5">
                      <Crown className="w-4 h-4" /> Galeria de Honra • Almanaque Fut
                    </span>
                    <h2 className="font-display text-3xl sm:text-4xl tracking-wide mt-0.5">
                      SALA DE TROFÉUS OFICIAL
                    </h2>
                  </div>
                </div>

                {/* Top 3 Podium Trophies */}
                <div className="grid sm:grid-cols-3 gap-4">
                  {trophyRoom.topCompScores?.slice(0, 3).map((entry: any, idx: number) => {
                    const trophyMeta =
                      idx === 0
                        ? { title: 'Troféu Ouro — Líder Geral', color: '#F9C80E', bg: 'from-[#F9C80E]/25 to-[#111315]' }
                        : idx === 1
                          ? { title: 'Troféu Prata — Vice-Líder', color: '#E2E8F0', bg: 'from-slate-400/20 to-[#111315]' }
                          : { title: 'Troféu Bronze — 3º Lugar', color: '#F59E0B', bg: 'from-amber-700/25 to-[#111315]' };

                    return (
                      <Link
                        key={entry.id}
                        to={`/clube/${entry.user.username}`}
                        className={`p-5 rounded-2xl border-2 border-white/20 bg-gradient-to-b ${trophyMeta.bg} hover:border-[#F9C80E] transition text-center space-y-2.5`}
                      >
                        <Trophy className="w-11 h-11 mx-auto" style={{ color: trophyMeta.color }} />
                        <p className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: trophyMeta.color }}>
                          {trophyMeta.title}
                        </p>
                        <div className="flex justify-center">
                          <ClubCrest team={entry.user.team} size={58} />
                        </div>
                        <h3 className="font-display text-2xl truncate">
                          {entry.user.team?.clubName || entry.user.name}
                        </h3>
                        <p className="text-xs text-white/70">
                          @{entry.user.username} • {entry.points} pts ({entry.hits} acertos)
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Personal Achievements (Minhas Conquistas) */}
            {user && trophyRoom.userTrophies?.length > 0 && (
              <div className="comic-card p-5 sm:p-6 bg-white space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
                      Estante Pessoal de @{user.username}
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl">
                      MINHAS CONQUISTAS (
                      {trophyRoom.userTrophies.filter((t: any) => t.unlocked).length}/
                      {trophyRoom.userTrophies.length})
                    </h3>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {trophyRoom.userTrophies.map((tr: any) => {
                    const tierColor =
                      tr.tier === 'LEGEND'
                        ? 'bg-[#7B2CBF] text-[#F9C80E]'
                        : tr.tier === 'GOLD'
                          ? 'bg-[#F9C80E] text-[#111315]'
                          : tr.tier === 'SILVER'
                            ? 'bg-slate-200 text-[#111315]'
                            : 'bg-amber-600 text-white';
                    const pct = tr.target > 0 ? Math.min(100, Math.round(((tr.progress || 0) / tr.target) * 100)) : 0;

                    return (
                      <div
                        key={tr.id}
                        className={`p-4 rounded-xl border-2 transition flex flex-col justify-between ${
                          tr.unlocked
                            ? 'border-[#111315] bg-[#FAF8F2] shadow-[3px_3px_0px_#0E7C3A]'
                            : 'border-dashed border-[#111315]/25 bg-slate-50 opacity-75'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span
                              className={`w-10 h-10 ${tr.kind === 'MEDAL' ? 'rounded-full' : 'rounded-xl'} border-2 border-[#111315] flex items-center justify-center shrink-0 ${
                                tr.unlocked ? tierColor : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {tr.unlocked ? (
                                tr.kind === 'MEDAL' ? <Medal className="w-5 h-5" /> : <Trophy className="w-5 h-5" />
                              ) : (
                                <Lock className="w-4 h-4" />
                              )}
                            </span>
                            <div className="flex items-center gap-1 flex-wrap justify-end">
                              {tr.category && (
                                <span className="px-2 py-0.5 rounded-full bg-[#111315]/10 text-[#111315] text-[9px] font-extrabold uppercase">
                                  {tr.category}
                                </span>
                              )}
                              {tr.unlocked ? (
                                <span className="px-2 py-0.5 rounded-full bg-[#0E7C3A] text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Conquistado
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                                  {tr.kind === 'MEDAL' ? 'Medalha' : 'Troféu'}
                                </span>
                              )}
                            </div>
                          </div>
                          <h4 className="font-display text-xl leading-tight">{tr.title}</h4>
                          <p className="text-xs text-[#111315]/70 mt-1">{tr.description}</p>
                        </div>

                        {typeof tr.target === 'number' && (
                          <div className="mt-3 pt-2 border-t border-[#111315]/10">
                            <div className="flex justify-between text-[10px] font-extrabold text-[#111315]/65 mb-1">
                              <span>Progresso</span>
                              <span>
                                {Math.min(tr.progress || 0, tr.target)}/{tr.target}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#111315]/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  tr.unlocked ? 'bg-[#0E7C3A]' : 'bg-[#F9C80E]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Round Kings & Legendary Collectors */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Reis das Rodadas */}
              <div className="comic-card p-5 bg-white space-y-3">
                <h3 className="font-display text-2xl flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#F9C80E]" /> REIS DAS RODADAS
                </h3>
                {trophyRoom.roundChampions?.length === 0 ? (
                  <p className="text-xs text-[#111315]/55">Nenhuma rodada finalizada ainda.</p>
                ) : (
                  <div className="space-y-2.5">
                    {trophyRoom.roundChampions.map((rc: any) => (
                      <Link
                        key={rc.roundId}
                        to={`/clube/${rc.winner.user.username}`}
                        className="p-3 rounded-xl border-2 border-[#111315]/15 bg-[#FAF8F2] hover:border-[#111315] flex items-center justify-between gap-3 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ClubCrest team={rc.winner.user.team} size={38} />
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase text-[#0E7C3A]">
                              {rc.competitionName} • {rc.roundName}
                            </p>
                            <p className="font-extrabold text-sm truncate">
                              {rc.winner.user.team?.clubName || rc.winner.user.name}
                            </p>
                          </div>
                        </div>
                        <span className="font-display text-xl text-[#0E7C3A] shrink-0">
                          {rc.winner.points} pts
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Colecionadores Lendários & Álbuns Fechados */}
              <div className="comic-card p-5 bg-white space-y-3">
                <h3 className="font-display text-2xl flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#7B2CBF]" /> HALL DOS COLECIONADORES
                </h3>
                {trophyRoom.albumChampions?.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {trophyRoom.albumChampions.map((ac: any) => (
                      <div
                        key={ac.id}
                        className="p-2.5 rounded-xl bg-[#F9C80E]/20 border border-[#111315] flex items-center justify-between text-xs"
                      >
                        <span className="font-extrabold flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#0E7C3A]" />
                          {ac.user.team?.clubName || ac.user.name} completou 100% de {ac.album.name}
                        </span>
                        <span className="font-extrabold text-[#0E7C3A]">+{ac.rewardCoins} {currency}</span>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-[11px] font-extrabold uppercase text-[#111315]/55">
                  Guardiões de Cartas Lendárias
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {(trophyRoom.legendaryHolders || []).map((lh: any) => (
                    <Link
                      key={lh.id}
                      to={`/clube/${lh.user.username}`}
                      className="p-2.5 rounded-xl border border-[#111315]/20 bg-[#FAF8F2] hover:border-[#111315] flex items-center gap-2.5"
                    >
                      <img
                        src={lh.sticker.imageUrl}
                        alt={lh.sticker.name}
                        className="w-9 h-12 rounded object-cover border border-[#F9C80E] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-extrabold text-xs truncate">{lh.sticker.name}</p>
                        <p className="text-[10px] text-[#111315]/60 truncate">
                          @{lh.user.username} • {lh.user.team?.clubName}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <select
              value={selectedCompId}
              onChange={(e) => {
                const cid = e.target.value;
                setSelectedCompId(cid);
                const found = competitions.find((c) => c.id === cid);
                if (found?.rounds?.[0]) setSelectedRoundId(found.rounds[0].id);
              }}
              className="px-4 py-2.5 rounded-xl border-2 border-[#111315] bg-white font-bold text-sm"
            >
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.season})
                </option>
              ))}
            </select>

            {mode === 'rodada' && currentComp?.rounds && (
              <select
                value={selectedRoundId}
                onChange={(e) => setSelectedRoundId(e.target.value)}
                className="px-4 py-2.5 rounded-xl border-2 border-[#111315] bg-[#F9C80E] text-[#111315] font-extrabold text-sm"
              >
                {currentComp.rounds.map((r: any) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.status === 'FINISHED' ? 'Encerrada' : r.isActive ? 'Ativa' : 'Futura'})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Top 3 Podium */}
          {!loading && rows.length >= 3 && (
            <div className="grid sm:grid-cols-3 gap-4 items-end">
              {[rows[1], rows[0], rows[2]].map((r, visualIdx) => {
                const isFirst = r.position === 1;
                return (
                  <Link
                    key={r.id}
                    to={`/clube/${r.user.username}`}
                    className={`comic-card p-5 text-center transition hover:-translate-y-1 ${
                      isFirst
                        ? 'bg-gradient-to-b from-[#FFF8D6] to-white sm:order-2 ring-2 ring-[#F9C80E]'
                        : visualIdx === 0
                          ? 'bg-white sm:order-1'
                          : 'bg-white sm:order-3'
                    }`}
                  >
                    <span
                      className={`inline-block px-3 py-1 rounded-full border-2 border-[#111315] font-display text-sm mb-3 ${
                        r.position === 1
                          ? 'bg-[#F9C80E] text-[#111315]'
                          : r.position === 2
                            ? 'bg-slate-200 text-[#111315]'
                            : 'bg-amber-600 text-white'
                      }`}
                    >
                      {r.position}º LUGAR
                    </span>
                    <div className="flex justify-center mb-2">
                      <ClubCrest team={r.user.team} size={isFirst ? 72 : 56} />
                    </div>
                    <h3 className="font-display text-2xl truncate">
                      {r.user.team?.clubName || r.user.name}
                    </h3>
                    <p className="text-xs font-bold text-[#111315]/55">@{r.user.username}</p>
                    <div className="mt-3 pt-3 border-t border-[#111315]/10 flex items-center justify-center gap-4">
                      <div>
                        <p className="font-display text-2xl text-[#0E7C3A]">{r.points}</p>
                        <p className="text-[10px] font-extrabold uppercase text-[#111315]/50">Pontos</p>
                      </div>
                      <div>
                        <p className="font-display text-2xl">{r.hits}</p>
                        <p className="text-[10px] font-extrabold uppercase text-[#111315]/50">Acertos</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Full Leaderboard Table */}
          <div className="comic-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#111315] text-[#F9C80E] text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5 text-center w-16">#</th>
                    <th className="px-4 py-3.5 text-left">Clube & Jogador</th>
                    <th className="px-4 py-3.5 text-center">Acertos</th>
                    <th className="px-4 py-3.5 text-center">Aproveit.</th>
                    <th className="px-4 py-3.5 text-right">{currency} Ganhos</th>
                    <th className="px-4 py-3.5 text-right">Pontuação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111315]/10 bg-white">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#111315]/55">
                        Carregando classificação...
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#111315]/55">
                        Nenhum resultado apurado ainda para esta seleção.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => {
                      const isMe = user?.id === r.user.id;
                      const pct = r.totalBets > 0 ? Math.round((r.hits / r.totalBets) * 100) : 0;
                      return (
                        <tr
                          key={r.id}
                          className={`${isMe ? 'bg-[#F9C80E]/20' : 'hover:bg-[#FAF8F2]'} transition`}
                        >
                          <td className="px-4 py-3 text-center font-display text-xl">{r.position}º</td>
                          <td className="px-4 py-3">
                            <Link to={`/clube/${r.user.username}`} className="flex items-center gap-3 group">
                              <ClubCrest team={r.user.team} size={38} />
                              <div>
                                <p className="font-extrabold text-sm flex items-center gap-1.5 group-hover:text-[#0E7C3A]">
                                  {r.user.team?.clubName || r.user.name}
                                  {isMe && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#0E7C3A] text-white text-[9px] font-extrabold uppercase">
                                      VOCÊ
                                    </span>
                                  )}
                                  <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-60 transition" />
                                </p>
                                <p className="text-xs text-[#111315]/55">
                                  {r.user.name} (@{r.user.username})
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-center font-bold tabular-nums">
                            {r.hits} / {r.totalBets}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-[#FAF8F2] border border-[#111315]/20 text-xs font-extrabold">
                              {pct}%
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-[#111315]/80">
                            +{r.coinsWon.toLocaleString('pt-BR')} {currency}
                          </td>
                          <td className="px-4 py-3 text-right font-display text-2xl text-[#0E7C3A] tabular-nums">
                            {r.points} pts
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
