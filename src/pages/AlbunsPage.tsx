import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Gift,
  Zap,
  X,
  Coins,
  Repeat,
  ShoppingBag,
  CheckCircle2,
  Filter,
  ChevronLeft,
  ChevronRight,
  Layers,
  Puzzle,
  Eye,
  Search,
  Package,
  ArrowRight,
  Lock,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { StickerCard } from '../components/StickerCard';
import { CompositeSticker3DCard } from '../components/CompositeSticker3DCard';
import { AlbumBookViewer } from '../components/AlbumBookViewer';
import {
  RARITY_META,
  type AlbumPage,
  type AlbumSlotConfig,
  type AlbumSummary,
  type CompositeType,
  type Rarity,
  type Sticker,
} from '../types';

function isDarkHex(hex: string): boolean {
  const clean = (hex || '#FAF6EB').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 135;
}

// Uniform physical sticker size on the desktop 1000x580 spread canvas:
// Portrait = 16.5% width x 38% height (3:4), Landscape = 22% width x 28.5% height (4:3 — same physical card rotated 90°!)
const PORTRAIT_W = 16.5;
const LANDSCAPE_W = 22;

export const AlbunsPage: React.FC = () => {
  const { user, config, updateCoins, refreshMe, notify } = useApp();
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('');
  const [activeAlbum, setActiveAlbum] = useState<AlbumSummary | null>(null);
  const [pages, setPages] = useState<AlbumPage[]>([]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [viewAllPages, setViewAllPages] = useState(false);
  const [slots, setSlots] = useState<Sticker[]>([]);
  const [filterOwn, setFilterOwn] = useState<'ALL' | 'OWNED' | 'MISSING' | 'DUP'>('ALL');
  const [filterRarity, setFilterRarity] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspecting, setInspecting] = useState<Sticker | null>(null);
  const [searchingSticker, setSearchingSticker] = useState<Sticker | null>(null);
  const [showSinglePart, setShowSinglePart] = useState(false);
  const [bookReaderOpen, setBookReaderOpen] = useState(false);
  const [gridPage, setGridPage] = useState(1);
  const [pastingId, setPastingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claimingPage, setClaimingPage] = useState(false);
  const [quickSelling, setQuickSelling] = useState(false);
  const [uniqueSellTarget, setUniqueSellTarget] = useState<Sticker | null>(null);
  const [uniqueSellPassword, setUniqueSellPassword] = useState('');

  const loadAlbums = async () => {
    try {
      const data = await api<{ albums: AlbumSummary[] }>('/api/albums');
      setAlbums(data.albums);
      if (!selectedAlbumId && data.albums.length > 0) {
        setSelectedAlbumId(data.albums[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'Erro ao carregar álbuns.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadAlbumDetail = async (id: string, preservePage = false) => {
    if (!id) return;
    try {
      const data = await api<{ album: AlbumSummary; pages: AlbumPage[]; slots: Sticker[] }>(`/api/albums/${id}`);
      setActiveAlbum(data.album);
      setPages(data.pages || []);
      setSlots(data.slots || []);
      if (!preservePage) {
        setActivePageIndex(0);
      } else {
        setActivePageIndex((prev) =>
          Math.min(prev, Math.max(0, (data.pages?.length || 1) - 1))
        );
      }
    } catch (err: any) {
      notify(err.message || 'Erro ao abrir álbum.', 'error');
    }
  };

  useEffect(() => {
    if (user) loadAlbums();
    else setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    if (user && selectedAlbumId) loadAlbumDetail(selectedAlbumId);
  }, [user?.id, selectedAlbumId]);

  const handleClaimReward = async () => {
    if (!activeAlbum) return;
    setClaiming(true);
    try {
      const res = await api<{ rewardCoins: number; coins: number }>(
        `/api/albums/${activeAlbum.id}/claim-reward`,
        { method: 'POST' }
      );
      updateCoins(res.coins);
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.55 } });
      notify(`Parabéns! Você resgatou +${res.rewardCoins} ${config?.currencySymbol || 'FUT'}!`);
      await Promise.all([loadAlbums(), loadAlbumDetail(activeAlbum.id, true)]);
    } catch (err: any) {
      notify(err.message || 'Erro ao resgatar recompensa.', 'error');
    } finally {
      setClaiming(false);
    }
  };

  const handlePasteSticker = async (sticker: Sticker) => {
    if (!activeAlbum) return;
    setPastingId(sticker.id);
    try {
      const res = await api<{ ok: boolean; pastedNow: number; albumComplete: boolean }>(
        `/api/albums/${activeAlbum.id}/paste`,
        {
          method: 'POST',
          body: JSON.stringify({ stickerId: sticker.id }),
        }
      );
      confetti({ particleCount: 45, spread: 55, origin: { y: 0.65 } });
      notify(
        res.albumComplete
          ? `Figurinha #${String(sticker.number).padStart(2, '0')} colada! Álbum 100% completo!`
          : `Figurinha #${String(sticker.number).padStart(2, '0')} colada no álbum!`
      );
      await Promise.all([loadAlbums(), loadAlbumDetail(activeAlbum.id, true)]);
    } catch (err: any) {
      notify(err.message || 'Erro ao colar figurinha.', 'error');
    } finally {
      setPastingId(null);
    }
  };

  const handlePasteAll = async () => {
    if (!activeAlbum) return;
    setPastingId('ALL');
    try {
      const res = await api<{ ok: boolean; pastedNow: number; albumComplete: boolean }>(
        `/api/albums/${activeAlbum.id}/paste`,
        {
          method: 'POST',
          body: JSON.stringify({ pasteAll: true }),
        }
      );
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      notify(`${res.pastedNow} figurinha(s) colada(s) no álbum!`);
      await Promise.all([loadAlbums(), loadAlbumDetail(activeAlbum.id, true)]);
    } catch (err: any) {
      notify(err.message || 'Erro ao colar figurinhas.', 'error');
    } finally {
      setPastingId(null);
    }
  };

  const handleClaimPageReward = async (pageId: string) => {
    if (!activeAlbum) return;
    setClaimingPage(true);
    try {
      const res = await api<{ rewardCoins: number; coins: number }>(
        `/api/albums/${activeAlbum.id}/pages/${pageId}/claim-reward`,
        { method: 'POST' }
      );
      updateCoins(res.coins);
      confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
      notify(`Página completa! Você resgatou +${res.rewardCoins} ${config?.currencySymbol || 'FUT'}!`);
      await Promise.all([loadAlbums(), loadAlbumDetail(activeAlbum.id, true)]);
    } catch (err: any) {
      notify(err.message || 'Erro ao resgatar prêmio da página.', 'error');
    } finally {
      setClaimingPage(false);
    }
  };

  const handleGoToUnpastedPage = () => {
    const idx = pages.findIndex((p) => (p.unpastedCount || 0) > 0);
    if (idx >= 0) {
      setViewAllPages(false);
      setFilterOwn('ALL');
      setFilterRarity('ALL');
      setSearchQuery('');
      setActivePageIndex(idx);
    } else {
      setViewAllPages(true);
    }
  };

  const handleQuickSell = async (sticker: Sticker, password?: string) => {
    setQuickSelling(true);
    try {
      const isUnique = (sticker.quantity ?? 0) <= 1;
      const res = await api<{ earned: number; coins: number }>('/api/market/quick-sell', {
        method: 'POST',
        body: JSON.stringify({
          stickerId: sticker.id,
          quantity: 1,
          ...(isUnique ? { confirmUnique: true, password } : {}),
        }),
      });
      updateCoins(res.coins);
      notify(`Venda rápida concluída! +${res.earned} ${config?.currencySymbol || 'FUT'}.`);
      setInspecting(null);
      setUniqueSellTarget(null);
      setUniqueSellPassword('');
      await Promise.all([loadAlbums(), loadAlbumDetail(selectedAlbumId, true), refreshMe()]);
    } catch (err: any) {
      notify(err.message || 'Erro na venda rápida.', 'error');
    } finally {
      setQuickSelling(false);
    }
  };

  // Map sticker by exact album slot number!
  const stickerByNumber = useMemo(() => {
    const map = new Map<number, Sticker>();
    for (const s of slots) map.set(s.number, s);
    return map;
  }, [slots]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    return slots.filter((s) => {
      if (filterOwn === 'OWNED' && !s.pasted) return false;
      if (filterOwn === 'MISSING' && s.owned) return false;
      if (filterOwn === 'DUP' && (s.quantity ?? 0) < 2) return false;
      if (filterRarity !== 'ALL' && s.rarity !== filterRarity) return false;
      if (q) {
        const numMatch = String(s.number).padStart(2, '0').includes(q) || String(s.number) === q;
        const nameMatch = s.name.toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q);
        if (!numMatch && !nameMatch) return false;
      }
      return true;
    });
  }, [slots, filterOwn, filterRarity, searchQuery]);

  const GRID_PAGE_SIZE = 12;
  const gridTotalPages = Math.max(1, Math.ceil(filteredSlots.length / GRID_PAGE_SIZE));
  const pagedGridSlots = filteredSlots.slice(
    (gridPage - 1) * GRID_PAGE_SIZE,
    gridPage * GRID_PAGE_SIZE
  );

  useEffect(() => {
    setGridPage(1);
  }, [filterOwn, filterRarity, searchQuery, selectedAlbumId, viewAllPages]);

  const currentPage: AlbumPage | null = pages[activePageIndex] || null;
  const hasFilters = filterOwn !== 'ALL' || filterRarity !== 'ALL' || searchQuery.trim() !== '';
  const useFreeformCanvas = !viewAllPages && !hasFilters && Boolean(currentPage?.slots && currentPage.slots.length > 0);

  // Build composite groups & standalone slots for the freeform spread canvas
  const canvasUnits = useMemo(() => {
    if (!currentPage?.slots) return [];
    const pageSlots = currentPage.slots;
    const seenGroups = new Set<string>();
    const result: Array<
      | { kind: 'SLOT'; slot: AlbumSlotConfig; sticker: Sticker | null }
      | { kind: 'COMPOSITE'; group: string; layout: string; x: number; y: number; angle: number; items: Array<{ slot: AlbumSlotConfig; sticker: Sticker | null }> }
    > = [];

    for (const sl of pageSlots) {
      if (sl.compositeGroup && sl.compositeLayout && sl.compositeLayout !== 'SINGLE') {
        if (seenGroups.has(sl.compositeGroup)) continue;
        seenGroups.add(sl.compositeGroup);
        const groupSlots = pageSlots
          .filter((x) => x.compositeGroup === sl.compositeGroup)
          .sort((a, b) => (a.compositeIndex || a.stickerNumber) - (b.compositeIndex || b.stickerNumber));

        const avgX = groupSlots.reduce((sum, g) => sum + g.x, 0) / groupSlots.length;
        const avgY = groupSlots.reduce((sum, g) => sum + g.y, 0) / groupSlots.length;
        result.push({
          kind: 'COMPOSITE',
          group: sl.compositeGroup,
          layout: sl.compositeLayout,
          x: avgX,
          y: avgY,
          angle: sl.angle || 0,
          items: groupSlots.map((g) => ({
            slot: g,
            sticker: stickerByNumber.get(g.stickerNumber) || null,
          })),
        });
      } else {
        result.push({
          kind: 'SLOT',
          slot: sl,
          sticker: stickerByNumber.get(sl.stickerNumber) || null,
        });
      }
    }
    return result;
  }, [currentPage, stickerByNumber]);

  if (!user) {
    return (
      <div className="comic-card p-10 text-center max-w-lg mx-auto">
        <BookOpen className="w-12 h-12 mx-auto text-[#0E7C3A] mb-3" />
        <h2 className="font-display text-3xl mb-2">SUA COLEÇÃO DE FIGURINHAS 3D</h2>
        <p className="text-sm text-[#111315]/70 mb-6">
          Entre na sua conta para folhear álbuns diagramados com cartas horizontais, verticais, painéis compostos e efeitos 3D!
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

  const quickSellPrice = inspecting
    ? config?.quickSellValues?.[inspecting.rarity as Rarity] ?? 20
    : 0;
  const currency = config?.currencySymbol || 'FUT';
  const pageDark = currentPage && !viewAllPages ? isDarkHex(currentPage.bgColor) : false;

  const makeFallbackSticker = (slot: AlbumSlotConfig): Sticker => ({
    id: `empty-${slot.id}`,
    albumId: selectedAlbumId,
    number: slot.stickerNumber,
    name: `Espaço #${String(slot.stickerNumber).padStart(2, '0')}`,
    category: 'Em Breve',
    imageUrl: '',
    curiosity: '',
    rarity: 'COMMON',
    orientation: slot.orientation,
    owned: false,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#0E7C3A]">
            <Zap className="w-4 h-4" /> Álbuns Ilustrados • Diagramação Editorial • Efeitos 3D
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-0.5">
            {config?.modules?.albuns?.title || 'ÁLBUNS & FIGURINHAS'}
          </h1>
          <p className="text-sm text-[#111315]/70 max-w-2xl mt-1">
            {config?.modules?.albuns?.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start">
          {activeAlbum && (
            <button
              onClick={() => setBookReaderOpen(true)}
              className="comic-btn bg-[#0E7C3A] text-white font-display text-base tracking-wide px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#F9C80E]" />
              Modo Leitura (Foco no Álbum)
            </button>
          )}
          <Link
            to="/mercado"
            className="comic-btn bg-[#F9C80E] text-[#111315] font-display text-base tracking-wide px-5 py-2.5 rounded-xl inline-flex items-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            Abrir Pacotes & Mercado
          </Link>
        </div>
      </div>

      {/* Album Selector Cards */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white animate-pulse border-2 border-[#111315]/10" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {albums.map((alb) => {
            const active = alb.id === selectedAlbumId;
            return (
              <button
                key={alb.id}
                onClick={() => {
                  setSelectedAlbumId(alb.id);
                  setViewAllPages(false);
                }}
                className={`text-left p-4 rounded-2xl border-2 border-[#111315] transition cursor-pointer flex gap-4 items-center ${
                  active
                    ? 'bg-[#111315] text-white shadow-[5px_5px_0px_#0E7C3A]'
                    : 'bg-white text-[#111315] hover:shadow-[4px_4px_0px_#111315]'
                }`}
              >
                <img
                  src={alb.coverUrl}
                  alt={alb.name}
                  className="w-20 h-26 object-cover rounded-xl border-2 border-[#F9C80E] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-xl sm:text-2xl tracking-wide truncate">{alb.name}</h2>
                    {alb.isComplete && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] text-[10px] font-extrabold shrink-0">
                        100%!
                      </span>
                    )}
                  </div>
                  <p className={`text-xs line-clamp-2 mt-0.5 ${active ? 'text-white/70' : 'text-[#111315]/65'}`}>
                    {alb.description}
                  </p>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-extrabold mb-1">
                      <span>
                        {alb.collectedCount}/{alb.totalStickers} figurinhas ({alb.progressPercent}%)
                      </span>
                      <span className={active ? 'text-[#F9C80E]' : 'text-[#0E7C3A]'}>
                        +{alb.completionReward} {currency}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-black/20 overflow-hidden border border-white/15">
                      <div
                        className="h-full bg-gradient-to-r from-[#0E7C3A] via-[#F9C80E] to-[#00B4D8] transition-all duration-500"
                        style={{ width: `${alb.progressPercent}%` }}
                      />
                    </div>
                    <div
                      className={`flex items-center justify-between text-[11px] font-bold mt-1.5 ${
                        active ? 'text-white/75' : 'text-[#111315]/60'
                      }`}
                    >
                      <span>{alb.pagesCount || 1} página(s)</span>
                      <span>
                        Repetidas: <strong>{alb.duplicatesCount}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Multi-Page Album Controls + Spread Canvas */}
      {activeAlbum && (
        <div className="space-y-4">
          <div className="comic-card p-4 sm:p-5 bg-white space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl">{activeAlbum.name}</h2>
                <p className="text-xs text-[#111315]/65">
                  Todos os espaços seguem o tamanho oficial da coleção. Clique em qualquer figurinha obtida para ampliar e ler a curiosidade histórica.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(activeAlbum.unpastedCount || 0) > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleGoToUnpastedPage}
                      className="comic-btn bg-[#F9C80E] text-[#111315] font-display text-sm sm:text-base px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                      IR PARA PÁGINA P/ COLAR
                    </button>
                    <button
                      onClick={handlePasteAll}
                      disabled={pastingId === 'ALL'}
                      className="comic-btn bg-[#0E7C3A] text-white font-display text-base px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer animate-pulse"
                    >
                      <Zap className="w-4 h-4 text-[#F9C80E]" />
                      {pastingId === 'ALL'
                        ? 'COLANDO...'
                        : `COLAR TODAS (${activeAlbum.unpastedCount})`}
                    </button>
                  </>
                )}

                {activeAlbum.isComplete && !activeAlbum.rewardClaimed ? (
                  <button
                    onClick={handleClaimReward}
                    disabled={claiming}
                    className="comic-btn bg-[#F9C80E] text-[#111315] font-display text-lg px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Gift className="w-5 h-5" />
                    {claiming ? 'RESGATANDO...' : `RESGATAR +${activeAlbum.completionReward} ${currency}`}
                  </button>
                ) : activeAlbum.rewardClaimed ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E7C3A]/15 text-[#0E7C3A] font-extrabold text-xs border border-[#0E7C3A]/30">
                    <CheckCircle2 className="w-4 h-4" /> Recompensa de 100% já resgatada!
                  </span>
                ) : null}
              </div>
            </div>

            {pages.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[#111315]/10">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  {pages.length > 1 && (
                    <button
                      type="button"
                      disabled={!viewAllPages && activePageIndex === 0}
                      onClick={() => {
                        setViewAllPages(false);
                        setActivePageIndex((i) => Math.max(0, i - 1));
                      }}
                      className="p-2 rounded-xl border-2 border-[#111315] bg-white hover:bg-[#F9C80E] disabled:opacity-35 cursor-pointer shrink-0 transition"
                      title="Página anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}

                  <select
                    value={activePageIndex}
                    onChange={(e) => {
                      setViewAllPages(false);
                      setActivePageIndex(Number(e.target.value));
                    }}
                    aria-label="Selecionar página do álbum"
                    className="flex-1 min-w-0 max-w-md px-3 py-2 rounded-xl border-2 border-[#111315] bg-[#FAF8F2] text-xs sm:text-sm font-extrabold text-[#111315] cursor-pointer truncate focus:outline-none focus:ring-2 focus:ring-[#0E7C3A]"
                  >
                    {pages.map((p, idx) => (
                      <option key={p.id} value={idx}>
                        Pág. {p.pageNumber} • {p.title}
                        {(p.unpastedCount || 0) > 0 ? ` (${p.unpastedCount} p/ colar)` : ''}
                        {p.isComplete ? ' ✓' : ''}
                      </option>
                    ))}
                  </select>

                  {pages.length > 1 && (
                    <button
                      type="button"
                      disabled={!viewAllPages && activePageIndex >= pages.length - 1}
                      onClick={() => {
                        setViewAllPages(false);
                        setActivePageIndex((i) => Math.min(pages.length - 1, i + 1));
                      }}
                      className="p-2 rounded-xl border-2 border-[#111315] bg-white hover:bg-[#F9C80E] disabled:opacity-35 cursor-pointer shrink-0 transition"
                      title="Próxima página"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}

                  <span className="text-xs font-extrabold text-[#111315]/70 px-1.5 shrink-0 tabular-nums">
                    {activePageIndex + 1} / {pages.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setViewAllPages((v) => !v)}
                  className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold transition cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 ${
                    viewAllPages
                      ? 'bg-[#111315] text-[#F9C80E] border-[#111315] shadow-[2px_2px_0px_#0E7C3A]'
                      : 'bg-white border-[#111315]/30 hover:border-[#111315]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Grade Geral
                </button>
              </div>
            )}

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#111315]/10">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', label: `Todas (${slots.length})` },
                    { id: 'OWNED', label: `Obtidas (${activeAlbum.collectedCount})` },
                    { id: 'MISSING', label: `Faltando (${activeAlbum.totalStickers - activeAlbum.collectedCount})` },
                    { id: 'DUP', label: `Repetidas (${activeAlbum.duplicatesCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterOwn(f.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold border-2 transition cursor-pointer ${
                      filterOwn === f.id
                        ? 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                        : 'bg-[#FAF8F2] border-[#111315]/20 hover:border-[#111315]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#111315]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Procurar carta ou #..."
                    className="pl-8 pr-3 py-1 rounded-lg border-2 border-[#111315] bg-white text-xs font-bold w-44 sm:w-52"
                  />
                </div>
                <Filter className="w-4 h-4 text-[#111315]/50" />
                <select
                  value={filterRarity}
                  onChange={(e) => setFilterRarity(e.target.value)}
                  className="px-3 py-1 rounded-lg border-2 border-[#111315] bg-white text-xs font-bold"
                >
                  <option value="ALL">Todas as Raridades</option>
                  {(Object.keys(RARITY_META) as Rarity[]).map((r) => (
                    <option key={r} value={r}>
                      {RARITY_META[r].label} ({RARITY_META[r].effectHint})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* THEMED ALBUM PAGE CANVAS */}
          <div
            className="relative rounded-2xl border-3 border-[#111315] shadow-[6px_6px_0px_#111315] overflow-hidden p-5 sm:p-7 transition-colors duration-300"
            style={{ backgroundColor: !viewAllPages && currentPage ? currentPage.bgColor : '#FAF8F2' }}
          >
            {!viewAllPages && currentPage?.bgImageUrl && (
              <img
                src={currentPage.bgImageUrl}
                alt={currentPage.title}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                style={{ opacity: Math.min(0.65, Math.max(0.06, (currentPage.bgOpacity ?? 22) / 100)) }}
              />
            )}
            <div
              className={`absolute inset-0 pointer-events-none ${
                pageDark ? 'halftone-light opacity-10' : 'halftone-overlay opacity-15'
              }`}
            />

            {/* Page Title Header */}
            <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 mb-5 pb-3.5 border-b-2 border-current/15">
              <div className={pageDark ? 'text-white' : 'text-[#111315]'}>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-widest mb-1.5 border ${
                    pageDark
                      ? 'bg-[#F9C80E] text-[#111315] border-[#111315]'
                      : 'bg-[#111315] text-[#F9C80E] border-[#111315]'
                  }`}
                >
                  {viewAllPages || hasFilters
                    ? `COLEÇÃO COMPLETA • ${activeAlbum.name}`
                    : `PÁGINA ${currentPage?.pageNumber || 1} DE ${pages.length} • ${currentPage?.themeStyle || 'EDITORIAL'}`}
                </span>
                <h3 className="font-display text-3xl sm:text-4xl tracking-wide leading-none">
                  {viewAllPages || hasFilters ? 'FIGURINHAS DO ÁLBUM' : currentPage?.title || activeAlbum.name}
                </h3>
                {!viewAllPages && !hasFilters && currentPage?.subtitle && (
                  <p className={`text-xs sm:text-sm mt-1 max-w-2xl ${pageDark ? 'text-white/80' : 'text-[#111315]/75'}`}>
                    {currentPage.subtitle}
                  </p>
                )}
              </div>

              {!viewAllPages && !hasFilters && currentPage && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Page completion reward status */}
                  {(currentPage.totalStickers || 0) > 0 && (
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${
                          pageDark
                            ? 'bg-white/15 text-white border-white/25'
                            : 'bg-white text-[#111315] border-[#111315]/20'
                        }`}
                      >
                        Página: {currentPage.collectedCount ?? 0}/{currentPage.totalStickers ?? 0}
                      </span>
                      {currentPage.isComplete && !currentPage.rewardClaimed && (currentPage.completionReward ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => handleClaimPageReward(currentPage.id)}
                          disabled={claimingPage}
                          className="comic-btn px-3 py-1.5 rounded-xl bg-[#0E7C3A] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer animate-pulse"
                        >
                          <Gift className="w-3.5 h-3.5 text-[#F9C80E]" />
                          {claimingPage
                            ? 'Resgatando...'
                            : `Resgatar Página (+${currentPage.completionReward} ${currency})`}
                        </button>
                      )}
                      {currentPage.rewardClaimed && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#0E7C3A] text-white text-[11px] font-extrabold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Prêmio da Página Resgatado
                        </span>
                      )}
                      {!currentPage.isComplete && (currentPage.completionReward ?? 0) > 0 && (
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            pageDark ? 'text-[#F9C80E]' : 'text-[#0E7C3A]'
                          }`}
                        >
                          Prêmio: +{currentPage.completionReward} {currency}
                        </span>
                      )}
                    </div>
                  )}

                  {pages.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        disabled={activePageIndex === 0}
                        onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                        className="comic-btn px-3 py-1.5 rounded-xl bg-white text-[#111315] text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Anterior
                      </button>
                      <button
                        disabled={activePageIndex >= pages.length - 1}
                        onClick={() => setActivePageIndex((i) => Math.min(pages.length - 1, i + 1))}
                        className="comic-btn px-3 py-1.5 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                      >
                        Próxima <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* DESKTOP FREEFORM ALBUM SPREAD CANVAS (Exact Admin x, y, angle, uniform size & composite frames!) */}
            {useFreeformCanvas ? (
              <>
                <div className="hidden md:block relative z-10 w-full aspect-[16/9] min-h-[540px]">
                  {canvasUnits.map((unit) => {
                    if (unit.kind === 'SLOT') {
                      const sl = unit.slot;
                      const st = unit.sticker || makeFallbackSticker(sl);
                      const isLand = sl.orientation === 'LANDSCAPE';
                      const widthPct = isLand ? LANDSCAPE_W : PORTRAIT_W;

                      return (
                        <div
                          key={sl.id}
                          style={{
                            left: `${sl.x}%`,
                            top: `${sl.y}%`,
                            width: `${widthPct}%`,
                            transform: `translate(-50%, -50%) rotate(${sl.angle || 0}deg)`,
                          }}
                          className="absolute group transition-transform duration-200 hover:z-30"
                        >
                          <StickerCard
                            sticker={{ ...st, orientation: sl.orientation }}
                            size="md"
                            showQuantityBadge={false}
                            locked={!st.pasted}
                            onClick={() => {
                              if (st.pasted) setInspecting(st);
                              else if (st.owned) handlePasteSticker(st);
                              else setSearchingSticker(st);
                            }}
                          />
                          {st.owned && !st.pasted && (
                            <button
                              type="button"
                              disabled={pastingId === st.id}
                              onClick={() => handlePasteSticker(st)}
                              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 px-3 py-1.5 rounded-xl bg-[#F9C80E] text-[#111315] border-2 border-[#111315] shadow-[2px_2px_0px_#111315] text-[10px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer hover:scale-105 transition animate-pulse"
                            >
                              <Zap className="w-3.5 h-3.5 text-[#0E7C3A]" />
                              {pastingId === st.id ? 'Colando...' : 'Colar Figurinha'}
                            </button>
                          )}
                          {st.pasted && (
                            <button
                              type="button"
                              onClick={() => setInspecting(st)}
                              className="opacity-0 group-hover:opacity-100 transition absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-40 px-2.5 py-0.5 rounded-full bg-[#111315] text-[#F9C80E] border border-[#F9C80E] text-[9px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shadow cursor-pointer"
                            >
                              <Eye className="w-3 h-3" /> Ver Figurinha
                            </button>
                          )}
                        </div>
                      );
                    }

                    // Composite Frame (2-part or 4-part) using uniform physical tile sizes!
                    const isQuad = unit.layout === 'QUAD_2X2';
                    const isVert = unit.layout === 'DUO_VERTICAL';
                    const ownedCount = unit.items.filter((x) => x.sticker?.pasted).length;
                    const allOwned = ownedCount === unit.items.length;
                    const firstSticker = unit.items[0]?.sticker;
                    const frameTitle =
                      firstSticker?.name.replace(/\s*\(Parte.*?\)|\s*\(\d+\/\d+\)/gi, '') || 'Quadro Composto';

                    // Width scales proportionally to uniform single-card width!
                    const frameWidthPct = isQuad
                      ? LANDSCAPE_W * 2
                      : isVert
                        ? PORTRAIT_W
                        : PORTRAIT_W * 2;

                    return (
                      <div
                        key={unit.group}
                        style={{
                          left: `${unit.x}%`,
                          top: `${unit.y}%`,
                          width: `${frameWidthPct}%`,
                          transform: `translate(-50%, -50%) rotate(${unit.angle || 0}deg)`,
                        }}
                        className={`absolute rounded-2xl border-3 p-2 transition hover:z-30 ${
                          allOwned
                            ? 'border-[#F9C80E] bg-[#111315] shadow-[0_0_24px_rgba(249,200,14,0.38)]'
                            : 'border-[#111315] bg-white/95 shadow-[4px_4px_0px_#111315]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1.5 px-0.5">
                          <span className={`font-display text-sm truncate flex items-center gap-1 ${allOwned ? 'text-white' : 'text-[#111315]'}`}>
                            <Puzzle className={`w-3.5 h-3.5 shrink-0 ${allOwned ? 'text-[#F9C80E]' : 'text-[#0E7C3A]'}`} />
                            {frameTitle}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {allOwned && firstSticker && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowSinglePart(false);
                                  setInspecting(firstSticker);
                                }}
                                className="px-2 py-0.5 rounded-full bg-[#0E7C3A] text-white border border-[#F9C80E] text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:bg-[#139A43]"
                              >
                                <Eye className="w-3 h-3" /> Ver Figurinha
                              </button>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                                allOwned ? 'bg-[#F9C80E] text-[#111315]' : 'bg-[#111315] text-white'
                              }`}
                            >
                              {allOwned ? 'COMPLETO!' : `${ownedCount}/${unit.items.length}`}
                            </span>
                          </div>
                        </div>

                        <div
                          className={`grid ${
                            isVert ? 'grid-cols-1' : 'grid-cols-2'
                          } gap-0 rounded-xl overflow-hidden border-2 border-[#111315]`}
                        >
                          {unit.items.map(({ slot, sticker }) => {
                            const st = sticker || makeFallbackSticker(slot);
                            return (
                              <div key={slot.id} className="relative">
                                <StickerCard
                                  sticker={{ ...st, orientation: slot.orientation }}
                                  size="md"
                                  showQuantityBadge={false}
                                  seamless
                                  locked={!st.pasted}
                                  onClick={() => {
                                    if (st.pasted) {
                                      setShowSinglePart(false);
                                      setInspecting(st);
                                    } else if (st.owned) {
                                      handlePasteSticker(st);
                                    } else {
                                      setSearchingSticker(st);
                                    }
                                  }}
                                />
                                {st.owned && !st.pasted && (
                                  <button
                                    type="button"
                                    onClick={() => handlePasteSticker(st)}
                                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 px-2 py-1 rounded-lg bg-[#F9C80E] text-[#111315] border-2 border-[#111315] text-[9px] font-extrabold whitespace-nowrap cursor-pointer shadow animate-pulse"
                                  >
                                    Colar #{String(slot.stickerNumber).padStart(2, '0')}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Clean Grouped Layout */}
                <div className="grid md:hidden grid-cols-2 gap-4 relative z-10 items-start">
                  {canvasUnits.map((unit) => {
                    if (unit.kind === 'SLOT') {
                      const sl = unit.slot;
                      const st = unit.sticker || makeFallbackSticker(sl);
                      return (
                        <div key={sl.id} className={`${sl.orientation === 'LANDSCAPE' ? 'col-span-2' : 'col-span-1'} relative`}>
                          <StickerCard
                            sticker={{ ...st, orientation: sl.orientation }}
                            size="md"
                            showQuantityBadge={false}
                            locked={!st.pasted}
                            onClick={() => {
                              if (st.pasted) {
                                setShowSinglePart(false);
                                setInspecting(st);
                              } else if (st.owned) {
                                handlePasteSticker(st);
                              } else setSearchingSticker(st);
                            }}
                          />
                          {st.owned && !st.pasted && (
                            <button
                              type="button"
                              onClick={() => handlePasteSticker(st)}
                              className="mt-1.5 w-full py-1.5 rounded-xl bg-[#F9C80E] text-[#111315] border-2 border-[#111315] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer animate-pulse"
                            >
                              <Zap className="w-3.5 h-3.5 text-[#0E7C3A]" /> Colar Figurinha
                            </button>
                          )}
                        </div>
                      );
                    }

                    const isVert = unit.layout === 'DUO_VERTICAL';
                    const ownedCount = unit.items.filter((x) => x.sticker?.pasted).length;
                    const allOwned = ownedCount === unit.items.length;
                    const firstSticker = unit.items[0]?.sticker;
                    const frameTitle =
                      firstSticker?.name.replace(/\s*\(Parte.*?\)|\s*\(\d+\/\d+\)/gi, '') || 'Quadro Composto';

                    return (
                      <div
                        key={`mob-${unit.group}`}
                        className={`col-span-2 ${isVert ? 'max-w-[230px] mx-auto w-full' : 'w-full'} rounded-2xl border-3 p-2.5 ${
                          allOwned
                            ? 'border-[#F9C80E] bg-[#111315]'
                            : 'border-[#111315] bg-white/95'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <span className={`font-display text-sm truncate flex items-center gap-1 ${allOwned ? 'text-white' : 'text-[#111315]'}`}>
                            <Puzzle className={`w-3.5 h-3.5 shrink-0 ${allOwned ? 'text-[#F9C80E]' : 'text-[#0E7C3A]'}`} />
                            {frameTitle}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {allOwned && firstSticker && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowSinglePart(false);
                                  setInspecting(firstSticker);
                                }}
                                className="px-2 py-0.5 rounded-full bg-[#0E7C3A] text-white border border-[#F9C80E] text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> Ver Figurinha
                              </button>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                                allOwned ? 'bg-[#F9C80E] text-[#111315]' : 'bg-[#111315] text-white'
                              }`}
                            >
                              {allOwned ? 'COMPLETO!' : `${ownedCount}/${unit.items.length}`}
                            </span>
                          </div>
                        </div>
                        <div className={`grid ${isVert ? 'grid-cols-1' : 'grid-cols-2'} gap-0 rounded-xl overflow-hidden border-2 border-[#111315]`}>
                          {unit.items.map(({ slot, sticker }) => {
                            const st = sticker || makeFallbackSticker(slot);
                            return (
                              <div key={`mob-${slot.id}`} className="relative">
                                <StickerCard
                                  sticker={{ ...st, orientation: slot.orientation }}
                                  size="md"
                                  showQuantityBadge={false}
                                  seamless
                                  locked={!st.pasted}
                                  onClick={() => {
                                    if (st.pasted) {
                                      setShowSinglePart(false);
                                      setInspecting(st);
                                    } else if (st.owned) {
                                      handlePasteSticker(st);
                                    } else setSearchingSticker(st);
                                  }}
                                />
                                {st.owned && !st.pasted && (
                                  <button
                                    type="button"
                                    onClick={() => handlePasteSticker(st)}
                                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 px-2 py-1 rounded-lg bg-[#F9C80E] text-[#111315] border-2 border-[#111315] text-[9px] font-extrabold whitespace-nowrap cursor-pointer shadow animate-pulse"
                                  >
                                    Colar #{String(slot.stickerNumber).padStart(2, '0')}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* Uniform Grid View (when "Grade Geral" or filters are active) */
              <div className="relative z-10 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 items-center">
                  {pagedGridSlots.map((st) => (
                    <div key={st.id} className="flex flex-col items-center gap-1.5">
                      <StickerCard
                        sticker={st}
                        size="md"
                        showQuantityBadge={false}
                        locked={!st.pasted}
                        onClick={() => {
                          if (st.pasted) setInspecting(st);
                          else if (st.owned) handlePasteSticker(st);
                          else setSearchingSticker(st);
                        }}
                      />
                      {st.owned && !st.pasted && (
                        <button
                          type="button"
                          onClick={() => handlePasteSticker(st)}
                          className="w-full max-w-[160px] py-1 rounded-lg bg-[#F9C80E] text-[#111315] border-2 border-[#111315] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer animate-pulse"
                        >
                          <Zap className="w-3 h-3 text-[#0E7C3A]" /> Colar
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {gridTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={gridPage <= 1}
                      onClick={() => setGridPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      ← Anterior
                    </button>
                    <span className="text-xs font-extrabold px-2 py-1 rounded-lg bg-white/90 border border-[#111315]/20">
                      Página {gridPage} de {gridTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={gridPage >= gridTotalPages}
                      onClick={() => setGridPage((p) => Math.min(gridTotalPages, p + 1))}
                      className="px-3 py-1.5 rounded-lg border-2 border-[#111315] bg-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      Próxima →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Blurred-Backdrop Album Book Reader (Cover + 3D Page Flip + Sticker Inspection) */}
      {activeAlbum && (
        <AlbumBookViewer
          open={bookReaderOpen}
          album={activeAlbum}
          pages={pages}
          slots={slots}
          onClose={() => setBookReaderOpen(false)}
          onInspectSticker={(st) => {
            setShowSinglePart(false);
            setInspecting(st);
          }}
          onPasteSticker={handlePasteSticker}
          onMissingSlotClick={(num) => {
            const st = stickerByNumber.get(num);
            if (st) {
              setBookReaderOpen(false);
              setSearchingSticker(st);
            } else {
              notify(`Figurinha #${String(num).padStart(2, '0')} faltando!`, 'info');
            }
          }}
        />
      )}

      {/* Enlarged Sticker Inspection Modal */}
      {inspecting && (() => {
        // Resolve composite siblings from EITHER page layout slots OR Sticker.compositeGroup
        let compositeParts: Sticker[] = [];
        let resolvedLayout = inspecting.compositeType || 'SINGLE';

        for (const pg of pages) {
          const matchedSlot = (pg.slots || []).find(
            (sl) => sl.stickerNumber === inspecting.number && sl.compositeGroup && sl.compositeLayout && sl.compositeLayout !== 'SINGLE'
          );
          if (matchedSlot?.compositeGroup) {
            resolvedLayout = matchedSlot.compositeLayout || resolvedLayout;
            compositeParts = (pg.slots || [])
              .filter((sl) => sl.compositeGroup === matchedSlot.compositeGroup)
              .sort((a, b) => (a.compositeIndex || a.stickerNumber) - (b.compositeIndex || b.stickerNumber))
              .map((sl) => stickerByNumber.get(sl.stickerNumber))
              .filter((x): x is Sticker => Boolean(x));
            break;
          }
        }

        if (compositeParts.length < 2 && inspecting.compositeGroup) {
          compositeParts = slots
            .filter((s) => s.compositeGroup === inspecting.compositeGroup)
            .sort((a, b) => (a.compositeIndex || a.number) - (b.compositeIndex || b.number));
        }

        const expectedParts =
          resolvedLayout === 'QUAD_2X2'
            ? 4
            : resolvedLayout === 'DUO_HORIZONTAL' || resolvedLayout === 'DUO_VERTICAL'
              ? 2
              : compositeParts.length;
        const hasCompleteComposite =
          compositeParts.length >= 2 &&
          compositeParts.length >= expectedParts &&
          compositeParts.every((s) => s.owned);
        const showFullComposite = hasCompleteComposite && !showSinglePart;
        const cleanBaseTitle = inspecting.name.replace(/\s*\(Parte.*?\)|\s*\(\d+\/\d+\)/gi, '');
        const isVertComposite = resolvedLayout === 'DUO_VERTICAL';
        const isSingleSourceCrop = compositeParts.every(
          (p) => p.compositeUseCrop && p.imageUrl === compositeParts[0]?.imageUrl
        );

        return (
          <div
            className="fixed inset-0 z-50 bg-[#111315]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => {
              setInspecting(null);
              setShowSinglePart(false);
            }}
          >
            <div
              className="w-full max-w-3xl comic-card bg-[#FAF8F2] p-6 sm:p-8 relative my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => {
                  setInspecting(null);
                  setShowSinglePart(false);
                }}
                className="absolute top-4 right-4 p-2 rounded-full border-2 border-[#111315] bg-white hover:bg-[#F9C80E] transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="grid md:grid-cols-12 gap-7 items-center">
                <div className="md:col-span-6 flex flex-col items-center justify-center py-4 gap-3">
                  {showFullComposite ? (
                    <CompositeSticker3DCard
                      title={cleanBaseTitle}
                      parts={compositeParts}
                      rarity={inspecting.rarity}
                      compositeType={resolvedLayout as CompositeType}
                    />
                  ) : (
                    <StickerCard sticker={inspecting} size="lg" showQuantityBadge={false} />
                  )}

                  {hasCompleteComposite && (
                    <button
                      type="button"
                      onClick={() => setShowSinglePart((v) => !v)}
                      className="px-3 py-1.5 rounded-full border-2 border-[#111315] bg-white hover:bg-[#F9C80E] text-[11px] font-extrabold cursor-pointer transition"
                    >
                      {showFullComposite ? 'Ver figurinha isolada' : 'Ver imagem completa'}
                    </button>
                  )}
                </div>

                <div className="md:col-span-6 space-y-4">
                  <div>
                    <span
                      className="inline-block px-2.5 py-1 rounded-md text-xs font-extrabold uppercase tracking-wider border border-[#111315]"
                      style={{
                        backgroundColor: RARITY_META[inspecting.rarity]?.badgeBg,
                        color: RARITY_META[inspecting.rarity]?.badgeText,
                      }}
                    >
                      {RARITY_META[inspecting.rarity]?.label} • {RARITY_META[inspecting.rarity]?.effectHint}
                    </span>

                    <h3 className="font-display text-3xl sm:text-4xl mt-2.5 leading-none">
                      {showFullComposite
                        ? cleanBaseTitle
                        : `#${String(inspecting.number).padStart(2, '0')} ${inspecting.name}`}
                    </h3>

                  {inspecting.description && (
                    <p className="text-sm font-bold text-[#0E7C3A] mt-1.5">{inspecting.description}</p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-[#111315] shadow-[3px_3px_0px_#111315]">
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#111315]/55 mb-1">
                    Ficha & Curiosidade Histórica
                  </p>
                  <p className="text-sm leading-relaxed text-[#111315]/85">
                    {inspecting.curiosity || 'Figurinha colecionável oficial do portal Almanaque Fut.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-white border border-[#111315]/20">
                    <p className="text-[10px] font-bold uppercase text-[#111315]/50">Tipo</p>
                    <p className="font-display text-lg truncate">{inspecting.category || 'Geral'}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#111315]/20">
                    <p className="text-[10px] font-bold uppercase text-[#111315]/50">Formato</p>
                    <p className="font-display text-lg text-[#0E7C3A]">
                      {inspecting.compositeType === 'QUAD_2X2'
                        ? '4 Partes'
                        : inspecting.compositeType === 'DUO_HORIZONTAL' ||
                            inspecting.compositeType === 'DUO_VERTICAL'
                          ? '2 Partes'
                          : inspecting.orientation === 'LANDSCAPE'
                            ? 'Horizontal'
                            : 'Vertical'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#111315]/20">
                    <p className="text-[10px] font-bold uppercase text-[#111315]/50">Na Coleção</p>
                    <p className="font-display text-lg">x{inspecting.quantity || 1}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#111315]/20">
                    <p className="text-[10px] font-bold uppercase text-[#111315]/50 flex items-center justify-center gap-1">
                      <Globe className="w-3 h-3 text-[#0077B6]" /> Achadas
                    </p>
                    <p className="font-display text-lg text-[#0077B6]">
                      {inspecting.globalFoundCount ?? 0}
                    </p>
                    <p className="text-[9px] text-[#111315]/55 font-bold">
                      {inspecting.globalOwnersCount ?? 0} jogador(es)
                    </p>
                  </div>
                </div>

                {(inspecting.quantity ?? 0) >= 1 && (
                  <div className="pt-2 space-y-2">
                    {(inspecting.quantity ?? 0) > 1 ? (
                      <p className="text-xs font-extrabold text-[#0E7C3A]">
                        Você possui {(inspecting.quantity ?? 1) - 1} cópia(s) repetida(s)!
                      </p>
                    ) : (
                      <p className="text-xs font-bold text-amber-700">
                        Cópia única no seu álbum (venda exige confirmação com senha).
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          if ((inspecting.quantity ?? 0) <= 1) {
                            setUniqueSellTarget(inspecting);
                            setUniqueSellPassword('');
                          } else {
                            handleQuickSell(inspecting);
                          }
                        }}
                        disabled={quickSelling}
                        className="comic-btn flex-1 px-3 py-2 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Coins className="w-4 h-4" />
                        Venda Rápida (+{quickSellPrice} {currency})
                      </button>
                      <Link
                        to="/mercado?tab=mercado"
                        onClick={() => setInspecting(null)}
                        className="comic-btn flex-1 px-3 py-2 rounded-xl bg-[#111315] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                      >
                        <Repeat className="w-4 h-4 text-[#00B4D8]" />
                        Anunciar / Trocar
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Empty Slot "Procurar Carta" Modal (Oferta, Pacote ou Troca) */}
      {searchingSticker && activeAlbum && (
        <div
          className="fixed inset-0 z-50 bg-[#111315]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSearchingSticker(null)}
        >
          <div
            className="w-full max-w-md comic-card bg-[#FAF8F2] p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSearchingSticker(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full border-2 border-[#111315] bg-white hover:bg-[#F9C80E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span
                className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider border border-[#111315]"
                style={{
                  backgroundColor: RARITY_META[searchingSticker.rarity]?.badgeBg,
                  color: RARITY_META[searchingSticker.rarity]?.badgeText,
                }}
              >
                {RARITY_META[searchingSticker.rarity]?.label}
              </span>
              <h3 className="font-display text-2xl mt-1.5">
                PROCURAR CARTA #{String(searchingSticker.number).padStart(2, '0')}
              </h3>
              <p className="text-sm font-extrabold text-[#0E7C3A]">{searchingSticker.name}</p>
              <p className="text-xs text-[#111315]/65 mt-1">
                Raridade real: <strong>{searchingSticker.globalFoundCount ?? 0}</strong> cópia(s) já encontrada(s) por{' '}
                <strong>{searchingSticker.globalOwnersCount ?? 0}</strong> colecionador(es).
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <Link
                to={`/mercado?tab=mercado&search=${encodeURIComponent(searchingSticker.name)}&albumId=${activeAlbum.id}`}
                onClick={() => setSearchingSticker(null)}
                className="w-full comic-btn py-2.5 px-4 rounded-xl bg-[#0E7C3A] text-white text-xs font-extrabold flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#F9C80E]" />
                  Ver Ofertas no Mercado
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to={`/mercado?tab=loja&albumId=${activeAlbum.id}`}
                onClick={() => setSearchingSticker(null)}
                className="w-full comic-btn py-2.5 px-4 rounded-xl bg-[#F9C80E] text-[#111315] text-xs font-extrabold flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Comprar Pacotes do Álbum
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to={`/mercado?tab=trocas&requestStickerId=${searchingSticker.id}&search=${encodeURIComponent(searchingSticker.name)}`}
                onClick={() => setSearchingSticker(null)}
                className="w-full comic-btn py-2.5 px-4 rounded-xl bg-[#111315] text-white text-xs font-extrabold flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <Repeat className="w-4 h-4 text-[#00B4D8]" />
                  Propor Troca Direta
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Unique Sticker Sale Confirmation Modal (with Password) */}
      {uniqueSellTarget && (
        <div
          className="fixed inset-0 z-[60] bg-[#111315]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !quickSelling && setUniqueSellTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleQuickSell(uniqueSellTarget, uniqueSellPassword);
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
                  Você está prestes a vender a sua <strong>ÚNICA cópia</strong> de{' '}
                  <strong>#{String(uniqueSellTarget.number).padStart(2, '0')} {uniqueSellTarget.name}</strong>.
                  Ela será removida e descolada do seu álbum.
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
                  value={uniqueSellPassword}
                  onChange={(e) => setUniqueSellPassword(e.target.value)}
                  placeholder="Sua senha da conta"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-[#111315] bg-white text-sm font-bold"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={quickSelling}
                onClick={() => setUniqueSellTarget(null)}
                className="flex-1 py-2.5 rounded-xl border-2 border-[#111315] bg-white text-xs font-extrabold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={quickSelling || !uniqueSellPassword}
                className="flex-1 comic-btn py-2.5 rounded-xl bg-red-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {quickSelling ? 'Vendendo...' : 'Confirmar Venda Única'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
