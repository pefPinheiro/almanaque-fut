import React, { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { RARITY_META, type CompositeType, type Rarity, type Sticker } from '../types';

interface CompositeSticker3DCardProps {
  title: string;
  parts: Sticker[];
  rarity: Rarity;
  compositeType: CompositeType;
}

export const CompositeSticker3DCard: React.FC<CompositeSticker3DCardProps> = ({
  title,
  parts,
  rarity,
  compositeType,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, gx: 50, gy: 50, hovering: false });

  const meta = RARITY_META[rarity] || RARITY_META.COMMON;
  const isFrameBreak = rarity === 'UNCOMMON';
  const isFoil = rarity === 'RARE';
  const isEpicGold = rarity === 'EPIC_GOLD';
  const isEpicInk = rarity === 'EPIC_INK';
  const isLegendary = rarity === 'LEGENDARY';
  const isVert = compositeType === 'DUO_VERTICAL';
  const isSingleSourceCrop = parts.every(
    (p) => p.compositeUseCrop && p.imageUrl === parts[0]?.imageUrl
  );

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const maxTilt = rarity === 'LEGENDARY' ? 16 : rarity === 'RARE' || rarity === 'EPIC_GOLD' ? 14 : 10;
    setTilt({
      rx: -(y - 0.5) * maxTilt * 2,
      ry: (x - 0.5) * maxTilt * 2,
      mx: Math.round(x * 100),
      my: Math.round(y * 100),
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
      hovering: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, gx: 50, gy: 50, hovering: false });
  };

  return (
    <div className={`sticker-scene relative w-full ${isVert ? 'max-w-[260px]' : 'max-w-[360px]'} mx-auto`}>
      <div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={
          {
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) ${
              tilt.hovering ? 'scale(1.03)' : 'scale(1)'
            }`,
            '--mx': `${tilt.mx}%`,
            '--my': `${tilt.my}%`,
            '--gx': `${tilt.gx}%`,
            '--gy': `${tilt.gy}%`,
          } as React.CSSProperties
        }
        className={`sticker-card-3d w-full rounded-2xl rarity-${rarity} select-none p-2 flex flex-col justify-between relative overflow-hidden`}
      >
        {/* Luxury Metallic Bezel Corners for LEGENDARY */}
        {isLegendary && (
          <svg
            viewBox="0 0 300 300"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none z-30"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="comp-gold-bevel" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF7C2" />
                <stop offset="45%" stopColor="#F9C80E" />
                <stop offset="75%" stopColor="#00F5D4" />
                <stop offset="100%" stopColor="#FFF7C2" />
              </linearGradient>
            </defs>
            <g stroke="url(#comp-gold-bevel)" strokeWidth="3" fill="none" strokeLinecap="square" opacity="0.92">
              <path d="M12 30 L12 12 L30 12" />
              <path d="M270 12 L288 12 L288 30" />
              <path d="M12 270 L12 288 L30 288" />
              <path d="M270 288 L288 288 L288 270" />
            </g>
            <rect
              x="6"
              y="6"
              width="288"
              height="288"
              rx="10"
              fill="none"
              stroke="url(#comp-gold-bevel)"
              strokeWidth="1"
              opacity="0.55"
            />
          </svg>
        )}

        {/* Inner Artwork Window with 3D Rarity Effects */}
        <div
          className={`relative rounded-xl border-2 ${
            isEpicInk
              ? 'border-white/90 bg-black'
              : isLegendary
                ? 'border-[#F9C80E]/85 bg-[#120E21]'
                : 'border-[#111315] bg-[#1A1D21]'
          } ${isFrameBreak ? 'overflow-visible' : 'overflow-hidden'}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            className={`${isFrameBreak ? 'scale-[1.03] -translate-y-0.5 drop-shadow-[0_12px_14px_rgba(0,0,0,0.45)]' : ''} ${
              isEpicInk ? 'ink-art-filter' : ''
            } rounded-lg overflow-hidden`}
          >
            {isSingleSourceCrop ? (
              <img src={parts[0].imageUrl} alt={title} className="w-full h-auto object-cover block" />
            ) : (
              <div className={`grid ${isVert ? 'grid-cols-1' : 'grid-cols-2'} gap-0`}>
                {parts.map((part) => (
                  <img
                    key={part.id}
                    src={part.imageUrl}
                    alt={part.name}
                    className="w-full h-full object-cover block"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Rarity Overlays */}
          {isFoil && <div className="absolute inset-0 foil-prism-overlay opacity-70 pointer-events-none rounded-lg" />}
          {isEpicGold && <div className="absolute inset-0 gold-sheen-overlay pointer-events-none rounded-lg" />}
          {isLegendary && (
            <>
              <div className="absolute inset-0 legendary-prism-mesh pointer-events-none rounded-lg" />
              <div className="absolute inset-0 legendary-light-beam pointer-events-none rounded-lg" />
            </>
          )}
          <div
            className="absolute inset-0 pointer-events-none opacity-45 rounded-lg"
            style={{
              background:
                'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.42), transparent 55%)',
            }}
          />
        </div>

        {/* Footer Plate */}
        <div
          className={`relative z-20 mt-2 px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 ${
            isEpicInk
              ? 'bg-black text-white border border-white/25'
              : isLegendary
                ? 'bg-[#120E21]/95 text-white border border-[#F9C80E]/55'
                : 'bg-[#111315] text-white'
          }`}
        >
          <div className="min-w-0">
            <p className="font-display text-sm tracking-wide truncate leading-none">{title}</p>
            <p className="text-[10px] font-bold text-[#F9C80E] mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> {meta.label} • Quadro Completo ({parts.length}/{parts.length})
            </p>
          </div>
          <span className="px-2 py-0.5 rounded bg-[#F9C80E] text-[#111315] text-[9px] font-extrabold shrink-0">
            {meta.shortLabel}
          </span>
        </div>
      </div>
    </div>
  );
};
