import React, { useEffect, useState } from 'react';
import {
  Users,
  Activity,
  Repeat,
  Search,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Eye,
  X,
  Coins,
  Ban,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { ClubCrest } from '../../components/ClubVisuals';

type SubTab = 'usuarios' | 'acessos' | 'trocas';

const ACTION_BADGES: Record<string, { label: string; cls: string }> = {
  LOGIN: { label: 'LOGIN', cls: 'bg-[#00B4D8]/20 text-[#0077B6]' },
  REGISTER: { label: 'CADASTRO', cls: 'bg-[#0E7C3A]/15 text-[#0E7C3A]' },
  PACK_OPEN: { label: 'ABRIU PACOTE', cls: 'bg-[#F9C80E]/35 text-[#111315]' },
  MARKET_BUY: { label: 'COMPRA MERCADO', cls: 'bg-purple-100 text-purple-800' },
  TRADE_ACCEPT: { label: 'TROCA ACEITA', cls: 'bg-emerald-100 text-emerald-800' },
  PROMO_REDEEM: { label: 'CÓDIGO PROMO', cls: 'bg-amber-100 text-amber-800' },
  ADMIN_ACTION: { label: 'AÇÃO ADMIN', cls: 'bg-[#111315] text-[#F9C80E]' },
};

export const AdminUsuariosTab: React.FC = () => {
  const { user: currentAdmin, config, notify } = useApp();
  const [subTab, setSubTab] = useState<SubTab>('usuarios');

  // Users
  const [users, setUsers] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [coinDelta, setCoinDelta] = useState<Record<string, number>>({});
  const [dossier, setDossier] = useState<any>(null);
  const [resetTarget, setResetTarget] = useState<any>(null);
  const [newPassword, setNewPassword] = useState('');

  // Access Logs
  const [logs, setLogs] = useState<any[]>([]);
  const [actionFilter, setActionFilter] = useState('ALL');

  // Trades & Market Audit
  const [trades, setTrades] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);

  const loadUsers = async () => {
    const res = await api('/api/admin/users');
    setUsers(res.users || []);
  };

  const loadLogs = async (act = actionFilter) => {
    const res = await api(`/api/admin/audit/logs?action=${encodeURIComponent(act)}`);
    setLogs(res.logs || []);
  };

  const loadTradesAudit = async () => {
    const res = await api('/api/admin/audit/trades');
    setTrades(res.trades || []);
    setListings(res.listings || []);
  };

  useEffect(() => {
    loadUsers();
    loadLogs('ALL');
    loadTradesAudit();
  }, []);

  const openDossier = async (uid: string) => {
    try {
      const res = await api(`/api/admin/users/${uid}/details`);
      setDossier(res.user);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleToggleRole = async (u: any) => {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Alterar perfil de @${u.username} para ${nextRole}?`)) return;
    try {
      await api(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ role: nextRole }),
      });
      notify(`@${u.username} agora é ${nextRole}!`);
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleToggleStatus = async (u: any) => {
    const nextStatus = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    if (
      !confirm(
        nextStatus === 'SUSPENDED'
          ? `Suspender o acesso de @${u.username}?`
          : `Reativar a conta de @${u.username}?`
      )
    ) {
      return;
    }
    try {
      await api(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify(`Conta @${u.username} ${nextStatus === 'SUSPENDED' ? 'suspensa' : 'reativada'}!`, 'info');
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleAdjustCoins = async (u: any) => {
    const amount = Number(coinDelta[u.id] ?? 200);
    if (!amount) return;
    try {
      await api(`/api/admin/users/${u.id}/coins`, {
        method: 'POST',
        body: JSON.stringify({ amount, reason: 'Ajuste direto na Gestão de Usuários' }),
      });
      notify(`Saldo de @${u.username} ajustado em ${amount > 0 ? '+' : ''}${amount} ${config?.currencySymbol || 'FUT'}!`);
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      await api(`/api/admin/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      notify(`Senha de @${resetTarget.username} redefinida com sucesso!`);
      setResetTarget(null);
      setNewPassword('');
      await loadLogs();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleResetUserAlbum = async (u: any) => {
    if (
      !confirm(
        `Zerar TODAS as figurinhas e recompensas de álbuns/páginas de @${u.username}? Esta ação é irreversível.`
      )
    ) {
      return;
    }
    try {
      const res = await api<{ message: string }>(`/api/admin/users/${u.id}/reset-album`, {
        method: 'POST',
        body: JSON.stringify({ albumId: 'ALL' }),
      });
      notify(res.message || `Álbum de @${u.username} zerado!`);
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleCancelTrade = async (id: string) => {
    if (!confirm('Cancelar esta proposta de troca pendente?')) return;
    try {
      await api(`/api/admin/audit/trades/${id}/cancel`, { method: 'POST' });
      notify('Troca cancelada pela moderação.', 'info');
      await Promise.all([loadTradesAudit(), loadLogs()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleCancelListing = async (id: string) => {
    if (!confirm('Remover este anúncio do mercado e devolver o item ao vendedor?')) return;
    try {
      await api(`/api/admin/audit/listings/${id}/cancel`, { method: 'POST' });
      notify('Anúncio removido e item devolvido ao inventário do vendedor!', 'info');
      await Promise.all([loadTradesAudit(), loadLogs()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.team?.clubName || '').toLowerCase().includes(q)
    );
  });

  const currency = config?.currencySymbol || 'FUT';

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white border-2 border-[#111315]">
          {[
            { id: 'usuarios', label: `Usuários (${users.length})`, icon: Users },
            { id: 'acessos', label: `Logs de Acesso (${logs.length})`, icon: Activity },
            { id: 'trocas', label: `Trocas & Mercado (${trades.length + listings.length})`, icon: Repeat },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as SubTab)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                  subTab === t.id ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/75 hover:bg-[#FAF8F2]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            loadUsers();
            loadLogs();
            loadTradesAudit();
          }}
          className="comic-btn px-3.5 py-2 rounded-xl bg-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Atualizar Dados
        </button>
      </div>

      {/* SUB-TAB 1: GERENCIAR USUÁRIOS */}
      {subTab === 'usuarios' && (
        <div className="comic-card overflow-hidden bg-white">
          <div className="p-4 border-b-2 border-[#111315] bg-[#FAF8F2] flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#111315]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nome, @usuário, e-mail ou clube..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold"
              />
            </div>
            <div className="flex gap-1.5">
              {['ALL', 'USER', 'ADMIN'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-lg border-2 text-xs font-extrabold cursor-pointer ${
                    roleFilter === r ? 'bg-[#111315] text-[#F9C80E] border-[#111315]' : 'bg-white border-[#111315]/20'
                  }`}
                >
                  {r === 'ALL' ? 'Todos' : r}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-[#111315] text-[#F9C80E] text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Usuário & Clube</th>
                  <th className="px-3 py-3 text-center">Perfil / Status</th>
                  <th className="px-3 py-3 text-center">Acessos / Atividade</th>
                  <th className="px-3 py-3 text-right">Saldo ({currency})</th>
                  <th className="px-4 py-3 text-right">Ações Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111315]/10">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentAdmin?.id;
                  return (
                    <tr key={u.id} className={u.status === 'SUSPENDED' ? 'bg-red-50/70' : 'hover:bg-[#FAF8F2]'}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <ClubCrest team={u.team} size={34} />
                          <div className="min-w-0">
                            <p className="font-extrabold truncate">{u.name}</p>
                            <p className="text-[11px] text-[#111315]/60 truncate">
                              @{u.username} • {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              u.role === 'ADMIN' ? 'bg-[#111315] text-[#F9C80E]' : 'bg-[#0E7C3A]/15 text-[#0E7C3A]'
                            }`}
                          >
                            {u.role}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                              u.status === 'SUSPENDED' ? 'bg-red-600 text-white' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {u.status === 'SUSPENDED' ? 'SUSPENSO' : 'ATIVO'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center text-[11px]">
                        <p className="font-extrabold">{u.loginCount || 0} login(s)</p>
                        <p className="text-[#111315]/55">
                          {u.lastLoginAt
                            ? `Último: ${new Date(u.lastLoginAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
                            : 'Nunca logou'}
                        </p>
                        <p className="text-[10px] font-bold text-[#0077B6]">
                          {u._count?.userStickers || 0} figs • {u._count?.bets || 0} palpites •{' '}
                          {(u._count?.tradesSent || 0) + (u._count?.tradesReceived || 0)} trocas
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <p className="font-display text-lg tabular-nums mb-1">{u.coins.toLocaleString('pt-BR')}</p>
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            value={coinDelta[u.id] ?? 200}
                            onChange={(e) => setCoinDelta((p) => ({ ...p, [u.id]: Number(e.target.value) }))}
                            className="w-16 px-1.5 py-0.5 rounded border border-[#111315] text-[11px] font-bold text-center"
                          />
                          <button
                            onClick={() => handleAdjustCoins(u)}
                            className="px-2 py-0.5 rounded bg-[#F9C80E] border border-[#111315] text-[10px] font-extrabold cursor-pointer"
                            title="Aceita valores positivos ou negativos"
                          >
                            Aplicar
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          <button
                            onClick={() => openDossier(u.id)}
                            className="p-1.5 rounded-lg border border-[#111315]/25 bg-white hover:bg-[#00B4D8]/25 cursor-pointer"
                            title="Ver Dossiê & Histórico Completo"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setResetTarget(u)}
                            className="p-1.5 rounded-lg border border-[#111315]/25 bg-white hover:bg-[#F9C80E] cursor-pointer"
                            title="Redefinir Senha"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleResetUserAlbum(u)}
                            className="p-1.5 rounded-lg border border-amber-400 text-amber-700 bg-white hover:bg-amber-100 cursor-pointer"
                            title="Zerar Álbum do Jogador (limpar figurinhas)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          {!isSelf && (
                            <>
                              <button
                                onClick={() => handleToggleRole(u)}
                                className="p-1.5 rounded-lg border border-[#111315]/25 bg-white hover:bg-[#111315] hover:text-[#F9C80E] cursor-pointer"
                                title={u.role === 'ADMIN' ? 'Rebaixar para USER' : 'Promover para ADMIN'}
                              >
                                {u.role === 'ADMIN' ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                              </button>
                              <button
                                onClick={() => handleToggleStatus(u)}
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  u.status === 'SUSPENDED'
                                    ? 'border-[#0E7C3A] text-[#0E7C3A] bg-white'
                                    : 'border-red-300 text-red-600 bg-white hover:bg-red-50'
                                }`}
                                title={u.status === 'SUSPENDED' ? 'Reativar Conta' : 'Suspender Conta'}
                              >
                                {u.status === 'SUSPENDED' ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: LOG DE ACESSOS & ATIVIDADES */}
      {subTab === 'acessos' && (
        <div className="comic-card overflow-hidden bg-white">
          <div className="p-4 border-b-2 border-[#111315] bg-[#FAF8F2] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl">HISTÓRICO DE ACESSOS & EVENTOS</h3>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                loadLogs(e.target.value);
              }}
              className="px-3 py-1.5 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
            >
              <option value="ALL">Todas as Ações</option>
              <option value="LOGIN">Logins</option>
              <option value="REGISTER">Cadastros</option>
              <option value="PACK_OPEN">Abertura de Pacotes</option>
              <option value="MARKET_BUY">Compras no Mercado</option>
              <option value="TRADE_ACCEPT">Trocas Concluídas</option>
              <option value="PROMO_REDEEM">Códigos Promocionais</option>
              <option value="ADMIN_ACTION">Ações Administrativas</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-[#111315] text-[#F9C80E] text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Data / Hora</th>
                  <th className="px-4 py-3 text-left">Usuário</th>
                  <th className="px-4 py-3 text-center">Evento</th>
                  <th className="px-4 py-3 text-left">Detalhes</th>
                  <th className="px-4 py-3 text-right">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111315]/10">
                {logs.map((l) => {
                  const badge = ACTION_BADGES[l.action] || { label: l.action, cls: 'bg-slate-200 text-[#111315]' };
                  return (
                    <tr key={l.id} className="hover:bg-[#FAF8F2]">
                      <td className="px-4 py-2.5 text-xs font-bold whitespace-nowrap">
                        {new Date(l.createdAt).toLocaleString('pt-BR')}
                      </td>
                      <td className="px-4 py-2.5 font-extrabold">
                        @{l.user?.username}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#111315]/80">{l.details}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-[11px] text-[#111315]/60">
                        {l.ipAddress}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MONITOR DE TROCAS & MERCADO P2P */}
      {subTab === 'trocas' && (
        <div className="space-y-5">
          {/* P2P Trades Monitor */}
          <div className="comic-card overflow-hidden bg-white">
            <div className="p-4 border-b-2 border-[#111315] bg-[#FAF8F2]">
              <h3 className="font-display text-2xl">MONITOR DE TROCAS ENTRE JOGADORES ({trades.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-[#111315] text-[#F9C80E] text-[11px] uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Data</th>
                    <th className="px-4 py-3 text-left">Jogadores</th>
                    <th className="px-4 py-3 text-left">Oferecido ↔ Solicitado</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Moderação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111315]/10">
                  {trades.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FAF8F2]">
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleString('pt-BR')}
                      </td>
                      <td className="px-4 py-3 font-bold">
                        @{t.proposer?.username} → @{t.recipient?.username}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-bold text-[#0E7C3A]">
                          {t.offeredStickers.map((x: any) => `#${x.sticker?.number} ${x.sticker?.name}`).join(', ')}
                        </span>
                        {' ↔ '}
                        <span className="font-bold text-[#0077B6]">
                          {t.requestedStickers.map((x: any) => `#${x.sticker?.number} ${x.sticker?.name}`).join(', ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            t.status === 'ACCEPTED'
                              ? 'bg-[#0E7C3A] text-white'
                              : t.status === 'PENDING'
                                ? 'bg-[#F9C80E] text-[#111315]'
                                : 'bg-slate-200 text-[#111315]/70'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {t.status === 'PENDING' ? (
                          <button
                            onClick={() => handleCancelTrade(t.id)}
                            className="px-2.5 py-1 rounded-lg border border-red-400 text-red-600 text-[11px] font-extrabold hover:bg-red-50 cursor-pointer"
                          >
                            Cancelar Troca
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#111315]/40">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Marketplace Monitor */}
          <div className="comic-card overflow-hidden bg-white">
            <div className="p-4 border-b-2 border-[#111315] bg-[#FAF8F2]">
              <h3 className="font-display text-2xl">MONITOR DE ANÚNCIOS NO MERCADO ({listings.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-[#111315] text-[#F9C80E] text-[11px] uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Item</th>
                    <th className="px-4 py-3 text-left">Vendedor → Comprador</th>
                    <th className="px-4 py-3 text-right">Preço ({currency})</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Moderação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111315]/10">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-[#FAF8F2]">
                      <td className="px-4 py-2.5 font-bold">
                        {l.itemType === 'STICKER'
                          ? `Figurinha #${l.sticker?.number} ${l.sticker?.name}`
                          : `Pacote: ${l.packType?.name}`}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        @{l.seller?.username}
                        {l.buyer ? ` → @${l.buyer.username}` : ' (Em aberto)'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-extrabold">{l.price}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            l.status === 'SOLD'
                              ? 'bg-[#0E7C3A] text-white'
                              : l.status === 'ACTIVE'
                                ? 'bg-[#F9C80E] text-[#111315]'
                                : 'bg-slate-200 text-[#111315]/70'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {l.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleCancelListing(l.id)}
                            className="px-2.5 py-1 rounded-lg border border-red-400 text-red-600 text-[11px] font-extrabold hover:bg-red-50 cursor-pointer"
                          >
                            Remover & Estornar
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#111315]/40">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* User Dossier Modal */}
      {dossier && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setDossier(null)}
        >
          <div
            className="w-full max-w-3xl comic-card bg-[#FAF8F2] p-6 relative my-auto space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setDossier(null)}
              className="absolute top-4 right-4 p-2 rounded-full border-2 border-[#111315] bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4">
              <ClubCrest team={dossier.team} size={60} />
              <div>
                <h3 className="font-display text-3xl leading-none">{dossier.name}</h3>
                <p className="text-xs font-bold text-[#111315]/65">
                  @{dossier.username} • {dossier.email} • Saldo: <strong>{dossier.coins} {currency}</strong>
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white border-2 border-[#111315]/15">
                <h4 className="font-display text-lg mb-2 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#0077B6]" /> Últimos Acessos & Ações
                </h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                  {(dossier.accessLogs || []).map((lg: any) => (
                    <div key={lg.id} className="p-2 rounded bg-[#FAF8F2]">
                      <div className="flex justify-between font-extrabold">
                        <span>{lg.action}</span>
                        <span className="opacity-55">{new Date(lg.createdAt).toLocaleString('pt-BR')}</span>
                      </div>
                      <p className="text-[#111315]/75">{lg.details}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border-2 border-[#111315]/15">
                <h4 className="font-display text-lg mb-2 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-[#F9C80E]" /> Extrato de Moedas ({currency})
                </h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                  {(dossier.coinTransactions || []).map((tx: any) => (
                    <div key={tx.id} className="p-2 rounded bg-[#FAF8F2] flex items-center justify-between gap-2">
                      <span className="truncate">{tx.description}</span>
                      <span className={`font-extrabold shrink-0 ${tx.amount >= 0 ? 'text-[#0E7C3A]' : 'text-red-600'}`}>
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setResetTarget(null)}
        >
          <form
            onSubmit={handleResetPassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md comic-card bg-white p-6 space-y-4"
          >
            <h3 className="font-display text-2xl">REDEFINIR SENHA DE @{resetTarget.username}</h3>
            <input
              required
              minLength={6}
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nova senha (mínimo 6 caracteres)"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border-2 border-[#111315] text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="comic-btn px-5 py-2 rounded-xl bg-[#0E7C3A] text-white font-display text-base cursor-pointer"
              >
                SALVAR NOVA SENHA
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
