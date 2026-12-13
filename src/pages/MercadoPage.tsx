import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  Package,
  Repeat,
  Store,
  Coins,
  Tag,
  Check,
  X,
  Send,
  Zap,
  Gift,
  Clock,
  Search,
  Users,
  UserPlus,
  Copy,
  AlertTriangle,
  Lock,
  Star,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { StickerCard } from '../components/StickerCard';
import { ClubCrest } from '../components/ClubVisuals';
import { PackOpeningModal, type DrawnStickerResult } from '../components/PackOpeningModal';
import { PromoRedeemModal } from '../components/PromoRedeemModal';
import { RARITY_META, STICKER_CATEGORIES, SUGGESTED_STICKER_PRICES, type PackType, type Rarity } from '../types';

type TabKey = 'loja' | 'inventario' | 'mercado' | 'trocas';

export const MercadoPage: React.FC = () => {
  const { user, config, updateCoins, refreshMe, notify } = useApp();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'loja';
  const [tab, setTab] = useState<TabKey>(
    ['loja', 'inventario', 'mercado', 'trocas'].includes(initialTab) ? initialTab : 'loja'
  );
  const [loading, setLoading] = useState(true);

  // Store & Inventory
  const [storePacks, setStorePacks] = useState<PackType[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
  const [packBuyQtyMap, setPackBuyQtyMap] = useState<Record<string, number>>({});
  const [promoModalOpen, setPromoModalOpen] = useState(false);

  // Pack Opening Modal State (does NOT redeem until user clicks Resgatar inside modal)
  const [openingModal, setOpeningModal] = useState<{
    open: boolean;
    packTypeId: string;
    packName: string;
    packImageUrl: string;
    albumCoverUrl?: string;
    rarityWeights?: Record<string, number>;
    drawn: DrawnStickerResult[];
  }>({ open: false, packTypeId: '', packName: '', packImageUrl: '', drawn: [] });

  // Marketplace
  const [listings, setListings] = useState<any[]>([]);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [myDuplicates, setMyDuplicates] = useState<any[]>([]);
  const [myStickers, setMyStickers] = useState<any[]>([]);
  const [sellScope, setSellScope] = useState<'DUP' | 'ALL'>('DUP');
  const [albumsList, setAlbumsList] = useState<Array<{ id: string; name: string }>>([]);
  const [marketFeePercent, setMarketFeePercent] = useState(5);
  const [quickSellValues, setQuickSellValues] = useState<Record<string, number>>({});
  const [marketFilter, setMarketFilter] = useState<'ALL' | 'STICKER' | 'PACK'>('ALL');
  const [marketSearch, setMarketSearch] = useState(() => searchParams.get('search') || '');
  const [marketAlbumId, setMarketAlbumId] = useState(() => searchParams.get('albumId') || 'ALL');
  const [marketRarity, setMarketRarity] = useState('ALL');
  const [marketCategory, setMarketCategory] = useState('ALL');
  const [marketPage, setMarketPage] = useState(1);
  const [dupPage, setDupPage] = useState(1);
  const [sellPriceMap, setSellPriceMap] = useState<Record<string, number>>({});
  const [packSellPriceMap, setPackSellPriceMap] = useState<Record<string, number>>({});

  // Unique sticker sale confirmation with password
  const [uniqueSellModal, setUniqueSellModal] = useState<{
    mode: 'LIST' | 'QUICK';
    sticker: any;
    price?: number;
  } | null>(null);
  const [uniquePassword, setUniquePassword] = useState('');
  const [uniqueBusy, setUniqueBusy] = useState(false);

  // Trades & Friends
  const [incomingTrades, setIncomingTrades] = useState<any[]>([]);
  const [outgoingTrades, setOutgoingTrades] = useState<any[]>([]);
  const [availableTradeStickers, setAvailableTradeStickers] = useState<any[]>([]);
  const [traders, setTraders] = useState<any[]>([]);
  const [recipientId, setRecipientId] = useState<string>(() => searchParams.get('recipientId') || 'AUTO');
  const [offerIds, setOfferIds] = useState<string[]>([]);
  const [requestIds, setRequestIds] = useState<string[]>(() => {
    const reqId = searchParams.get('requestStickerId');
    return reqId ? [reqId] : [];
  });
  const [tradeMessage, setTradeMessage] = useState('');
  const [tradeSearch, setTradeSearch] = useState(() =>
    searchParams.get('tab') === 'trocas' ? searchParams.get('search') || '' : ''
  );
  const [tradeAlbumId, setTradeAlbumId] = useState('ALL');
  const [tradeRarity, setTradeRarity] = useState('ALL');
  const [tradeCategory, setTradeCategory] = useState('ALL');
  const [offerPage, setOfferPage] = useState(1);
  const [requestPage, setRequestPage] = useState(1);

  // Friends state
  const [myTag, setMyTag] = useState('');
  const [friends, setFriends] = useState<any[]>([]);
  const [incomingFriendReqs, setIncomingFriendReqs] = useState<any[]>([]);
  const [friendTagInput, setFriendTagInput] = useState('');
  const [addingFriend, setAddingFriend] = useState(false);

  // Confirmation Modal before buying / selling / trading
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAll = async () => {
    try {
      const [storeRes, marketRes, tradesRes, friendsRes] = await Promise.all([
        api('/api/packs/store'),
        api('/api/market/listings'),
        api('/api/trades'),
        api('/api/friends'),
      ]);

      setStorePacks(storeRes.packs || []);
      setInventory(storeRes.inventory || []);

      setListings(marketRes.listings || []);
      setMyListings(marketRes.myListings || []);
      setMyDuplicates(marketRes.myDuplicates || []);
      setMyStickers(marketRes.myStickers || []);
      setAlbumsList(marketRes.albums || []);
      setMarketFeePercent(marketRes.marketFeePercent ?? 5);
      setQuickSellValues(marketRes.quickSellValues || {});

      setIncomingTrades(tradesRes.incoming || []);
      setOutgoingTrades(tradesRes.outgoing || []);
      setAvailableTradeStickers(tradesRes.availableTradeStickers || []);
      setTraders(tradesRes.traders || []);

      setMyTag(friendsRes.myTag || '');
      setFriends(friendsRes.friends || []);
      setIncomingFriendReqs(friendsRes.incomingRequests || []);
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
  const handleBuyPack = async (pack: PackType, quantity = 1) => {
    setBuyingPackId(pack.id);
    try {
      const res = await api('/api/packs/buy', {
        method: 'POST',
        body: JSON.stringify({ packTypeId: pack.id, quantity }),
      });
      updateCoins(res.coins);
      notify(`${quantity}x ${pack.name} adicionado(s) ao seu inventário!`);
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao comprar pacote.', 'error');
    } finally {
      setBuyingPackId(null);
    }
  };

  // Just open the modal in sealed state; only redeem when user clicks Resgatar inside modal!
  const handleOpenPack = (invItem: any) => {
    setOpeningModal({
      open: true,
      packTypeId: invItem.packTypeId,
      packName: invItem.packType.name,
      packImageUrl: invItem.packType.imageUrl,
      albumCoverUrl: invItem.packType.album?.coverUrl || '',
      rarityWeights: invItem.packType.rarityWeights,
      drawn: [],
    });
  };

  const handleConfirmRedeemPack = async (): Promise<DrawnStickerResult[] | null> => {
    if (!openingModal.packTypeId) return null;
    try {
      const res = await api<{ drawn: DrawnStickerResult[] }>('/api/packs/open', {
        method: 'POST',
        body: JSON.stringify({ packTypeId: openingModal.packTypeId }),
      });
      await Promise.all([loadAll(), refreshMe()]);
      return res.drawn;
    } catch (err: any) {
      notify(err.message || 'Erro ao abrir pacote.', 'error');
      return null;
    }
  };

  const handleQuickSellPack = async (invItem: any) => {
    try {
      const res = await api<{ earned: number; coins: number; packName: string }>('/api/packs/quick-sell', {
        method: 'POST',
        body: JSON.stringify({ packTypeId: invItem.packTypeId, quantity: 1 }),
      });
      updateCoins(res.coins);
      notify(`Pacote "${res.packName}" vendido por +${res.earned} ${config?.currencySymbol || 'FUT'}!`);
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao vender pacote.', 'error');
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

  const handleListSticker = async (
    stickerId: string,
    defaultPrice: number,
    isUnique = false,
    stickerObj?: any,
    password?: string
  ) => {
    const price = Number(sellPriceMap[stickerId] || defaultPrice);
    if (isUnique && !password) {
      setUniqueSellModal({ mode: 'LIST', sticker: stickerObj, price });
      setUniquePassword('');
      return;
    }
    try {
      await api('/api/market/list-sticker', {
        method: 'POST',
        body: JSON.stringify({
          stickerId,
          price,
          ...(isUnique ? { confirmUnique: true, password } : {}),
        }),
      });
      notify(`Figurinha anunciada por ${price} moedas!`);
      setUniqueSellModal(null);
      setUniquePassword('');
      await Promise.all([loadAll(), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro ao anunciar figurinha.', 'error');
    }
  };

  const handleQuickSell = async (
    stickerId: string,
    isUnique = false,
    stickerObj?: any,
    password?: string
  ) => {
    if (isUnique && !password) {
      setUniqueSellModal({ mode: 'QUICK', sticker: stickerObj });
      setUniquePassword('');
      return;
    }
    try {
      const res = await api('/api/market/quick-sell', {
        method: 'POST',
        body: JSON.stringify({
          stickerId,
          quantity: 1,
          ...(isUnique ? { confirmUnique: true, password } : {}),
        }),
      });
      updateCoins(res.coins);
      notify(`Venda rápida concluída! +${res.earned} moedas.`);
      setUniqueSellModal(null);
      setUniquePassword('');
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
    if (offerIds.length === 0 || requestIds.length === 0) {
      notify('Escolha pelo menos 1 figurinha sua e 1 figurinha desejada!', 'error');
      return;
    }
    try {
      await api('/api/trades', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: recipientId || 'AUTO',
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

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendTagInput.trim()) return;
    setAddingFriend(true);
    try {
      const res = await api<{ message: string }>('/api/friends/request', {
        method: 'POST',
        body: JSON.stringify({ tagOrUsername: friendTagInput.trim() }),
      });
      notify(res.message || 'Solicitação enviada!');
      setFriendTagInput('');
      await loadAll();
    } catch (err: any) {
      notify(err.message || 'Erro ao adicionar amigo.', 'error');
    } finally {
      setAddingFriend(false);
    }
  };

  const handleFriendAction = async (friendshipId: string, action: 'accept' | 'reject') => {
    try {
      await api(`/api/friends/${friendshipId}/${action}`, { method: 'POST' });
      notify(action === 'accept' ? 'Amizade aceita! Agora vocês podem trocar direto.' : 'Solicitação recusada.', 'info');
      await loadAll();
    } catch (err: any) {
      notify(err.message || 'Erro ao responder solicitação.', 'error');
    }
  };

  const copyShareTag = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    notify(`${label} copiado para a área de transferência!`);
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
  const currency = config?.currencySymbol || 'FUT';

  const allCategories = Array.from(
    new Set([
      ...STICKER_CATEGORIES,
      ...listings.map((l) => l.sticker?.category).filter(Boolean),
      ...availableTradeStickers.map((t) => t.sticker?.category).filter(Boolean),
    ])
  );

  const filteredListings = listings.filter((l) => {
    if (marketFilter !== 'ALL' && l.itemType !== marketFilter) return false;
    const q = marketSearch.trim().toLowerCase();
    const itemName = (l.sticker?.name || l.packType?.name || '').toLowerCase();
    if (q && !itemName.includes(q)) return false;

    const albId = l.sticker?.albumId || l.packType?.albumId || '';
    if (marketAlbumId !== 'ALL' && albId !== marketAlbumId) return false;

    if (marketRarity !== 'ALL' && l.sticker?.rarity !== marketRarity) return false;
    if (marketCategory !== 'ALL' && l.sticker?.category !== marketCategory) return false;
    return true;
  });

  const MARKET_PAGE_SIZE = 8;
  const marketTotalPages = Math.max(1, Math.ceil(filteredListings.length / MARKET_PAGE_SIZE));
  const safeMarketPage = Math.min(marketPage, marketTotalPages);
  const pagedListings = filteredListings.slice(
    (safeMarketPage - 1) * MARKET_PAGE_SIZE,
    safeMarketPage * MARKET_PAGE_SIZE
  );

  const sellSourceList = sellScope === 'ALL' ? myStickers : myDuplicates;
  const DUP_PAGE_SIZE = 6;
  const dupTotalPages = Math.max(1, Math.ceil(sellSourceList.length / DUP_PAGE_SIZE));
  const safeDupPage = Math.min(dupPage, dupTotalPages);
  const pagedDuplicates = sellSourceList.slice(
    (safeDupPage - 1) * DUP_PAGE_SIZE,
    safeDupPage * DUP_PAGE_SIZE
  );

  const selectedTrader = recipientId !== 'AUTO' ? traders.find((t) => t.id === recipientId) : null;
  const requestPool = selectedTrader
    ? (selectedTrader.duplicates || []).map((d: any) => ({
        sticker: d.sticker,
        availableCount: d.availableDuplicates,
      }))
    : availableTradeStickers;

  const filteredOfferDuplicates = myDuplicates.filter((d) => {
    const st = d.sticker;
    const q = tradeSearch.trim().toLowerCase();
    if (q && !st.name.toLowerCase().includes(q)) return false;
    if (tradeAlbumId !== 'ALL' && st.albumId !== tradeAlbumId) return false;
    if (tradeRarity !== 'ALL' && st.rarity !== tradeRarity) return false;
    if (tradeCategory !== 'ALL' && st.category !== tradeCategory) return false;
    return true;
  });

  const filteredRequestStickers = requestPool.filter((entry: any) => {
    const st = entry.sticker;
    const q = tradeSearch.trim().toLowerCase();
    if (q && !st.name.toLowerCase().includes(q)) return false;
    if (tradeAlbumId !== 'ALL' && st.albumId !== tradeAlbumId) return false;
    if (tradeRarity !== 'ALL' && st.rarity !== tradeRarity) return false;
    if (tradeCategory !== 'ALL' && st.category !== tradeCategory) return false;
    return true;
  });

  const TRADE_PAGE_SIZE = 9;
  const offerTotalPages = Math.max(1, Math.ceil(filteredOfferDuplicates.length / TRADE_PAGE_SIZE));
  const safeOfferPage = Math.min(offerPage, offerTotalPages);
  const pagedOffers = filteredOfferDuplicates.slice(
    (safeOfferPage - 1) * TRADE_PAGE_SIZE,
    safeOfferPage * TRADE_PAGE_SIZE
  );

  const requestTotalPages = Math.max(1, Math.ceil(filteredRequestStickers.length / TRADE_PAGE_SIZE));
  const safeRequestPage = Math.min(requestPage, requestTotalPages);
  const pagedRequests = filteredRequestStickers.slice(
    (safeRequestPage - 1) * TRADE_PAGE_SIZE,
    safeRequestPage * TRADE_PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
            <Zap className="w-4 h-4" /> Economia 100% Virtual • Transações Atômicas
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

              {(() => {
                const buyQty = Math.max(1, Math.min(20, packBuyQtyMap[pack.id] ?? 1));
                const totalCost = pack.price * buyQty;
                return (
                  <div className="mt-5 space-y-2.5">
                    <div className="flex items-center justify-between bg-[#FAF8F2] border-2 border-[#111315]/20 rounded-xl px-3 py-1.5">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#111315]/70">
                        Quantidade:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPackBuyQtyMap((prev) => ({
                              ...prev,
                              [pack.id]: Math.max(1, buyQty - 1),
                            }))
                          }
                          className="w-7 h-7 rounded-lg border-2 border-[#111315] bg-white hover:bg-[#F9C80E] font-extrabold text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={buyQty}
                          onChange={(e) =>
                            setPackBuyQtyMap((prev) => ({
                              ...prev,
                              [pack.id]: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                            }))
                          }
                          className="w-12 text-center font-extrabold text-sm bg-white border-2 border-[#111315] rounded-lg py-0.5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPackBuyQtyMap((prev) => ({
                              ...prev,
                              [pack.id]: Math.min(20, buyQty + 1),
                            }))
                          }
                          className="w-7 h-7 rounded-lg border-2 border-[#111315] bg-white hover:bg-[#F9C80E] font-extrabold text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setConfirmAction({
                          title: 'Confirmar Compra de Pacote',
                          description: `Deseja comprar ${buyQty}x "${pack.name}" por ${totalCost} ${currency}?`,
                          confirmLabel: `Confirmar Compra (${totalCost} ${currency})`,
                          onConfirm: () => handleBuyPack(pack, buyQty),
                        })
                      }
                      disabled={buyingPackId === pack.id}
                      className="w-full comic-btn py-3 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Coins className="w-5 h-5 text-[#F9C80E]" />
                      {buyingPackId === pack.id
                        ? 'COMPRANDO...'
                        : `COMPRAR ${buyQty}x POR ${totalCost} ${currency}`}
                    </button>
                  </div>
                );
              })()}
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
                      <Zap className="w-5 h-5" />
                      ABRIR PACOTE AGORA!
                    </button>

                    <div className="space-y-2 pt-2 border-t border-[#111315]/10">
                      <button
                        type="button"
                        onClick={() => {
                          const quickVal = Math.max(5, Math.round(item.packType.price * 0.7));
                          setConfirmAction({
                            title: 'Vender Pacote Fechado',
                            description: `Vender 1x "${item.packType.name}" imediatamente para o sistema por +${quickVal} ${currency}?`,
                            confirmLabel: `Confirmar Venda (+${quickVal} ${currency})`,
                            onConfirm: () => handleQuickSellPack(item),
                          });
                        }}
                        className="w-full py-2 rounded-xl bg-[#0E7C3A]/10 border-2 border-[#0E7C3A] text-[#0E7C3A] hover:bg-[#0E7C3A] hover:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Vender Rápido (+{Math.max(5, Math.round(item.packType.price * 0.7))} {currency})
                      </button>

                      <div className="flex items-center gap-2">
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
                          onClick={() => {
                            const price = Number(packSellPriceMap[item.packTypeId] || Math.round(item.packType.price * 0.9));
                            setConfirmAction({
                              title: 'Anunciar Pacote no Mercado',
                              description: `Colocar 1x "${item.packType.name}" à venda no Mercado por ${price} ${currency}?`,
                              confirmLabel: 'Confirmar Anúncio',
                              onConfirm: () => handleListPack(item),
                            });
                          }}
                          className="flex-1 comic-btn py-2 rounded-xl bg-white hover:bg-[#FAF8F2] text-xs font-extrabold cursor-pointer"
                        >
                          Anunciar no Mercado
                        </button>
                      </div>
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
              <h2 className="font-display text-2xl sm:text-3xl">MERCADO & OFERTAS</h2>
              <div className="flex gap-1.5">
                {(['ALL', 'STICKER', 'PACK'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setMarketFilter(f);
                      setMarketPage(1);
                    }}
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

            {/* Market Filters (NO user filter — filter by search, album, rarity, category) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-white border-2 border-[#111315]">
              <div className="relative col-span-2 sm:col-span-1">
                <Search className="w-3.5 h-3.5 text-[#111315]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={marketSearch}
                  onChange={(e) => {
                    setMarketSearch(e.target.value);
                    setMarketPage(1);
                  }}
                  placeholder="Buscar figurinha..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-[#FAF8F2] text-xs font-bold"
                />
              </div>
              <select
                value={marketAlbumId}
                onChange={(e) => {
                  setMarketAlbumId(e.target.value);
                  setMarketPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-[#FAF8F2] text-xs font-extrabold"
              >
                <option value="ALL">Todos os Álbuns</option>
                {albumsList.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                value={marketRarity}
                onChange={(e) => {
                  setMarketRarity(e.target.value);
                  setMarketPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-[#FAF8F2] text-xs font-extrabold"
              >
                <option value="ALL">Todas Raridades</option>
                {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                  <option key={r} value={r}>
                    {RARITY_META[r].label}
                  </option>
                ))}
              </select>
              <select
                value={marketCategory}
                onChange={(e) => {
                  setMarketCategory(e.target.value);
                  setMarketPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-[#FAF8F2] text-xs font-extrabold"
              >
                <option value="ALL">Todas Categorias</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {pagedListings.length === 0 ? (
              <div className="comic-card p-8 text-center text-sm text-[#111315]/60">
                Nenhum anúncio ativo neste filtro no momento.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  {pagedListings.map((l) => {
                    const isMine = !l.isAdminListing && l.sellerId === user.id;
                    const itemTitle = l.itemType === 'STICKER' ? l.sticker?.name : l.packType?.name;
                    const expLabel = l.expiresAt
                      ? (() => {
                          const ms = new Date(l.expiresAt).getTime() - Date.now();
                          if (ms <= 0) return 'Expirado';
                          const h = Math.floor(ms / 3600000);
                          return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h`;
                        })()
                      : null;

                    return (
                      <div
                        key={l.id}
                        className={`comic-card-sm p-4 flex gap-3.5 items-center relative ${
                          l.isOfficialPromo ? 'bg-[#FFFBEF] border-[#F9C80E]' : 'bg-white'
                        }`}
                      >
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
                            <div className="flex flex-wrap items-center gap-1 mb-1">
                              {(l.isOfficialPromo || l.promoLabel) && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] border border-[#111315] text-[9px] font-extrabold uppercase">
                                  {l.promoLabel || 'PROMOÇÃO'}
                                </span>
                              )}
                              {expLabel && (
                                <span className="px-2 py-0.5 rounded-full bg-[#111315] text-white text-[9px] font-bold inline-flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5 text-[#F9C80E]" /> {expLabel}
                                </span>
                              )}
                            </div>

                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0E7C3A]">
                              {l.itemType === 'STICKER'
                                ? `${l.sticker?.album?.name || 'Figurinha'} • ${l.sticker?.category || ''}`
                                : 'Pacote Fechado'}
                            </span>
                            <h3 className="font-display text-xl leading-tight mt-0.5 line-clamp-2">
                              {itemTitle}
                            </h3>
                            {!l.isAdminListing ? (
                              <div className="flex items-center gap-1.5 mt-1.5">
                                <ClubCrest team={l.seller?.team} size={20} />
                                <span className="text-xs font-bold text-[#111315]/70 truncate">
                                  @{l.seller?.username}
                                </span>
                              </div>
                            ) : (
                              <p className="text-[11px] font-extrabold text-[#0E7C3A] mt-1">
                                Oferta Oficial • Estoque: {l.quantity}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#111315]/10">
                            <p className="font-display text-2xl text-[#111315] flex items-center gap-1.5">
                              <Coins className="w-5 h-5 text-[#F9C80E]" />
                              {l.originalPrice && (
                                <span className="text-sm line-through text-[#111315]/45 font-sans">
                                  {l.originalPrice}
                                </span>
                              )}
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
                                onClick={() =>
                                  setConfirmAction({
                                    title: 'Confirmar Compra no Mercado',
                                    description: `Deseja comprar "${itemTitle}" por ${l.price} ${currency}?`,
                                    confirmLabel: `Confirmar Compra (${l.price} ${currency})`,
                                    onConfirm: () => handleBuyListing(l.id),
                                  })
                                }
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

                {marketTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={safeMarketPage <= 1}
                      onClick={() => setMarketPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      ← Anterior
                    </button>
                    <span className="text-xs font-extrabold px-2">
                      Página {safeMarketPage} de {marketTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeMarketPage >= marketTotalPages}
                      onClick={() => setMarketPage((p) => Math.min(marketTotalPages, p + 1))}
                      className="px-3 py-1.5 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      Próxima →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Sell Duplicates & Unique Stickers */}
          <div className="lg:col-span-4 space-y-5">
            <div className="comic-card p-5 bg-[#FFFDF8]">
              <h3 className="font-display text-2xl mb-1">VENDER FIGURINHAS</h3>
              <p className="text-xs text-[#111315]/65 mb-3">
                Anuncie no mercado (taxa de {marketFeePercent}%) ou faça{' '}
                <strong>Venda Rápida</strong>. Vender sua única cópia exige senha.
              </p>

              <div className="grid grid-cols-2 gap-1.5 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setSellScope('DUP');
                    setDupPage(1);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer transition ${
                    sellScope === 'DUP'
                      ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                      : 'bg-white border-[#111315]/20'
                  }`}
                >
                  Repetidas ({myDuplicates.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSellScope('ALL');
                    setDupPage(1);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer transition ${
                    sellScope === 'ALL'
                      ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                      : 'bg-white border-[#111315]/20'
                  }`}
                >
                  Todas ({myStickers.length})
                </button>
              </div>

              {sellSourceList.length === 0 ? (
                <p className="text-xs text-[#111315]/55 py-4 text-center bg-[#FAF8F2] rounded-xl">
                  {sellScope === 'DUP'
                    ? 'Você não tem figurinhas repetidas no momento.'
                    : 'Você ainda não possui figurinhas no álbum.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {pagedDuplicates.map((dup) => {
                    const st = dup.sticker;
                    const isUnique = dup.quantity <= 1;
                    const quickVal = quickSellValues[st.rarity] ?? 20;
                    const suggestedPrice = SUGGESTED_STICKER_PRICES[st.rarity as Rarity] ?? 150;
                    return (
                      <div
                        key={dup.id}
                        className={`p-3 rounded-xl bg-white border-2 space-y-2.5 ${
                          isUnique ? 'border-amber-400' : 'border-[#111315]/20'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={st.imageUrl}
                            alt={st.name}
                            className="w-11 h-14 object-cover rounded-lg border border-[#111315]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-xs truncate">{st.name}</p>
                              {isUnique && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold shrink-0">
                                  ÚNICA
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-extrabold text-[#0E7C3A]">
                              {RARITY_META[st.rarity as Rarity]?.label} •{' '}
                              {isUnique ? '1 cópia no álbum' : `${dup.availableDuplicates} repetida(s)`}
                            </p>
                            <p className="text-[10px] font-bold text-[#111315]/60">
                              Preço sugerido: {suggestedPrice} {currency}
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
                            onClick={() => handleListSticker(st.id, suggestedPrice, isUnique, st)}
                            className="flex-1 py-1.5 rounded-lg bg-[#111315] text-[#F9C80E] text-xs font-extrabold hover:bg-[#0E7C3A] hover:text-white transition cursor-pointer"
                          >
                            Anunciar
                          </button>
                          <button
                            onClick={() => handleQuickSell(st.id, isUnique, st)}
                            title={`Venda rápida instantânea por ${quickVal} ${currency}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F9C80E] border border-[#111315] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />+{quickVal}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {dupTotalPages > 1 && (
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        disabled={safeDupPage <= 1}
                        onClick={() => setDupPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg border border-[#111315] bg-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        ← Anterior
                      </button>
                      <span className="text-[11px] font-extrabold">
                        {safeDupPage}/{dupTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeDupPage >= dupTotalPages}
                        onClick={() => setDupPage((p) => Math.min(dupTotalPages, p + 1))}
                        className="px-2.5 py-1 rounded-lg border border-[#111315] bg-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Próxima →
                      </button>
                    </div>
                  )}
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

            {/* Step 1: Recipient (Specific Player / Friend or Auto) + Filters */}
            <div className="p-3 rounded-xl bg-[#00B4D8]/10 border-2 border-[#0077B6]/30 space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#0077B6]">
                Destinatário da Oferta / Troca Direta
              </label>
              <select
                value={recipientId}
                onChange={(e) => {
                  setRecipientId(e.target.value);
                  setRequestIds([]);
                  setRequestPage(1);
                }}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-xs sm:text-sm font-extrabold"
              >
                <option value="AUTO">Automático (qualquer colecionador com a figurinha)</option>
                {traders.filter((t) => t.isFriend).length > 0 && (
                  <optgroup label="★ Grupo de Amigos">
                    {traders
                      .filter((t) => t.isFriend)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          ★ {t.name} (@{t.username}) — {t.duplicates?.length || 0} repetida(s)
                        </option>
                      ))}
                  </optgroup>
                )}
                {traders.filter((t) => !t.isFriend).length > 0 && (
                  <optgroup label="Outros Colecionadores">
                    {traders
                      .filter((t) => !t.isFriend)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} (@{t.username}) — {t.duplicates?.length || 0} repetida(s)
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-[#FAF8F2] border-2 border-[#111315]/25">
              <div className="relative col-span-2 sm:col-span-1">
                <Search className="w-3.5 h-3.5 text-[#111315]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={tradeSearch}
                  onChange={(e) => {
                    setTradeSearch(e.target.value);
                    setOfferPage(1);
                    setRequestPage(1);
                  }}
                  placeholder="Buscar figurinha..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-bold"
                />
              </div>
              <select
                value={tradeAlbumId}
                onChange={(e) => {
                  setTradeAlbumId(e.target.value);
                  setOfferPage(1);
                  setRequestPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-extrabold"
              >
                <option value="ALL">Todos Álbuns</option>
                {albumsList.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                value={tradeRarity}
                onChange={(e) => {
                  setTradeRarity(e.target.value);
                  setOfferPage(1);
                  setRequestPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-extrabold"
              >
                <option value="ALL">Todas Raridades</option>
                {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                  <option key={r} value={r}>
                    {RARITY_META[r].label}
                  </option>
                ))}
              </select>
              <select
                value={tradeCategory}
                onChange={(e) => {
                  setTradeCategory(e.target.value);
                  setOfferPage(1);
                  setRequestPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#111315]/30 bg-white text-xs font-extrabold"
              >
                <option value="ALL">Todas Categorias</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: What I offer (Paginated) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-extrabold uppercase tracking-wider">
                  1. Ofereço (Suas Repetidas — selecione 1 ou mais)
                </label>
                {offerTotalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safeOfferPage <= 1}
                      onClick={() => setOfferPage((p) => Math.max(1, p - 1))}
                      className="px-2 py-0.5 rounded border border-[#111315] text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      ←
                    </button>
                    <span className="text-[11px] font-extrabold">
                      {safeOfferPage}/{offerTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeOfferPage >= offerTotalPages}
                      onClick={() => setOfferPage((p) => Math.min(offerTotalPages, p + 1))}
                      className="px-2 py-0.5 rounded border border-[#111315] text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      →
                    </button>
                  </div>
                )}
              </div>
              {pagedOffers.length === 0 ? (
                <p className="text-xs text-[#111315]/55 bg-[#FAF8F2] p-3 rounded-xl">
                  Nenhuma figurinha repetida encontrada neste filtro.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {pagedOffers.map((d) => {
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

            {/* Step 3: What I request (Filtered & Paginated across all available collectors) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-extrabold uppercase tracking-wider">
                  2. Quero Receber{' '}
                  {selectedTrader
                    ? `(Repetidas de @${selectedTrader.username})`
                    : '(Disponíveis na Comunidade)'}
                </label>
                {requestTotalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safeRequestPage <= 1}
                      onClick={() => setRequestPage((p) => Math.max(1, p - 1))}
                      className="px-2 py-0.5 rounded border border-[#111315] text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      ←
                    </button>
                    <span className="text-[11px] font-extrabold">
                      {safeRequestPage}/{requestTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeRequestPage >= requestTotalPages}
                      onClick={() => setRequestPage((p) => Math.min(requestTotalPages, p + 1))}
                      className="px-2 py-0.5 rounded border border-[#111315] text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      →
                    </button>
                  </div>
                )}
              </div>
              {pagedRequests.length === 0 ? (
                <p className="text-xs text-[#111315]/55 bg-[#FAF8F2] p-3 rounded-xl">
                  Nenhuma figurinha disponível para troca neste filtro.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {pagedRequests.map((entry: any) => {
                    const st = entry.sticker;
                    const checked = requestIds.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          setRequestIds((prev) =>
                            checked ? prev.filter((i) => i !== st.id) : [...prev, st.id]
                          )
                        }
                        className={`p-2 rounded-xl border-2 text-left flex items-center gap-2 transition cursor-pointer ${
                          checked
                            ? 'bg-[#F9C80E] text-[#111315] border-[#111315] shadow-[2px_2px_0px_#111315]'
                            : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                        }`}
                      >
                        <img
                          src={st.imageUrl}
                          alt={st.name}
                          className="w-9 h-12 rounded object-cover border border-[#111315] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold truncate">{st.name}</p>
                          <p className="text-[9px] font-bold opacity-70">
                            {RARITY_META[st.rarity as Rarity]?.label} • {entry.availableCount} disp.
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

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
              onClick={() =>
                setConfirmAction({
                  title: 'Confirmar Proposta de Troca',
                  description: `Você está oferecendo ${offerIds.length} figurinha(s) repetida(s) em troca de ${requestIds.length} figurinha(s). Enviar proposta?`,
                  confirmLabel: 'Confirmar & Enviar Troca',
                  onConfirm: handleCreateTrade,
                })
              }
              disabled={offerIds.length === 0 || requestIds.length === 0}
              className="w-full comic-btn py-3 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[#F9C80E]" />
              ENVIAR PROPOSTA DE TROCA
            </button>
          </div>

          {/* Incoming & Outgoing Trades + Grupo de Amigos */}
          <div className="lg:col-span-5 space-y-5">
            {/* Grupo de Amigos & TAG de Compartilhamento */}
            <div className="comic-card p-5 bg-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-2xl flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#0E7C3A]" />
                  GRUPO DE AMIGOS
                </h3>
                {myTag && (
                  <button
                    type="button"
                    onClick={() => copyShareTag(myTag, 'Sua TAG')}
                    className="px-2.5 py-1 rounded-lg bg-[#111315] text-[#F9C80E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    title="Clique para copiar sua TAG de compartilhamento"
                  >
                    TAG: {myTag} <Copy className="w-3 h-3" />
                  </button>
                )}
              </div>

              {myTag && user && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF8F2] border border-[#111315]/15 text-[11px]">
                  <span className="font-semibold text-[#111315]/75">
                    Compartilhe sua TAG <strong>{myTag}</strong> ou link para receber solicitações:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyShareTag(
                        `${window.location.origin}/clube/${user.username}?addFriend=${myTag}`,
                        'Link de convite'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#0E7C3A] text-white font-extrabold cursor-pointer"
                  >
                    Copiar Link
                  </button>
                </div>
              )}

              <form onSubmit={handleAddFriend} className="flex gap-2">
                <input
                  value={friendTagInput}
                  onChange={(e) => setFriendTagInput(e.target.value)}
                  placeholder="Adicionar por TAG (FUT-...) ou @usuario"
                  className="flex-1 px-3 py-1.5 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs font-bold"
                />
                <button
                  type="submit"
                  disabled={addingFriend || !friendTagInput.trim()}
                  className="comic-btn px-3 py-1.5 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add
                </button>
              </form>

              {incomingFriendReqs.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0077B6]">
                    Solicitações Pendentes ({incomingFriendReqs.length})
                  </p>
                  {incomingFriendReqs.map((reqItem) => (
                    <div
                      key={reqItem.friendshipId}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#00B4D8]/10 border border-[#0077B6]/30 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold truncate">{reqItem.user.name}</p>
                        <p className="text-[10px] text-[#111315]/60">@{reqItem.user.username}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleFriendAction(reqItem.friendshipId, 'accept')}
                          className="px-2.5 py-1 rounded-lg bg-[#0E7C3A] text-white font-extrabold text-[11px] cursor-pointer"
                        >
                          Aceitar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFriendAction(reqItem.friendshipId, 'reject')}
                          className="px-2 py-1 rounded-lg border border-red-600 text-red-600 font-bold text-[11px] cursor-pointer"
                        >
                          Recusar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {friends.length === 0 ? (
                <p className="text-xs text-[#111315]/55">
                  Nenhum amigo adicionado ainda. Use a TAG acima para montar seu Grupo de Amigos!
                </p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {friends.map((fr) => (
                    <div
                      key={fr.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF8F2] border border-[#111315]/15 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ClubCrest team={fr.team} size={28} />
                        <div className="min-w-0">
                          <Link
                            to={`/clube/${fr.username}`}
                            className="font-extrabold truncate hover:text-[#0E7C3A] block"
                          >
                            {fr.name}
                          </Link>
                          <p className="text-[10px] text-[#111315]/60">
                            @{fr.username} • {fr.uniqueStickersCount} cartas
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRecipientId(fr.id);
                          setRequestIds([]);
                          setRequestPage(1);
                          notify(`Selecionado @${fr.username} para troca direta!`);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer shrink-0 ${
                          recipientId === fr.id
                            ? 'bg-[#0E7C3A] text-white'
                            : 'bg-[#111315] text-[#F9C80E] hover:bg-[#0E7C3A] hover:text-white'
                        }`}
                      >
                        <Star className="w-3 h-3 inline mr-1" />
                        Trocar Direto
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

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
                            onClick={() =>
                              setConfirmAction({
                                title: 'Confirmar Troca',
                                description: `Aceitar a troca com @${t.proposer?.username}? As figurinhas serão transferidas imediatamente.`,
                                confirmLabel: 'Confirmar Troca',
                                onConfirm: () => handleTradeAction(t.id, 'accept'),
                              })
                            }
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
        albumCoverUrl={openingModal.albumCoverUrl}
        rarityWeights={openingModal.rarityWeights}
        drawn={openingModal.drawn}
        onOpenPack={handleConfirmRedeemPack}
        onClose={() => setOpeningModal((prev) => ({ ...prev, open: false, drawn: [] }))}
      />

      {/* Unique Sticker Sale Confirmation Modal (with Password) */}
      {uniqueSellModal && (
        <div
          className="fixed inset-0 z-[60] bg-[#111315]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !uniqueBusy && setUniqueSellModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setUniqueBusy(true);
              try {
                if (uniqueSellModal.mode === 'LIST') {
                  await handleListSticker(
                    uniqueSellModal.sticker.id,
                    uniqueSellModal.price || 100,
                    true,
                    uniqueSellModal.sticker,
                    uniquePassword
                  );
                } else {
                  await handleQuickSell(
                    uniqueSellModal.sticker.id,
                    true,
                    uniqueSellModal.sticker,
                    uniquePassword
                  );
                }
              } finally {
                setUniqueBusy(false);
              }
            }}
            className="w-full max-w-md comic-card bg-[#FAF8F2] p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 border-2 border-amber-500 text-amber-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-2xl leading-none text-red-700">AVISO: CARTA ÚNICA!</h3>
                <p className="text-xs font-semibold text-[#111315]/80 mt-1.5">
                  Esta é a sua <strong>ÚNICA cópia</strong> de{' '}
                  <strong>{uniqueSellModal.sticker?.name}</strong>. Se você{' '}
                  {uniqueSellModal.mode === 'LIST' ? 'anunciá-la' : 'vendê-la'}, ela será removida do seu álbum.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Digite sua senha para confirmar:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#111315]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoFocus
                  value={uniquePassword}
                  onChange={(e) => setUniquePassword(e.target.value)}
                  placeholder="Sua senha da conta"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={uniqueBusy}
                onClick={() => setUniqueSellModal(null)}
                className="flex-1 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={uniqueBusy || !uniquePassword}
                className="flex-1 comic-btn py-2.5 rounded-xl bg-red-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {uniqueBusy ? 'Confirmando...' : 'Confirmar Venda'}
              </button>
            </div>
          </form>
        </div>
      )}
      <PromoRedeemModal
        open={promoModalOpen}
        onClose={() => {
          setPromoModalOpen(false);
          loadAll();
        }}
      />

      {/* Confirmation Modal before Buying, Selling, or Trading */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-[#111315]/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !confirmBusy && setConfirmAction(null)}
        >
          <div
            className="w-full max-w-md comic-card bg-[#FAF8F2] p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl leading-none">{confirmAction.title}</h3>
            <p className="text-sm font-semibold text-[#111315]/80">{confirmAction.description}</p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmAction.onConfirm();
                    setConfirmAction(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="flex-1 comic-btn py-2.5 rounded-xl bg-[#0E7C3A] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {confirmBusy ? 'Processando...' : confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
