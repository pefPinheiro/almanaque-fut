import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Package,
  Repeat,
  Store,
  Coins,
  Sparkles,
  Tag,
  Check,
  X,
  Send,
  Zap,
  Gift,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { StickerCard } from '../components/StickerCard';
import { ClubCrest } from '../components/ClubVisuals';
import { PackOpeningModal, type DrawnStickerResult } from '../components/PackOpeningModal';
import { PromoRedeemModal } from '../components/PromoRedeemModal';
import { RARITY_META, type PackType, type Rarity } from '../types';

type TabKey = 'loja' | 'inventario' | 'mercado' | 'trocas';

export const MercadoPage: React.FC = () => {
  const { user, config, updateCoins, refreshMe, notify } = useApp();
  const [tab, setTab] = useState<TabKey>('loja');
  const [loading, setLoading] = useState(true);

  // Store & Inventory
  const [storePacks, setStorePacks] = useState<PackType[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
  const [promoModalOpen, setPromoModalOpen] = useState(false);

  // Pack Opening Modal State
  const [openingModal, setOpeningModal] = useState<{
    open: boolean;
    packName: string;
    packImageUrl: string;
    drawn: DrawnStickerResult[];
  }>({ open: false, packName: '', packImageUrl: '', drawn: [] });

  // Marketplace
  const [listings, setListings] = useState<any[]>([]);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [myDuplicates, setMyDuplicates] = useState<any[]>([]);
  const [marketFeePercent, setMarketFeePercent] = useState(5);
  const [quickSellValues, setQuickSellValues] = useState<Record<string, number>>({});
  const [marketFilter, setMarketFilter] = useState<'ALL' | 'STICKER' | 'PACK'>('ALL');
  const [sellPriceMap, setSellPriceMap] = useState<Record<string, number>>({});
  const [packSellPriceMap, setPackSellPriceMap] = useState<Record<string, number>>({});

  // Trades
  const [incomingTrades, setIncomingTrades] = useState<any[]>([]);
  const [outgoingTrades, setOutgoingTrades] = useState<any[]>([]);
  const [traders, setTraders] = useState<any[]>([]);
  const [selectedTraderId, setSelectedTraderId] = useState<string>('');
  const [offerIds, setOfferIds] = useState<string[]>([]);
  const [requestIds, setRequestIds] = useState<string[]>([]);
  const [tradeMessage, setTradeMessage] = useState('');

  const loadAll = async () => {
    try {
      const [storeRes, marketRes, tradesRes] = await Promise.all([
        api('/api/packs/store'),
        api('/api/market/listings'),
        api('/api/trades'),
      ]);

      setStorePacks(storeRes.packs || []);
      setInventory(storeRes.inventory || []);

      setListings(marketRes.listings || []);
      setMyListings(marketRes.myListings || []);
      setMyDuplicates(marketRes.myDuplicates || []);
      setMarketFeePercent(marketRes.marketFeePercent ?? 5);
      setQuickSellValues(marketRes.quickSellValues || {});

      setIncomingTrades(tradesRes.incoming || []);
      setOutgoingTrades(tradesRes.outgoing || []);
      setTraders(tradesRes.traders || []);
      if (!selectedTraderId && tradesRes.traders?.length > 0) {
        setSelectedTraderId(tradesRes.traders[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'Erro ao carregar dados do mercado.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadAll();
    else setLoading(false);
  }, [user?.id]);

  // Actions
  const handleBuyPack = async (pack: PackType) => {
    setBuyingPackId(pack.id);
    try {
      const res = await api('/api/packs/buy', {
        method: 'POST',
        body: JSON.stringify({ packTypeId: pack.id, quantity: 1 }),
      });
      updateCoins(res.coins);
      notify(`${pack.name} adicionado ao seu inventário!`);
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao comprar pacote.', 'error');
    } finally {
      setBuyingPackId(null);
    }
  };

  const handleOpenPack = async (invItem: any) => {
    try {
      const res = await api('/api/packs/open', {
        method: 'POST',
        body: JSON.stringify({ packTypeId: invItem.packTypeId }),
      });
      setOpeningModal({
        open: true,
        packName: invItem.packType.name,
        packImageUrl: invItem.packType.imageUrl,
        drawn: res.drawn,
      });
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao abrir pacote.', 'error');
    }
  };

  const handleListPack = async (invItem: any) => {
    const price = Number(packSellPriceMap[invItem.packTypeId] || Math.round(invItem.packType.price * 0.9));
    try {
      await api('/api/market/list-pack', {
        method: 'POST',
        body: JSON.stringify({ packTypeId: invItem.packTypeId, price }),
      });
      notify(`Pacote "${invItem.packType.name}" anunciado por ${price} moedas!`);
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao anunciar pacote.', 'error');
    }
  };

  const handleListSticker = async (stickerId: string, defaultPrice: number) => {
    const price = Number(sellPriceMap[stickerId] || defaultPrice);
    try {
      await api('/api/market/list-sticker', {
        method: 'POST',
        body: JSON.stringify({ stickerId, price }),
      });
      notify(`Figurinha repetida anunciada por ${price} moedas!`);
      await loadAll();
    } catch (err: any) {
      notify(err.message || 'Erro ao anunciar figurinha.', 'error');
    }
  };

  const handleQuickSell = async (stickerId: string) => {
    try {
      const res = await api('/api/market/quick-sell', {
        method: 'POST',
        body: JSON.stringify({ stickerId, quantity: 1 }),
      });
      updateCoins(res.coins);
      notify(`Venda rápida concluída! +${res.earned} moedas.`);
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro na venda rápida.', 'error');
    }
  };

  const handleBuyListing = async (listingId: string) => {
    try {
      const res = await api(`/api/market/buy/${listingId}`, { method: 'POST' });
      updateCoins(res.coins);
      notify(`Compra realizada: ${res.itemName}!`);
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao comprar item.', 'error');
    }
  };

  const handleCancelListing = async (listingId: string) => {
    try {
      await api(`/api/market/cancel/${listingId}`, { method: 'POST' });
      notify('Anúncio cancelado! Item devolvido ao seu inventário.', 'info');
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao cancelar anúncio.', 'error');
    }
  };

  const handleCreateTrade = async () => {
    if (!selectedTraderId || offerIds.length === 0 || requestIds.length === 0) {
      notify('Escolha pelo menos 1 figurinha sua e 1 do outro jogador!', 'error');
      return;
    }
    try {
      await api('/api/trades', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: selectedTraderId,
          offeredStickers: offerIds.map((id) => ({ stickerId: id, qty: 1 })),
          requestedStickers: requestIds.map((id) => ({ stickerId: id, qty: 1 })),
          message: tradeMessage,
        }),
      });
      notify('Proposta de troca enviada com sucesso!');
      setOfferIds([]);
      setRequestIds([]);
      setTradeMessage('');
      await loadAll();
    } catch (err: any) {
      notify(err.message || 'Erro ao enviar proposta de troca.', 'error');
    }
  };

  const handleTradeAction = async (tradeId: string, action: 'accept' | 'reject' | 'cancel') => {
    try {
      await api(`/api/trades/${tradeId}/${action}`, { method: 'POST' });
      notify(
        action === 'accept'
          ? 'Troca aceita! As figurinhas foram transferidas automaticamente.'
          : action === 'reject'
            ? 'Proposta recusada.'
            : 'Proposta cancelada.',
        action === 'accept' ? 'success' : 'info'
      );
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao processar troca.', 'error');
    }
  };

  if (!user) {
    return (
      <div className="comic-card p-10 text-center max-w-lg mx-auto">
        <ShoppingBag className="w-12 h-12 mx-auto text-[#0E7C3A] mb-3" />
        <h2 className="font-display text-3xl mb-2">LOJA, PACOTES & MERCADO</h2>
        <p className="text-sm text-[#111315]/70 mb-6">
          Entre para comprar e abrir pacotes animados, vender repetidas e trocar figurinhas com a comunidade.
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

  const totalPacksOwned = inventory.reduce((acc, i) => acc + i.quantity, 0);
  const pendingIncomingCount = incomingTrades.filter((t) => t.status === 'PENDING').length;
  const selectedTrader = traders.find((t) => t.id === selectedTraderId);
  const currency = config?.currencySymbol || 'FUT';

  const filteredListings = listings.filter((l) => {
    if (marketFilter !== 'ALL' && l.itemType !== marketFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
            <Sparkles className="w-4 h-4" /> Economia 100% Virtual • Transações Atômicas
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-0.5">
            {config?.modules?.mercado?.title || 'LOJA, PACOTES & MERCADO'}
          </h1>
          <p className="text-sm text-[#111315]/70 max-w-2xl mt-1">
            {config?.modules?.mercado?.subtitle}
          </p>
        </div>

        {/* Sub-Navigation + Promo Button */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPromoModalOpen(true)}
            className="comic-btn px-3.5 py-2.5 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Gift className="w-4 h-4" /> Resgatar Código
          </button>
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white border-2 border-[#111315]">
          {(
            [
              { id: 'loja', label: 'Loja de Pacotes', icon: Store },
              { id: 'inventario', label: 'Meus Pacotes', icon: Package, badge: totalPacksOwned },
              { id: 'mercado', label: 'Mercado P2P', icon: Tag, badge: listings.length },
              { id: 'trocas', label: 'Trocas', icon: Repeat, badge: pendingIncomingCount },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                  tab === t.id ? 'bg-[#111315] text-[#F9C80E]' : 'text-[#111315]/75 hover:bg-[#F7F5EE]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
                {'badge' in t && t.badge ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] text-[10px] font-extrabold leading-none">
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 rounded-2xl bg-white animate-pulse" />
          ))}
        </div>
      ) : null}

      {/* TAB 1: LOJA DE PACOTES */}
      {!loading && tab === 'loja' && (
        <div className="grid md:grid-cols-3 gap-6">
          {storePacks.map((pack) => (
            <div key={pack.id} className="comic-card p-5 flex flex-col justify-between bg-white">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border border-[#111315] max-w-[75%] truncate ${
                      pack.scope === 'GENERAL'
                        ? 'bg-[#00B4D8] text-[#111315]'
                        : pack.scope === 'CUSTOM_STICKERS'
                          ? 'bg-[#7B2CBF] text-[#F9C80E]'
                          : pack.scope === 'MULTI_ALBUM'
                            ? 'bg-[#0E7C3A] text-white'
                            : 'bg-[#F9C80E] text-[#111315]'
                    }`}
                  >
                    {pack.scope === 'GENERAL'
                      ? 'Qualquer Álbum Ativo'
                      : pack.scope === 'MULTI_ALBUM'
                        ? `Multi-Álbuns (${pack.albumIds?.length || 2})`
                        : pack.scope === 'CUSTOM_STICKERS'
                          ? `Especial: ${pack.filterCategory || `${pack.stickerIds?.length || 0} selecionadas`}`
                          : `Álbum: ${pack.album?.name || 'Específico'}`}
                  </span>
                  <span className="text-xs font-extrabold text-[#0E7C3A] shrink-0">
                    {pack.stickerCount} cartas
                  </span>
                </div>

                <div className="bg-[#FAF8F2] rounded-xl border-2 border-[#111315]/15 p-4 flex items-center justify-center mb-4">
                  <img
                    src={pack.imageUrl}
                    alt={pack.name}
                    className="h-56 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.2)] hover:scale-105 transition duration-300"
                  />
                </div>

                <h3 className="font-display text-2xl leading-tight">{pack.name}</h3>
                <p className="text-xs text-[#111315]/70 mt-1 leading-relaxed">{pack.description}</p>

                {/* Drop probabilities */}
                <div className="mt-4 p-3 rounded-xl bg-[#FAF8F2] border border-[#111315]/15">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#111315]/55 mb-2">
                    Chances por Raridade
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
                    {(Object.keys(RARITY_META) as Rarity[]).map((r) => {
                      const shortName =
                        r === 'EPIC_GOLD'
                          ? 'Ouro'
                          : r === 'EPIC_INK'
                            ? 'Nanquim'
                            : RARITY_META[r].label;
                      return (
                        <div
                          key={r}
                          className="flex items-center justify-between bg-white px-1.5 py-1 rounded border border-[#111315]/10"
                        >
                          <span className="truncate">{shortName}</span>
                          <span className="font-extrabold text-[#0E7C3A]">
                            {pack.rarityWeights?.[r] ?? 0}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleBuyPack(pack)}
                disabled={buyingPackId === pack.id}
                className="mt-5 w-full comic-btn py-3 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Coins className="w-5 h-5 text-[#F9C80E]" />
                {buyingPackId === pack.id
                  ? 'COMPRANDO...'
                  : `COMPRAR POR ${pack.price} ${currency}`}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: INVENTÁRIO DE PACOTES FECHADOS */}
      {!loading && tab === 'inventario' && (
        <div className="space-y-4">
          {inventory.length === 0 ? (
            <div className="comic-card p-10 text-center">
              <Package className="w-12 h-12 mx-auto text-[#111315]/30 mb-3" />
              <h3 className="font-display text-2xl mb-1">SEU INVENTÁRIO ESTÁ VAZIO</h3>
              <p className="text-sm text-[#111315]/65 mb-5">
                Compre pacotes na loja com suas moedas virtuais ou negocie no Mercado P2P.
              </p>
              <button
                onClick={() => setTab('loja')}
                className="comic-btn px-5 py-2.5 rounded-xl bg-[#F9C80E] text-[#111315] font-display text-lg cursor-pointer"
              >
                IR PARA A LOJA DE PACOTES
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {inventory.map((item) => (
                <div key={item.id} className="comic-card p-5 bg-white flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-3 py-1 rounded-full bg-[#111315] text-[#F9C80E] text-xs font-extrabold">
                        FECHADOS: x{item.quantity}
                      </span>
                      <span className="text-xs font-bold text-[#111315]/60">
                        {item.packType.stickerCount} cartas
                      </span>
                    </div>
                    <div className="bg-[#FAF8F2] rounded-xl p-4 flex justify-center mb-4">
                      <img
                        src={item.packType.imageUrl}
                        alt={item.packType.name}
                        className="h-52 object-contain"
                      />
                    </div>
                    <h3 className="font-display text-2xl">{item.packType.name}</h3>
                    <p className="text-xs text-[#111315]/65 mt-1">{item.packType.description}</p>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <button
                      onClick={() => handleOpenPack(item)}
                      className="w-full comic-btn py-3 rounded-xl bg-[#F9C80E] hover:bg-[#FFD93D] text-[#111315] font-display text-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-5 h-5" />
                      ABRIR PACOTE AGORA!
                    </button>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#111315]/10">
                      <input
                        type="number"
                        min={10}
                        placeholder={String(Math.round(item.packType.price * 0.9))}
                        value={packSellPriceMap[item.packTypeId] ?? Math.round(item.packType.price * 0.9)}
                        onChange={(e) =>
                          setPackSellPriceMap((prev) => ({
                            ...prev,
                            [item.packTypeId]: Number(e.target.value),
                          }))
                        }
                        className="w-24 px-2.5 py-2 rounded-xl border-2 border-[#111315] text-xs font-extrabold text-center"
                      />
                      <button
                        onClick={() => handleListPack(item)}
                        className="flex-1 comic-btn py-2 rounded-xl bg-white hover:bg-[#FAF8F2] text-xs font-extrabold cursor-pointer"
                      >
                        Vender Fechado no Mercado
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MERCADO DE JOGADORES + VENDA RÁPIDA */}
      {!loading && tab === 'mercado' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Active Market Listings */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl sm:text-3xl">ANÚNCIOS DA COMUNIDADE</h2>
              <div className="flex gap-1.5">
                {(['ALL', 'STICKER', 'PACK'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setMarketFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                      marketFilter === f
                        ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                        : 'bg-white border-[#111315]/20'
                    }`}
                  >
                    {f === 'ALL' ? 'Tudo' : f === 'STICKER' ? 'Figurinhas' : 'Pacotes'}
                  </button>
                ))}
              </div>
            </div>

            {filteredListings.length === 0 ? (
              <div className="comic-card p-8 text-center text-sm text-[#111315]/60">
                Nenhum anúncio ativo neste filtro no momento.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {filteredListings.map((l) => {
                  const isMine = l.sellerId === user.id;
                  return (
                    <div key={l.id} className="comic-card-sm p-4 bg-white flex gap-3.5 items-center">
                      {l.itemType === 'STICKER' && l.sticker ? (
                        <StickerCard
                          sticker={l.sticker}
                          size="sm"
                          showQuantityBadge={false}
                          className="shrink-0"
                        />
                      ) : (
                        <div className="w-32 aspect-[3/4] rounded-xl bg-[#FAF8F2] border-2 border-[#111315] p-2 flex items-center justify-center shrink-0">
                          <img
                            src={l.packType?.imageUrl}
                            alt={l.packType?.name}
                            className="h-full object-contain"
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-1">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0E7C3A]">
                            {l.itemType === 'STICKER'
                              ? l.sticker?.album?.name || 'Figurinha'
                              : 'Pacote Fechado'}
                          </span>
                          <h3 className="font-display text-xl leading-tight mt-0.5 line-clamp-2">
                            {l.itemType === 'STICKER' ? l.sticker?.name : l.packType?.name}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-2">
                            <ClubCrest team={l.seller?.team} size={22} />
                            <span className="text-xs font-bold text-[#111315]/70 truncate">
                              @{l.seller?.username}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#111315]/10">
                          <p className="font-display text-2xl text-[#111315] flex items-center gap-1">
                            <Coins className="w-5 h-5 text-[#F9C80E]" />
                            {l.price} <span className="text-xs font-sans font-bold">{currency}</span>
                          </p>
                          {isMine ? (
                            <button
                              onClick={() => handleCancelListing(l.id)}
                              className="mt-2 w-full py-1.5 rounded-lg border-2 border-red-600 text-red-600 text-xs font-extrabold hover:bg-red-50 cursor-pointer"
                            >
                              Cancelar Meu Anúncio
                            </button>
                          ) : (
                            <button
                              onClick={() => handleBuyListing(l.id)}
                              className="mt-2 w-full comic-btn py-2 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                            >
                              Comprar Agora
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Panel: Sell Duplicates & Quick Sell */}
          <div className="lg:col-span-4 space-y-5">
            <div className="comic-card p-5 bg-[#FFFDF8]">
              <h3 className="font-display text-2xl mb-1">VENDER REPETIDAS</h3>
              <p className="text-xs text-[#111315]/65 mb-4">
                Anuncie suas figurinhas repetidas no mercado (taxa de {marketFeePercent}%) ou faça{' '}
                <strong>Venda Rápida</strong> instantânea para o sistema.
              </p>

              {myDuplicates.length === 0 ? (
                <p className="text-xs text-[#111315]/55 py-4 text-center bg-[#FAF8F2] rounded-xl">
                  Você não tem figurinhas repetidas no momento. Abra mais pacotes!
                </p>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {myDuplicates.map((dup) => {
                    const st = dup.sticker;
                    const quickVal = quickSellValues[st.rarity] ?? 20;
                    const suggestedPrice = Math.round(quickVal * 1.6);
                    return (
                      <div
                        key={dup.id}
                        className="p-3 rounded-xl bg-white border-2 border-[#111315]/20 space-y-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={st.imageUrl}
                            alt={st.name}
                            className="w-11 h-14 object-cover rounded-lg border border-[#111315]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-xs truncate">{st.name}</p>
                            <p className="text-[10px] font-extrabold text-[#0E7C3A]">
                              {RARITY_META[st.rarity as Rarity]?.label} • {dup.availableDuplicates} repetida(s)
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={5}
                            value={sellPriceMap[st.id] ?? suggestedPrice}
                            onChange={(e) =>
                              setSellPriceMap((prev) => ({
                                ...prev,
                                [st.id]: Number(e.target.value),
                              }))
                            }
                            className="w-20 px-2 py-1.5 rounded-lg border-2 border-[#111315] text-xs font-extrabold text-center"
                          />
                          <button
                            onClick={() => handleListSticker(st.id, suggestedPrice)}
                            className="flex-1 py-1.5 rounded-lg bg-[#111315] text-[#F9C80E] text-xs font-extrabold hover:bg-[#0E7C3A] hover:text-white transition cursor-pointer"
                          >
                            Anunciar
                          </button>
                          <button
                            onClick={() => handleQuickSell(st.id)}
                            title={`Venda rápida instantânea por ${quickVal} ${currency}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F9C80E] border border-[#111315] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />+{quickVal}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {myListings.length > 0 && (
              <div className="comic-card-sm p-4 bg-white">
                <h4 className="font-display text-lg mb-2">MEUS ANÚNCIOS RECENTES</h4>
                <div className="space-y-2 text-xs">
                  {myListings.slice(0, 6).map((ml) => (
                    <div
                      key={ml.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#FAF8F2]"
                    >
                      <span className="font-bold truncate pr-2">
                        {ml.sticker?.name || ml.packType?.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          ml.status === 'SOLD'
                            ? 'bg-[#0E7C3A] text-white'
                            : 'bg-[#F9C80E] text-[#111315]'
                        }`}
                      >
                        {ml.status === 'SOLD' ? `VENDIDO (${ml.price})` : `ATIVO (${ml.price})`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SISTEMA DE TROCAS (P2P) */}
      {!loading && tab === 'trocas' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Propose New Trade Builder */}
          <div className="lg:col-span-7 comic-card p-5 sm:p-6 space-y-5">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#0077B6]">
                Troca Direta Entre Colecionadores
              </span>
              <h2 className="font-display text-2xl sm:text-3xl">PROPOR NOVA TROCA</h2>
            </div>

            {/* Step 1: Select Community Trader */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider mb-1.5">
                1. Escolha o Jogador com Figurinhas Repetidas
              </label>
              <select
                value={selectedTraderId}
                onChange={(e) => {
                  setSelectedTraderId(e.target.value);
                  setRequestIds([]);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-bold"
              >
                {traders.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name} (@{tr.username}) — {tr.duplicates.length} figurinha(s) repetida(s)
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: What I offer */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                2. Ofereço (Suas Repetidas — selecione 1 ou mais)
              </label>
              {myDuplicates.length === 0 ? (
                <p className="text-xs text-[#111315]/55 bg-[#FAF8F2] p-3 rounded-xl">
                  Você precisa de figurinhas repetidas para propor uma troca.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {myDuplicates.map((d) => {
                    const checked = offerIds.includes(d.stickerId);
                    return (
                      <button
                        key={d.stickerId}
                        type="button"
                        onClick={() =>
                          setOfferIds((prev) =>
                            checked ? prev.filter((i) => i !== d.stickerId) : [...prev, d.stickerId]
                          )
                        }
                        className={`p-2 rounded-xl border-2 text-left flex items-center gap-2 transition cursor-pointer ${
                          checked
                            ? 'bg-[#0E7C3A] text-white border-[#111315] shadow-[2px_2px_0px_#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                        }`}
                      >
                        <img
                          src={d.sticker.imageUrl}
                          alt={d.sticker.name}
                          className="w-9 h-12 rounded object-cover border border-[#111315] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold truncate">{d.sticker.name}</p>
                          <p className={`text-[9px] font-bold ${checked ? 'text-[#F9C80E]' : 'text-[#111315]/55'}`}>
                            {RARITY_META[d.sticker.rarity as Rarity]?.label}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: What I request */}
            {selectedTrader && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider mb-2">
                  3. Em Troca De (Repetidas de @{selectedTrader.username})
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedTrader.duplicates.map((d: any) => {
                    const checked = requestIds.includes(d.stickerId);
                    return (
                      <button
                        key={d.stickerId}
                        type="button"
                        onClick={() =>
                          setRequestIds((prev) =>
                            checked ? prev.filter((i) => i !== d.stickerId) : [...prev, d.stickerId]
                          )
                        }
                        className={`p-2 rounded-xl border-2 text-left flex items-center gap-2 transition cursor-pointer ${
                          checked
                            ? 'bg-[#F9C80E] text-[#111315] border-[#111315] shadow-[2px_2px_0px_#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                        }`}
                      >
                        <img
                          src={d.sticker.imageUrl}
                          alt={d.sticker.name}
                          className="w-9 h-12 rounded object-cover border border-[#111315] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold truncate">{d.sticker.name}</p>
                          <p className="text-[9px] font-bold opacity-70">
                            {RARITY_META[d.sticker.rarity as Rarity]?.label}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Mensagem (Opcional)
              </label>
              <input
                value={tradeMessage}
                onChange={(e) => setTradeMessage(e.target.value)}
                placeholder="Ex: Bora fechar essa troca para completar o Brasileirão 2027?"
                className="w-full px-3.5 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-sm font-semibold"
              />
            </div>

            <button
              onClick={handleCreateTrade}
              disabled={offerIds.length === 0 || requestIds.length === 0}
              className="w-full comic-btn py-3 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[#F9C80E]" />
              ENVIAR PROPOSTA DE TROCA
            </button>
          </div>

          {/* Incoming & Outgoing Trades */}
          <div className="lg:col-span-5 space-y-5">
            <div className="comic-card p-5 bg-[#FFFDF5]">
              <h3 className="font-display text-2xl mb-3">
                PROPOSTAS RECEBIDAS ({incomingTrades.length})
              </h3>
              {incomingTrades.length === 0 ? (
                <p className="text-xs text-[#111315]/55">Nenhuma proposta recebida ainda.</p>
              ) : (
                <div className="space-y-3">
                  {incomingTrades.map((t) => (
                    <div key={t.id} className="p-3.5 rounded-xl bg-white border-2 border-[#111315] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ClubCrest team={t.proposer?.team} size={26} />
                          <span className="font-extrabold text-xs">@{t.proposer?.username}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            t.status === 'PENDING'
                              ? 'bg-[#F9C80E] text-[#111315]'
                              : t.status === 'ACCEPTED'
                                ? 'bg-[#0E7C3A] text-white'
                                : 'bg-slate-200 text-[#111315]/70'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>

                      {t.message && (
                        <p className="text-xs italic text-[#111315]/75 bg-[#FAF8F2] p-2 rounded-lg">
                          “{t.message}”
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded-lg bg-[#0E7C3A]/10 border border-[#0E7C3A]/25">
                          <p className="font-extrabold text-[#0E7C3A] uppercase text-[9px] mb-1">
                            Você Recebe:
                          </p>
                          {t.offeredStickers.map((it: any) => (
                            <p key={it.stickerId} className="font-bold truncate">
                              • {it.sticker.name}
                            </p>
                          ))}
                        </div>
                        <div className="p-2 rounded-lg bg-amber-50 border border-amber-300">
                          <p className="font-extrabold text-amber-800 uppercase text-[9px] mb-1">
                            Você Entrega:
                          </p>
                          {t.requestedStickers.map((it: any) => (
                            <p key={it.stickerId} className="font-bold truncate">
                              • {it.sticker.name}
                            </p>
                          ))}
                        </div>
                      </div>

                      {t.status === 'PENDING' && (
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => handleTradeAction(t.id, 'accept')}
                            className="flex-1 comic-btn py-2 rounded-lg bg-[#0E7C3A] text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Check className="w-4 h-4" /> Aceitar Troca
                          </button>
                          <button
                            onClick={() => handleTradeAction(t.id, 'reject')}
                            className="px-3 py-2 rounded-lg border-2 border-red-600 text-red-600 text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <X className="w-4 h-4" /> Recusar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="comic-card-sm p-5 bg-white">
              <h3 className="font-display text-xl mb-3">
                PROPOSTAS ENVIADAS ({outgoingTrades.length})
              </h3>
              {outgoingTrades.length === 0 ? (
                <p className="text-xs text-[#111315]/55">Você ainda não enviou propostas.</p>
              ) : (
                <div className="space-y-2.5">
                  {outgoingTrades.map((t) => (
                    <div key={t.id} className="p-3 rounded-xl bg-[#FAF8F2] border border-[#111315]/20 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-extrabold">Para @{t.recipient?.username}</span>
                        <span className="font-extrabold text-[10px] uppercase">{t.status}</span>
                      </div>
                      <p className="text-[#111315]/75">
                        Oferece:{' '}
                        <strong>{t.offeredStickers.map((x: any) => x.sticker.name).join(', ')}</strong>
                        {' → '}Pede:{' '}
                        <strong>{t.requestedStickers.map((x: any) => x.sticker.name).join(', ')}</strong>
                      </p>
                      {t.status === 'PENDING' && (
                        <button
                          onClick={() => handleTradeAction(t.id, 'cancel')}
                          className="mt-2 text-red-600 font-bold hover:underline cursor-pointer"
                        >
                          Cancelar Proposta
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Animated Pack Opening Modal */}
      <PackOpeningModal
        open={openingModal.open}
        packName={openingModal.packName}
        packImageUrl={openingModal.packImageUrl}
        drawn={openingModal.drawn}
        onClose={() => setOpeningModal((prev) => ({ ...prev, open: false }))}
      />
      <PromoRedeemModal
        open={promoModalOpen}
        onClose={() => {
          setPromoModalOpen(false);
          loadAll();
        }}
      />
    </div>
  );
};
