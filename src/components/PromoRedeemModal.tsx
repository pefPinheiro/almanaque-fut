import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Gift, X, Sparkles, Coins, Package, CheckCircle2, Ticket } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { StickerCard } from './StickerCard';

interface PromoRedeemModalProps {
  open: boolean;
  onClose: () => void;
}

export const PromoRedeemModal: React.FC<PromoRedeemModalProps> = ({ open, onClose }) => {
  const { config, updateCoins, refreshMe, notify } = useApp();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reward, setReward] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = async () => {
    try {
      const res = await api('/api/promos/history');
      setHistory(res.redemptions || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (open) {
      setReward(null);
      setCode('');
      loadHistory();
    }
  }, [open]);

  if (!open) return null;

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setSubmitting(true);
    try {
      const res = await api('/api/promos/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim() }),
      });
      setReward(res);
      updateCoins(res.coins);
      await refreshMe();
      await loadHistory();
      confetti({
        particleCount: 100,
        spread: 85,
        origin: { y: 0.55 },
        colors: ['#0E7C3A', '#F9C80E', '#00B4D8', '#7B2CBF'],
      });
      notify(`Código ${res.code} resgatado com sucesso!`);
      setCode('');
    } catch (err: any) {
      notify(err.message || 'Erro ao resgatar código.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const currency = config?.currencySymbol || 'FUT';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111315]/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg comic-card bg-[#FAF8F2] p-6 relative my-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full border-2 border-[#111315] bg-white hover:bg-[#F9C80E] cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-12 h-12 rounded-xl bg-[#F9C80E] border-2 border-[#111315] flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6 text-[#111315]" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#0E7C3A]">
              Presentes do Canal no YouTube
            </span>
            <h2 className="font-display text-3xl leading-none">RESGATAR CÓDIGO</h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#111315]/75 leading-relaxed">
          Digite um código promocional divulgado nos vídeos ou lives do Almanaque Fut para ganhar{' '}
          <strong>moedas {currency}</strong>, <strong>figurinhas exclusivas</strong> ou{' '}
          <strong>pacotes grátis</strong>!
        </p>

        <form onSubmit={handleRedeem} className="flex gap-2">
          <div className="relative flex-1">
            <Ticket className="w-4 h-4 text-[#111315]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EX: ALMANAQUE2027"
              className="w-full pl-10 pr-3 py-3 rounded-xl border-2 border-[#111315] bg-white font-display text-lg uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#0E7C3A]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="comic-btn px-5 py-3 rounded-xl bg-[#0E7C3A] hover:bg-[#139A43] text-white font-display text-lg tracking-wide cursor-pointer disabled:opacity-60"
          >
            {submitting ? '...' : 'RESGATAR'}
          </button>
        </form>

        {/* Reward Celebration Box */}
        {reward && (
          <div className="p-4 rounded-2xl bg-[#111315] text-white border-2 border-[#F9C80E] text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F9C80E] text-[#111315] text-xs font-extrabold uppercase">
              <Sparkles className="w-3.5 h-3.5" /> Prêmio Resgatado!
            </div>

            {reward.rewardType === 'COINS' && (
              <div className="py-2">
                <Coins className="w-12 h-12 mx-auto text-[#F9C80E] mb-1" />
                <p className="font-display text-4xl text-[#F9C80E]">
                  +{reward.coinsAmount} {currency}
                </p>
                <p className="text-xs text-white/75 mt-1">Adicionado instantaneamente ao seu saldo!</p>
              </div>
            )}

            {reward.rewardType === 'PACK' && reward.packType && (
              <div className="flex flex-col items-center py-2">
                <img
                  src={reward.packType.imageUrl}
                  alt={reward.packType.name}
                  className="h-36 object-contain mb-2"
                />
                <p className="font-display text-2xl text-[#F9C80E]">
                  {reward.rewardQty}x {reward.packType.name}
                </p>
                <p className="text-xs text-white/75 flex items-center gap-1 mt-1">
                  <Package className="w-3.5 h-3.5" /> Já disponível no seu Inventário de Pacotes!
                </p>
              </div>
            )}

            {reward.rewardType === 'STICKER' && reward.sticker && (
              <div className="flex flex-col items-center py-2">
                <div className="w-44 mb-2">
                  <StickerCard sticker={reward.sticker} size="md" showQuantityBadge={false} />
                </div>
                <p className="text-xs text-[#F9C80E] font-bold">
                  Adicionada automaticamente ao seu álbum!
                </p>
              </div>
            )}
          </div>
        )}

        {/* Recent Redemptions */}
        {history.length > 0 && (
          <div className="pt-3 border-t-2 border-dashed border-[#111315]/15">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#111315]/55 mb-2">
              Seus Códigos Resgatados ({history.length})
            </p>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-[#111315]/15 text-xs"
                >
                  <span className="font-extrabold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7C3A]" />
                    {h.promoCode.code}
                  </span>
                  <span className="font-bold text-[#0E7C3A]">
                    {h.promoCode.rewardType === 'COINS'
                      ? `+${h.promoCode.coinsAmount} ${currency}`
                      : h.promoCode.rewardType === 'PACK'
                        ? `${h.promoCode.rewardQty}x ${h.promoCode.packType?.name || 'Pacote'}`
                        : `${h.promoCode.rewardQty}x ${h.promoCode.sticker?.name || 'Figurinha'}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
