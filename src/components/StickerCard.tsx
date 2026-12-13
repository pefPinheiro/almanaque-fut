import React, { useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import { RARITY_META, type Sticker } from '../types';

interface StickerCardProps {
  sticker: Sticker;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  locked?: boolean;
  showQuantityBadge?: boolean;
  interactive?: boolean;
  seamless?: boolean;
  onClick?: () => void;
  className?: string;
}

export function getCompositeCropStyle(sticker: Sticker): React.CSSProperties | null {
  if (!sticker.compositeUseCrop || !sticker.compositeIndex) return null;
  const type = sticker.compositeType;
  const idx = sticker.compositeIndex;

  if (type === 'DUO_HORIZONTAL') {
    return {
      backgroundImage: `url(${sticker.imageUrl})`,
      backgroundSize: '200% 100%',
      backgroundPosition: idx === 1 ? '0% 50%' : '100% 50%',
      backgroundRepeat: 'no-repeat',
    };
  }
  if (type === 'DUO_VERTICAL') {
    return {
      backgroundImage: `url(${sticker.imageUrl})`,
      backgroundSize: '100% 200%',
      backgroundPosition: idx === 1 ? '50% 0%' : '50% 100%',
      backgroundRepeat: 'no-repeat',
    };
  }
  if (type === 'QUAD_2X2') {
    const posMap: Record<number, string> = {
      1: '0% 0%',
      2: '100% 0%',
      3: '0% 100%',
      4: '100% 100%',
    };
    return {
      backgroundImage: `url(${sticker.imageUrl})`,
      backgroundSize: '200% 200%',
      backgroundPosition: posMap[idx] || '0% 0%',
      backgroundRepeat: 'no-repeat',
    };
  }
  return null;
}

/**
 * Clean Luxury Foil Bezel Corner Etchings for LEGENDARY (ZERO black dots / bubbles!)
 */
const LegendaryFoilFrame: React.FC = () => (
  <svg
    viewBox="0 0 300 400"
    preserveAspectRatio="none"
    className="absolute inset-0 w-full h-full pointer-events-none z-30"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="gold-bevel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFF7C2" />
        <stop offset="45%" stopColor="#F9C80E" />
        <stop offset="75%" stopColor="#00F5D4" />
        <stop offset="100%" stopColor="#FFF7C2" />
      </linearGradient>
    </defs>
    {/* Crisp metallic corner L-brackets */}
    <g stroke="url(#gold-bevel)" strokeWidth="3" fill="none" strokeLinecap="square" opacity="0.92">
      <path d="M12 34 L12 12 L34 12" />
      <path d="M266 12 L288 12 L288 34" />
      <path d="M12 366 L12 388 L34 388" />
      <path d="M266 388 L288 388 L288 366" />
    </g>
    {/* Subtle precision hairline inner rim */}
    <rect x="6" y="6" width="288" height="388" rx="10" fill="none" stroke="url(#gold-bevel)" strokeWidth="1" opacity="0.55" />
    {/* Delicate diamond glint marks (no circles/dots!) */}
    <g fill="#FFF7C2" opacity="0.9">
      <polygon points="150,4 152,9 157,11 152,13 150,18 148,13 143,11 148,9" />
      <polygon points="289,200 291,204 295,206 291,208 289,212 287,208 283,206 287,204" />
      <polygon points="11,200 13,204 17,206 13,208 11,212 9,208 5,206 9,204" />
    </g>
  </svg>
);

export const StickerCard: React.FC<StickerCardProps> = ({
  sticker,
  size = 'md',
  locked = false,
  showQuantityBadge = true,
  interactive = true,
  seamless = false,
  onClick,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, gx: 50, gy: 50, hovering: false });

  const rarity = sticker.rarity || 'COMMON';
  const meta = RARITY_META[rarity] || RARITY_META.COMMON;
  const isLandscape = sticker.orientation === 'LANDSCAPE';
  const cropStyle = getCompositeCropStyle(sticker);

  // EXACT uniform physical dimensions: Portrait = 3:4, Landscape = rotated 90° (4:3)
  const aspectClass = isLandscape ? 'aspect-[4/3]' : 'aspect-[3/4]';

  const sizeStyles: Record<string, string> = {
    xs: `w-20 ${aspectClass} rounded-lg`,
    sm: `${isLandscape ? 'w-40 sm:w-44' : 'w-32 sm:w-36'} ${aspectClass} rounded-xl`,
    md: `w-full ${aspectClass} ${seamless ? 'rounded-none' : 'rounded-xl'}`,
    lg: `${isLandscape ? 'w-72 sm:w-96' : 'w-64 sm:w-72 md:w-80'} ${aspectClass} rounded-2xl`,
  };

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || locked || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const maxTilt = rarity === 'LEGENDARY' ? 16 : rarity === 'RARE' || rarity === 'EPIC_GOLD' ? 14 : 10;
    const ry = (x - 0.5) * maxTilt * 2;
    const rx = -(y - 0.5) * maxTilt * 2;
    setTilt({
      rx,
      ry,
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

  if (locked) {
    return (
      <div
        onClick={onClick}
        className={`${sizeStyles[size]} relative flex flex-col items-center justify-between p-2 bg-[#EBE7DA]/92 border-2 border-dashed border-[#111315]/45 select-none overflow-hidden transition hover:border-[#111315]/80 ${onClick ? 'cursor-pointer' : ''} ${className}`}
      >
        <div className="absolute inset-0 halftone-overlay opacity-20 pointer-events-none" />
        <div className="relative z-10 w-full flex items-center justify-between text-[10px] font-bold text-[#111315]/65">
          <span className="px-1.5 py-0.5 rounded bg-[#111315]/10">#{String(sticker.number).padStart(2, '0')}</span>
          <span className="uppercase tracking-wider text-[8px] truncate max-w-[65%]">
            {sticker.category || meta.label}
          </span>
        </div>
        <div className="relative z-10 flex flex-col items-center justify-center opacity-25">
          <svg viewBox="0 0 64 64" className="w-10 h-10">
            <rect x="8" y="12" width="48" height="40" rx="6" fill="none" stroke="#111315" strokeWidth="4" strokeDasharray="5 4" />
            <circle cx="24" cy="26" r="5" fill="#111315" />
            <path d="M12 48 L28 32 L40 42 L48 35 L54 48 Z" fill="#111315" />
          </svg>
        </div>
        <div className="relative z-10 w-full text-center">
          <p className="font-condensed font-bold text-[11px] uppercase tracking-wide text-[#111315]/65 truncate">
            {sticker.name}
          </p>
          <p className="text-[8px] font-extrabold text-[#111315]/45">FALTANDO</p>
        </div>
      </div>
    );
  }

  const isFrameBreak = rarity === 'UNCOMMON';
  const isFoil = rarity === 'RARE';
  const isEpicGold = rarity === 'EPIC_GOLD';
  const isEpicInk = rarity === 'EPIC_INK';
  const isLegendary = rarity === 'LEGENDARY';

  if (seamless) {
    return (
      <div
        onClick={onClick}
        className={`relative w-full h-full ${aspectClass} overflow-hidden cursor-pointer group select-none bg-[#111315] ${className}`}
      >
        {cropStyle ? (
          <div
            style={cropStyle}
            className={`w-full h-full transition duration-300 group-hover:scale-[1.03] ${
              isEpicInk ? 'ink-art-filter' : ''
            }`}
          />
        ) : (
          <img
            src={sticker.imageUrl}
            alt={sticker.name}
            className={`w-full h-full object-cover transition duration-300 group-hover:scale-[1.03] ${
              isEpicInk ? 'ink-art-filter' : ''
            }`}
          />
        )}
        {isFoil && <div className="absolute inset-0 foil-prism-overlay opacity-55 pointer-events-none" />}
        {isEpicGold && <div className="absolute inset-0 gold-sheen-overlay pointer-events-none" />}
        {isLegendary && (
          <>
            <div className="absolute inset-0 legendary-prism-mesh pointer-events-none" />
            <div className="absolute inset-0 legendary-light-beam pointer-events-none" />
          </>
        )}
        <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#111315]/80 text-[#F9C80E] font-condensed font-extrabold text-[10px]">
          #{String(sticker.number).padStart(2, '0')}
        </div>
        {showQuantityBadge && sticker.quantity && sticker.quantity > 1 && (
          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] border border-[#111315] font-extrabold text-[10px]">
            x{sticker.quantity}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`sticker-scene relative ${size === 'md' ? 'w-full' : 'inline-block'} ${className}`}>
      <div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={onClick}
        style={
          {
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) ${
              tilt.hovering ? 'scale(1.025)' : 'scale(1)'
            }`,
            '--mx': `${tilt.mx}%`,
            '--my': `${tilt.my}%`,
            '--gx': `${tilt.gx}%`,
            '--gy': `${tilt.gy}%`,
          } as React.CSSProperties
        }
        className={`sticker-card-3d ${sizeStyles[size]} rarity-${rarity} ${
          onClick ? 'cursor-pointer' : ''
        } select-none p-1.5 sm:p-2 flex flex-col justify-between`}
      >
        {/* Luxury Metallic Bezel Corners for LEGENDARY (ZERO dots!) */}
        {isLegendary && size !== 'xs' && <LegendaryFoilFrame />}

        {/* Inner Artwork Window */}
        <div
          className={`relative flex-1 rounded-lg border-2 ${
            isEpicInk
              ? 'border-white/90 bg-black'
              : isLegendary
                ? 'border-[#F9C80E]/85 bg-[#120E21]'
                : 'border-[#111315] bg-[#1A1D21]'
          } ${isFrameBreak && !cropStyle ? 'overflow-visible' : 'overflow-hidden'}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {isFrameBreak && !cropStyle && (
            <div
              className="absolute inset-0 rounded-[6px] overflow-hidden"
              style={{ background: 'radial-gradient(circle at 50% 30%, #F9C80E 0%, #0E7C3A 75%)' }}
            >
              <div className="absolute inset-0 halftone-light opacity-30" />
            </div>
          )}

          {cropStyle ? (
            <div
              style={cropStyle}
              className={`w-full h-full rounded-[6px] relative z-10 ${isEpicInk ? 'ink-art-filter' : ''}`}
            />
          ) : (
            <img
              src={sticker.imageUrl}
              alt={sticker.name}
              loading="lazy"
              className={`w-full h-full object-cover rounded-[6px] ${
                isFrameBreak ? 'frame-break-layer relative z-10 ring-2 ring-[#111315]' : ''
              } ${isEpicInk ? 'ink-art-filter' : ''}`}
            />
          )}

          {isEpicInk && (
            <div className="absolute inset-0 halftone-light opacity-35 mix-blend-overlay pointer-events-none z-20" />
          )}
          {isFoil && <div className="absolute inset-0 foil-prism-overlay pointer-events-none z-20 rounded-[6px]" />}
          {isEpicGold && <div className="absolute inset-0 gold-sheen-overlay pointer-events-none z-20 rounded-[6px]" />}
          {isLegendary && (
            <>
              <div className="absolute inset-0 legendary-prism-mesh pointer-events-none z-20 rounded-[6px]" />
              <div className="absolute inset-0 legendary-light-beam pointer-events-none z-20 rounded-[6px]" />
              <div className="absolute inset-0 legendary-refraction pointer-events-none z-20 rounded-[6px]" />
            </>
          )}

          {interactive && (
            <div
              className="absolute inset-0 sticker-glare z-25 rounded-[6px] transition-opacity duration-200"
              style={{ opacity: tilt.hovering ? 1 : 0 }}
            />
          )}

          {size !== 'xs' && (
            <div
              className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between z-30 pointer-events-none gap-1"
              style={{ transform: 'translateZ(30px)' }}
            >
              <span className="px-1.5 py-0.5 rounded-md bg-[#111315]/90 text-[#F9C80E] font-condensed font-extrabold text-[10px] border border-white/20">
                #{String(sticker.number).padStart(2, '0')}
              </span>
              {sticker.category && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/95 text-[#111315] font-condensed font-extrabold uppercase text-[8px] sm:text-[9px] tracking-wider border border-[#111315] leading-none truncate max-w-[65%]">
                  {sticker.category}
                </span>
              )}
            </div>
          )}

          {showQuantityBadge && sticker.quantity && sticker.quantity > 1 && size !== 'xs' && (
            <div
              className="absolute bottom-1.5 right-1.5 z-30 px-2 py-0.5 rounded-full bg-[#F9C80E] text-[#111315] border-2 border-[#111315] font-extrabold text-[10px] shadow"
              style={{ transform: 'translateZ(34px)' }}
            >
              x{sticker.quantity}
            </div>
          )}
        </div>

        {/* Bottom Editorial Nameplate */}
        {size !== 'xs' ? (
          <div
            className={`relative z-30 mt-1 px-1.5 py-1 rounded-md border border-[#111315] ${
              isEpicInk
                ? 'bg-white text-[#111315]'
                : isLegendary
                  ? 'bg-gradient-to-r from-[#141022] via-[#261D3D] to-[#141022] text-white border-[#F9C80E]'
                  : isEpicGold
                    ? 'bg-[#111315] text-[#F9C80E]'
                    : 'bg-white/95 text-[#111315]'
            }`}
            style={{ transform: 'translateZ(20px)' }}
          >
            <div className="flex items-center justify-between gap-1">
              <p className="font-condensed font-extrabold uppercase tracking-wide text-[10px] sm:text-xs truncate leading-tight">
                {sticker.name}
              </p>
              {isLegendary && <Zap className="w-3 h-3 text-[#F9C80E] shrink-0" />}
            </div>
            <div className="flex items-center justify-between mt-0.5 gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className="inline-block px-1.5 py-[1px] rounded text-[8px] font-extrabold tracking-wider uppercase shrink-0"
                  style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                >
                  {meta.shortLabel}
                </span>
                {typeof sticker.globalFoundCount === 'number' && !seamless && (
                  <span
                    className="text-[8px] sm:text-[9px] font-extrabold opacity-75 shrink-0"
                    title={`${sticker.globalFoundCount} cópia(s) encontrada(s) por ${sticker.globalOwnersCount ?? 0} jogador(es)`}
                  >
                    • {sticker.globalFoundCount} achada{sticker.globalFoundCount === 1 ? '' : 's'}
                  </span>
                )}
              </div>
              {size === 'lg' && sticker.description && (
                <span className="text-[10px] opacity-80 truncate">{sticker.description}</span>
              )}
            </div>
          </div>
        ) : (
          <div className="relative z-20 mt-0.5 px-1 py-0.5 bg-[#111315] text-white rounded text-center">
            <p className="text-[8px] font-bold uppercase truncate leading-none">{sticker.name}</p>
          </div>
        )}
      </div>
    </div>
  );
};
