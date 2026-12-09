import React, { useEffect, useMemo, useState } from 'react';
import { Gift, Trash2, Edit3, Save, CheckSquare, Square } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { ImageUploaderField } from '../../components/ImageUploaderField';
import { RARITY_META, SUGGESTED_PACK_PRICES, type PackScope, type Rarity } from '../../types';

const DEFAULT_WEIGHTS: Record<Rarity, number> = {
  COMMON: 40,
  UNCOMMON: 25,
  RARE: 18,
  EPIC_GOLD: 7,
  EPIC_INK: 5,
  LEGENDARY: 5,
};

export const AdminPacotesTab: React.FC = () => {
  const { config, notify } = useApp();
  const [packs, setPacks] = useState<any[]>([]);
  const [albums, setAlbums] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Pack Form (ALL 4 SCOPES!)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/assets/generated/pack-geral.svg');
  const [price, setPrice] = useState(150);
  const [stickerCount, setStickerCount] = useState(4);
  const [scope, setScope] = useState<PackScope>('ALBUM_SPECIFIC');
  const [albumId, setAlbumId] = useState('');
  const [albumIds, setAlbumIds] = useState<string[]>([]);
  const [stickerIds, setStickerIds] = useState<string[]>([]);
  const [filterCategory, setFilterCategory] = useState('');
  const [stickerSearch, setStickerSearch] = useState('');
  const [weights, setWeights] = useState<Record<Rarity, number>>(DEFAULT_WEIGHTS);
  const [active, setActive] = useState(true);

  // Bonus Grant Form
  const [grantPackId, setGrantPackId] = useState('');
  const [grantTarget, setGrantTarget] = useState<'ALL' | 'USER'>('ALL');
  const [grantUserId, setGrantUserId] = useState('');
  const [grantQty, setGrantQty] = useState(1);

  const load = async () => {
    const [pRes, aRes, dRes] = await Promise.all([
      api('/api/admin/packs'),
      api('/api/admin/albums'),
      api('/api/admin/dashboard'),
    ]);
    setPacks(pRes.packs || []);
    setAlbums(aRes.albums || []);
    setUsers(dRes.users || []);
    if (!grantPackId && pRes.packs?.length > 0) setGrantPackId(pRes.packs[0].id);
    if (!albumId && aRes.albums?.length > 0) setAlbumId(aRes.albums[0].id);
    if (!grantUserId && dRes.users?.length > 0) setGrantUserId(dRes.users[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const allStickers = useMemo(
    () =>
      albums.flatMap((a) =>
        (a.stickers || []).map((s: any) => ({ ...s, albumName: a.name }))
      ),
    [albums]
  );

  const uniqueCategories = useMemo(
    () => Array.from(new Set(allStickers.map((s) => s.category).filter(Boolean))),
    [allStickers]
  );

  const [curatedAlbumId, setCuratedAlbumId] = useState('ALL');
  const [curatedPageId, setCuratedPageId] = useState('ALL');
  const [curatedListPage, setCuratedListPage] = useState(1);

  const curatedAlbumObj = useMemo(
    () => albums.find((a) => a.id === curatedAlbumId) || null,
    [albums, curatedAlbumId]
  );
  const curatedAlbumPages = curatedAlbumObj?.pages || [];

  const filteredStickerPicker = useMemo(() => {
    const q = stickerSearch.trim().toLowerCase();
    let list = curatedAlbumId === 'ALL' ? allStickers : allStickers.filter((s) => s.albumId === curatedAlbumId);
    if (curatedAlbumId !== 'ALL' && curatedPageId !== 'ALL') {
      const pg = curatedAlbumPages.find((p: any) => p.id === curatedPageId);
      if (pg) {
        const nums = new Set(((pg.slots || []) as Array<{ stickerNumber: number }>).map((sl) => Number(sl.stickerNumber)));
        list = list.filter((s) => nums.has(Number(s.number)));
      }
    }
    return list.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.albumName.toLowerCase().includes(q)
    );
  }, [allStickers, stickerSearch, curatedAlbumId, curatedPageId, curatedAlbumPages]);

  const CURATED_PAGE_SIZE = 12;
  const curatedTotalPages = Math.max(1, Math.ceil(filteredStickerPicker.length / CURATED_PAGE_SIZE));
  const safeCuratedPage = Math.min(curatedListPage, curatedTotalPages);
  const pagedCuratedStickers = filteredStickerPicker.slice(
    (safeCuratedPage - 1) * CURATED_PAGE_SIZE,
    safeCuratedPage * CURATED_PAGE_SIZE
  );

  const totalWeight = Object.values(weights).reduce((a, b) => a + Number(b || 0), 0);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setImageUrl('/assets/generated/pack-geral.svg');
    setPrice(150);
    setStickerCount(4);
    setScope('ALBUM_SPECIFIC');
    setAlbumIds([]);
    setStickerIds([]);
    setFilterCategory('');
    setWeights(DEFAULT_WEIGHTS);
    setActive(true);
  };

  const selectAllByCategory = (cat: string) => {
    const matched = allStickers.filter((s) => s.category === cat).map((s) => s.id);
    setStickerIds((prev) => Array.from(new Set([...prev, ...matched])));
    setFilterCategory((prev) => (prev ? `${prev}, ${cat}` : `Só ${cat}`));
  };

  const handleSavePack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scope === 'MULTI_ALBUM' && albumIds.length === 0) {
      return notify('Marque pelo menos 1 álbum para o pacote Multi-Álbuns.', 'error');
    }
    if (scope === 'CUSTOM_STICKERS' && stickerIds.length === 0) {
      return notify('Selecione pelo menos 1 figurinha para este Pacote Especial.', 'error');
    }

    try {
      const payload = {
        name,
        description,
        imageUrl,
        price: Number(price),
        stickerCount: Number(stickerCount),
        scope,
        albumId: scope === 'ALBUM_SPECIFIC' ? albumId : null,
        albumIds: scope === 'MULTI_ALBUM' ? albumIds : [],
        stickerIds: scope === 'CUSTOM_STICKERS' ? stickerIds : [],
        filterCategory: scope === 'CUSTOM_STICKERS' ? filterCategory : null,
        rarityWeights: weights,
        active,
      };
      if (editingId) {
        await api(`/api/admin/packs/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Pacote atualizado!');
      } else {
        await api('/api/admin/packs', { method: 'POST', body: JSON.stringify(payload) });
        notify('Novo pacote criado na loja!');
      }
      resetForm();
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDeletePack = async (id: string) => {
    if (!confirm('Excluir este pacote?')) return;
    await api(`/api/admin/packs/${id}`, { method: 'DELETE' });
    notify('Pacote removido.', 'info');
    await load();
  };

  const handleGrantBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api('/api/admin/packs/grant', {
        method: 'POST',
        body: JSON.stringify({
          packTypeId: grantPackId,
          target: grantTarget,
          userId: grantTarget === 'USER' ? grantUserId : undefined,
          quantity: Number(grantQty),
        }),
      });
      notify(`Bônus enviado! ${res.quantity}x "${res.packName}" entregue para ${res.grantedTo} usuário(s)!`);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const currency = config?.currencySymbol || 'FUT';

  const scopeBadgeText = (p: any) => {
    if (p.scope === 'ALBUM_SPECIFIC') return `1 Álbum: ${p.album?.name || 'Específico'}`;
    if (p.scope === 'MULTI_ALBUM') return `Multi-Álbuns (${p.albumIds?.length || 0} álbuns)`;
    if (p.scope === 'CUSTOM_STICKERS')
      return `Especial: ${p.filterCategory || `${p.stickerIds?.length || 0} figurinhas`}`;
    return 'Qualquer Álbum Ativo';
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Create/Edit Pack */}
        <div className="lg:col-span-7 comic-card p-5 bg-white">
          <h2 className="font-display text-2xl mb-3">
            {editingId ? 'EDITAR PACOTE' : 'CRIAR NOVO PACOTE DE FIGURINHAS'}
          </h2>
          <form onSubmit={handleSavePack} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Nome do Pacote</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Pacote Só Estádios / Pacote Geral"
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
                />
              </div>
              <ImageUploaderField label="Arte do Pacote" value={imageUrl} onChange={setImageUrl} />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Descrição</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Preço ({currency})</label>
                <input type="number" min={1} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold" />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {SUGGESTED_PACK_PRICES.map((sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => setPrice(sp.price)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-extrabold cursor-pointer ${
                        price === sp.price
                          ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                          : 'bg-[#FAF8F2] border-[#111315]/25 hover:border-[#111315]'
                      }`}
                    >
                      {sp.label}: {sp.price}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Qtd. Figurinhas por Pacote</label>
                <input type="number" min={1} max={15} value={stickerCount} onChange={(e) => setStickerCount(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold" />
              </div>
            </div>

            {/* ALL 4 PACK SCOPE OPTIONS (Point 5!) */}
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1.5">
                Origem / Regra das Figurinhas do Pacote
              </label>
              <div className="grid sm:grid-cols-2 gap-2">
                {(
                  [
                    { id: 'ALBUM_SPECIFIC', title: '1 Álbum Específico', sub: 'Somente cartas do álbum escolhido' },
                    { id: 'MULTI_ALBUM', title: 'Vários Álbuns', sub: 'Escolha 2 ou mais álbuns específicos' },
                    { id: 'CUSTOM_STICKERS', title: 'Figurinhas Específicas (Especial)', sub: 'Ex: só jogadores, só estádios, só logos' },
                    { id: 'GENERAL', title: 'Qualquer Álbum Ativo', sub: 'Sorteia de todos os álbuns ativos' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`p-2.5 rounded-xl border-2 text-left cursor-pointer transition ${
                      scope === opt.id
                        ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                        : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                    }`}
                  >
                    <p className="text-xs font-extrabold">{opt.title}</p>
                    <p className={`text-[10px] ${scope === opt.id ? 'text-white/75' : 'text-[#111315]/55'}`}>
                      {opt.sub}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Scope-Specific Pickers */}
            {scope === 'ALBUM_SPECIFIC' && (
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Álbum Exclusivo</label>
                <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold">
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            )}

            {scope === 'MULTI_ALBUM' && (
              <div className="p-3 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15 space-y-2">
                <p className="text-xs font-extrabold uppercase">Selecione os Álbuns Participantes ({albumIds.length})</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {albums.map((a) => {
                    const checked = albumIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          setAlbumIds((prev) =>
                            checked ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                          )
                        }
                        className={`p-2 rounded-lg border-2 text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
                          checked ? 'bg-[#0E7C3A] text-white border-[#111315]' : 'bg-white border-[#111315]/20'
                        }`}
                      >
                        {checked ? <CheckSquare className="w-4 h-4 shrink-0" /> : <Square className="w-4 h-4 shrink-0" />}
                        <span className="truncate">{a.name}</span>
                      </button>
                    );
                  })}
                </div>
                {curatedTotalPages > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      disabled={safeCuratedPage <= 1}
                      onClick={() => setCuratedListPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded border border-[#111315] bg-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      ← Anterior
                    </button>
                    <span className="text-[11px] font-extrabold">
                      Página {safeCuratedPage} de {curatedTotalPages} ({filteredStickerPicker.length} itens)
                    </span>
                    <button
                      type="button"
                      disabled={safeCuratedPage >= curatedTotalPages}
                      onClick={() => setCuratedListPage((p) => Math.min(curatedTotalPages, p + 1))}
                      className="px-2.5 py-1 rounded border border-[#111315] bg-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Próxima →
                    </button>
                  </div>
                )}
              </div>
            )}

            {scope === 'CUSTOM_STICKERS' && (
              <div className="p-3.5 rounded-xl bg-[#FAF8F2] border-2 border-[#7B2CBF] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase text-[#7B2CBF]">
                    Curadoria de Figurinhas ({stickerIds.length} selecionadas)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStickerIds([]);
                      setFilterCategory('');
                    }}
                    className="text-[10px] font-extrabold text-red-600 underline cursor-pointer"
                  >
                    Limpar Seleção
                  </button>
                </div>

                {/* Quick 1-click category pickers (e.g., Só Jogadores, Só Estádios, Só Taças...) */}
                <div className="flex flex-wrap gap-1.5">
                  {uniqueCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => selectAllByCategory(cat)}
                      className="px-2.5 py-1 rounded-full bg-white border border-[#111315] text-[10px] font-extrabold hover:bg-[#F9C80E] cursor-pointer"
                    >
                      + Todas de “{cat}”
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  <select
                    value={curatedAlbumId}
                    onChange={(e) => {
                      setCuratedAlbumId(e.target.value);
                      setCuratedPageId('ALL');
                      setCuratedListPage(1);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-extrabold"
                  >
                    <option value="ALL">Todos os Álbuns</option>
                    {albums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={curatedPageId}
                    disabled={curatedAlbumId === 'ALL'}
                    onChange={(e) => {
                      setCuratedPageId(e.target.value);
                      setCuratedListPage(1);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-extrabold disabled:opacity-50"
                  >
                    <option value="ALL">Todas as Páginas</option>
                    {curatedAlbumPages.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        Pág. {p.pageNumber} — {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    placeholder="Etiqueta do pacote (ex: Só Estádios)"
                    className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-bold"
                  />
                  <input
                    value={stickerSearch}
                    onChange={(e) => {
                      setStickerSearch(e.target.value);
                      setCuratedListPage(1);
                    }}
                    placeholder="Filtrar figurinhas..."
                    className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-semibold"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-1.5">
                  {pagedCuratedStickers.map((s) => {
                    const checked = stickerIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setStickerIds((prev) =>
                            checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                          )
                        }
                        className={`p-1.5 rounded-lg border text-left flex items-center gap-2 cursor-pointer text-[11px] ${
                          checked ? 'bg-[#7B2CBF] text-white border-[#111315]' : 'bg-white border-[#111315]/15'
                        }`}
                      >
                        <img src={s.imageUrl} alt="" className="w-7 h-9 rounded object-cover shrink-0" />
                        <div className="min-w-0">
                          <p className="font-extrabold truncate">#{s.number} {s.name}</p>
                          <p className={`text-[9px] truncate ${checked ? 'text-[#F9C80E]' : 'text-[#111315]/55'}`}>
                            {s.category} • {s.albumName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {curatedTotalPages > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      disabled={safeCuratedPage <= 1}
                      onClick={() => setCuratedListPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded border border-[#111315] bg-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      ← Anterior
                    </button>
                    <span className="text-[11px] font-extrabold">
                      Página {safeCuratedPage} de {curatedTotalPages} ({filteredStickerPicker.length} itens)
                    </span>
                    <button
                      type="button"
                      disabled={safeCuratedPage >= curatedTotalPages}
                      onClick={() => setCuratedListPage((p) => Math.min(curatedTotalPages, p + 1))}
                      className="px-2.5 py-1 rounded border border-[#111315] bg-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Próxima →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Rarity Probabilities */}
            <div className="p-3.5 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase">Chances por Raridade (%)</span>
                <span className={`text-xs font-extrabold ${totalWeight === 100 ? 'text-[#0E7C3A]' : 'text-amber-600'}`}>
                  Soma: {totalWeight}%
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                  <label key={r} className="bg-white p-2 rounded-lg border border-[#111315]/15">
                    <span className="block text-[10px] font-extrabold text-[#111315]/70 mb-1">{RARITY_META[r].label}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights[r] ?? 0}
                      onChange={(e) => setWeights((prev) => ({ ...prev, [r]: Number(e.target.value) }))}
                      className="w-full px-2 py-1 rounded border border-[#111315] text-xs font-extrabold"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 accent-[#0E7C3A]" />
                Disponível na Loja
              </label>

              <div className="flex gap-2">
                {editingId && (
                  <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border-2 border-[#111315] text-xs font-bold cursor-pointer">
                    Cancelar
                  </button>
                )}
                <button type="submit" className="comic-btn px-6 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-base flex items-center gap-1.5 cursor-pointer">
                  <Save className="w-4 h-4 text-[#F9C80E]" />
                  {editingId ? 'ATUALIZAR PACOTE' : 'CRIAR PACOTE'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Send Free Bonus Packs */}
        <div className="lg:col-span-5 comic-card p-5 bg-[#FFFDF5]">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#F9C80E] border-2 border-[#111315] flex items-center justify-center">
              <Gift className="w-5 h-5 text-[#111315]" />
            </div>
            <div>
              <h2 className="font-display text-2xl leading-none">ENVIAR PACOTE BÔNUS</h2>
              <p className="text-xs text-[#111315]/60">Presenteie inscritos em lives ou metas do canal</p>
            </div>
          </div>

          <form onSubmit={handleGrantBonus} className="space-y-3.5 mt-4">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Qual Pacote Enviar?</label>
              <select value={grantPackId} onChange={(e) => setGrantPackId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold">
                {packs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.stickerCount} cartas)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Destinatário</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGrantTarget('ALL')}
                  className={`py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                    grantTarget === 'ALL' ? 'bg-[#111315] text-[#F9C80E] border-[#111315]' : 'bg-white border-[#111315]/25'
                  }`}
                >
                  Todos ({users.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGrantTarget('USER')}
                  className={`py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                    grantTarget === 'USER' ? 'bg-[#111315] text-[#F9C80E] border-[#111315]' : 'bg-white border-[#111315]/25'
                  }`}
                >
                  Usuário Específico
                </button>
              </div>
            </div>

            {grantTarget === 'USER' && (
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Selecionar Jogador</label>
                <select value={grantUserId} onChange={(e) => setGrantUserId(e.target.value)} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold">
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} (@{u.username})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Quantidade por Usuário</label>
              <input type="number" min={1} max={20} value={grantQty} onChange={(e) => setGrantQty(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold" />
            </div>

            <button type="submit" className="w-full comic-btn py-3 rounded-xl bg-[#F9C80E] hover:bg-[#FFD93D] text-[#111315] font-display text-lg cursor-pointer">
              ENTREGAR PACOTES GRÁTIS AGORA!
            </button>
          </form>
        </div>
      </div>

      {/* Existing Packs */}
      <div className="comic-card p-5 bg-white">
        <h2 className="font-display text-2xl mb-4">PACOTES CADASTRADOS ({packs.length})</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packs.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border-2 border-[#111315]/20 bg-[#FAF8F2] flex flex-col justify-between">
              <div className="flex items-center gap-3">
                <img src={p.imageUrl} alt={p.name} className="w-16 h-20 object-contain shrink-0" />
                <div className="min-w-0">
                  <p className="font-extrabold text-sm truncate">{p.name}</p>
                  <p className="text-xs font-bold text-[#0E7C3A]">
                    {p.price} {currency} • {p.stickerCount} cartas
                  </p>
                  <p className="text-[11px] font-bold text-[#111315]/65 mt-0.5">{scopeBadgeText(p)}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3 pt-2 border-t border-[#111315]/10">
                <button
                  onClick={() => {
                    setEditingId(p.id);
                    setName(p.name);
                    setDescription(p.description);
                    setImageUrl(p.imageUrl);
                    setPrice(p.price);
                    setStickerCount(p.stickerCount);
                    setScope(p.scope as PackScope);
                    if (p.albumId) setAlbumId(p.albumId);
                    setAlbumIds(p.albumIds || []);
                    setStickerIds(p.stickerIds || []);
                    setFilterCategory(p.filterCategory || '');
                    setWeights(p.rarityWeights || DEFAULT_WEIGHTS);
                    setActive(p.active);
                  }}
                  className="flex-1 py-1.5 rounded-lg border border-[#111315] bg-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Editar
                </button>
                <button onClick={() => handleDeletePack(p.id)} className="px-3 py-1.5 rounded-lg border border-red-300 text-red-600 bg-white cursor-pointer">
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
