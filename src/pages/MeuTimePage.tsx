import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shirt,
  Shield,
  Save,
  ExternalLink,
  Zap,
  Palette,
  Star,
  Dices,
  Copy,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import {
  ClubCrest,
  ClubJersey,
  JERSEY_PATTERNS,
  SHIELD_ICONS,
  SHIELD_PATTERNS,
  SHIELD_SHAPES,
} from '../components/ClubVisuals';

const COLOR_PRESETS = [
  { name: 'Brasil Clássico', p: '#0E7C3A', s: '#F9C80E', a: '#0077B6' },
  { name: 'Rubro-Negro', p: '#C1121F', s: '#111315', a: '#F9C80E' },
  { name: 'Alvinegro Retrô', p: '#111315', s: '#FFFFFF', a: '#F9C80E' },
  { name: 'Alviverde Real', p: '#0B5D2A', s: '#FFFFFF', a: '#F9C80E' },
  { name: 'Celeste Imortal', p: '#0077B6', s: '#90E0EF', a: '#111315' },
  { name: 'Tricolor Paulista', p: '#D62828', s: '#FFFFFF', a: '#111315' },
  { name: 'Tricolor Gaúcho', p: '#0096C7', s: '#111315', a: '#FFFFFF' },
  { name: 'Grená Clássico', p: '#780000', s: '#0E7C3A', a: '#FFFFFF' },
  { name: 'Boca Dourado', p: '#003566', s: '#F9C80E', a: '#001D3D' },
  { name: 'Grafite Roxo', p: '#7B2CBF', s: '#F9C80E', a: '#00B4D8' },
  { name: 'Laranja Mecânica', p: '#F77F00', s: '#111315', a: '#FFFFFF' },
  { name: 'Noite & Ouro', p: '#161A1E', s: '#F9C80E', a: '#0E7C3A' },
];

type StudioStep = 'identidade' | 'escudo' | 'simbolo' | 'camisa';

export const MeuTimePage: React.FC = () => {
  const { user, config, refreshMe, notify } = useApp();
  const [step, setStep] = useState<StudioStep>('identidade');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Rich Visual Club State (NO tactical lineup!)
  const [clubName, setClubName] = useState('Meu Clube FC');
  const [clubTag, setClubTag] = useState('MCF');
  const [motto, setMotto] = useState('');
  const [shieldCode, setShieldCode] = useState('classic');
  const [shieldPattern, setShieldPattern] = useState('vertical-stripes');
  const [shieldIcon, setShieldIcon] = useState('ball');
  const [stars, setStars] = useState(1);
  const [borderStyle, setBorderStyle] = useState('ink');
  const [jerseyCode, setJerseyCode] = useState('vertical-stripes');
  const [primaryColor, setPrimaryColor] = useState('#0E7C3A');
  const [secondaryColor, setSecondaryColor] = useState('#F9C80E');
  const [accentColor, setAccentColor] = useState('#111315');
  const [myTag, setMyTag] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    api('/api/friends')
      .then((res) => setMyTag(res.myTag || ''))
      .catch(() => {});
    api('/api/team/me')
      .then((res) => {
        if (res.team) {
          setClubName(res.team.clubName);
          setClubTag(res.team.clubTag);
          setShieldCode(res.team.shieldCode);
          setJerseyCode(res.team.jerseyCode);
          setPrimaryColor(res.team.primaryColor);
          setSecondaryColor(res.team.secondaryColor);
          setAccentColor(res.team.accentColor);
          const vc = res.team.visualConfig || {};
          if (vc.shieldPattern) setShieldPattern(vc.shieldPattern);
          if (vc.shieldIcon !== undefined) setShieldIcon(vc.shieldIcon);
          if (vc.stars !== undefined) setStars(vc.stars);
          if (vc.borderStyle) setBorderStyle(vc.borderStyle);
          if (vc.motto) setMotto(vc.motto);
        }
      })
      .catch((err) => notify(err.message || 'Erro ao carregar Meu Time.', 'error'))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const teamPreview = {
    clubName,
    clubTag,
    shieldCode,
    jerseyCode,
    primaryColor,
    secondaryColor,
    accentColor,
    visualConfig: { shieldPattern, shieldIcon, stars, borderStyle, motto },
  };

  const handleRandomize = () => {
    const palette = COLOR_PRESETS[Math.floor(Math.random() * COLOR_PRESETS.length)];
    setPrimaryColor(palette.p);
    setSecondaryColor(palette.s);
    setAccentColor(palette.a);
    setShieldCode(SHIELD_SHAPES[Math.floor(Math.random() * SHIELD_SHAPES.length)].code);
    setShieldPattern(SHIELD_PATTERNS[Math.floor(Math.random() * SHIELD_PATTERNS.length)].code);
    setShieldIcon(SHIELD_ICONS[Math.floor(Math.random() * SHIELD_ICONS.length)].code);
    setJerseyCode(JERSEY_PATTERNS[Math.floor(Math.random() * JERSEY_PATTERNS.length)].code);
    setStars(Math.floor(Math.random() * 4) + 1);
    setBorderStyle(['ink', 'gold', 'silver', 'white'][Math.floor(Math.random() * 4)]);
    notify('Novo visual aleatório gerado! Ajuste ou salve quando curtir.', 'info');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api('/api/team/me', {
        method: 'PUT',
        body: JSON.stringify({
          clubName,
          clubTag,
          shieldCode,
          jerseyCode,
          primaryColor,
          secondaryColor,
          accentColor,
          visualConfig: { shieldPattern, shieldIcon, stars, borderStyle, motto },
        }),
      });
      await refreshMe();
      notify('Identidade visual do clube salva! Seu novo escudo já brilha nos Rankings.');
    } catch (err: any) {
      notify(err.message || 'Erro ao salvar clube.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="comic-card p-10 text-center max-w-lg mx-auto">
        <Shield className="w-12 h-12 mx-auto text-[#0E7C3A] mb-3" />
        <h2 className="font-display text-3xl mb-2">ESTÚDIO DE ESCUDO & MANTO</h2>
        <p className="text-sm text-[#111315]/70 mb-6">
          Entre para criar o escudo exclusivo, uniforme e identidade visual do seu clube nos rankings!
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

  const stepTabs: Array<{ id: StudioStep; label: string; icon: any }> = [
    { id: 'identidade', label: '1. Cores & Nome', icon: Palette },
    { id: 'escudo', label: '2. Escudo (12)', icon: Shield },
    { id: 'simbolo', label: '3. Símbolo & Estrelas', icon: Star },
    { id: 'camisa', label: '4. Camisa (10)', icon: Shirt },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
            <Zap className="w-4 h-4" /> Estúdio Visual do Clube • 12 Escudos • 10 Padrões • 10 Camisas
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-0.5">
            {config?.modules?.meuTime?.title || 'MEU TIME'}
          </h1>
          <p className="text-sm text-[#111315]/70 max-w-2xl mt-1">
            {config?.modules?.meuTime?.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRandomize}
            className="comic-btn px-4 py-2.5 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Dices className="w-4 h-4" /> Aleatorizar Estilo
          </button>
          <Link
            to={`/clube/${user.username}`}
            className="comic-btn px-4 py-2.5 rounded-xl bg-white text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4" /> Perfil Público
          </Link>
          {myTag && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(myTag);
                notify(`TAG ${myTag} copiada! Compartilhe para receber solicitações de amizade.`);
              }}
              className="comic-btn px-4 py-2.5 rounded-xl bg-[#111315] text-[#F9C80E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> TAG: {myTag}
            </button>
          )}
          <Link
            to="/mercado?tab=trocas"
            className="comic-btn px-4 py-2.5 rounded-xl bg-[#00B4D8] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Users className="w-4 h-4" /> Amigos
          </Link>
          <button
            onClick={handleSave}
            disabled={saving}
            className="comic-btn px-5 py-2.5 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#F9C80E]" />
            {saving ? 'SALVANDO...' : 'SALVAR MEU TIME'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-96 rounded-2xl bg-white animate-pulse" />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Live HD Club Presentation Preview */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
            <div className="comic-card p-6 bg-[#111315] text-white relative overflow-hidden">
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at 30% 20%, ${primaryColor}, transparent 60%), radial-gradient(circle at 80% 80%, ${secondaryColor}, transparent 60%)`,
                }}
              />
              <div className="absolute inset-0 halftone-light opacity-15 pointer-events-none" />

              <div className="relative z-10 text-center space-y-5">
                <span className="inline-block px-3 py-1 rounded-full bg-[#F9C80E] text-[#111315] text-[10px] font-extrabold uppercase tracking-widest">
                  Identidade Oficial em Tempo Real
                </span>

                <div className="flex items-center justify-center gap-6 py-2">
                  <ClubCrest team={teamPreview} size={132} />
                  <ClubJersey team={teamPreview} size={142} />
                </div>

                <div>
                  <h2 className="font-display text-3xl sm:text-4xl tracking-wide text-[#F9C80E]">
                    {clubName || 'SEU CLUBE'}
                  </h2>
                  {motto && <p className="text-xs italic text-white/80 mt-0.5">“{motto}”</p>}
                  <p className="text-[11px] font-bold uppercase tracking-widest text-white/55 mt-1.5">
                    Sigla: {clubTag.toUpperCase()} • @{user.username}
                  </p>
                </div>

                {/* Live Ranking Row Mini-Preview */}
                <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-left">
                  <p className="text-[9px] font-extrabold uppercase tracking-widest text-[#F9C80E] mb-2">
                    Como aparece nos Rankings Oficiais
                  </p>
                  <div className="flex items-center justify-between bg-white text-[#111315] px-3 py-2 rounded-lg">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-display text-base text-[#0E7C3A]">1º</span>
                      <ClubCrest team={teamPreview} size={32} />
                      <div className="min-w-0">
                        <p className="font-extrabold text-xs truncate">{clubName || 'Seu Clube'}</p>
                        <p className="text-[10px] text-[#111315]/55">@{user.username}</p>
                      </div>
                    </div>
                    <span className="font-display text-lg text-[#0E7C3A] shrink-0">90 pts</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Guided 4-Step Visual Studio */}
          <div className="lg:col-span-7 comic-card p-5 sm:p-6 bg-white space-y-5">
            {/* Step Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {stepTabs.map((t) => {
                const Icon = t.icon;
                const active = step === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStep(t.id)}
                    className={`px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-[#111315] text-[#F9C80E] border-[#111315] shadow-[2px_2px_0px_#0E7C3A]'
                        : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* STEP 1: IDENTIDADE & CORES */}
            {step === 'identidade' && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                      Nome do Clube
                    </label>
                    <input
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      maxLength={40}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                      Sigla (3 Letras)
                    </label>
                    <input
                      value={clubTag}
                      onChange={(e) => setClubTag(e.target.value.toUpperCase().slice(0, 3))}
                      maxLength={3}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] font-display text-lg uppercase text-center"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                    Lema do Clube (Opcional)
                  </label>
                  <input
                    value={motto}
                    onChange={(e) => setMotto(e.target.value)}
                    maxLength={60}
                    placeholder="Ex: Raça, História e Futebol Arte"
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Paletas Clássicas Prontas (1 Clique)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {COLOR_PRESETS.map((pr) => (
                      <button
                        key={pr.name}
                        type="button"
                        onClick={() => {
                          setPrimaryColor(pr.p);
                          setSecondaryColor(pr.s);
                          setAccentColor(pr.a);
                        }}
                        className="p-2 rounded-xl border-2 border-[#111315]/15 hover:border-[#111315] bg-[#FAF8F2] text-xs font-bold flex items-center gap-2 cursor-pointer transition"
                      >
                        <span className="flex -space-x-1 shrink-0">
                          <span className="w-4 h-4 rounded-full border border-[#111315]" style={{ background: pr.p }} />
                          <span className="w-4 h-4 rounded-full border border-[#111315]" style={{ background: pr.s }} />
                          <span className="w-4 h-4 rounded-full border border-[#111315]" style={{ background: pr.a }} />
                        </span>
                        <span className="truncate">{pr.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Cores Personalizadas
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <label className="flex items-center gap-2 p-2.5 rounded-xl border-2 border-[#111315]/20 bg-[#FAF8F2] cursor-pointer">
                      <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0" />
                      <span className="text-xs font-extrabold">Primária</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl border-2 border-[#111315]/20 bg-[#FAF8F2] cursor-pointer">
                      <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0" />
                      <span className="text-xs font-extrabold">Secundária</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl border-2 border-[#111315]/20 bg-[#FAF8F2] cursor-pointer">
                      <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0" />
                      <span className="text-xs font-extrabold">Faixa/Detalhe</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Acabamento da Borda do Escudo
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'ink', label: 'Preto HQ' },
                      { id: 'gold', label: 'Ouro' },
                      { id: 'silver', label: 'Prata' },
                      { id: 'white', label: 'Branco' },
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBorderStyle(b.id)}
                        className={`py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                          borderStyle === b.id
                            ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/20'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: ESCUDO — 12 SILHUETAS + 10 PADRÕES INTERNOS */}
            {step === 'escudo' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Formato do Escudo ({SHIELD_SHAPES.length} modelos)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {SHIELD_SHAPES.map((sh) => (
                      <button
                        key={sh.code}
                        type="button"
                        onClick={() => setShieldCode(sh.code)}
                        className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                          shieldCode === sh.code
                            ? 'bg-[#F9C80E]/25 border-[#111315] shadow-[2px_2px_0px_#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/15 hover:border-[#111315]'
                        }`}
                      >
                        <ClubCrest team={{ ...teamPreview, shieldCode: sh.code }} size={50} />
                        <span className="text-[10px] font-extrabold text-center leading-tight">{sh.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Padrão Interno do Escudo ({SHIELD_PATTERNS.length} estampas)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {SHIELD_PATTERNS.map((pat) => (
                      <button
                        key={pat.code}
                        type="button"
                        onClick={() => setShieldPattern(pat.code)}
                        className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition cursor-pointer ${
                          shieldPattern === pat.code
                            ? 'bg-[#0E7C3A]/15 border-[#111315] shadow-[2px_2px_0px_#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/15 hover:border-[#111315]'
                        }`}
                      >
                        <ClubCrest
                          team={{
                            ...teamPreview,
                            visualConfig: { ...teamPreview.visualConfig, shieldPattern: pat.code },
                          }}
                          size={44}
                        />
                        <span className="text-[9px] font-extrabold text-center leading-tight">{pat.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: SÍMBOLO CENTRAL & ESTRELAS */}
            {step === 'simbolo' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Símbolo / Brasão Interno ({SHIELD_ICONS.length} opções)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {SHIELD_ICONS.map((ic) => (
                      <button
                        key={ic.code}
                        type="button"
                        onClick={() => setShieldIcon(ic.code)}
                        className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                          shieldIcon === ic.code
                            ? 'bg-[#F9C80E]/25 border-[#111315] shadow-[2px_2px_0px_#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/15 hover:border-[#111315]'
                        }`}
                      >
                        <ClubCrest
                          team={{
                            ...teamPreview,
                            visualConfig: { ...teamPreview.visualConfig, shieldIcon: ic.code },
                          }}
                          size={50}
                        />
                        <span className="text-[10px] font-extrabold text-center">{ic.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                    Estrelas de Títulos Acima do Escudo ({stars})
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setStars(n)}
                        className={`py-3 rounded-xl border-2 font-display text-lg cursor-pointer transition ${
                          stars === n
                            ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                        }`}
                      >
                        {n === 0 ? '0' : '★'.repeat(n)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: MODELOS DE CAMISA (10 PADRÕES) */}
            {step === 'camisa' && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                  Modelo de Uniforme / Manto ({JERSEY_PATTERNS.length} opções)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {JERSEY_PATTERNS.map((j) => (
                    <button
                      key={j.code}
                      type="button"
                      onClick={() => setJerseyCode(j.code)}
                      className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        jerseyCode === j.code
                          ? 'bg-[#0E7C3A]/15 border-[#111315] shadow-[2px_2px_0px_#111315]'
                          : 'bg-[#FAF8F2] border-[#111315]/15 hover:border-[#111315]'
                      }`}
                    >
                      <ClubJersey team={{ ...teamPreview, jerseyCode: j.code }} size={62} />
                      <span className="text-[10px] font-extrabold text-center leading-tight">{j.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
