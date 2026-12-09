import React, { useEffect, useState } from 'react';
import { Gift, Trash2, Eye, EyeOff, Wand2, Clock, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';

export const AdminPromosTab: React.FC = () => {
  const { config, notify } = useApp();
  const [promos, setPromos] = useState<any[]>([]);
  const [albums, setAlbums] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);

  // Form
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [rewardType, setRewardType] = useState<'COINS' | 'STICKER' | 'PACK'>('COINS');
  const [coinsAmount, setCoinsAmount] = useState(250);
  const [promoAlbumId, setPromoAlbumId] = useState('ALL');
  const [promoPageId, setPromoPageId] = useState('ALL');
  const [stickerId, setStickerId] = useState('');
  const [packTypeId, setPackTypeId] = useState('');
  const [rewardQty, setRewardQty] = useState(1);
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [maxUses, setMaxUses] = useState('');

  const load = async () => {
    const [pRes, aRes, pkRes] = await Promise.all([
      api('/api/admin/promos'),
      api('/api/admin/albums'),
      api('/api/admin/packs'),
    ]);
    setPromos(pRes.promos || []);
    setAlbums(aRes.albums || []);
    setPacks(pkRes.packs || []);

    const allStickers = (aRes.albums || []).flatMap((a: any) => a.stickers);
    if (!stickerId && allStickers.length > 0) setStickerId(allStickers[0].id);
    if (!packTypeId && pkRes.packs?.length > 0) setPackTypeId(pkRes.packs[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const allStickers = albums.flatMap((a) =>
    (a.stickers || []).map((s: any) => ({ ...s, albumName: a.name }))
  );

  const promoSelectedAlbum = albums.find((a) => a.id === promoAlbumId) || null;
  const promoAlbumPages = promoSelectedAlbum?.pages || [];
  const filteredPromoStickers = (() => {
    let list = promoAlbumId === 'ALL' ? allStickers : allStickers.filter((s) => s.albumId === promoAlbumId);
    if (promoAlbumId !== 'ALL' && promoPageId !== 'ALL') {
      const pg = promoAlbumPages.find((p: any) => p.id === promoPageId);
      if (pg) {
        const nums = new Set(((pg.slots || []) as Array<{ stickerNumber: number }>).map((sl) => Number(sl.stickerNumber)));
        list = list.filter((s) => nums.has(Number(s.number)));
      }
    }
    return list;
  })();

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'FUT-';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setCode(out);
  };

  const setValidityPreset = (hours: number) => {
    const d = new Date(Date.now() + hours * 3600 * 1000);
    setExpiresAt(d.toISOString().slice(0, 16));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify({
          code,
          description,
          rewardType,
          coinsAmount: Number(coinsAmount),
          stickerId,
          packTypeId,
          rewardQty: Number(rewardQty),
          expiresAt: new Date(expiresAt).toISOString(),
          maxUses: maxUses ? Number(maxUses) : null,
        }),
      });
      setCode('');
      setDescription('');
      setMaxUses('');
      notify('Código promocional criado e pronto para divulgação!');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleToggle = async (promo: any) => {
    await api(`/api/admin/promos/${promo.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !promo.active }),
    });
    notify(`Código ${promo.code} ${promo.active ? 'pausado' : 'reativado'}!`, 'info');
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este código promocional?')) return;
    await api(`/api/admin/promos/${id}`, { method: 'DELETE' });
    notify('Código excluído.', 'info');
    await load();
  };

  const currency = config?.currencySymbol || 'FUT';

  return (
    <div className="space-y-6">
      {/* Create Promo Form */}
      <div className="comic-card p-5 bg-white">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#F9C80E] border-2 border-[#111315] flex items-center justify-center">
            <Gift className="w-5 h-5 text-[#111315]" />
          </div>
          <div>
            <h2 className="font-display text-2xl leading-none">CRIAR CÓDIGO PROMOCIONAL</h2>
            <p className="text-xs text-[#111315]/60">
              Divulgue códigos nos vídeos do YouTube valendo moedas {currency}, figurinhas ou pacotes com data de validade!
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Código (Texto)</label>
              <div className="flex gap-2">
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="EX: VIDEO100K"
                  className="flex-1 px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] font-display text-lg uppercase tracking-wider"
                />
                <button
                  type="button"
                  onClick={generateRandomCode}
                  className="comic-btn px-3 py-2 rounded-xl bg-[#FAF8F2] hover:bg-[#F9C80E] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Gerar
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Tipo de Prêmio</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'COINS', label: `Moeda ${currency}` },
                    { id: 'STICKER', label: 'Figurinha' },
                    { id: 'PACK', label: 'Pacote' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRewardType(t.id)}
                    className={`py-2.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition ${
                      rewardType === t.id
                        ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                        : 'bg-[#FAF8F2] border-[#111315]/25'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Conditional Reward Picker */}
          <div className="grid sm:grid-cols-3 gap-3.5 p-3.5 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/15">
            {rewardType === 'COINS' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold uppercase mb-1">
                  Quantidade de {currency} Entregue
                </label>
                <input
                  type="number"
                  min={1}
                  value={coinsAmount}
                  onChange={(e) => setCoinsAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-extrabold"
                />
              </div>
            )}

            {rewardType === 'STICKER' && (
              <>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">1. Álbum</label>
                  <select
                    value={promoAlbumId}
                    onChange={(e) => {
                      setPromoAlbumId(e.target.value);
                      setPromoPageId('ALL');
                    }}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold"
                  >
                    <option value="ALL">Todos os Álbuns</option>
                    {albums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">2. Página</label>
                  <select
                    value={promoPageId}
                    disabled={promoAlbumId === 'ALL'}
                    onChange={(e) => setPromoPageId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold disabled:opacity-50"
                  >
                    <option value="ALL">Todas as Páginas</option>
                    {promoAlbumPages.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        Pág. {p.pageNumber} — {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-extrabold uppercase mb-1">3. Figurinha Premiada</label>
                  <select
                    value={stickerId}
                    onChange={(e) => setStickerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold"
                  >
                    {filteredPromoStickers.map((s) => (
                      <option key={s.id} value={s.id}>
                        #{String(s.number).padStart(2, '0')} {s.name} ({s.rarity}) — {s.albumName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Quantidade</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rewardQty}
                    onChange={(e) => setRewardQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                  />
                </div>
              </>
            )}

            {rewardType === 'PACK' && (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-extrabold uppercase mb-1">Pacote Premiado</label>
                  <select
                    value={packTypeId}
                    onChange={(e) => setPackTypeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-bold"
                  >
                    {packs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.stickerCount} figurinhas)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Qtd. Pacotes</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rewardQty}
                    onChange={(e) => setRewardQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                  />
                </div>
              </>
            )}

            {rewardType === 'COINS' && (
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Limite de Usos (Opcional)</label>
                <input
                  type="number"
                  min={1}
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Ilimitado"
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                />
              </div>
            )}
          </div>

          {/* Expiration & Description */}
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-extrabold uppercase">Válido Até (Data & Hora)</label>
                <div className="flex gap-1">
                  {[
                    { l: '+24h', h: 24 },
                    { l: '+7d', h: 168 },
                    { l: '+30d', h: 720 },
                  ].map((pr) => (
                    <button
                      key={pr.l}
                      type="button"
                      onClick={() => setValidityPreset(pr.h)}
                      className="px-1.5 py-0.5 rounded bg-[#FAF8F2] border border-[#111315]/25 text-[10px] font-extrabold hover:bg-[#F9C80E] cursor-pointer"
                    >
                      {pr.l}
                    </button>
                  ))}
                </div>
              </div>
              <input
                required
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">
                Descrição Interna / Campanha (Opcional)
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Código da Live pós-jogo da Rodada 2"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold"
              />
            </div>
          </div>

          {rewardType !== 'COINS' && (
            <div className="max-w-xs">
              <label className="block text-xs font-extrabold uppercase mb-1">
                Limite Global de Resgates (vazio = ilimitado)
              </label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Ex: 100 primeiros inscritos"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
              />
            </div>
          )}

          <button
            type="submit"
            className="comic-btn px-7 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-lg tracking-wide cursor-pointer"
          >
            CRIAR CÓDIGO PROMOCIONAL
          </button>
        </form>
      </div>

      {/* Active & Expired Promos List */}
      <div className="comic-card p-5 bg-white">
        <h2 className="font-display text-2xl mb-4">CÓDIGOS CADASTRADOS ({promos.length})</h2>
        <div className="space-y-3">
          {promos.map((p) => {
            const expired = new Date() > new Date(p.expiresAt);
            const exhausted = p.maxUses !== null && p.usedCount >= p.maxUses;
            const statusText = !p.active
              ? 'PAUSADO'
              : expired
                ? 'EXPIRADO'
                : exhausted
                  ? 'ESGOTADO'
                  : 'ATIVO';

            return (
              <div
                key={p.id}
                className={`p-4 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  statusText === 'ATIVO'
                    ? 'border-[#111315] bg-[#FAF8F2]'
                    : 'border-[#111315]/20 bg-slate-50 opacity-75'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-2xl tracking-wider text-[#111315]">
                      {p.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        statusText === 'ATIVO'
                          ? 'bg-[#0E7C3A] text-white'
                          : statusText === 'EXPIRADO'
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-300 text-[#111315]'
                      }`}
                    >
                      {statusText}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#F9C80E] text-[#111315] text-xs font-extrabold">
                      {p.rewardType === 'COINS'
                        ? `+${p.coinsAmount} ${currency}`
                        : p.rewardType === 'PACK'
                          ? `${p.rewardQty}x ${p.packType?.name || 'Pacote'}`
                          : `${p.rewardQty}x #${p.sticker?.number} ${p.sticker?.name || 'Figurinha'}`}
                    </span>
                  </div>
                  {p.description && <p className="text-xs text-[#111315]/70">{p.description}</p>}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-[#111315]/55">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Validade:{' '}
                      {new Date(p.expiresAt).toLocaleString('pt-BR')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7C3A]" /> Resgates: {p.usedCount}
                      {p.maxUses ? ` / ${p.maxUses}` : ' (ilimitado)'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleToggle(p)}
                    title={p.active ? 'Pausar código' : 'Ativar código'}
                    className="p-2 rounded-lg border border-[#111315]/25 bg-white hover:bg-[#F9C80E] cursor-pointer"
                  >
                    {p.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-2 rounded-lg border border-red-300 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
