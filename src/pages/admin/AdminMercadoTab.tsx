import React, { useEffect, useMemo, useState } from 'react';
import { Store, Clock, Tag, XCircle, PlusCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { RARITY_META, SUGGESTED_STICKER_PRICES, type Rarity } from '../../types';

function formatTimeRemaining(expiresAt?: string | null): string {
  if (!expiresAt) return 'Sem expiração';
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 'Expirado';
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h restantes`;
  }
  return `${hours}h ${mins}m restantes`;
}

export const AdminMercadoTab: React.FC = () => {
  const { config, notify } = useApp();
  const currency = config?.currencySymbol || 'FUT';

  const [stats, setStats] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [stickers, setStickers] = useState<any[]>([]);
  const [albums, setAlbums] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form
  const [filterAlbumId, setFilterAlbumId] = useState('ALL');
  const [filterPageId, setFilterPageId] = useState('ALL');
  const [stickerId, setStickerId] = useState('');
  const [price, setPrice] = useState(150);
  const [originalPrice, setOriginalPrice] = useState<string>('');
  const [durationHours, setDurationHours] = useState(24);
  const [quantity, setQuantity] = useState(10);
  const [isOfficialPromo, setIsOfficialPromo] = useState(true);
  const [promoLabel, setPromoLabel] = useState('LANÇAMENTO');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const res = await api('/api/admin/market');
      setStats(res.stats);
      setListings(res.listings || []);
      setStickers(res.stickers || []);
      setAlbums(res.albums || []);
      if (!stickerId && res.stickers?.length > 0) {
        setStickerId(res.stickers[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'Erro ao carregar mercado admin.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedAlbumObj = useMemo(
    () => albums.find((a) => a.id === filterAlbumId) || null,
    [albums, filterAlbumId]
  );

  const albumPages = selectedAlbumObj?.pages || [];

  const filteredStickers = useMemo(() => {
    let list = filterAlbumId === 'ALL' ? stickers : stickers.filter((s) => s.albumId === filterAlbumId);
    if (filterAlbumId !== 'ALL' && filterPageId !== 'ALL') {
      const pg = albumPages.find((p: any) => p.id === filterPageId);
      if (pg) {
        const pgSlots = JSON.parse(pg.slotsJson || '[]') as Array<{ stickerNumber: number }>;
        const nums = new Set(pgSlots.map((sl) => Number(sl.stickerNumber)));
        list = list.filter((s) => nums.has(Number(s.number)));
      }
    }
    return list;
  }, [stickers, filterAlbumId, filterPageId, albumPages]);

  useEffect(() => {
    if (filteredStickers.length > 0 && !filteredStickers.some((s) => s.id === stickerId)) {
      const first = filteredStickers[0];
      setStickerId(first.id);
      setPrice(SUGGESTED_STICKER_PRICES[first.rarity as Rarity] ?? 150);
    }
  }, [filteredStickers, stickerId]);

  const selectedStickerObj = stickers.find((s) => s.id === stickerId);
  const suggestedStickerPrice = selectedStickerObj
    ? SUGGESTED_STICKER_PRICES[selectedStickerObj.rarity as Rarity] ?? 150
    : 150;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stickerId) return;
    setSubmitting(true);
    try {
      await api('/api/admin/market', {
        method: 'POST',
        body: JSON.stringify({
          stickerId,
          price: Number(price),
          originalPrice: originalPrice ? Number(originalPrice) : null,
          durationHours: Number(durationHours),
          quantity: Number(quantity),
          isOfficialPromo,
          promoLabel,
        }),
      });
      notify('Figurinha publicada no Mercado com sucesso!');
      await load();
    } catch (err: any) {
      notify(err.message || 'Erro ao publicar figurinha.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExpire = async (id: string) => {
    if (!window.confirm('Encerrar e remover este anúncio do mercado agora?')) return;
    try {
      await api(`/api/admin/market/${id}/expire`, { method: 'POST' });
      notify('Anúncio encerrado e removido do mercado!', 'info');
      await load();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Ativas no Mercado', val: stats?.activeTotal ?? 0, bg: 'bg-[#0E7C3A]', text: 'text-white' },
          { label: 'Unidades em Oferta', val: stats?.activeUnits ?? 0, bg: 'bg-[#F9C80E]', text: 'text-[#111315]' },
          { label: 'Promoções / Eventos', val: stats?.adminPromoActive ?? 0, bg: 'bg-[#111315]', text: 'text-[#F9C80E]' },
          { label: 'De Usuários', val: stats?.userActive ?? 0, bg: 'bg-[#00B4D8]', text: 'text-[#111315]' },
          { label: 'Expiradas / Vendidas', val: `${stats?.expiredCount ?? 0} / ${stats?.soldCount ?? 0}`, bg: 'bg-white', text: 'text-[#111315]' },
        ].map((k) => (
          <div key={k.label} className={`comic-card-sm p-3.5 ${k.bg} ${k.text}`}>
            <p className="text-[10px] font-extrabold uppercase opacity-80">{k.label}</p>
            <p className="font-display text-2xl sm:text-3xl mt-1">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Create Official Promo / Timed Listing */}
      <div className="comic-card p-5 sm:p-6 bg-white">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#111315] text-[#F9C80E] flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#0E7C3A]">
              Eventos, Lançamentos & Promoções Relâmpago
            </span>
            <h2 className="font-display text-2xl leading-none">INCLUIR FIGURINHA NO MERCADO</h2>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">1. Álbum</label>
              <select
                value={filterAlbumId}
                onChange={(e) => {
                  setFilterAlbumId(e.target.value);
                  setFilterPageId('ALL');
                }}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold"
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
              <label className="block text-xs font-extrabold uppercase mb-1">2. Página do Álbum</label>
              <select
                value={filterPageId}
                disabled={filterAlbumId === 'ALL'}
                onChange={(e) => setFilterPageId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold disabled:opacity-50"
              >
                <option value="ALL">Todas as Páginas</option>
                {albumPages.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    Pág. {p.pageNumber} — {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">3. Figurinha</label>
              <select
                required
                value={stickerId}
                onChange={(e) => {
                  const id = e.target.value;
                  setStickerId(id);
                  const st = stickers.find((s) => s.id === id);
                  if (st) {
                    setPrice(SUGGESTED_STICKER_PRICES[st.rarity as Rarity] ?? 150);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-extrabold"
              >
                {filteredStickers.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{String(s.number).padStart(2, '0')} {s.name} ({RARITY_META[s.rarity as Rarity]?.label})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-extrabold uppercase">Valor ({currency})</label>
                <button
                  type="button"
                  onClick={() => setPrice(suggestedStickerPrice)}
                  className="text-[10px] font-extrabold text-[#0E7C3A] hover:underline cursor-pointer"
                >
                  Sugerido: {suggestedStickerPrice}
                </button>
              </div>
              <input
                required
                type="number"
                min={5}
                max={50000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-extrabold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Preço Original (opcional)</label>
              <input
                type="number"
                min={0}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="Ex: 300 (riscado)"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Estoque (Qtd)</label>
              <input
                required
                type="number"
                min={1}
                max={999}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-extrabold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase mb-1">Duração (Horas)</label>
              <input
                required
                type="number"
                min={1}
                max={2160}
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-extrabold"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase text-[#111315]/60">Atalhos de Tempo:</span>
            {[
              { label: '6 horas', h: 6 },
              { label: '24 horas', h: 24 },
              { label: '48 horas', h: 48 },
              { label: '7 dias', h: 168 },
            ].map((p) => (
              <button
                key={p.h}
                type="button"
                onClick={() => setDurationHours(p.h)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold cursor-pointer ${
                  durationHours === p.h
                    ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                    : 'bg-[#FAF8F2] border-[#111315]/25'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3 items-center p-3.5 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/20">
            <label className="flex items-center gap-2 cursor-pointer font-extrabold text-xs">
              <input
                type="checkbox"
                checked={isOfficialPromo}
                onChange={(e) => setIsOfficialPromo(e.target.checked)}
                className="w-4 h-4 accent-[#0E7C3A]"
              />
              <Tag className="w-4 h-4 text-[#0E7C3A]" />
              Destacar como Promoção / Evento Oficial no Topo do Mercado
            </label>
            <input
              value={promoLabel}
              onChange={(e) => setPromoLabel(e.target.value)}
              placeholder="Etiqueta: LANÇAMENTO, PROMOÇÃO, EVENTO..."
              className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold uppercase"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !stickerId}
            className="comic-btn px-6 py-2.5 rounded-xl bg-[#0E7C3A] text-white font-display text-lg inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <PlusCircle className="w-5 h-5 text-[#F9C80E]" />
            {submitting ? 'PUBLICANDO...' : 'PUBLICAR NO MERCADO COM TEMPO LIMITADO'}
          </button>
        </form>
      </div>

      {/* Active & Recent Market Listings */}
      <div className="comic-card p-5 bg-white space-y-4">
        <h3 className="font-display text-2xl">FIGURINHAS & PACOTES NO MERCADO ({listings.length})</h3>
        {loading ? (
          <p className="text-xs font-bold text-[#111315]/60">Carregando anúncios...</p>
        ) : listings.length === 0 ? (
          <p className="text-xs text-[#111315]/60">Nenhum anúncio registrado no mercado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b-2 border-[#111315] text-left font-extrabold uppercase text-[10px] text-[#111315]/60">
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Origem / Promo</th>
                  <th className="py-2 pr-3">Valor</th>
                  <th className="py-2 pr-3">Qtd</th>
                  <th className="py-2 pr-3">Expiração</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111315]/10">
                {listings.map((l) => (
                  <tr key={l.id} className="hover:bg-[#FAF8F2]">
                    <td className="py-2.5 pr-3 font-extrabold">
                      {l.sticker
                        ? `#${String(l.sticker.number).padStart(2, '0')} ${l.sticker.name}`
                        : l.packType?.name || 'Item'}
                      <span className="block text-[10px] font-semibold text-[#111315]/55">
                        {l.sticker?.album?.name || l.packType?.album?.name || 'Geral'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      {l.isAdminListing ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] font-extrabold text-[10px]">
                          <Tag className="w-3 h-3" /> {l.promoLabel || 'OFICIAL ADMIN'}
                        </span>
                      ) : (
                        <span className="text-[#111315]/70 font-semibold">@{l.seller?.username}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-extrabold">
                      {l.originalPrice && (
                        <span className="line-through text-[#111315]/45 mr-1">{l.originalPrice}</span>
                      )}
                      {l.price} {currency}
                    </td>
                    <td className="py-2.5 pr-3 font-bold">{l.quantity}</td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                        <Clock className="w-3 h-3 text-[#0E7C3A]" />
                        {formatTimeRemaining(l.expiresAt)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          l.status === 'ACTIVE'
                            ? 'bg-[#0E7C3A]/15 text-[#0E7C3A]'
                            : l.status === 'SOLD'
                              ? 'bg-[#00B4D8]/20 text-[#111315]'
                              : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {l.status === 'ACTIVE' ? 'NO AR' : l.status === 'SOLD' ? 'VENDIDO' : 'EXPIRADO'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {l.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => handleExpire(l.id)}
                          className="px-2.5 py-1 rounded-lg border border-red-600 text-red-600 hover:bg-red-50 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Encerrar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
