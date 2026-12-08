import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, UserCheck, ArrowRight, Coins } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC<{ initialMode?: 'login' | 'register' }> = ({
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [clubName, setClubName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { refreshMe, config, notify } = useApp();
  const navigate = useNavigate();

  const submitLogin = async (loginEmail: string, loginPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      await refreshMe();
      notify(`Bem-vindo de volta, ${data.user.name}!`);
      if (data.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer login.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await submitLogin(email, password);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const data = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, username, email, password, clubName }),
      });
      await refreshMe();
      notify(
        `Conta criada! Você ganhou ${config?.initialCoins ?? 500} ${
          config?.currencyName || 'Bolas de Ouro'
        } + 1 pacote grátis!`
      );
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Erro ao cadastrar conta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-8">
      <div className="comic-card overflow-hidden grid md:grid-cols-5 bg-white">
        {/* Visual Editorial Left Panel */}
        <div className="md:col-span-2 relative bg-[#111315] text-white p-7 flex flex-col justify-between overflow-hidden">
          <img
            src={config?.heroImageUrl || '/assets/generated/hero-banner.jpg'}
            alt="Almanaque Fut"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#111315]/85 via-[#111315]/75 to-[#0E7C3A]/90" />

          <div className="relative z-10">
            <img
              src="/assets/logo-almanaque-fut.jpg"
              alt="Logo Almanaque Fut"
              className="w-20 h-20 rounded-full border-3 border-[#F9C80E] shadow-xl mb-5 object-cover"
            />
            <span className="inline-block px-2.5 py-1 rounded-md bg-[#F9C80E] text-[#111315] font-condensed font-extrabold uppercase tracking-wider text-xs mb-3">
              Comunidade Oficial • 100% Grátis
            </span>
            <h1 className="font-display text-3xl sm:text-4xl leading-none tracking-wide mb-3">
              ENTRE EM CAMPO NO ALMANAQUE FUT
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Palpite nos jogos das ligas de forma recreativa, colecione figurinhas 3D em álbuns
              multi-página e dispute o topo dos rankings.
            </p>
          </div>

          <div className="relative z-10 mt-6 p-3.5 rounded-xl bg-black/45 border border-white/15 backdrop-blur-sm">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#F9C80E] flex items-center gap-1.5 mb-1">
              <Coins className="w-4 h-4" /> Bônus de Boas-Vindas
            </p>
            <p className="text-xs text-white/85">
              Novos inscritos começam com{' '}
              <strong>
                {config?.initialCoins ?? 500} {config?.currencyName || 'FUT'}
              </strong>{' '}
              + 1 Pacote Fechado grátis!
            </p>
          </div>
        </div>

        {/* Form Panel */}
        <div className="md:col-span-3 p-6 sm:p-8">
          <div className="flex gap-2 p-1 rounded-xl bg-[#F7F5EE] border-2 border-[#111315] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-extrabold transition cursor-pointer ${
                mode === 'login' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
              }`}
            >
              Entrar na Conta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-extrabold transition cursor-pointer ${
                mode === 'register' ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/70'
              }`}
            >
              Criar Conta Grátis
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border-2 border-red-600 text-red-700 text-sm font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                    Seu Nome
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Carlos Eduardo"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                    Usuário (@)
                  </label>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="carlos_fut10"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                {mode === 'login' ? 'E-mail ou Usuário' : 'E-mail'}
              </label>
              <input
                required
                type={mode === 'register' ? 'email' : 'text'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Senha
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                  Nome do Seu Clube (opcional)
                </label>
                <input
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Ex: Esporte Clube Canarinho"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full comic-btn py-3 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'ENTRANDO...'
                  : mode === 'login'
                    ? 'ENTRAR NO PORTAL'
                    : 'CRIAR CONTA & RESGATAR BÔNUS'}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          {/* Local Demo Quick Access Cards */}
          <div className="mt-7 pt-5 border-t-2 border-dashed border-[#111315]/20">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#111315]/55 mb-3">
              Acesso Rápido para Validação Local (1 Clique)
            </p>
            <div className="grid sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitLogin('jogador@almanaquefut.com', '123456')}
                className="comic-btn bg-[#F9C80E] text-[#111315] p-2.5 rounded-xl text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-extrabold text-xs">
                  <UserCheck className="w-4 h-4" /> Jogador (USER)
                </div>
                <p className="text-[10px] opacity-80 mt-0.5 truncate">Lucas • 850 FUT + Packs</p>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => submitLogin('admin@almanaquefut.com', 'admin123')}
                className="comic-btn bg-[#111315] text-[#F9C80E] p-2.5 rounded-xl text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-extrabold text-xs">
                  <ShieldCheck className="w-4 h-4" /> Dono do Canal (ADMIN)
                </div>
                <p className="text-[10px] text-white/75 mt-0.5 truncate">Painel Completo + CMS</p>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => submitLogin('rival@almanaquefut.com', '123456')}
                className="comic-btn bg-[#00B4D8] text-[#111315] p-2.5 rounded-xl text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-extrabold text-xs">
                  <Sparkles className="w-4 h-4" /> Rival (USER 2)
                </div>
                <p className="text-[10px] opacity-80 mt-0.5 truncate">Testar Trocas & Mercado</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
