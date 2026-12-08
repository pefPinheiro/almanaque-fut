import React, { useEffect, useState } from 'react';
import { Save, Sliders, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { ImageUploaderField } from '../../components/ImageUploaderField';
import { RARITY_META, type Rarity, type SiteConfig } from '../../types';

const MODULE_LABELS: Array<{ key: keyof SiteConfig['modules']; label: string }> = [
  { key: 'palpites', label: 'Palpites Recreativos da Rodada' },
  { key: 'albuns', label: 'Álbuns & Figurinhas' },
  { key: 'mercado', label: 'Loja, Pacotes & Mercado' },
  { key: 'meuTime', label: 'Meu Time (Escudo & Uniforme Visual)' },
  { key: 'rankings', label: 'Rankings (Geral e Rodada)' },
  { key: 'videos', label: 'Vídeos do Canal (YouTube)' },
];

export const AdminCmsTab: React.FC = () => {
  const { config, refreshConfig, notify } = useApp();
  const [draft, setDraft] = useState<SiteConfig | null>(null);
  const [molds, setMolds] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // New Mold quick creator
  const [moldType, setMoldType] = useState<'SHIELD' | 'JERSEY'>('SHIELD');
  const [moldCode, setMoldCode] = useState('');
  const [moldName, setMoldName] = useState('');
  const [moldDesc, setMoldDesc] = useState('');

  useEffect(() => {
    if (config) setDraft(JSON.parse(JSON.stringify(config)));
  }, [config]);

  const loadMolds = async () => {
    const res = await api('/api/admin/molds');
    setMolds(res.molds || []);
  };

  useEffect(() => {
    loadMolds();
  }, []);

  if (!draft) return null;

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/admin/config', {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      await refreshConfig();
      notify('Configurações CMS salvas e aplicadas ao portal em tempo real!');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMold = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let configObj: any = {};
      if (moldType === 'SHIELD') configObj = { shape: 'classic' };
      if (moldType === 'JERSEY') configObj = { pattern: 'vertical-stripes' };

      await api('/api/admin/molds', {
        method: 'POST',
        body: JSON.stringify({
          type: moldType,
          code: moldCode,
          name: moldName,
          description: moldDesc,
          config: configObj,
        }),
      });
      setMoldCode('');
      setMoldName('');
      setMoldDesc('');
      notify('Novo molde adicionado ao módulo Meu Time!');
      await Promise.all([loadMolds(), refreshConfig()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleToggleMold = async (m: any) => {
    await api(`/api/admin/molds/${m.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !m.active }),
    });
    await Promise.all([loadMolds(), refreshConfig()]);
  };

  const handleDeleteMold = async (id: string) => {
    if (!confirm('Remover este molde?')) return;
    await api(`/api/admin/molds/${id}`, { method: 'DELETE' });
    await Promise.all([loadMolds(), refreshConfig()]);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveConfig} className="space-y-6">
        {/* 1. Module Visibility & Titles */}
        <div className="comic-card p-5 bg-white space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl flex items-center gap-2">
                <Sliders className="w-5 h-5 text-[#0E7C3A]" /> MÓDULOS VISÍVEIS AO USUÁRIO
              </h2>
              <p className="text-xs text-[#111315]/60">
                Ligue/desligue módulos inteiros ou personalize o título e subtítulo de cada página.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="comic-btn px-5 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-base inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#F9C80E]" />
              {saving ? 'SALVANDO...' : 'SALVAR TUDO NO CMS'}
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {MODULE_LABELS.map(({ key, label }) => {
              const mod = draft.modules[key];
              return (
                <div
                  key={key}
                  className={`p-4 rounded-xl border-2 space-y-2.5 ${
                    mod.enabled ? 'border-[#111315] bg-[#FAF8F2]' : 'border-red-300 bg-red-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">{label}</span>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <span className="text-[11px] font-extrabold uppercase">
                        {mod.enabled ? 'Ativo' : 'Desligado'}
                      </span>
                      <input
                        type="checkbox"
                        checked={mod.enabled}
                        onChange={(e) =>
                          setDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  modules: {
                                    ...prev.modules,
                                    [key]: { ...prev.modules[key], enabled: e.target.checked },
                                  },
                                }
                              : prev
                          )
                        }
                        className="w-5 h-5 accent-[#0E7C3A]"
                      />
                    </label>
                  </div>
                  <input
                    value={mod.title}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              modules: {
                                ...prev.modules,
                                [key]: { ...prev.modules[key], title: e.target.value },
                              },
                            }
                          : prev
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-bold"
                    placeholder="Título da seção"
                  />
                  <input
                    value={mod.subtitle}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              modules: {
                                ...prev.modules,
                                [key]: { ...prev.modules[key], subtitle: e.target.value },
                              },
                            }
                          : prev
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs"
                    placeholder="Subtítulo"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Hero Banner Editor */}
        <div className="comic-card p-5 bg-white space-y-3.5">
          <h2 className="font-display text-2xl">HERO BANNER DA PÁGINA INICIAL</h2>
          <div className="grid md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Selo Superior (Badge)</label>
              <input
                value={draft.heroBadge}
                onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Texto do Botão Principal</label>
              <input
                value={draft.heroCtaText}
                onChange={(e) => setDraft({ ...draft, heroCtaText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-extrabold uppercase mb-1">Título Principal</label>
              <input
                value={draft.heroTitle}
                onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-extrabold uppercase mb-1">Subtítulo / Descrição</label>
              <textarea
                rows={2}
                value={draft.heroSubtitle}
                onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
              />
            </div>
            <div className="md:col-span-2">
              <ImageUploaderField
                label="Imagem de Fundo do Hero Banner"
                value={draft.heroImageUrl}
                onChange={(url) => setDraft({ ...draft, heroImageUrl: url })}
              />
            </div>
          </div>
        </div>

        {/* 3. Virtual Currency, Colors & Economy Rules */}
        <div className="comic-card p-5 bg-white space-y-4">
          <h2 className="font-display text-2xl">IDENTIDADE, MOEDA VIRTUAL & REGRAS GLOBAIS</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Nome do Portal</label>
              <input
                value={draft.siteName}
                onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Nome da Moeda Virtual</label>
              <input
                value={draft.currencyName}
                onChange={(e) => setDraft({ ...draft, currencyName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Sigla da Moeda</label>
              <input
                value={draft.currencySymbol}
                onChange={(e) => setDraft({ ...draft, currencySymbol: e.target.value.slice(0, 5) })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Moedas Iniciais (Cadastro)</label>
              <input
                type="number"
                value={draft.initialCoins}
                onChange={(e) => setDraft({ ...draft, initialCoins: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Taxa do Mercado (%)</label>
              <input
                type="number"
                min={0}
                max={40}
                value={draft.marketFeePercent}
                onChange={(e) => setDraft({ ...draft, marketFeePercent: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Prêmio Padrão Palpite (FUT)</label>
              <input
                type="number"
                value={draft.defaultMatchReward ?? 50}
                onChange={(e) => setDraft({ ...draft, defaultMatchReward: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Bônus Padrão Álbum 100%</label>
              <input
                type="number"
                value={draft.defaultAlbumReward ?? 600}
                onChange={(e) => setDraft({ ...draft, defaultAlbumReward: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-center text-[10px] font-extrabold">
                Primária
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                  className="block w-full h-9 rounded-lg border border-[#111315] mt-1 cursor-pointer"
                />
              </label>
              <label className="flex-1 text-center text-[10px] font-extrabold">
                Secundária
                <input
                  type="color"
                  value={draft.secondaryColor}
                  onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                  className="block w-full h-9 rounded-lg border border-[#111315] mt-1 cursor-pointer"
                />
              </label>
              <label className="flex-1 text-center text-[10px] font-extrabold">
                Destaque
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                  className="block w-full h-9 rounded-lg border border-[#111315] mt-1 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Quick-sell values per rarity */}
          <div className="p-4 rounded-xl bg-[#FAF8F2] border border-[#111315]/20">
            <p className="text-xs font-extrabold uppercase mb-2">
              Valor de Venda Rápida para o Sistema por Raridade (Moedas)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                <label key={r} className="bg-white p-2 rounded-lg border border-[#111315]/15">
                  <span className="block text-[10px] font-extrabold mb-1">{RARITY_META[r].label}</span>
                  <input
                    type="number"
                    min={1}
                    value={draft.quickSellValues?.[r] ?? 20}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        quickSellValues: {
                          ...draft.quickSellValues,
                          [r]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-2 py-1 rounded border border-[#111315] text-xs font-extrabold"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="comic-btn px-7 py-3 rounded-xl bg-[#0E7C3A] text-white font-display text-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-5 h-5 text-[#F9C80E]" />
              {saving ? 'APLICANDO...' : 'SALVAR CONFIGURAÇÕES CMS'}
            </button>
          </div>
        </div>
      </form>

      {/* 4. Team Molds Manager */}
      <div className="comic-card p-5 bg-white space-y-4">
        <h2 className="font-display text-2xl">MOLDES DISPONÍVEIS NO MÓDULO “MEU TIME”</h2>

        <form onSubmit={handleCreateMold} className="grid sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15">
          <select
            value={moldType}
            onChange={(e) => setMoldType(e.target.value as any)}
            className="px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold"
          >
            <option value="SHIELD">Molde de Escudo</option>
            <option value="JERSEY">Molde de Camisa</option>
          </select>
          <input
            required
            value={moldCode}
            onChange={(e) => setMoldCode(e.target.value)}
            placeholder="Código (ex: 4-1-4-1)"
            className="px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold"
          />
          <input
            required
            value={moldName}
            onChange={(e) => setMoldName(e.target.value)}
            placeholder="Nome de exibição"
            className="px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold"
          />
          <button
            type="submit"
            className="comic-btn py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Adicionar Molde
          </button>
        </form>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {molds.map((m) => (
            <div
              key={m.id}
              className="p-3 rounded-xl border border-[#111315]/20 bg-[#FAF8F2] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#111315] text-[#F9C80E]">
                  {m.type}
                </span>
                <p className="font-bold text-xs mt-1 truncate">
                  {m.name} <span className="opacity-50">({m.code})</span>
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleToggleMold(m)}
                  className="p-1.5 rounded-lg border border-[#111315]/20 bg-white cursor-pointer"
                  title={m.active ? 'Desativar' : 'Ativar'}
                >
                  {m.active ? <Eye className="w-3.5 h-3.5 text-[#0E7C3A]" /> : <EyeOff className="w-3.5 h-3.5 text-red-500" />}
                </button>
                <button
                  onClick={() => handleDeleteMold(m.id)}
                  className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
