import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles, X, Eye } from 'lucide-react';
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
  drawn: DrawnStickerResult[];
  onClose: () => void;
}

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  open,
  packName,
  packImageUrl,
  drawn,
  onClose,
}) => {
  const [stage, setStage] = useState<'sealed' | 'ripping' | 'reveal'>('sealed');
  const [revealedIndexes, setRevealedIndexes] = useState<number[]>([]);

  if (!open) return null;

  const fireCelebration = (big: boolean) => {
    confetti({
      particleCount: big ? 110 : 45,
      spread: big ? 95 : 65,
      origin: { y: 0.6 },
      colors: ['#0E7C3A', '#F9C80E', '#00B4D8', '#FFFFFF', '#7B2CBF'],
    });
  };

  const handleTearPack = () => {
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
    onClose();
  };

  const allRevealed = drawn.length > 0 && revealedIndexes.length === drawn.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/90 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-2xl border-3 border-[#F9C80E] bg-[#161A1E] text-white p-5 sm:p-8 shadow-[0_0_60px_rgba(249,200,14,0.25)] my-auto">
        <div className="absolute inset-0 halftone-light opacity-10 pointer-events-none rounded-2xl" />

        <button
          onClick={handleResetAndClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <AnimatePresence mode="wait">
          {stage !== 'reveal' ? (
            <motion.div
              key="sealed-stage"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.25 }}
              className="relative z-10 flex flex-col items-center justify-center py-6 text-center"
            >
              <span className="px-3 py-1 rounded-full bg-[#F9C80E] text-[#111315] font-condensed font-extrabold uppercase tracking-wider text-xs mb-3">
                Abertura de Pacote Oficial
              </span>
              <h2 className="font-display text-3xl sm:text-4xl tracking-wide text-white mb-6">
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
                onClick={stage === 'sealed' ? handleTearPack : undefined}
                className="relative cursor-pointer group"
              >
                <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#0E7C3A]/40 via-[#F9C80E]/40 to-[#00B4D8]/40 blur-2xl group-hover:opacity-100 opacity-75 transition" />
                <img
                  src={packImageUrl}
                  alt={packName}
                  className="relative w-56 sm:w-64 rounded-2xl border-3 border-[#F9C80E] shadow-2xl"
                />
              </motion.div>

              <button
                onClick={handleTearPack}
                disabled={stage === 'ripping'}
                className="mt-8 comic-btn bg-[#F9C80E] hover:bg-[#FFD93D] text-[#111315] font-display text-xl tracking-wide px-8 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                {stage === 'ripping' ? 'RASGANDO PACOTE...' : 'RASGAR PACOTE AGORA!'}
              </button>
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
