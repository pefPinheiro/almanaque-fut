export type Rarity =
  | 'COMMON'
  | 'UNCOMMON'
  | 'RARE'
  | 'EPIC_GOLD'
  | 'EPIC_INK'
  | 'LEGENDARY';

export type StickerOrientation = 'PORTRAIT' | 'LANDSCAPE';
export type CompositeType = 'SINGLE' | 'DUO_HORIZONTAL' | 'DUO_VERTICAL' | 'QUAD_2X2';
export type PackScope = 'ALBUM_SPECIFIC' | 'MULTI_ALBUM' | 'GENERAL' | 'CUSTOM_STICKERS';

export interface AlbumSlotConfig {
  id: string;
  stickerNumber: number;
  x: number; // % center horizontal (10..90)
  y: number; // % center vertical (15..85)
  orientation: StickerOrientation;
  angle: number; // -15..15 degrees
  compositeGroup?: string | null;
  compositeLayout?: CompositeType;
  compositeIndex?: number | null;
}

export interface ClubVisualConfig {
  shieldPattern?: string;
  shieldIcon?: string;
  stars?: number;
  borderStyle?: 'ink' | 'gold' | 'silver' | 'white' | string;
  motto?: string;
}

export interface ModuleConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
}

export interface SiteConfig {
  id: number;
  siteName: string;
  currencyName: string;
  currencySymbol: string;
  initialCoins: number;
  marketFeePercent: number;
  defaultMatchReward: number;
  defaultAlbumReward: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroImageUrl: string;
  modules: {
    palpites: ModuleConfig;
    albuns: ModuleConfig;
    mercado: ModuleConfig;
    meuTime: ModuleConfig;
    rankings: ModuleConfig;
    videos: ModuleConfig;
  };
  quickSellValues: Record<Rarity, number>;
}

export interface TeamMold {
  id: string;
  type: 'SHIELD' | 'JERSEY';
  code: string;
  name: string;
  description: string;
  config: any;
  active: boolean;
  sortOrder: number;
}

export interface OfficialTeam {
  id: string;
  name: string;
  shortName: string;
  crestUrl: string;
  primaryColor: string;
  secondaryColor: string;
  leagueTag: string;
}

export interface UserTeam {
  id?: string;
  clubName: string;
  clubTag: string;
  shieldCode: string;
  jerseyCode: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  visualConfigJson?: string;
  visualConfig?: ClubVisualConfig;
}

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
  coins: number;
  team?: UserTeam | null;
  unopenedPacksCount?: number;
  pendingTradesCount?: number;
  uniqueStickersCount?: number;
  coinTransactions?: Array<{
    id: string;
    amount: number;
    type: string;
    description: string;
    createdAt: string;
  }>;
}

export interface AlbumPage {
  id: string;
  albumId: string;
  pageNumber: number;
  title: string;
  subtitle: string;
  bgImageUrl: string;
  bgColor: string;
  bgOpacity: number;
  themeStyle: 'EDITORIAL' | 'ESTADIO' | 'VINTAGE' | 'GRAFITE' | 'NOITE' | string;
  completionReward?: number;
  totalStickers?: number;
  collectedCount?: number;
  unpastedCount?: number;
  isComplete?: boolean;
  rewardClaimed?: boolean;
  slots?: AlbumSlotConfig[];
}

export interface Sticker {
  id: string;
  albumId: string;
  pageId?: string | null;
  album?: { id: string; name: string };
  number: number;
  name: string;
  category: string;
  description?: string;
  imageUrl: string;
  curiosity: string;
  rarity: Rarity;
  orientation?: StickerOrientation | string;
  compositeType?: CompositeType | string;
  compositeGroup?: string | null;
  compositeIndex?: number | null;
  compositeUseCrop?: boolean;
  owned?: boolean;
  pasted?: boolean;
  quantity?: number;
  duplicates?: number;
  globalFoundCount?: number;
  globalOwnersCount?: number;
}

export interface AlbumSummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  coverUrl: string;
  completionReward: number;
  active?: boolean;
  pagesCount?: number;
  totalStickers: number;
  collectedCount: number;
  unpastedCount?: number;
  duplicatesCount: number;
  progressPercent: number;
  isComplete: boolean;
  rewardClaimed: boolean;
}

export interface PackType {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  stickerCount: number;
  scope: PackScope;
  albumId?: string | null;
  album?: { id: string; name: string } | null;
  albumIds?: string[];
  albumNames?: string[];
  stickerIds?: string[];
  filterCategory?: string | null;
  rarityWeights: Record<Rarity, number>;
  active: boolean;
}

export interface VideoItem {
  id: string;
  title: string;
  youtubeUrl: string;
  youtubeId: string;
  embedUrl: string;
  thumbnailUrl: string;
  category: string;
  description: string;
  featured: boolean;
  publishedAt: string;
}

export const STICKER_CATEGORIES = [
  'Jogador',
  'Estádio',
  'Lance',
  'Taça',
  'Evento',
  'Escudo',
  'Torcida',
  'Relíquia',
  'Técnico',
  'Curiosidade',
];

export const RARITY_META: Record<
  Rarity,
  { label: string; shortLabel: string; badgeBg: string; badgeText: string; effectHint: string }
> = {
  COMMON: {
    label: 'Comum',
    shortLabel: 'COMUM',
    badgeBg: '#E7E2D3',
    badgeText: '#111315',
    effectHint: 'Moldura Clássica Retrô 90s',
  },
  UNCOMMON: {
    label: 'Incomum',
    shortLabel: 'FRAME BREAK',
    badgeBg: '#0E7C3A',
    badgeText: '#FFFFFF',
    effectHint: 'Efeito 3D Frame Break',
  },
  RARE: {
    label: 'Rara',
    shortLabel: 'FOIL HOLO',
    badgeBg: '#00B4D8',
    badgeText: '#111315',
    effectHint: 'Prismática Holográfica',
  },
  EPIC_GOLD: {
    label: 'Épica Ouro',
    shortLabel: 'ÉPICA OURO',
    badgeBg: '#F9C80E',
    badgeText: '#111315',
    effectHint: 'Ouro Metálico Reluzente',
  },
  EPIC_INK: {
    label: 'Épica Nanquim',
    shortLabel: 'NANQUIM HQ',
    badgeBg: '#111315',
    badgeText: '#F9C80E',
    effectHint: 'Alto Contraste HQ P&B',
  },
  LEGENDARY: {
    label: 'Lendária',
    shortLabel: 'LENDÁRIA',
    badgeBg: '#F9C80E',
    badgeText: '#111315',
    effectHint: 'Prisma Diamante 3D + Borda Ouro Líquido',
  },
};

export const SUGGESTED_STICKER_PRICES: Record<Rarity, number> = {
  COMMON: 150,
  UNCOMMON: 250,
  RARE: 450,
  EPIC_GOLD: 800,
  EPIC_INK: 1400,
  LEGENDARY: 2500,
};

export const SUGGESTED_PACK_PRICES = [
  { label: 'Pacote Padrão', price: 450 },
  { label: 'Pacote Épico', price: 1000 },
  { label: 'Pacote Lendário', price: 2500 },
];
