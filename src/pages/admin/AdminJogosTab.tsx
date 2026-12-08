import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trash2, Trophy, Flag, Shield, Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { ImageUploaderField } from '../../components/ImageUploaderField';
import type { OfficialTeam } from '../../types';

export const AdminJogosTab: React.FC = () => {
  const { config, notify } = useApp();
  const [competitions, setCompetitions] = useState<any[]>([]);
  const [teams, setTeams] = useState<OfficialTeam[]>([]);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [selectedRoundId, setSelectedRoundId] = useState('');

  // Create Competition / League
  const [compName, setCompName] = useState('');
  const [compType, setCompType] = useState<'LIGA' | 'COPA' | 'INTERNACIONAL' | 'ESPECIAL'>('LIGA');
  const [compSeason, setCompSeason] = useState('2027');
  const [compCountry, setCompCountry] = useState('Brasil');

  // Create Official Team
  const [teamName, setTeamName] = useState('');
  const [teamShort, setTeamShort] = useState('');
  const [teamCrest, setTeamCrest] = useState('');
  const [teamColor, setTeamColor] = useState('#0E7C3A');
  const [teamLeagueTag, setTeamLeagueTag] = useState('Brasileirão');

  // Create Round
  const [roundNum, setRoundNum] = useState(3);
  const [roundName, setRoundName] = useState('');

  // Create Recreational Match (NO ODDS!)
  const [homeTeam, setHomeTeam] = useState('');
  const [homeCrestUrl, setHomeCrestUrl] = useState('');
  const [homeColor, setHomeColor] = useState('#0E7C3A');
  const [awayTeam, setAwayTeam] = useState('');
  const [awayCrestUrl, setAwayCrestUrl] = useState('');
  const [awayColor, setAwayColor] = useState('#0077B6');
  const [matchDate, setMatchDate] = useState(() => {
    const d = new Date(Date.now() + 48 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [coinsReward, setCoinsReward] = useState(50);
  const [pointsReward, setPointsReward] = useState(15);

  // Settlement Drafts per Match
  const [settleState, setSettleState] = useState<
    Record<string, { result: string; homeScore: string; awayScore: string }>
  >({});

  const load = async () => {
    const [cRes, tRes] = await Promise.all([api('/api/admin/competitions'), api('/api/admin/teams')]);
    const comps = cRes.competitions || [];
    setCompetitions(comps);
    setTeams(tRes.teams || []);
    if (!selectedCompId && comps.length > 0) {
      setSelectedCompId(comps[0].id);
      const act = comps[0].rounds.find((r: any) => r.isActive) || comps[0].rounds[0];
      if (act) setSelectedRoundId(act.id);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const currentComp = competitions.find((c) => c.id === selectedCompId);
  const currentRound = currentComp?.rounds?.find((r: any) => r.id === selectedRoundId);
  const currency = config?.currencySymbol || 'FUT';

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/teams', {
        method: 'POST',
        body: JSON.stringify({
          name: teamName,
          shortName: teamShort || teamName.slice(0, 3).toUpperCase(),
          crestUrl: teamCrest,
          primaryColor: teamColor,
          leagueTag: teamLeagueTag,
        }),
      });
      setTeamName('');
      setTeamShort('');
      setTeamCrest('');
      notify('Time cadastrado no catálogo oficial!');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm('Remover este time do catálogo?')) return;
    await api(`/api/admin/teams/${id}`, { method: 'DELETE' });
    notify('Time removido do catálogo.', 'info');
    await load();
  };

  const handleCreateComp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api('/api/admin/competitions', {
        method: 'POST',
        body: JSON.stringify({
          name: compName,
          type: compType,
          season: compSeason,
          country: compCountry,
        }),
      });
      setCompName('');
      setSelectedCompId(res.competition.id);
      setSelectedRoundId('');
      notify('Competição / Liga criada! Já aparece na lista de palpites assim que tiver partidas.');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleToggleComp = async (comp: any) => {
    await api(`/api/admin/competitions/${comp.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !comp.active }),
    });
    notify(`Competição ${comp.active ? 'ocultada' : 'ativada'}!`, 'info');
    await load();
  };

  const handleCreateRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompId) return;
    try {
      const res = await api('/api/admin/rounds', {
        method: 'POST',
        body: JSON.stringify({
          competitionId: selectedCompId,
          number: Number(roundNum),
          name: roundName || `Rodada ${roundNum}`,
          isActive: true,
        }),
      });
      setRoundName('');
      setRoundNum((n) => n + 1);
      setSelectedRoundId(res.round.id);
      notify('Rodada criada e marcada como ATIVA!');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleActivateRound = async (roundId: string) => {
    await api(`/api/admin/rounds/${roundId}/activate`, { method: 'POST' });
    notify('Rodada ativa atualizada!');
    await load();
  };

  const pickCatalogTeam = (side: 'home' | 'away', teamId: string) => {
    const found = teams.find((t) => t.id === teamId);
    if (!found) return;
    if (side === 'home') {
      setHomeTeam(found.name);
      setHomeCrestUrl(found.crestUrl);
      setHomeColor(found.primaryColor);
    } else {
      setAwayTeam(found.name);
      setAwayCrestUrl(found.crestUrl);
      setAwayColor(found.primaryColor);
    }
  };

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoundId) return notify('Selecione ou crie uma rodada primeiro.', 'error');
    try {
      await api('/api/admin/matches', {
        method: 'POST',
        body: JSON.stringify({
          roundId: selectedRoundId,
          homeTeam,
          homeCrestUrl,
          homeColor,
          awayTeam,
          awayCrestUrl,
          awayColor,
          matchDate: new Date(matchDate).toISOString(),
          coinsReward: Number(coinsReward),
          pointsReward: Number(pointsReward),
        }),
      });
      setHomeTeam('');
      setHomeCrestUrl('');
      setAwayTeam('');
      setAwayCrestUrl('');
      notify('Partida adicionada à rodada!');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleSettle = async (match: any) => {
    const draft = settleState[match.id];
    if (!draft?.result) {
      notify('Escolha o resultado real (Vitória Mandante, Empate ou Vitória Visitante)!', 'error');
      return;
    }
    try {
      const res = await api(`/api/admin/matches/${match.id}/settle`, {
        method: 'POST',
        body: JSON.stringify({
          result: draft.result,
          homeScore: draft.homeScore,
          awayScore: draft.awayScore,
        }),
      });
      notify(
        `Apuração concluída (${res.homeScore}x${res.awayScore})! ${res.winnersCount} acertador(es) premiados (+${res.totalPaid} ${currency}) e Rankings recalculados!`
      );
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteMatch = async (id: string) => {
    if (!confirm('Excluir esta partida?')) return;
    await api(`/api/admin/matches/${id}`, { method: 'DELETE' });
    notify('Partida removida.', 'info');
    await load();
  };

  return (
    <div className="space-y-6">
      {/* 1. Competitions / Leagues & Official Teams Catalog */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Competitions / Leagues */}
        <div className="lg:col-span-6 comic-card p-5 bg-white space-y-4">
          <h2 className="font-display text-2xl flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#0E7C3A]" /> COMPETIÇÕES & LIGAS ({competitions.length})
          </h2>

          <div className="space-y-2">
            {competitions.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedCompId(c.id);
                  setSelectedRoundId(c.rounds?.[0]?.id || '');
                }}
                className={`p-3 rounded-xl border-2 flex items-center justify-between gap-2 cursor-pointer transition ${
                  selectedCompId === c.id
                    ? 'bg-[#111315] text-[#F9C80E] border-[#111315] shadow-[3px_3px_0px_#0E7C3A]'
                    : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-sm truncate">
                    {c.name}{' '}
                    <span className="text-[10px] opacity-75">
                      • {c.type} ({c.season})
                    </span>
                  </p>
                  <p className={`text-[11px] ${selectedCompId === c.id ? 'text-white/70' : 'text-[#111315]/55'}`}>
                    {c.rounds?.length || 0} rodada(s) • {c.country} • {c.active ? 'Visível nos Palpites' : 'Oculta'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleComp(c);
                  }}
                  className="p-1.5 rounded-lg bg-white text-[#111315] border border-[#111315]/20 cursor-pointer"
                  title={c.active ? 'Ocultar competição' : 'Ativar competição'}
                >
                  {c.active ? <Eye className="w-3.5 h-3.5 text-[#0E7C3A]" /> : <EyeOff className="w-3.5 h-3.5 text-red-500" />}
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateComp} className="space-y-2.5 pt-2 border-t border-[#111315]/10">
            <p className="text-[11px] font-extrabold uppercase text-[#111315]/60">
              Incluir Nova Competição / Liga
            </p>
            <input
              required
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="Ex: Libertadores 2027, Premier League, Champions..."
              className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={compType}
                onChange={(e) => setCompType(e.target.value as any)}
                className="px-2.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold"
              >
                <option value="LIGA">Liga</option>
                <option value="COPA">Copa</option>
                <option value="INTERNACIONAL">Internacional</option>
                <option value="ESPECIAL">Especial</option>
              </select>
              <input
                value={compCountry}
                onChange={(e) => setCompCountry(e.target.value)}
                placeholder="País/Região"
                className="px-2.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
              />
              <input
                value={compSeason}
                onChange={(e) => setCompSeason(e.target.value)}
                placeholder="Ano"
                className="px-2.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full comic-btn py-2 rounded-xl bg-[#0E7C3A] text-white font-display text-sm cursor-pointer"
            >
              + CADASTRAR COMPETIÇÃO / LIGA
            </button>
          </form>
        </div>

        {/* Official Teams Catalog */}
        <div className="lg:col-span-6 comic-card p-5 bg-white space-y-4">
          <h2 className="font-display text-2xl flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#0077B6]" /> CATÁLOGO DE TIMES ({teams.length})
          </h2>

          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
            {teams.map((t) => (
              <div
                key={t.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F2] border border-[#111315]/25 text-xs font-bold"
              >
                {t.crestUrl ? (
                  <img src={t.crestUrl} alt={t.name} className="w-4 h-4 rounded-full object-cover" />
                ) : (
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#111315]"
                    style={{ backgroundColor: t.primaryColor }}
                  />
                )}
                <span>{t.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteTeam(t.id)}
                  className="text-red-500 hover:text-red-700 ml-0.5 cursor-pointer"
                  title="Remover time"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateTeam} className="space-y-2.5 pt-2 border-t border-[#111315]/10">
            <p className="text-[11px] font-extrabold uppercase text-[#111315]/60">
              Incluir Novo Time / Seleção no Catálogo
            </p>
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Nome do Time"
                className="col-span-2 px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
              />
              <input
                value={teamShort}
                onChange={(e) => setTeamShort(e.target.value.toUpperCase().slice(0, 4))}
                placeholder="Sigla (FLA)"
                className="px-2.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold uppercase text-center"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 items-end">
              <div className="col-span-2">
                <input
                  value={teamLeagueTag}
                  onChange={(e) => setTeamLeagueTag(e.target.value)}
                  placeholder="Liga / Tag (Ex: Brasileirão, Europa)"
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
                />
              </div>
              <label className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] cursor-pointer">
                <input
                  type="color"
                  value={teamColor}
                  onChange={(e) => setTeamColor(e.target.value)}
                  className="w-6 h-6 rounded border-0 cursor-pointer"
                />
                <span className="text-[10px] font-extrabold">Cor</span>
              </label>
            </div>
            <ImageUploaderField
              label="Escudo do Time (Opcional)"
              value={teamCrest}
              onChange={setTeamCrest}
            />
            <button
              type="submit"
              className="w-full comic-btn py-2 rounded-xl bg-[#F9C80E] text-[#111315] font-display text-sm cursor-pointer"
            >
              + INCLUIR TIME NO CATÁLOGO
            </button>
          </form>
        </div>
      </div>

      {/* 2. Rounds for Selected Competition */}
      {currentComp && (
        <div className="comic-card p-5 bg-white space-y-3">
          <h2 className="font-display text-2xl flex items-center gap-2">
            <Flag className="w-5 h-5 text-[#0077B6]" /> RODADAS DE: {currentComp.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {currentComp.rounds?.map((r: any) => (
              <div
                key={r.id}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 ${
                  selectedRoundId === r.id
                    ? 'bg-[#0E7C3A] text-white border-[#111315]'
                    : 'bg-[#FAF8F2] border-[#111315]/20'
                }`}
              >
                <button onClick={() => setSelectedRoundId(r.id)} className="text-xs font-extrabold cursor-pointer">
                  {r.name}
                </button>
                {r.isActive ? (
                  <span className="px-1.5 py-0.5 rounded bg-[#F9C80E] text-[#111315] text-[9px] font-extrabold">
                    ATIVA
                  </span>
                ) : (
                  <button
                    onClick={() => handleActivateRound(r.id)}
                    className="text-[10px] underline opacity-80 hover:opacity-100 cursor-pointer ml-1"
                  >
                    Ativar
                  </button>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={handleCreateRound} className="flex flex-wrap gap-2 pt-2">
            <input
              type="number"
              min={1}
              value={roundNum}
              onChange={(e) => setRoundNum(Number(e.target.value))}
              className="w-16 px-2 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold text-center"
            />
            <input
              required
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              placeholder="Nome da Rodada / Fase (ex: Rodada 3, Quartas de Final)"
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
            />
            <button
              type="submit"
              className="comic-btn px-4 py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold cursor-pointer"
            >
              + Nova Rodada
            </button>
          </form>
        </div>
      )}

      {/* 3. Add Recreational Match (Pick from Catalog OR Type — ZERO Odds!) */}
      {currentRound && (
        <div className="comic-card p-5 bg-white">
          <h2 className="font-display text-2xl mb-3">
            INCLUIR JOGO EM: <span className="text-[#0E7C3A]">{currentRound.name}</span>
          </h2>
          <form onSubmit={handleCreateMatch} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Home Team */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-extrabold uppercase">Mandante (Catálogo ou Manual)</label>
              <select
                defaultValue=""
                onChange={(e) => pickCatalogTeam('home', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-bold"
              >
                <option value="">Escolher do catálogo...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.leagueTag})
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  required
                  value={homeTeam}
                  onChange={(e) => setHomeTeam(e.target.value)}
                  placeholder="Nome do Mandante"
                  className="flex-1 px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
                />
                <input
                  type="color"
                  value={homeColor}
                  onChange={(e) => setHomeColor(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-[#111315] cursor-pointer"
                />
              </div>
            </div>

            {/* Away Team */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-extrabold uppercase">Visitante (Catálogo ou Manual)</label>
              <select
                defaultValue=""
                onChange={(e) => pickCatalogTeam('away', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-bold"
              >
                <option value="">Escolher do catálogo...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.leagueTag})
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  required
                  value={awayTeam}
                  onChange={(e) => setAwayTeam(e.target.value)}
                  placeholder="Nome do Visitante"
                  className="flex-1 px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
                />
                <input
                  type="color"
                  value={awayColor}
                  onChange={(e) => setAwayColor(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-[#111315] cursor-pointer"
                />
              </div>
            </div>

            {/* Lock Time */}
            <div>
              <label className="block text-[10px] font-extrabold uppercase mb-1">Data/Hora de Bloqueio</label>
              <input
                required
                type="datetime-local"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold mt-7"
              />
            </div>

            {/* Fixed Recreational Rewards (NO ODDS!) */}
            <div className="grid grid-cols-2 gap-2 content-end">
              <div>
                <label className="block text-[10px] font-extrabold uppercase mb-1">Prêmio ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={coinsReward}
                  onChange={(e) => setCoinsReward(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold text-center"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold uppercase mb-1">Pontos Ranking</label>
                <input
                  type="number"
                  min={1}
                  value={pointsReward}
                  onChange={(e) => setPointsReward(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold text-center"
                />
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                className="comic-btn px-6 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-base inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#F9C80E]" /> ADICIONAR PARTIDA
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Matches List & Settlement Engine */}
      {currentRound && (
        <div className="comic-card p-5 bg-white space-y-4">
          <h2 className="font-display text-2xl">
            PARTIDAS & APURAÇÃO DE RESULTADOS ({currentRound.matches?.length || 0})
          </h2>

          <div className="space-y-3">
            {currentRound.matches?.map((m: any) => {
              const draft = settleState[m.id] || { result: '', homeScore: '', awayScore: '' };
              return (
                <div
                  key={m.id}
                  className={`p-4 rounded-xl border-2 ${
                    m.status === 'FINISHED'
                      ? 'bg-[#FAF8F2] border-[#111315]/20'
                      : 'bg-white border-[#111315] shadow-[3px_3px_0px_#111315]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#111315]/60 mb-1">
                        <span>{new Date(m.matchDate).toLocaleString('pt-BR')}</span>
                        <span>•</span>
                        <span className="text-[#0E7C3A] font-extrabold">
                          {m._count?.bets || 0} palpite(s) • Prêmio: +{m.coinsReward} {currency} / +{m.pointsReward} pts
                        </span>
                      </div>
                      <p className="font-display text-2xl">
                        {m.homeTeam}{' '}
                        {m.status === 'FINISHED' ? (
                          <span className="text-[#0E7C3A]">
                            {m.homeScore} x {m.awayScore}
                          </span>
                        ) : (
                          <span className="text-[#111315]/40">vs</span>
                        )}{' '}
                        {m.awayTeam}
                      </p>
                    </div>

                    {m.status === 'FINISHED' ? (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E7C3A]/15 text-[#0E7C3A] font-extrabold text-xs">
                        <CheckCircle2 className="w-4 h-4" />
                        Apurada:{' '}
                        {m.result === 'HOME_WIN'
                          ? `Vitória ${m.homeTeam}`
                          : m.result === 'DRAW'
                            ? 'Empate'
                            : `Vitória ${m.awayTeam}`}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          placeholder="M"
                          value={draft.homeScore}
                          onChange={(e) =>
                            setSettleState((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, homeScore: e.target.value },
                            }))
                          }
                          className="w-14 px-2 py-1.5 rounded-lg border-2 border-[#111315] text-xs font-bold text-center"
                        />
                        <span className="font-bold text-xs">x</span>
                        <input
                          type="number"
                          min={0}
                          placeholder="V"
                          value={draft.awayScore}
                          onChange={(e) =>
                            setSettleState((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, awayScore: e.target.value },
                            }))
                          }
                          className="w-14 px-2 py-1.5 rounded-lg border-2 border-[#111315] text-xs font-bold text-center"
                        />

                        <select
                          value={draft.result}
                          onChange={(e) =>
                            setSettleState((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, result: e.target.value },
                            }))
                          }
                          className="px-3 py-1.5 rounded-lg border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold"
                        >
                          <option value="">Escolher Resultado...</option>
                          <option value="HOME_WIN">Vitória {m.homeTeam}</option>
                          <option value="DRAW">Empate</option>
                          <option value="AWAY_WIN">Vitória {m.awayTeam}</option>
                        </select>

                        <button
                          onClick={() => handleSettle(m)}
                          className="comic-btn px-4 py-1.5 rounded-lg bg-[#F9C80E] text-[#111315] text-xs font-extrabold uppercase cursor-pointer"
                        >
                          Finalizar & Premiar
                        </button>

                        <button
                          onClick={() => handleDeleteMatch(m.id)}
                          className="p-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Excluir partida"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
