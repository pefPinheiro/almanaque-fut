import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Zap, X, Eye } from 'lucide-react';
import type { Sticker } from '../types';
import { StickerCard } from './StickerCard';

export interface DrawnStickerResult {
  sticker: Sticker;
  isNew: boolean;
  newQuantity: number;
}

interface PackOpeningModalProps {
  open: boolean;
  packName: string;
  packImageUrl: string;
  albumCoverUrl?: string;
  rarityWeights?: Record<string, number>;
  drawn: DrawnStickerResult[];
  onOpenPack?: () => Promise<DrawnStickerResult[] | null>;
  onClose: () => void;
}

type GlowTier = 'STANDARD' | 'EPIC' | 'LEGENDARY';

function getGlowFromPack(packName: string, weights?: Record<string, number>): GlowTier {
  const name = (packName || '').toLowerCase();
  if (name.includes('lendário') || name.includes('lendario')) return 'LEGENDARY';
  if (name.includes('épico') || name.includes('epico')) return 'EPIC';
  if (name.includes('padrão') || name.includes('padrao') || name.includes('básico') || name.includes('basico')) {
    return 'STANDARD';
  }
  if (!weights) return 'STANDARD';
  const leg = Number(weights.LEGENDARY ?? 0);
  const epic = Number(weights.EPIC_GOLD ?? 0) + Number(weights.EPIC_INK ?? 0) + Number(weights.RARE ?? 0);
  if (leg >= 15) return 'LEGENDARY';
  if (epic >= 20 || leg > 0) return 'EPIC';
  return 'STANDARD';
}

function getGlowFromDrawn(drawn: DrawnStickerResult[]): GlowTier {
  if (drawn.some((d) => d.sticker.rarity === 'LEGENDARY')) return 'LEGENDARY';
  if (drawn.some((d) => ['EPIC_GOLD', 'EPIC_INK', 'RARE'].includes(d.sticker.rarity))) return 'EPIC';
  return 'STANDARD';
}

const GLOW_STYLES: Record<GlowTier, { aura: string; drop: string; badge: string; label: string }> = {
  STANDARD: {
    aura: 'bg-white/75',
    drop: 'drop-shadow-[0_0_38px_rgba(255,255,255,0.85)]',
    badge: 'bg-white text-[#111315]',
    label: 'LUZ BRANCA • PADRÃO',
  },
  EPIC: {
    aura: 'bg-purple-500/80',
    drop: 'drop-shadow-[0_0_40px_rgba(168,85,247,0.9)]',
    badge: 'bg-purple-600 text-white',
    label: 'LUZ ROXA • ÉPICO',
  },
  LEGENDARY: {
    aura: 'bg-[#F9C80E]/85',
    drop: 'drop-shadow-[0_0_44px_rgba(249,200,14,0.95)]',
    badge: 'bg-[#F9C80E] text-[#111315]',
    label: 'LUZ DOURADA • LENDÁRIO',
  },
};

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  open,
  packName,
  packImageUrl,
  albumCoverUrl,
  rarityWeights,
  drawn: propDrawn,
  onOpenPack,
  onClose,
}) => {
  const [stage, setStage] = useState<'sealed' | 'ripping' | 'reveal'>('sealed');
  const [revealedIndexes, setRevealedIndexes] = useState<number[]>([]);
  const [localDrawn, setLocalDrawn] = useState<DrawnStickerResult[]>([]);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (open) {
      setStage('sealed');
      setRevealedIndexes([]);
      setLocalDrawn(propDrawn || []);
      setOpening(false);
    }
  }, [open, propDrawn]);

  if (!open) return null;

  const drawn = localDrawn.length > 0 ? localDrawn : propDrawn;
  const glowTier: GlowTier =
    stage === 'reveal' && drawn.length > 0
      ? getGlowFromDrawn(drawn)
      : getGlowFromPack(packName, rarityWeights);
  const glow = GLOW_STYLES[glowTier];

  const fireCelebration = (big: boolean) => {
    confetti({
      particleCount: big ? 110 : 45,
      spread: big ? 95 : 65,
      origin: { y: 0.6 },
      colors: ['#0E7C3A', '#F9C80E', '#00B4D8', '#FFFFFF', '#7B2CBF'],
    });
  };

  const handleTearPack = async () => {
    if (opening || stage !== 'sealed') return;
    if (onOpenPack && drawn.length === 0) {
      setOpening(true);
      const result = await onOpenPack();
      setOpening(false);
      if (!result || result.length === 0) {
        return;
      }
      setLocalDrawn(result);
    }

    setStage('ripping');
    setTimeout(() => {
      setStage('reveal');
      fireCelebration(false);
    }, 650);
  };

  const revealCard = (idx: number) => {
    if (revealedIndexes.includes(idx)) return;
    setRevealedIndexes((prev) => [...prev, idx]);
    const rarity = drawn[idx]?.sticker?.rarity;
    if (rarity === 'LEGENDARY' || rarity === 'EPIC_GOLD' || rarity === 'EPIC_INK') {
      fireCelebration(true);
    }
  };

  const revealAll = () => {
    setRevealedIndexes(drawn.map((_, i) => i));
    const hasHigh = drawn.some((d) =>
      ['LEGENDARY', 'EPIC_GOLD', 'EPIC_INK', 'RARE'].includes(d.sticker.rarity)
    );
    fireCelebration(hasHigh);
  };

  const handleResetAndClose = () => {
    setStage('sealed');
    setRevealedIndexes([]);
    setLocalDrawn([]);
    setOpening(false);
    onClose();
  };

  const allRevealed = drawn.length > 0 && revealedIndexes.length === drawn.length;
  const bgUrl = albumCoverUrl || '/assets/generated/hero-banner.jpg';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-[#0D1014]">
      {/* Album Cover Background */}
      <div
        className="fixed inset-0 bg-cover bg-center scale-105 opacity-35 blur-sm pointer-events-none"
        style={{ backgroundImage: `url(${bgUrl})` }}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#0D1014]/80 via-[#0D1014]/65 to-[#0D1014]/90 pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl text-white p-4 sm:p-8 my-auto">
        <button
          onClick={handleResetAndClose}
          disabled={opening || stage === 'ripping'}
          className="fixed top-5 right-5 z-30 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition cursor-pointer disabled:opacity-40"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <AnimatePresence mode="wait">
          {stage !== 'reveal' ? (
            <motion.div
              key="sealed-stage"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.2 }}
              className="relative z-10 flex flex-col items-center justify-center py-6 text-center"
            >
              <span className={`px-3 py-1 rounded-full font-condensed font-extrabold uppercase tracking-wider text-xs mb-3 ${glow.badge}`}>
                {glow.label}
              </span>
              <h2 className="font-display text-3xl sm:text-5xl tracking-wide text-white drop-shadow-lg mb-8">
                {packName}
              </h2>

              <motion.div
                animate={
                  stage === 'ripping'
                    ? {
                        rotate: [-4, 5, -7, 7, 0],
                        scale: [1, 1.08, 1.18, 0.2],
                        opacity: [1, 1, 1, 0],
                      }
                    : { y: [0, -10, 0] }
                }
                transition={
                  stage === 'ripping'
                    ? { duration: 0.65, ease: 'easeInOut' }
                    : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
                }
                onClick={stage === 'sealed' && !opening ? handleTearPack : undefined}
                className="relative cursor-pointer group flex items-center justify-center"
              >
                {/* Pure Rarity Light Aura (White = Common, Purple = Rare, Gold = Legendary) */}
                <div
                  className={`absolute -inset-8 rounded-full ${glow.aura} blur-3xl opacity-75 group-hover:opacity-100 transition duration-300 pointer-events-none`}
                />
                <img
                  src={packImageUrl}
                  alt={packName}
                  className={`relative w-56 sm:w-64 object-contain ${glow.drop} transition-transform duration-300 group-hover:scale-105`}
                />
              </motion.div>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={handleTearPack}
                  disabled={stage === 'ripping' || opening}
                  className="comic-btn bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-xl tracking-wide px-8 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Zap className="w-5 h-5 text-[#F9C80E]" />
                  {opening
                    ? 'ABRINDO...'
                    : stage === 'ripping'
                      ? 'RASGANDO PACOTE...'
                      : 'RESGATAR PACOTE AGORA!'}
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  disabled={opening || stage === 'ripping'}
                  className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm transition cursor-pointer disabled:opacity-40"
                >
                  Voltar sem resgatar
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="reveal-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative z-10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pr-8">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-[#F9C80E]">
                    {packName}
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl text-white">
                    {allRevealed
                      ? 'TODAS AS FIGURINHAS REVELADAS!'
                      : 'TOQUE NAS CARTAS PARA REVELAR'}
                  </h3>
                </div>
                {!allRevealed && (
                  <button
                    onClick={revealAll}
                    className="comic-btn bg-[#00B4D8] text-[#111315] font-bold text-sm px-4 py-2 rounded-xl inline-flex items-center gap-2 cursor-pointer self-start"
                  >
                    <Eye className="w-4 h-4" />
                    Revelar Todas
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5 items-start justify-items-center">
                {drawn.map((item, idx) => {
                  const isFlipped = revealedIndexes.includes(idx);
                  const isHigh = ['LEGENDARY', 'EPIC_GOLD', 'EPIC_INK'].includes(item.sticker.rarity);

                  return (
                    <motion.div
                      key={`${item.sticker.id}-${idx}`}
                      initial={{ opacity: 0, y: 28, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: idx * 0.08 }}
                      className="w-full max-w-[195px] flex flex-col items-center"
                    >
                      {!isFlipped ? (
                        <button
                          onClick={() => revealCard(idx)}
                          className={`w-full aspect-[3/4] rounded-xl border-2 relative overflow-hidden flex flex-col items-center justify-center gap-2 transition hover:-translate-y-1.5 cursor-pointer ${
                            isHigh
                              ? 'border-[#F9C80E] bg-gradient-to-br from-[#231942] via-[#111315] to-[#0E7C3A] shadow-[0_0_24px_rgba(249,200,14,0.45)]'
                              : 'border-white/30 bg-gradient-to-br from-[#1C232B] to-[#0D1014]'
                          }`}
                        >
                          <div className="absolute inset-0 halftone-light opacity-20" />
                          <img
                            src="/assets/logo-almanaque-fut.jpg"
                            alt="Almanaque Fut"
                            className="w-16 h-16 rounded-full border-2 border-[#F9C80E] object-cover relative z-10"
                          />
                          <span className="relative z-10 font-condensed font-extrabold text-xs uppercase tracking-widest text-[#F9C80E]">
                            {isHigh ? 'BRILHO RARO!' : 'TOCAR PARA VIRAR'}
                          </span>
                        </button>
                      ) : (
                        <motion.div
                          initial={{ rotateY: 90, scale: 0.9 }}
                          animate={{ rotateY: 0, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                          className="w-full"
                        >
                          <StickerCard sticker={item.sticker} size="md" showQuantityBadge={false} />
                          <div className="mt-2 flex items-center justify-center gap-1.5">
                            {item.isNew ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#0E7C3A] text-white text-[10px] font-extrabold uppercase tracking-wider border border-[#F9C80E]">
                                NOVA NO ÁLBUM!
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white/90 text-[10px] font-bold uppercase tracking-wider">
                                REPETIDA (x{item.newQuantity})
                              </span>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-8 flex justify-center">
                <button
                  onClick={handleResetAndClose}
                  className="comic-btn bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide px-8 py-2.5 rounded-xl cursor-pointer"
                >
                  GUARDAR NA COLEÇÃO
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
