import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Coins,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  User as UserIcon,
  Home,
  Trophy,
  BookOpen,
  ShoppingBag,
  Shirt,
  BarChart3,
  PlaySquare,
  CheckCircle2,
  AlertCircle,
  Info,
  Sparkles,
  Gift,
  KeyRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ClubCrest } from './ClubVisuals';
import { PromoRedeemModal } from './PromoRedeemModal';
import { ChangePasswordModal } from './ChangePasswordModal';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, config, logout, toasts, dismissToast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const navigate = useNavigate();

  const modules = config?.modules;

  const navItems = [
    { to: '/', label: 'Início', icon: Home, enabled: true },
    { to: '/palpites', label: 'Palpites', icon: Trophy, enabled: modules?.palpites?.enabled ?? true },
    { to: '/albuns', label: 'Álbuns', icon: BookOpen, enabled: modules?.albuns?.enabled ?? true },
    {
      to: '/mercado',
      label: 'Mercado',
      icon: ShoppingBag,
      enabled: modules?.mercado?.enabled ?? true,
      badge: (user?.unopenedPacksCount || 0) + (user?.pendingTradesCount || 0),
    },
    { to: '/meu-time', label: 'Meu Time', icon: Shirt, enabled: modules?.meuTime?.enabled ?? true },
    { to: '/rankings', label: 'Rankings', icon: BarChart3, enabled: modules?.rankings?.enabled ?? true },
    { to: '/videos', label: 'Vídeos', icon: PlaySquare, enabled: modules?.videos?.enabled ?? true },
  ].filter((item) => item.enabled);

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Graffiti Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0E7C3A] via-[#F9C80E] to-[#00B4D8]" />

      {/* Sticky Editorial Navbar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F2]/95 backdrop-blur-md border-b-2 border-[#111315]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink group">
            <img
              src="/assets/logo-almanaque-fut.jpg"
              alt="Almanaque Fut"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-[#111315] shadow-[2px_2px_0px_#111315] group-hover:scale-105 transition shrink-0"
            />
            <div className="leading-none min-w-0">
              <span className="font-display text-base sm:text-2xl tracking-wide text-[#111315] block truncate">
                {config?.siteName || 'ALMANAQUE FUT'}
              </span>
              <span className="hidden sm:block text-[10px] font-extrabold uppercase tracking-widest text-[#0E7C3A]">
                Brasileirão 2027 • HQ
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `relative px-2.5 py-2 rounded-lg text-sm font-bold flex items-center gap-1.5 transition ${
                      isActive
                        ? 'bg-[#111315] text-[#F9C80E] shadow-[2px_2px_0px_#0E7C3A]'
                        : 'text-[#111315]/80 hover:bg-[#111315]/8 hover:text-[#111315]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#F9C80E] text-[#111315] border border-[#111315] text-[10px] font-extrabold leading-tight">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls: Promo Code, Coins, Admin Button, Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {user ? (
              <>
                {/* Promo Code Button */}
                <button
                  onClick={() => setPromoOpen(true)}
                  title="Resgatar Código Promocional"
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white hover:bg-[#00B4D8]/20 border-2 border-[#111315] text-xs font-extrabold text-[#111315] transition cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5 text-[#0E7C3A]" />
                  <span className="hidden xl:inline">Código</span>
                </button>

                {/* Coin Balance Pill */}
                <Link
                  to="/mercado"
                  title={config?.currencyName || 'FUT'}
                  className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#F9C80E] border-2 border-[#111315] shadow-[2px_2px_0px_#111315] hover:-translate-y-0.5 transition shrink-0"
                >
                  <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#111315]" />
                  <span className="font-extrabold text-xs sm:text-sm text-[#111315] tabular-nums">
                    {user.coins.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-extrabold text-[#111315]/80">
                    {config?.currencySymbol || 'FUT'}
                  </span>
                </Link>

                {/* Admin Panel Button */}
                {user.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111315] text-[#F9C80E] border-2 border-[#111315] text-xs font-extrabold uppercase tracking-wider hover:bg-[#0E7C3A] hover:text-white transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin</span>
                  </Link>
                )}

                {/* Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileOpen((v) => !v)}
                    className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-white border-2 border-[#111315] hover:bg-[#F7F5EE] transition cursor-pointer"
                  >
                    <ClubCrest team={user.team} size={28} />
                    <span className="hidden md:inline text-xs font-bold max-w-[96px] truncate">
                      {user.name.split(' ')[0]}
                    </span>
                  </button>

                  {profileOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                      <div className="absolute right-0 mt-2 w-64 comic-card bg-white p-3 z-40">
                        <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#111315]/15">
                          <ClubCrest team={user.team} size={38} />
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">{user.name}</p>
                            <p className="text-xs text-[#111315]/60 truncate">
                              @{user.username} • {user.role === 'ADMIN' ? 'Administrador' : 'Jogador'}
                            </p>
                          </div>
                        </div>

                        <div className="py-2 space-y-1 text-sm">
                          <button
                            onClick={() => {
                              setProfileOpen(false);
                              setPromoOpen(true);
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F7F5EE] font-bold text-[#0E7C3A] cursor-pointer"
                          >
                            <Gift className="w-4 h-4" />
                            Resgatar Código Promocional
                          </button>
                          <Link
                            to={`/clube/${user.username}`}
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F7F5EE] font-semibold"
                          >
                            <UserIcon className="w-4 h-4 text-[#0E7C3A]" />
                            Meu Perfil Público
                          </Link>
                          <Link
                            to="/meu-time"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F7F5EE] font-semibold"
                          >
                            <Shirt className="w-4 h-4 text-[#00B4D8]" />
                            Personalizar Clube
                          </Link>
                          <button
                            onClick={() => {
                              setProfileOpen(false);
                              setChangePassOpen(true);
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F7F5EE] font-semibold cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4 text-[#111315]" />
                            Alterar Senha
                          </button>
                          {user.role === 'ADMIN' && (
                            <Link
                              to="/admin"
                              onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#111315] text-[#F9C80E] font-bold"
                            >
                              <ShieldCheck className="w-4 h-4" />
                              Painel de Controle Admin
                            </Link>
                          )}
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-red-50 text-red-600 font-semibold cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            Sair da Conta
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg text-sm font-bold text-[#111315] hover:bg-[#111315]/8 transition"
                >
                  Entrar
                </Link>
                <Link
                  to="/cadastro"
                  className="comic-btn px-3.5 py-1.5 rounded-lg bg-[#0E7C3A] text-white text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F9C80E]" />
                  Criar Conta
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border-2 border-[#111315] bg-white cursor-pointer"
              aria-label="Abrir menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t-2 border-[#111315] bg-[#FAF8F2] px-4 py-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bold text-sm ${
                      isActive ? 'bg-[#111315] text-[#F9C80E]' : 'bg-white border border-[#111315]/15'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] text-xs font-extrabold">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
            {user && (
              <div className="space-y-1.5">
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setPromoOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F9C80E] text-[#111315] border-2 border-[#111315] font-extrabold text-sm cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  Resgatar Código Promocional
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setChangePassOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white text-[#111315] border border-[#111315]/20 font-bold text-sm cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  Alterar Senha
                </button>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <Link
                    to={`/clube/${user.username}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#111315]/20 text-xs font-bold"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-[#0E7C3A]" />
                    Meu Perfil
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-bold cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sair
                  </button>
                </div>
              </div>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-bold text-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                Painel Administrativo
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t-2 border-[#111315] bg-[#111315] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo-almanaque-fut.jpg"
              alt="Almanaque Fut"
              className="w-10 h-10 rounded-full border-2 border-[#F9C80E] object-cover"
            />
            <div>
              <p className="font-display text-lg tracking-wide text-[#F9C80E]">
                {config?.siteName || 'ALMANAQUE FUT'}
              </p>
              <p className="text-xs text-white/65">
                Portal recreativo e gratuito da comunidade. Moeda virtual interna ({config?.currencyName || 'FUT'}), sem dinheiro real ou apostas comerciais.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-white/70 font-semibold">
            <Link to="/palpites" className="hover:text-[#F9C80E]">Palpites</Link>
            <Link to="/albuns" className="hover:text-[#F9C80E]">Álbuns</Link>
            <Link to="/mercado" className="hover:text-[#F9C80E]">Mercado</Link>
            <Link to="/rankings" className="hover:text-[#F9C80E]">Rankings</Link>
            <Link to="/videos" className="hover:text-[#F9C80E]">Vídeos</Link>
          </div>
        </div>
      </footer>

      {/* Promo Code Redemption Modal */}
      <PromoRedeemModal open={promoOpen} onClose={() => setPromoOpen(false)} />

      {/* Change Password Modal */}
      <ChangePasswordModal open={changePassOpen} onClose={() => setChangePassOpen(false)} />

      {/* Global Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className={`pointer-events-auto cursor-pointer flex items-start gap-2.5 p-3.5 rounded-xl border-2 border-[#111315] shadow-[3px_3px_0px_#111315] text-sm font-bold ${
              t.type === 'error'
                ? 'bg-red-600 text-white'
                : t.type === 'info'
                  ? 'bg-[#111315] text-[#F9C80E]'
                  : 'bg-[#0E7C3A] text-white'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            ) : t.type === 'info' ? (
              <Info className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#F9C80E]" />
            )}
            <span className="leading-snug">{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
