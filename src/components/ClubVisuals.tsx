import React from 'react';
import type { ClubVisualConfig, UserTeam } from '../types';

export const SHIELD_SHAPES = [
  { code: 'classic', name: 'Clássico' },
  { code: 'swiss', name: 'Suíço' },
  { code: 'circle', name: 'Circular' },
  { code: 'diamond', name: 'Losango' },
  { code: 'crown', name: 'Coroado' },
  { code: 'hexagon', name: 'Hexágono' },
  { code: 'vintage-banner', name: 'Flâmula 70s' },
  { code: 'modern-chevron', name: 'V-Moderno' },
  { code: 'shield-wings', name: 'Alado Elite' },
  { code: 'brazilian-crest', name: 'Brasão Paulista' },
  { code: 'oval-seal', name: 'Selo Oval' },
  { code: 'octagon', name: 'Octógono' },
];

export const SHIELD_PATTERNS = [
  { code: 'vertical-stripes', name: 'Listras Verticais' },
  { code: 'horizontal-hoops', name: 'Faixas Horizontais' },
  { code: 'diagonal-band', name: 'Faixa Diagonal' },
  { code: 'half-split', name: 'Meio a Meio' },
  { code: 'quarters', name: 'Esquartelado' },
  { code: 'chevron-v', name: 'Chevron V' },
  { code: 'center-stripe', name: 'Faixa Central' },
  { code: 'cross', name: 'Cruz Clássica' },
  { code: 'sunburst', name: 'Raios Solares' },
  { code: 'solid-border', name: 'Liso Minimalista' },
];

export const SHIELD_ICONS = [
  { code: 'ball', name: 'Bola Clássica' },
  { code: 'star', name: 'Estrela' },
  { code: 'crown', name: 'Coroa' },
  { code: 'trophy', name: 'Taça' },
  { code: 'flame', name: 'Chama' },
  { code: 'bolt', name: 'Raio' },
  { code: 'eagle', name: 'Asas' },
  { code: 'anchor', name: 'Âncora' },
  { code: 'laurel', name: 'Louros' },
  { code: 'diamond-gem', name: 'Diamante' },
  { code: 'none', name: 'Sem Símbolo' },
];

export const JERSEY_PATTERNS = [
  { code: 'vertical-stripes', name: 'Listras Verticais' },
  { code: 'horizontal-hoops', name: 'Faixas Horizontais' },
  { code: 'diagonal-sash', name: 'Faixa Diagonal' },
  { code: 'tricolor-band', name: 'Faixa Tricolor' },
  { code: 'half-and-half', name: 'Meio a Meio' },
  { code: 'retro-90', name: 'Retrô 90s' },
  { code: 'quarters', name: 'Esquartelado' },
  { code: 'chevron-chest', name: 'V no Peito' },
  { code: 'pinstripes', name: 'Risca de Giz' },
  { code: 'sleeves-contrast', name: 'Mangas Contraste' },
];

function parseVisual(team?: Partial<UserTeam> | null): ClubVisualConfig {
  if (!team) return {};
  if (team.visualConfig) return team.visualConfig;
  if (team.visualConfigJson) {
    try {
      return JSON.parse(team.visualConfigJson);
    } catch {
      return {};
    }
  }
  return {};
}

function getShieldPath(shape: string): string {
  switch (shape) {
    case 'swiss':
      return 'M14 18 L34 22 L50 16 L66 22 L86 18 L86 55 C86 76 66 88 50 95 C34 88 14 76 14 55 Z';
    case 'circle':
      return 'M50 15 A40 40 0 1 0 50 95 A40 40 0 1 0 50 15 Z';
    case 'diamond':
      return 'M50 13 L91 54 L50 95 L9 54 Z';
    case 'crown':
      return 'M13 27 L27 16 L39 25 L50 13 L61 25 L73 16 L87 27 L83 60 C80 78 65 89 50 95 C35 89 20 78 17 60 Z';
    case 'hexagon':
      return 'M50 14 L87 33 L87 74 L50 95 L13 74 L13 33 Z';
    case 'vintage-banner':
      return 'M20 15 L80 15 L80 74 L50 95 L20 74 Z';
    case 'modern-chevron':
      return 'M14 18 L50 13 L86 18 L82 66 L50 95 L18 66 Z';
    case 'shield-wings':
      return 'M8 22 L28 16 L50 22 L72 16 L92 22 L84 44 L88 58 L74 74 L50 95 L26 74 L12 58 L16 44 Z';
    case 'brazilian-crest':
      return 'M12 19 Q50 11 88 19 L84 56 Q80 80 50 95 Q20 80 16 56 Z';
    case 'oval-seal':
      return 'M50 14 C75 14 88 32 88 54 C88 77 75 95 50 95 C25 95 12 77 12 54 C12 32 25 14 50 14 Z';
    case 'octagon':
      return 'M31 15 L69 15 L88 34 L88 72 L69 93 L31 93 L12 72 L12 34 Z';
    case 'classic':
    default:
      return 'M14 17 L86 17 L86 52 C86 75 67 88 50 95 C33 88 14 75 14 52 Z';
  }
}

const CrestIconSvg: React.FC<{ icon: string; color: string }> = ({ icon, color }) => {
  if (!icon || icon === 'none') return null;
  switch (icon) {
    case 'ball':
      return (
        <g transform="translate(50 37)">
          <circle r="10.5" fill="#FFFFFF" stroke="#111315" strokeWidth="2" />
          <polygon points="0,-5 4.7,-1.5 3,4 -3,4 -4.7,-1.5" fill="#111315" />
          <line x1="0" y1="-5" x2="0" y2="-10.5" stroke="#111315" strokeWidth="1.5" />
          <line x1="4.7" y1="-1.5" x2="10" y2="-3.5" stroke="#111315" strokeWidth="1.5" />
          <line x1="-4.7" y1="-1.5" x2="-10" y2="-3.5" stroke="#111315" strokeWidth="1.5" />
          <line x1="3" y1="4" x2="6.5" y2="8.5" stroke="#111315" strokeWidth="1.5" />
          <line x1="-3" y1="4" x2="-6.5" y2="8.5" stroke="#111315" strokeWidth="1.5" />
        </g>
      );
    case 'star':
      return (
        <polygon
          points="50,25 53.5,33.5 62.5,34 55.5,39.5 58,48.5 50,43.5 42,48.5 44.5,39.5 37.5,34 46.5,33.5"
          fill={color}
          stroke="#111315"
          strokeWidth="2"
        />
      );
    case 'crown':
      return (
        <path
          d="M36 45 L34 32 L43 38 L50 27 L57 38 L66 32 L64 45 Z"
          fill={color}
          stroke="#111315"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'trophy':
      return (
        <g fill={color} stroke="#111315" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M40 27 H60 V34 C60 40 55 43 50 43 C45 43 40 40 40 34 Z" />
          <path d="M47 43 H53 V47 H47 Z" />
          <rect x="43" y="46" width="14" height="3.5" rx="1" />
        </g>
      );
    case 'flame':
      return (
        <path
          d="M50 25 C56 32 61 36 58 43 C56 47 52 48 50 48 C44 48 41 44 42 38 C43 34 46 33 46 30 C48 31 49 28 50 25 Z"
          fill={color}
          stroke="#111315"
          strokeWidth="2"
        />
      );
    case 'bolt':
      return (
        <polygon
          points="53,24 41,38 49,38 46,49 59,35 51,35"
          fill={color}
          stroke="#111315"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'eagle':
      return (
        <path
          d="M30 33 L45 36 L50 30 L55 36 L70 33 L62 43 L50 40 L38 43 Z"
          fill={color}
          stroke="#111315"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'anchor':
      return (
        <g fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="29" r="3" />
          <line x1="50" y1="32" x2="50" y2="46" />
          <line x1="43" y1="36" x2="57" y2="36" />
          <path d="M40 42 C41 47 59 47 60 42" />
        </g>
      );
    case 'laurel':
      return (
        <g fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round">
          <path d="M44 46 C36 42 36 32 43 27" />
          <path d="M56 46 C64 42 64 32 57 27" />
          <polygon points="50,29 52.5,35 58,35.5 53.8,39 55,44.5 50,41.5 45,44.5 46.2,39 42,35.5 47.5,35" fill={color} stroke="#111315" strokeWidth="1.2" />
        </g>
      );
    case 'diamond-gem':
      return (
        <polygon
          points="50,26 61,35 50,47 39,35"
          fill={color}
          stroke="#111315"
          strokeWidth="2"
        />
      );
    default:
      return null;
  }
};

interface CrestProps {
  team?: Partial<UserTeam> | null;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<CrestProps> = ({ team, size = 44, className = '' }) => {
  const visual = parseVisual(team);
  const shape = team?.shieldCode || 'classic';
  const pattern = visual.shieldPattern || 'vertical-stripes';
  const icon = visual.shieldIcon ?? 'ball';
  const stars = Math.min(5, Math.max(0, Number(visual.stars ?? 0)));
  const borderStyle = visual.borderStyle || 'ink';

  const primary = team?.primaryColor || '#0E7C3A';
  const secondary = team?.secondaryColor || '#F9C80E';
  const accent = team?.accentColor || '#111315';
  const tag = (team?.clubTag || 'FUT').slice(0, 3).toUpperCase();
  const uid = React.useId().replace(/:/g, '');

  const shieldPath = getShieldPath(shape);
  const strokeColor =
    borderStyle === 'gold'
      ? '#F9C80E'
      : borderStyle === 'silver'
        ? '#CBD5E1'
        : borderStyle === 'white'
          ? '#FFFFFF'
          : '#111315';

  // Star arc positions above shield
  const starPositions = Array.from({ length: stars }, (_, idx) => {
    const spread = (idx - (stars - 1) / 2) * 13;
    const archY = 7 + Math.abs(idx - (stars - 1) / 2) * 2.2;
    return { x: 50 + spread, y: archY };
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 104"
      className={`shrink-0 drop-shadow-[1px_2px_0px_rgba(17,19,21,0.85)] ${className}`}
      aria-label={team?.clubName || 'Escudo do Clube'}
    >
      <defs>
        <clipPath id={`clip-${uid}`}>
          <path d={shieldPath} />
        </clipPath>
      </defs>

      {/* Championship Stars above Shield */}
      {starPositions.map((st, idx) => (
        <polygon
          key={idx}
          points={`${st.x},${st.y - 4.8} ${st.x + 1.5},${st.y - 1.2} ${st.x + 5},${st.y - 1} ${st.x + 2.2},${st.y + 1.3} ${st.x + 3.2},${st.y + 4.8} ${st.x},${st.y + 2.6} ${st.x - 3.2},${st.y + 4.8} ${st.x - 2.2},${st.y + 1.3} ${st.x - 5},${st.y - 1} ${st.x - 1.5},${st.y - 1.2}`}
          fill="#F9C80E"
          stroke="#111315"
          strokeWidth="1.2"
        />
      ))}

      {/* Shield Fill + Pattern */}
      <g clipPath={`url(#clip-${uid})`}>
        <rect x="0" y="0" width="100" height="104" fill={primary} />

        {pattern === 'vertical-stripes' && (
          <>
            <rect x="24" y="0" width="14" height="104" fill={secondary} />
            <rect x="62" y="0" width="14" height="104" fill={secondary} />
          </>
        )}
        {pattern === 'horizontal-hoops' && (
          <>
            <rect x="0" y="25" width="100" height="13" fill={secondary} />
            <rect x="0" y="50" width="100" height="13" fill={secondary} />
            <rect x="0" y="75" width="100" height="13" fill={secondary} />
          </>
        )}
        {pattern === 'diagonal-band' && (
          <polygon points="-10,16 14,16 108,96 84,96" fill={secondary} />
        )}
        {pattern === 'half-split' && <rect x="50" y="0" width="50" height="104" fill={secondary} />}
        {pattern === 'quarters' && (
          <>
            <rect x="50" y="0" width="50" height="54" fill={secondary} />
            <rect x="0" y="54" width="50" height="50" fill={secondary} />
          </>
        )}
        {pattern === 'chevron-v' && (
          <polygon points="0,24 50,58 100,24 100,40 50,74 0,40" fill={secondary} />
        )}
        {pattern === 'center-stripe' && <rect x="37" y="0" width="26" height="104" fill={secondary} />}
        {pattern === 'cross' && (
          <>
            <rect x="42" y="0" width="16" height="104" fill={secondary} />
            <rect x="0" y="47" width="100" height="14" fill={secondary} />
          </>
        )}
        {pattern === 'sunburst' && (
          <g fill={secondary} opacity="0.9">
            <polygon points="50,55 10,10 30,10" />
            <polygon points="50,55 45,10 58,10" />
            <polygon points="50,55 74,10 92,10" />
            <polygon points="50,55 96,35 96,55" />
            <polygon points="50,55 92,95 72,95" />
            <polygon points="50,55 30,95 10,95" />
            <polygon points="50,55 4,55 4,35" />
          </g>
        )}

        {/* Central Emblem Icon */}
        <CrestIconSvg icon={icon} color={secondary === primary ? '#FFFFFF' : '#F9C80E'} />

        {/* Lower Club Tag Ribbon */}
        <rect x="-5" y="55" width="110" height="21" fill={accent} opacity="0.96" />
        <rect x="-5" y="53.5" width="110" height="2" fill="#FFFFFF" opacity="0.9" />
        <rect x="-5" y="76" width="110" height="2" fill="#FFFFFF" opacity="0.9" />
      </g>

      {/* Outer Dark Ink Outline + Metallic Rim */}
      <path d={shieldPath} fill="none" stroke="#111315" strokeWidth="6.5" strokeLinejoin="round" />
      {borderStyle !== 'ink' && (
        <path d={shieldPath} fill="none" stroke={strokeColor} strokeWidth="3.2" strokeLinejoin="round" />
      )}

      {/* Club Tag Text */}
      <text
        x="50"
        y="71.5"
        textAnchor="middle"
        fill="#FFFFFF"
        stroke="#111315"
        strokeWidth="2.4"
        paintOrder="stroke"
        fontFamily="Anton, Barlow Condensed, sans-serif"
        fontSize="19"
        letterSpacing="1.6"
      >
        {tag}
      </text>
    </svg>
  );
};

interface JerseyProps {
  team?: Partial<UserTeam> | null;
  size?: number;
  className?: string;
}

export const ClubJersey: React.FC<JerseyProps> = ({ team, size = 136, className = '' }) => {
  const pattern = team?.jerseyCode || 'vertical-stripes';
  const primary = team?.primaryColor || '#0E7C3A';
  const secondary = team?.secondaryColor || '#F9C80E';
  const accent = team?.accentColor || '#111315';
  const tag = (team?.clubTag || 'FUT').slice(0, 3).toUpperCase();
  const uid = React.useId().replace(/:/g, '');

  const shirtPath =
    'M36 14 L50 22 L64 14 L82 22 L95 44 L78 55 L72 45 L72 90 L28 90 L28 45 L22 55 L5 44 L18 22 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 drop-shadow-[3px_4px_0px_#111315] ${className}`}
      aria-label="Uniforme do Clube"
    >
      <defs>
        <clipPath id={`jclip-${uid}`}>
          <path d={shirtPath} />
        </clipPath>
      </defs>

      <g clipPath={`url(#jclip-${uid})`}>
        <rect x="0" y="0" width="100" height="100" fill={primary} />

        {pattern === 'vertical-stripes' && (
          <>
            <rect x="33" y="0" width="9" height="100" fill={secondary} />
            <rect x="50" y="0" width="9" height="100" fill={secondary} />
            <rect x="67" y="0" width="9" height="100" fill={secondary} />
          </>
        )}
        {pattern === 'horizontal-hoops' && (
          <>
            <rect x="0" y="28" width="100" height="11" fill={secondary} />
            <rect x="0" y="50" width="100" height="11" fill={secondary} />
            <rect x="0" y="72" width="100" height="11" fill={secondary} />
          </>
        )}
        {pattern === 'diagonal-sash' && <polygon points="10,12 30,12 90,94 68,94" fill={secondary} />}
        {pattern === 'tricolor-band' && (
          <>
            <rect x="0" y="42" width="100" height="20" fill="#FFFFFF" />
            <rect x="0" y="46" width="100" height="5" fill={secondary} />
            <rect x="0" y="54" width="100" height="5" fill={accent} />
          </>
        )}
        {pattern === 'half-and-half' && <rect x="50" y="0" width="50" height="100" fill={secondary} />}
        {pattern === 'retro-90' && (
          <>
            <polygon points="20,24 50,48 80,24 80,38 50,62 20,38" fill={secondary} />
            <polygon points="20,54 50,78 80,54 80,64 50,88 20,64" fill={accent} opacity="0.85" />
          </>
        )}
        {pattern === 'quarters' && (
          <>
            <rect x="50" y="0" width="50" height="52" fill={secondary} />
            <rect x="0" y="52" width="50" height="48" fill={secondary} />
          </>
        )}
        {pattern === 'chevron-chest' && (
          <polygon points="20,30 50,52 80,30 80,44 50,66 20,44" fill={secondary} />
        )}
        {pattern === 'pinstripes' && (
          <g stroke={secondary} strokeWidth="2.2">
            {[28, 36, 44, 52, 60, 68].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="100" />
            ))}
          </g>
        )}
        {pattern === 'sleeves-contrast' && (
          <>
            <rect x="0" y="0" width="28" height="60" fill={secondary} />
            <rect x="72" y="0" width="28" height="60" fill={secondary} />
          </>
        )}

        {/* Sleeves trim */}
        <path d="M5 44 L22 55 L26 48 L9 38 Z" fill={accent} />
        <path d="M95 44 L78 55 L74 48 L91 38 Z" fill={accent} />

        {/* Collar */}
        <path d="M36 14 L50 26 L64 14 L58 12 L50 20 L42 12 Z" fill={accent} />
      </g>

      <path d={shirtPath} fill="none" stroke="#111315" strokeWidth="3.5" strokeLinejoin="round" />

      {/* Mini crest badge on chest */}
      <circle cx="62" cy="36" r="6.5" fill={accent} stroke="#FFFFFF" strokeWidth="1.5" />
      <text
        x="62"
        y="38.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="5"
        fontWeight="bold"
        fontFamily="Barlow Condensed, sans-serif"
      >
        {tag}
      </text>
    </svg>
  );
};
