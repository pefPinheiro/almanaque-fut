import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Package,
  Trophy,
  PlaySquare,
  Sliders,
  ArrowLeft,
  Users,
  Coins,
  ShieldCheck,
  PlusCircle,
  Gift,
  Trash2,
  Store,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { AdminAlbunsTab } from './AdminAlbunsTab';
import { AdminPacotesTab } from './AdminPacotesTab';
import { AdminPromosTab } from './AdminPromosTab';
import { AdminJogosTab } from './AdminJogosTab';
import { AdminVideosTab } from './AdminVideosTab';
import { AdminCmsTab } from './AdminCmsTab';
import { AdminUsuariosTab } from './AdminUsuariosTab';
import { AdminCleanupTab } from './AdminCleanupTab';
import { AdminMercadoTab } from './AdminMercadoTab';

type AdminTab = 'overview' | 'albuns' | 'pacotes' | 'mercado' | 'promos' | 'jogos' | 'usuarios' | 'videos' | 'cms' | 'cleanup';

export const AdminPage: React.FC = () => {
  const { user, loading, config, notify } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dash, setDash] = useState<any>(null);
  const [bonusAmount, setBonusAmount] = useState<Record<string, number>>({});

  const loadDashboard = async () => {
    try {
      const res = await api('/api/admin/dashboard');
      setDash(res);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') loadDashboard();
  }, [user?.role]);

  if (loading) {
    return <div className="p-10 text-center font-bold">Validando permissões de Administrador...</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  const handleGiveCoins = async (uid: string, name: string) => {
    const amount = Number(bonusAmount[uid] || 250);
    try {
      await api(`/api/admin/users/${uid}/coins`, {
        method: 'POST',
        body: JSON.stringify({ amount, reason: 'Bônus especial da Administração' }),
      });
      notify(`+${amount} ${config?.currencyName || 'moedas'} enviados para ${name}!`);
      await loadDashboard();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'albuns', label: 'Estúdio de Álbuns & Figurinhas', icon: BookOpen },
    { id: 'pacotes', label: 'Pacotes & Bônus', icon: Package },
    { id: 'mercado', label: 'Mercado & Promoções', icon: Store },
    { id: 'promos', label: 'Códigos Promocionais', icon: Gift },
    { id: 'jogos', label: 'Ligas, Times & Apuração', icon: Trophy },
    { id: 'usuarios', label: 'Usuários, Acessos & Trocas', icon: Users },
    { id: 'videos', label: 'Vídeos (YouTube)', icon: PlaySquare },
    { id: 'cms', label: 'CMS & Módulos do Usuário', icon: Sliders },
    { id: 'cleanup', label: 'Limpeza / Lançamento', icon: Trash2 },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Admin Header */}
      <div className="comic-card p-5 bg-[#111315] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F9C80E] text-[#111315] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#F9C80E]">
              Área Restrita • Role: ADMIN
            </span>
            <h1 className="font-display text-3xl sm:text-4xl leading-none tracking-wide">
              PAINEL DE CONTROLE ALMANAQUE FUT
            </h1>
          </div>
        </div>

        <Link
          to="/"
          className="comic-btn px-4 py-2 rounded-xl bg-white text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar ao Portal do Jogador
        </Link>
      </div>

      {/* Admin Workspace Layout: Sidebar + Content */}
      <div className="grid lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="lg:col-span-3 min-w-0 w-full comic-card p-2.5 sm:p-3 bg-white flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1.5 lg:sticky lg:top-20">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 lg:w-full flex items-center gap-2 px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-xl text-left text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap lg:whitespace-normal ${
                  active
                    ? 'bg-[#111315] text-[#F9C80E] shadow-[3px_3px_0px_#0E7C3A]'
                    : 'text-[#111315]/80 hover:bg-[#FAF8F2]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 min-w-0 w-full">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Usuários', val: dash?.kpis?.usersCount ?? 0, bg: 'bg-[#F9C80E]', text: 'text-[#111315]' },
                  { label: 'Figurinhas', val: dash?.kpis?.stickersCount ?? 0, bg: 'bg-[#0E7C3A]', text: 'text-white' },
                  { label: 'Códigos Ativos', val: dash?.kpis?.promosCount ?? 0, bg: 'bg-[#00B4D8]', text: 'text-[#111315]' },
                  {
                    label: `${config?.currencySymbol || 'FUT'} em Circulação`,
                    val: (dash?.kpis?.totalCoinsInCirculation ?? 0).toLocaleString('pt-BR'),
                    bg: 'bg-[#111315]',
                    text: 'text-[#F9C80E]',
                  },
                ].map((k) => (
                  <div key={k.label} className={`comic-card-sm p-4 ${k.bg} ${k.text}`}>
                    <p className="text-[11px] font-extrabold uppercase opacity-80">{k.label}</p>
                    <p className="font-display text-3xl mt-1">{k.val}</p>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="grid sm:grid-cols-3 gap-3">
                <button
                  onClick={() => setActiveTab('jogos')}
                  className="comic-card-sm p-4 text-left bg-white hover:bg-[#FAF8F2] cursor-pointer"
                >
                  <Trophy className="w-6 h-6 text-[#0E7C3A] mb-2" />
                  <p className="font-display text-xl">APURAR PARTIDAS</p>
                  <p className="text-xs text-[#111315]/60">
                    {dash?.kpis?.matchesPending ?? 0} partida(s) aguardando resultado final
                  </p>
                </button>
                <button
                  onClick={() => setActiveTab('promos')}
                  className="comic-card-sm p-4 text-left bg-white hover:bg-[#FAF8F2] cursor-pointer"
                >
                  <Gift className="w-6 h-6 text-[#0077B6] mb-2" />
                  <p className="font-display text-xl">CÓDIGOS PROMOCIONAIS</p>
                  <p className="text-xs text-[#111315]/60">
                    Criar códigos com validade valendo FUT, figurinha ou pacote
                  </p>
                </button>
                <button
                  onClick={() => setActiveTab('usuarios')}
                  className="comic-card-sm p-4 text-left bg-white hover:bg-[#FAF8F2] cursor-pointer"
                >
                  <Users className="w-6 h-6 text-[#111315] mb-2" />
                  <p className="font-display text-xl">USUÁRIOS, ACESSOS & TROCAS</p>
                  <p className="text-xs text-[#111315]/60">
                    Auditoria de logins, trocas P2P, cargos e contas
                  </p>
                </button>
              </div>

              {/* Users Directory + Grant Coins */}
              <div className="comic-card overflow-hidden bg-white">
                <div className="p-4 border-b-2 border-[#111315] bg-[#FAF8F2] flex items-center justify-between">
                  <h2 className="font-display text-2xl flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#0E7C3A]" /> COMUNIDADE CADASTRADA
                  </h2>
                  <span className="text-xs font-bold text-[#111315]/60">
                    {dash?.users?.length || 0} contas
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#111315] text-[#F9C80E] text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">Jogador / Clube</th>
                        <th className="px-4 py-3 text-left">Perfil</th>
                        <th className="px-4 py-3 text-right">Saldo</th>
                        <th className="px-4 py-3 text-right">Enviar Moedas Bônus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#111315]/10">
                      {(dash?.users || []).map((u: any) => (
                        <tr key={u.id} className="hover:bg-[#FAF8F2]">
                          <td className="px-4 py-3">
                            <p className="font-bold">{u.name}</p>
                            <p className="text-xs text-[#111315]/55">
                              @{u.username} • {u.team?.clubName || 'Sem clube'}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                u.role === 'ADMIN'
                                  ? 'bg-[#111315] text-[#F9C80E]'
                                  : 'bg-[#0E7C3A]/15 text-[#0E7C3A]'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Coins className="w-3.5 h-3.5 text-[#F9C80E]" />
                              {u.coins.toLocaleString('pt-BR')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                value={bonusAmount[u.id] ?? 250}
                                onChange={(e) =>
                                  setBonusAmount((prev) => ({
                                    ...prev,
                                    [u.id]: Number(e.target.value),
                                  }))
                                }
                                className="w-20 px-2 py-1 rounded-lg border border-[#111315] text-xs font-bold text-center"
                              />
                              <button
                                onClick={() => handleGiveCoins(u.id, u.name)}
                                className="px-2.5 py-1 rounded-lg bg-[#0E7C3A] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer hover:bg-[#139A43]"
                              >
                                <PlusCircle className="w-3.5 h-3.5" /> Enviar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'albuns' && <AdminAlbunsTab />}
          {activeTab === 'pacotes' && <AdminPacotesTab />}
          {activeTab === 'mercado' && <AdminMercadoTab />}
          {activeTab === 'promos' && <AdminPromosTab />}
          {activeTab === 'jogos' && <AdminJogosTab />}
          {activeTab === 'usuarios' && <AdminUsuariosTab />}
          {activeTab === 'videos' && <AdminVideosTab />}
          {activeTab === 'cms' && <AdminCmsTab />}
          {activeTab === 'cleanup' && <AdminCleanupTab onDone={loadDashboard} />}
        </div>
      </div>
    </div>
  );
};
