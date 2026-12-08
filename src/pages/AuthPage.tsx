import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Coins, MailCheck, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC<{ initialMode?: 'login' | 'register' }> = ({
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [clubName, setClubName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState('');

  const { refreshMe, config, notify } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Detect Supabase email confirmation or password recovery redirect (#access_token=...&type=...)
  useEffect(() => {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(location.search);
    const accessToken = hashParams.get('access_token');
    const linkType = hashParams.get('type');
    const confirmedFlag = searchParams.get('email_confirmed');
    const resetFlag = searchParams.get('reset_password');

    if (accessToken && (linkType === 'recovery' || resetFlag === '1')) {
      setRecoveryToken(accessToken);
      setMode('reset');
      setInfoMessage('Link validado! Digite e confirme sua nova senha abaixo.');
      window.history.replaceState({}, '', '/login');
    } else if (accessToken) {
      api<{ email?: string; message?: string }>('/api/auth/confirm-token', {
        method: 'POST',
        body: JSON.stringify({ accessToken }),
      })
        .then((res) => {
          setMode('login');
          setPendingConfirmationEmail('');
          if (res.email) setEmail(res.email);
          setInfoMessage(res.message || 'E-mail confirmado com sucesso! Agora você já pode entrar.');
          window.history.replaceState({}, '', '/login');
        })
        .catch(() => {
          setInfoMessage('Link processado! Faça login com seu e-mail e senha.');
        });
    } else if (confirmedFlag === '1') {
      setMode('login');
      setInfoMessage('E-mail confirmado! Faça login com seu e-mail e senha.');
    }
  }, [location.hash, location.search]);

  const handleResendConfirmation = async () => {
    const targetEmail = (pendingConfirmationEmail || email).trim();
    if (!targetEmail) return;
    setResending(true);
    setError('');
    try {
      const res = await api<{ message: string; alreadyVerified?: boolean }>(
        '/api/auth/resend-confirmation',
        {
          method: 'POST',
          body: JSON.stringify({ email: targetEmail }),
        }
      );
      setInfoMessage(res.message);
      if (res.alreadyVerified) setPendingConfirmationEmail('');
      notify(res.message);
    } catch (err: any) {
      setError(err.message || 'Não foi possível reenviar o e-mail.');
    } finally {
      setResending(false);
    }
  };

  const submitLogin = async (loginEmail: string, loginPassword: string) => {
    setError('');
    setInfoMessage('');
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
      const msg = err.message || 'Erro ao fazer login.';
      setError(msg);
      if (msg.toLowerCase().includes('confirme seu e-mail')) {
        setPendingConfirmationEmail(loginEmail.trim());
      }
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

    if (mode === 'forgot') {
      setError('');
      setInfoMessage('');
      setSubmitting(true);
      try {
        const res = await api<{ message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfoMessage(res.message);
        notify('Solicitação de recuperação enviada!');
      } catch (err: any) {
        setError(err.message || 'Erro ao solicitar recuperação.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'reset') {
      setError('');
      setInfoMessage('');
      if (password.length < 6) {
        setError('A nova senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas informadas não coincidem.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await api<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            accessToken: recoveryToken,
            newPassword: password,
            confirmNewPassword: confirmPassword,
          }),
        });
        setInfoMessage(res.message || 'Senha redefinida com sucesso!');
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        notify('Senha redefinida! Já pode fazer login.');
      } catch (err: any) {
        setError(err.message || 'Erro ao redefinir senha.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setError('');
    setInfoMessage('');

    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError('Os e-mails informados não coincidem. Verifique e tente novamente.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas informadas não coincidem. Digite novamente.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api<{
        requiresEmailConfirmation?: boolean;
        email?: string;
        message?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          username,
          email,
          confirmEmail,
          password,
          confirmPassword,
          clubName: clubName || undefined,
        }),
      });

      if (data.requiresEmailConfirmation) {
        const createdEmail = data.email || email.trim();
        setPendingConfirmationEmail(createdEmail);
        setInfoMessage(
          data.message ||
            'Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme antes de entrar.'
        );
        setMode('login');
        setEmail(createdEmail);
        setPassword('');
        setConfirmEmail('');
        setConfirmPassword('');
        notify('Cadastro realizado! Verifique seu e-mail para confirmar a conta.');
      }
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

          {infoMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#0E7C3A]/10 border-2 border-[#0E7C3A] text-[#0E7C3A] text-sm font-bold space-y-2">
              <div className="flex items-start gap-2">
                <MailCheck className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
              {pendingConfirmationEmail && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendConfirmation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E7C3A] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Reenviando...' : 'Reenviar e-mail de confirmação'}
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border-2 border-red-600 text-red-700 text-sm font-bold space-y-2">
              <p>{error}</p>
              {pendingConfirmationEmail && mode === 'login' && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendConfirmation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Reenviando...' : 'Reenviar e-mail de confirmação'}
                </button>
              )}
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

            {mode !== 'forgot' && mode !== 'reset' && (
              <div className={mode === 'register' ? 'grid sm:grid-cols-2 gap-3.5' : ''}>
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

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                      Confirmar E-mail
                    </label>
                    <input
                      required
                      type="email"
                      value={confirmEmail}
                      onChange={(e) => setConfirmEmail(e.target.value)}
                      placeholder="Repita seu e-mail"
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                    />
                  </div>
                )}
              </div>
            )}

            {mode === 'forgot' && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111315]/75">
                  Informe o e-mail da sua conta para receber o link de redefinição de senha:
                </p>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                    E-mail Cadastrado
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                  />
                </div>
              </div>
            )}

            {mode !== 'forgot' && (
              <div className={mode === 'register' || mode === 'reset' ? 'grid sm:grid-cols-2 gap-3.5' : ''}>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-extrabold uppercase tracking-wider">
                      {mode === 'reset' ? 'Nova Senha' : 'Senha'}
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                          setInfoMessage('');
                        }}
                        className="text-[11px] font-extrabold text-[#0E7C3A] hover:underline cursor-pointer"
                      >
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                  />
                </div>

                {(mode === 'register' || mode === 'reset') && (
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                      {mode === 'reset' ? 'Confirmar Nova Senha' : 'Confirmar Senha'}
                    </label>
                    <input
                      required
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita sua senha"
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0E7C3A]"
                    />
                  </div>
                )}
              </div>
            )}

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
                  ? 'PROCESSANDO...'
                  : mode === 'login'
                    ? 'ENTRAR NO PORTAL'
                    : mode === 'forgot'
                      ? 'ENVIAR LINK DE RECUPERAÇÃO'
                      : mode === 'reset'
                        ? 'SALVAR NOVA SENHA'
                        : 'CRIAR CONTA & ENVIAR CONFIRMAÇÃO'}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>

            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfoMessage('');
                }}
                className="w-full py-2 text-xs font-extrabold text-[#111315]/70 hover:text-[#111315] cursor-pointer"
              >
                ← Voltar para Entrar na Conta
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
