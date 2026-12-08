import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  Puzzle,
  Eye,
  Sparkles,
} from 'lucide-react';
import { StickerCard } from './StickerCard';
import type { AlbumPage, AlbumSlotConfig, AlbumSummary, Sticker } from '../types';

interface AlbumBookViewerProps {
  open: boolean;
  album: AlbumSummary;
  pages: AlbumPage[];
  slots: Sticker[];
  onClose: () => void;
  onInspectSticker: (sticker: Sticker) => void;
  onPasteSticker?: (sticker: Sticker) => void;
  onMissingSlotClick: (slotNumber: number) => void;
}

const PORTRAIT_W = 16.5;
const LANDSCAPE_W = 22;

function isDarkHex(hex: string): boolean {
  const clean = (hex || '#FAF6EB').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 135;
}

export const AlbumBookViewer: React.FC<AlbumBookViewerProps> = ({
  open,
  album,
  pages,
  slots,
  onClose,
  onInspectSticker,
  onPasteSticker,
  onMissingSlotClick,
}) => {
  // spreadStep: 0 = Capa do Álbum, 1..pages.length = Páginas do Álbum
  const [spreadStep, setSpreadStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const stickerByNumber = useMemo(() => {
    const map = new Map<number, Sticker>();
    for (const s of slots) map.set(s.number, s);
    return map;
  }, [slots]);

  const totalSteps = pages.length; // 0 is cover, 1..pages.length are pages
  const currentPage: AlbumPage | null = spreadStep > 0 ? pages[spreadStep - 1] || null : null;

  const canvasUnits = useMemo(() => {
    if (!currentPage?.slots) return [];
    const pageSlots = currentPage.slots;
    const seenGroups = new Set<string>();
    const result: Array<
      | { kind: 'SLOT'; slot: AlbumSlotConfig; sticker: Sticker | null }
      | {
          kind: 'COMPOSITE';
          group: string;
          layout: string;
          x: number;
          y: number;
          angle: number;
          items: Array<{ slot: AlbumSlotConfig; sticker: Sticker | null }>;
        }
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

  if (!open) return null;

  const goToStep = (next: number) => {
    if (next < 0 || next > totalSteps) return;
    setDirection(next >= spreadStep ? 1 : -1);
    setSpreadStep(next);
  };

  const makeFallbackSticker = (slot: AlbumSlotConfig): Sticker => ({
    id: `empty-${slot.id}`,
    albumId: album.id,
    number: slot.stickerNumber,
    name: `Espaço #${String(slot.stickerNumber).padStart(2, '0')}`,
    category: 'Em Breve',
    imageUrl: '',
    curiosity: '',
    rarity: 'COMMON',
    orientation: slot.orientation,
    owned: false,
  });

  const pageDark = currentPage ? isDarkHex(currentPage.bgColor) : false;

  const pageFlipVariants = {
    enter: (dir: number) => ({
      rotateY: dir > 0 ? 55 : -55,
      opacity: 0,
      scale: 0.94,
      x: dir > 0 ? 60 : -60,
    }),
    center: {
      rotateY: 0,
      opacity: 1,
      scale: 1,
      x: 0,
    },
    exit: (dir: number) => ({
      rotateY: dir > 0 ? -55 : 55,
      opacity: 0,
      scale: 0.94,
      x: dir > 0 ? -60 : 60,
    }),
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0A0C0E]/80 backdrop-blur-xl flex flex-col items-center justify-start sm:justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      {/* Top Focus Header Bar */}
      <div
        className="w-full max-w-6xl flex items-center justify-between gap-3 mb-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2.5 py-1 rounded-full bg-[#F9C80E] text-[#111315] text-[10px] font-extrabold uppercase tracking-widest shrink-0 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" /> Modo Foco
          </span>
          <h2 className="font-display text-xl sm:text-2xl truncate">{album.name}</h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-block text-xs font-bold text-white/75">
            {spreadStep === 0 ? 'Capa do Álbum' : `Página ${spreadStep} de ${totalSteps}`}
          </span>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/15 hover:bg-[#F9C80E] hover:text-[#111315] text-white transition cursor-pointer"
            aria-label="Sair do Modo Leitura"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 3D Book Stage */}
      <div
        className="relative w-full max-w-6xl flex items-center justify-center gap-2 sm:gap-4"
        style={{ perspective: 1800 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Previous Page Button */}
        <button
          disabled={spreadStep === 0}
          onClick={() => goToStep(spreadStep - 1)}
          className="hidden sm:flex w-11 h-11 rounded-full border-2 border-[#111315] bg-[#FAF8F2] hover:bg-[#F9C80E] text-[#111315] items-center justify-center shadow-[3px_3px_0px_#111315] disabled:opacity-25 cursor-pointer shrink-0 transition"
          title="Página Anterior"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Animated Page Flip Container */}
        <div className="w-full overflow-visible">
          <AnimatePresence mode="wait" custom={direction}>
            {spreadStep === 0 ? (
              /* COVER SPREAD (CAPA DO ÁLBUM) */
              <motion.div
                key="album-cover"
                custom={direction}
                variants={pageFlipVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
                className="w-full max-w-4xl mx-auto rounded-2xl border-3 border-[#F9C80E] bg-[#111315] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden grid md:grid-cols-12"
              >
                <div className="md:col-span-6 relative min-h-[300px] sm:min-h-[420px] bg-black">
                  <img
                    src={album.coverUrl}
                    alt={album.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#F9C80E] text-[#111315] font-display text-xs tracking-wider border border-[#111315]">
                    CAPA OFICIAL
                  </span>
                </div>

                <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between relative">
                  <div className="absolute inset-0 halftone-light opacity-10 pointer-events-none" />
                  <div className="relative z-10 space-y-4">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#00B4D8]">
                      <Sparkles className="w-4 h-4" /> Almanaque Fut • Edição Colecionador
                    </div>
                    <h3 className="font-display text-4xl sm:text-5xl leading-none text-[#F9C80E]">
                      {album.name}
                    </h3>
                    <p className="text-sm text-white/80 leading-relaxed">{album.description}</p>

                    <div className="p-4 rounded-xl bg-white/10 border border-white/15 space-y-2">
                      <div className="flex justify-between text-xs font-extrabold">
                        <span>Progresso da Coleção</span>
                        <span className="text-[#F9C80E]">
                          {album.collectedCount}/{album.totalStickers} ({album.progressPercent}%)
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-black/40 overflow-hidden border border-white/20">
                        <div
                          className="h-full bg-gradient-to-r from-[#0E7C3A] via-[#F9C80E] to-[#00B4D8]"
                          style={{ width: `${album.progressPercent}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-white/65">
                        {totalSteps} página(s) ilustradas • Clique em qualquer figurinha para ampliar
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => goToStep(1)}
                    disabled={totalSteps === 0}
                    className="relative z-10 mt-6 w-full comic-btn py-3.5 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-xl tracking-wide flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>ABRIR CAPA & FOLHEAR</span>
                    <ChevronRight className="w-5 h-5 text-[#F9C80E]" />
                  </button>
                </div>
              </motion.div>
            ) : (
              /* INNER ALBUM PAGE WITH 3D FLIP */
              <motion.div
                key={`page-${currentPage?.id || spreadStep}`}
                custom={direction}
                variants={pageFlipVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformStyle: 'preserve-3d',
                  backgroundColor: currentPage?.bgColor || '#FAF8F2',
                }}
                className="relative w-full rounded-2xl border-3 border-[#111315] shadow-[0_24px_65px_rgba(0,0,0,0.65)] overflow-hidden p-4 sm:p-6"
              >
                {/* Book Center Spine Shadow */}
                <div className="hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-transparent via-black/15 to-transparent pointer-events-none z-20" />

                {currentPage?.bgImageUrl && (
                  <img
                    src={currentPage.bgImageUrl}
                    alt={currentPage.title}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                    style={{ opacity: Math.min(0.65, Math.max(0.08, (currentPage.bgOpacity ?? 22) / 100)) }}
                  />
                )}
                <div
                  className={`absolute inset-0 pointer-events-none ${
                    pageDark ? 'halftone-light opacity-10' : 'halftone-overlay opacity-15'
                  }`}
                />

                {/* Page Title Strip */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b-2 border-current/15">
                  <div className={pageDark ? 'text-white' : 'text-[#111315]'}>
                    <span className="px-2 py-0.5 rounded bg-[#111315] text-[#F9C80E] text-[10px] font-extrabold uppercase tracking-wider mr-2">
                      Pág. {currentPage?.pageNumber}
                    </span>
                    <span className="font-display text-2xl sm:text-3xl tracking-wide align-middle">
                      {currentPage?.title}
                    </span>
                  </div>
                  <span className={`text-xs font-bold ${pageDark ? 'text-white/70' : 'text-[#111315]/60'}`}>
                    Toque em uma figurinha para ampliar
                  </span>
                </div>

                {/* Desktop Freeform Spread */}
                <div className="hidden md:block relative z-10 w-full aspect-[16/9] min-h-[480px]">
                  {canvasUnits.map((unit) => {
                    if (unit.kind === 'SLOT') {
                      const sl = unit.slot;
                      const st = unit.sticker || makeFallbackSticker(sl);
                      const isLand = sl.orientation === 'LANDSCAPE';
                      return (
                        <div
                          key={sl.id}
                          style={{
                            left: `${sl.x}%`,
                            top: `${sl.y}%`,
                            width: `${isLand ? LANDSCAPE_W : PORTRAIT_W}%`,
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
                              if (st.pasted) onInspectSticker(st);
                              else if (st.owned && onPasteSticker) onPasteSticker(st);
                              else onMissingSlotClick(sl.stickerNumber);
                            }}
                          />
                          {st.owned && !st.pasted && onPasteSticker && (
                            <button
                              type="button"
                              onClick={() => onPasteSticker(st)}
                              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 px-2.5 py-1 rounded-xl bg-[#F9C80E] text-[#111315] border-2 border-[#111315] text-[10px] font-extrabold whitespace-nowrap shadow cursor-pointer animate-pulse"
                            >
                              Colar Figurinha
                            </button>
                          )}
                          {st.pasted && (
                            <button
                              type="button"
                              onClick={() => onInspectSticker(st)}
                              className="opacity-0 group-hover:opacity-100 transition absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-40 px-2.5 py-0.5 rounded-full bg-[#111315] text-[#F9C80E] border border-[#F9C80E] text-[9px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shadow cursor-pointer"
                            >
                              <Eye className="w-3 h-3" /> Ver Figurinha
                            </button>
                          )}
                        </div>
                      );
                    }

                    const isQuad = unit.layout === 'QUAD_2X2';
                    const isVert = unit.layout === 'DUO_VERTICAL';
                    const ownedCount = unit.items.filter((x) => x.sticker?.pasted).length;
                    const allOwned = ownedCount === unit.items.length;
                    const frameWidthPct = isQuad ? LANDSCAPE_W * 2 : isVert ? PORTRAIT_W : PORTRAIT_W * 2;
                    const frameTitle =
                      unit.items[0]?.sticker?.name.replace(/\s*\(Parte.*?\)|\s*\(\d+\/\d+\)/gi, '') ||
                      'Quadro Composto';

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
                        <div className="flex items-center justify-between gap-1 mb-1.5 px-0.5">
                          <span className={`font-display text-sm truncate flex items-center gap-1 ${allOwned ? 'text-white' : 'text-[#111315]'}`}>
                            <Puzzle className="w-3.5 h-3.5 text-[#F9C80E] shrink-0" />
                            {frameTitle}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {allOwned && unit.items[0]?.sticker && (
                              <button
                                type="button"
                                onClick={() => onInspectSticker(unit.items[0].sticker!)}
                                className="px-2 py-0.5 rounded-full bg-[#0E7C3A] text-white border border-[#F9C80E] text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:bg-[#139A43]"
                              >
                                <Eye className="w-3 h-3" /> Ver Figurinha
                              </button>
                            )}
                            <span className="px-1.5 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] text-[9px] font-extrabold">
                              {ownedCount}/{unit.items.length}
                            </span>
                          </div>
                        </div>
                        <div className={`grid ${isVert ? 'grid-cols-1' : 'grid-cols-2'} gap-0 rounded-xl overflow-hidden border-2 border-[#111315]`}>
                          {unit.items.map(({ slot, sticker }) => {
                            const st = sticker || makeFallbackSticker(slot);
                            return (
                              <StickerCard
                                key={slot.id}
                                sticker={{ ...st, orientation: slot.orientation }}
                                size="md"
                                showQuantityBadge={false}
                                seamless
                                locked={!st.pasted}
                                onClick={() => {
                                  if (st.pasted) onInspectSticker(st);
                                  else if (st.owned && onPasteSticker) onPasteSticker(st);
                                  else onMissingSlotClick(slot.stickerNumber);
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Grid inside Reader (Grouped Composite Support) */}
                <div className="grid md:hidden grid-cols-2 gap-3 relative z-10 items-start">
                  {canvasUnits.map((unit) => {
                    if (unit.kind === 'SLOT') {
                      const sl = unit.slot;
                      const st = unit.sticker || makeFallbackSticker(sl);
                      return (
                        <div key={`rmob-${sl.id}`} className={sl.orientation === 'LANDSCAPE' ? 'col-span-2' : 'col-span-1'}>
                          <StickerCard
                            sticker={{ ...st, orientation: sl.orientation }}
                            size="md"
                            showQuantityBadge={false}
                            locked={!st.pasted}
                            onClick={() => {
                              if (st.pasted) onInspectSticker(st);
                              else if (st.owned && onPasteSticker) onPasteSticker(st);
                              else onMissingSlotClick(sl.stickerNumber);
                            }}
                          />
                          {st.owned && !st.pasted && onPasteSticker && (
                            <button
                              type="button"
                              onClick={() => onPasteSticker(st)}
                              className="mt-1 w-full py-1 rounded-lg bg-[#F9C80E] text-[#111315] border-2 border-[#111315] text-[10px] font-extrabold cursor-pointer animate-pulse"
                            >
                              Colar Figurinha
                            </button>
                          )}
                        </div>
                      );
                    }

                    const isVert = unit.layout === 'DUO_VERTICAL';
                    const ownedCount = unit.items.filter((x) => x.sticker?.pasted).length;
                    const allOwned = ownedCount === unit.items.length;
                    const frameTitle =
                      unit.items[0]?.sticker?.name.replace(/\s*\(Parte.*?\)|\s*\(\d+\/\d+\)/gi, '') || 'Quadro Composto';

                    return (
                      <div
                        key={`rmob-${unit.group}`}
                        className={`col-span-2 ${isVert ? 'max-w-[220px] mx-auto w-full' : 'w-full'} rounded-2xl border-3 p-2 ${
                          allOwned ? 'border-[#F9C80E] bg-[#111315]' : 'border-[#111315] bg-white/95'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className={`font-display text-sm truncate flex items-center gap-1 ${allOwned ? 'text-white' : 'text-[#111315]'}`}>
                            <Puzzle className="w-3.5 h-3.5 text-[#F9C80E] shrink-0" />
                            {frameTitle}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {allOwned && unit.items[0]?.sticker && (
                              <button
                                type="button"
                                onClick={() => onInspectSticker(unit.items[0].sticker!)}
                                className="px-2 py-0.5 rounded-full bg-[#0E7C3A] text-white border border-[#F9C80E] text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> Ver Figurinha
                              </button>
                            )}
                            <span className="px-1.5 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] text-[9px] font-extrabold">
                              {ownedCount}/{unit.items.length}
                            </span>
                          </div>
                        </div>
                        <div className={`grid ${isVert ? 'grid-cols-1' : 'grid-cols-2'} gap-0 rounded-xl overflow-hidden border-2 border-[#111315]`}>
                          {unit.items.map(({ slot, sticker }) => {
                            const st = sticker || makeFallbackSticker(slot);
                            return (
                              <StickerCard
                                key={`rmob-${slot.id}`}
                                sticker={{ ...st, orientation: slot.orientation }}
                                size="md"
                                showQuantityBadge={false}
                                seamless
                                locked={!st.pasted}
                                onClick={() => {
                                  if (st.pasted) onInspectSticker(st);
                                  else if (st.owned && onPasteSticker) onPasteSticker(st);
                                  else onMissingSlotClick(slot.stickerNumber);
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Next Page Button */}
        <button
          disabled={spreadStep >= totalSteps}
          onClick={() => goToStep(spreadStep + 1)}
          className="hidden sm:flex w-11 h-11 rounded-full border-2 border-[#111315] bg-[#F9C80E] hover:bg-[#FFD93D] text-[#111315] items-center justify-center shadow-[3px_3px_0px_#111315] disabled:opacity-25 cursor-pointer shrink-0 transition"
          title="Próxima Página"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Page Dot Selector (Mobile + Desktop) */}
      <div
        className="mt-4 flex flex-wrap items-center justify-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => goToStep(0)}
          className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer transition ${
            spreadStep === 0
              ? 'bg-[#F9C80E] text-[#111315] border-[#111315]'
              : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
          }`}
        >
          Capa
        </button>
        {pages.map((p, idx) => (
          <button
            key={p.id}
            onClick={() => goToStep(idx + 1)}
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer transition ${
              spreadStep === idx + 1
                ? 'bg-[#0E7C3A] text-white border-[#F9C80E]'
                : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
            }`}
          >
            Pág. {p.pageNumber}
          </button>
        ))}
      </div>
    </div>
  );
};
