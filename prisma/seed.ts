import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export const DEFAULT_MODULES = {
  palpites: {
    enabled: true,
    title: 'Palpites da Rodada',
    subtitle: 'Escolha o vencedor ou empate de forma 100% recreativa, acumule pontos nos rankings e ganhe moedas FUT a cada acerto.',
  },
  albuns: {
    enabled: true,
    title: 'Álbuns & Figurinhas',
    subtitle: 'Folheie álbuns temáticos multi-página com diagramação livre, cartas horizontais, painéis compostos e efeitos 3D de raridade.',
  },
  mercado: {
    enabled: true,
    title: 'Loja, Pacotes & Mercado',
    subtitle: 'Abra pacotes temáticos ou gerais, resgate códigos promocionais, negocie repetidas e troque figurinhas com a comunidade.',
  },
  meuTime: {
    enabled: true,
    title: 'Meu Time',
    subtitle: 'Estúdio criativo para desenhar o escudo oficial, o manto e a identidade visual do seu clube nos rankings.',
  },
  rankings: {
    enabled: true,
    title: 'Rankings Oficiais',
    subtitle: 'Acompanhe a classificação geral de cada competição e os maiores acertadores de cada rodada.',
  },
  videos: {
    enabled: true,
    title: 'Vídeos do Canal',
    subtitle: 'História, curiosidades raras e análises quentes direto do canal Almanaque Fut no YouTube.',
  },
};

export const DEFAULT_QUICK_SELL = {
  COMMON: 15,
  UNCOMMON: 35,
  RARE: 85,
  EPIC_GOLD: 180,
  EPIC_INK: 180,
  LEGENDARY: 420,
};

async function main() {
  console.log('🌱 Iniciando seed v3 do Almanaque Fut...');

  await prisma.siteConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      siteName: 'Almanaque Fut',
      currencyName: 'FUT',
      currencySymbol: 'FUT',
      initialCoins: 500,
      marketFeePercent: 5,
      defaultMatchReward: 50,
      defaultAlbumReward: 600,
      primaryColor: '#0E7C3A',
      secondaryColor: '#F9C80E',
      accentColor: '#00B4D8',
      heroBadge: 'TEMPORADA 2027 • PORTAL RECREATIVO OFICIAL',
      heroTitle: 'HISTÓRIA, PALPITES & FIGURINHAS DO FUTEBOL BRASILEIRO',
      heroSubtitle:
        'Dê seus palpites recreativos na rodada, ganhe moedas FUT, colecione figurinhas exclusivas em álbuns interativos, personalize o escudo do seu clube e acompanhe os vídeos do canal.',
      heroCtaText: 'Palpitar na Rodada',
      heroImageUrl: '/assets/generated/hero-banner.jpg',
      modulesJson: JSON.stringify(DEFAULT_MODULES),
      quickSellValuesJson: JSON.stringify(DEFAULT_QUICK_SELL),
    },
  });

  // Rich Visual Molds (12 Shields + 10 Jerseys — NO tactical molds!)
  const molds = [
    // 12 Shield Shapes
    { type: 'SHIELD', code: 'classic', name: 'Clássico Brasileiro', description: 'Silhueta tradicional anos 90.', configJson: JSON.stringify({ shape: 'classic' }), sortOrder: 1 },
    { type: 'SHIELD', code: 'swiss', name: 'Suíço Recortado', description: 'Topo elegante em três pontas.', configJson: JSON.stringify({ shape: 'swiss' }), sortOrder: 2 },
    { type: 'SHIELD', code: 'circle', name: 'Brasão Circular', description: 'Anel duplo clássico Almanaque.', configJson: JSON.stringify({ shape: 'circle' }), sortOrder: 3 },
    { type: 'SHIELD', code: 'diamond', name: 'Losango Imperial', description: 'Geometria ousada e marcante.', configJson: JSON.stringify({ shape: 'diamond' }), sortOrder: 4 },
    { type: 'SHIELD', code: 'crown', name: 'Coroa Urbana', description: 'Topo coroado estilo campeão.', configJson: JSON.stringify({ shape: 'crown' }), sortOrder: 5 },
    { type: 'SHIELD', code: 'hexagon', name: 'Hexágono Moderno', description: 'Seis lados geométricos.', configJson: JSON.stringify({ shape: 'hexagon' }), sortOrder: 6 },
    { type: 'SHIELD', code: 'vintage-banner', name: 'Flâmula Retrô 70s', description: 'Formato alongado histórico.', configJson: JSON.stringify({ shape: 'vintage-banner' }), sortOrder: 7 },
    { type: 'SHIELD', code: 'modern-chevron', name: 'Escudo V-Moderno', description: 'Linhas afiadas contemporâneas.', configJson: JSON.stringify({ shape: 'modern-chevron' }), sortOrder: 8 },
    { type: 'SHIELD', code: 'shield-wings', name: 'Alado de Elite', description: 'Laterais aladas estilo águia.', configJson: JSON.stringify({ shape: 'shield-wings' }), sortOrder: 9 },
    { type: 'SHIELD', code: 'brazilian-crest', name: 'Brasão Paulista', description: 'Escudo largo com base pontiaguda.', configJson: JSON.stringify({ shape: 'brazilian-crest' }), sortOrder: 10 },
    { type: 'SHIELD', code: 'oval-seal', name: 'Selo Oval Clássico', description: 'Inspirado nos grandes clubes europeus.', configJson: JSON.stringify({ shape: 'oval-seal' }), sortOrder: 11 },
    { type: 'SHIELD', code: 'octagon', name: 'Octógono Blindado', description: 'Presença pesada de oito faces.', configJson: JSON.stringify({ shape: 'octagon' }), sortOrder: 12 },

    // 10 Jersey Patterns
    { type: 'JERSEY', code: 'vertical-stripes', name: 'Listras Verticais', description: 'Tradição listrada vertical.', configJson: JSON.stringify({ pattern: 'vertical-stripes' }), sortOrder: 1 },
    { type: 'JERSEY', code: 'horizontal-hoops', name: 'Faixas Horizontais', description: 'Faixas largas clássicas.', configJson: JSON.stringify({ pattern: 'horizontal-hoops' }), sortOrder: 2 },
    { type: 'JERSEY', code: 'diagonal-sash', name: 'Faixa Diagonal', description: 'Banda transversal elegante.', configJson: JSON.stringify({ pattern: 'diagonal-sash' }), sortOrder: 3 },
    { type: 'JERSEY', code: 'tricolor-band', name: 'Faixa Tricolor', description: 'Banda horizontal tricolor central.', configJson: JSON.stringify({ pattern: 'tricolor-band' }), sortOrder: 4 },
    { type: 'JERSEY', code: 'half-and-half', name: 'Meio a Meio', description: 'Divisão simétrica bicolor.', configJson: JSON.stringify({ pattern: 'half-and-half' }), sortOrder: 5 },
    { type: 'JERSEY', code: 'retro-90', name: 'Grafismo Retrô 90s', description: 'Estampa chevron anos 90.', configJson: JSON.stringify({ pattern: 'retro-90' }), sortOrder: 6 },
    { type: 'JERSEY', code: 'quarters', name: 'Esquartelado', description: 'Quatro quadrantes alternados.', configJson: JSON.stringify({ pattern: 'quarters' }), sortOrder: 7 },
    { type: 'JERSEY', code: 'chevron-chest', name: 'V no Peito', description: 'Chevron de impacto no tórax.', configJson: JSON.stringify({ pattern: 'chevron-chest' }), sortOrder: 8 },
    { type: 'JERSEY', code: 'pinstripes', name: 'Risca de Giz', description: 'Linhas finas refinadas.', configJson: JSON.stringify({ pattern: 'pinstripes' }), sortOrder: 9 },
    { type: 'JERSEY', code: 'sleeves-contrast', name: 'Mangas Contrastantes', description: 'Corpo limpo com mangas em destaque.', configJson: JSON.stringify({ pattern: 'sleeves-contrast' }), sortOrder: 10 },
  ];

  for (const mold of molds) {
    await prisma.teamMold.upsert({ where: { code: mold.code }, update: mold, create: mold });
  }

  // Official Teams Catalog
  const teamsCatalog = [
    { name: 'Flamengo', shortName: 'FLA', primaryColor: '#C1121F', secondaryColor: '#111315', leagueTag: 'Brasileirão' },
    { name: 'Palmeiras', shortName: 'PAL', primaryColor: '#0E7C3A', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Corinthians', shortName: 'COR', primaryColor: '#111315', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'São Paulo', shortName: 'SAO', primaryColor: '#D62828', secondaryColor: '#111315', leagueTag: 'Brasileirão' },
    { name: 'Atlético-MG', shortName: 'CAM', primaryColor: '#1D1E22', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Cruzeiro', shortName: 'CRU', primaryColor: '#023E8A', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Grêmio', shortName: 'GRE', primaryColor: '#0077B6', secondaryColor: '#111315', leagueTag: 'Brasileirão' },
    { name: 'Internacional', shortName: 'INT', primaryColor: '#C1121F', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Botafogo', shortName: 'BOT', primaryColor: '#111315', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Fluminense', shortName: 'FLU', primaryColor: '#780000', secondaryColor: '#0E7C3A', leagueTag: 'Brasileirão' },
    { name: 'Vasco da Gama', shortName: 'VAS', primaryColor: '#111315', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Santos', shortName: 'SAN', primaryColor: '#2B2D42', secondaryColor: '#FFFFFF', leagueTag: 'Brasileirão' },
    { name: 'Bahia', shortName: 'BAH', primaryColor: '#00509D', secondaryColor: '#D62828', leagueTag: 'Brasileirão' },
    { name: 'Fortaleza', shortName: 'FOR', primaryColor: '#023E8A', secondaryColor: '#C1121F', leagueTag: 'Brasileirão' },
    { name: 'Boca Juniors', shortName: 'BOC', primaryColor: '#003566', secondaryColor: '#F9C80E', leagueTag: 'Libertadores' },
    { name: 'River Plate', shortName: 'RIV', primaryColor: '#D62828', secondaryColor: '#FFFFFF', leagueTag: 'Libertadores' },
  ];

  for (const t of teamsCatalog) {
    await prisma.team.upsert({ where: { name: t.name }, update: t, create: t });
  }

  const existingAdmin = await prisma.user.findUnique({ where: { email: 'admin@almanaquefut.com' } });
  if (existingAdmin) {
    console.log('✅ Seed já aplicado anteriormente.');
    return;
  }

  // Users
  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash = await bcrypt.hash('123456', 10);
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const admin = await prisma.user.create({
    data: {
      name: 'Diretor Almanaque',
      username: 'almanaque_admin',
      email: 'admin@almanaquefut.com',
      passwordHash: adminHash,
      role: 'ADMIN',
      emailVerified: true,
      coins: 9999,
      lastLoginAt: new Date(now - 15 * 60 * 1000),
      loginCount: 24,
      team: {
        create: {
          clubName: 'Almanaque FC',
          clubTag: 'ALF',
          shieldCode: 'circle',
          jerseyCode: 'retro-90',
          primaryColor: '#0E7C3A',
          secondaryColor: '#F9C80E',
          accentColor: '#00B4D8',
          visualConfigJson: JSON.stringify({
            shieldPattern: 'sunburst',
            shieldIcon: 'crown',
            stars: 3,
            borderStyle: 'gold',
            motto: 'História em Cada Lance',
          }),
        },
      },
    },
  });

  const jogador = await prisma.user.create({
    data: {
      name: 'Lucas Camisa 10',
      username: 'lucas_c10',
      email: 'jogador@almanaquefut.com',
      passwordHash: userHash,
      role: 'USER',
      emailVerified: true,
      coins: 850,
      lastLoginAt: new Date(now - 2 * hour),
      loginCount: 14,
      team: {
        create: {
          clubName: 'Real Várzea 94',
          clubTag: 'RV9',
          shieldCode: 'brazilian-crest',
          jerseyCode: 'vertical-stripes',
          primaryColor: '#0E7C3A',
          secondaryColor: '#F9C80E',
          accentColor: '#111315',
          visualConfigJson: JSON.stringify({
            shieldPattern: 'vertical-stripes',
            shieldIcon: 'ball',
            stars: 2,
            borderStyle: 'ink',
            motto: 'Futebol Raiz desde 1994',
          }),
        },
      },
    },
  });

  const rival = await prisma.user.create({
    data: {
      name: 'Marina Tricolor',
      username: 'marina_fut',
      email: 'rival@almanaquefut.com',
      passwordHash: userHash,
      role: 'USER',
      emailVerified: true,
      coins: 1120,
      lastLoginAt: new Date(now - 4 * hour),
      loginCount: 19,
      team: {
        create: {
          clubName: 'Estrela Canarinha',
          clubTag: 'ESC',
          shieldCode: 'crown',
          jerseyCode: 'diagonal-sash',
          primaryColor: '#0077B6',
          secondaryColor: '#F9C80E',
          accentColor: '#111315',
          visualConfigJson: JSON.stringify({
            shieldPattern: 'diagonal-band',
            shieldIcon: 'star',
            stars: 3,
            borderStyle: 'gold',
            motto: 'Brilho em Campo',
          }),
        },
      },
    },
  });

  const tatico = await prisma.user.create({
    data: {
      name: 'Rafael Prancheta',
      username: 'rafa_tatico',
      email: 'tatico@almanaquefut.com',
      passwordHash: userHash,
      role: 'USER',
      coins: 940,
      lastLoginAt: new Date(now - 1 * day),
      loginCount: 9,
      team: {
        create: {
          clubName: 'Esporte Clube Grafite',
          clubTag: 'ECG',
          shieldCode: 'diamond',
          jerseyCode: 'tricolor-band',
          primaryColor: '#D62828',
          secondaryColor: '#111315',
          accentColor: '#F9C80E',
          visualConfigJson: JSON.stringify({
            shieldPattern: 'quarters',
            shieldIcon: 'flame',
            stars: 1,
            borderStyle: 'ink',
            motto: 'Arte Urbana e Gol',
          }),
        },
      },
    },
  });

  const arquibancada = await prisma.user.create({
    data: {
      name: 'Bruna Arquibancada',
      username: 'bruna_arq',
      email: 'arquibancada@almanaquefut.com',
      passwordHash: userHash,
      role: 'USER',
      coins: 720,
      lastLoginAt: new Date(now - 2 * day),
      loginCount: 6,
      team: {
        create: {
          clubName: 'Fúria Esmeralda',
          clubTag: 'FES',
          shieldCode: 'shield-wings',
          jerseyCode: 'horizontal-hoops',
          primaryColor: '#1B4332',
          secondaryColor: '#74C69D',
          accentColor: '#F9C80E',
          visualConfigJson: JSON.stringify({
            shieldPattern: 'chevron-v',
            shieldIcon: 'eagle',
            stars: 2,
            borderStyle: 'gold',
            motto: 'Voz da Arquibancada',
          }),
        },
      },
    },
  });

  const colecionador = await prisma.user.create({
    data: {
      name: 'Pedro Relíquias',
      username: 'pedro_90s',
      email: 'colecionador@almanaquefut.com',
      passwordHash: userHash,
      role: 'USER',
      coins: 1460,
      lastLoginAt: new Date(now - 6 * hour),
      loginCount: 31,
      team: {
        create: {
          clubName: 'Atlético Halftone',
          clubTag: 'AHT',
          shieldCode: 'hexagon',
          jerseyCode: 'quarters',
          primaryColor: '#7B2CBF',
          secondaryColor: '#F9C80E',
          accentColor: '#00B4D8',
          visualConfigJson: JSON.stringify({
            shieldPattern: 'cross',
            shieldIcon: 'trophy',
            stars: 4,
            borderStyle: 'silver',
            motto: 'Coleção Completa',
          }),
        },
      },
    },
  });

  // =====================================================================
  // ALBUMS WITH UNIFORM-SIZE FREEFORM SLOT LAYOUTS (x, y, angle, composite!)
  // =====================================================================
  const albumBrasileirao = await prisma.album.create({
    data: {
      name: 'Brasileirão 2027 — Edição Oficial',
      slug: 'brasileirao-2027',
      description:
        'Álbum com páginas diagramadas sob medida: cartas verticais e horizontais do mesmo tamanho, angulação editorial e painéis compostos de 2 e 4 partes!',
      coverUrl: '/assets/generated/sticker-maracana.jpg',
      completionReward: 800,
      active: true,
      sortOrder: 1,
    },
  });

  const brPage1 = await prisma.albumPage.create({
    data: {
      albumId: albumBrasileirao.id,
      pageNumber: 1,
      title: 'Craques & Lances Decisivos',
      subtitle: 'Disposição editorial com leve angulação — todas as cartas no padrão oficial.',
      bgImageUrl: '/assets/generated/hero-banner.jpg',
      bgColor: '#0E2417',
      bgOpacity: 24,
      themeStyle: 'ESTADIO',
      slotsJson: JSON.stringify([
        { id: 'br1-s1', stickerNumber: 1, x: 14, y: 50, orientation: 'PORTRAIT', angle: -3, compositeLayout: 'SINGLE' },
        { id: 'br1-s2', stickerNumber: 2, x: 38, y: 46, orientation: 'PORTRAIT', angle: 2, compositeLayout: 'SINGLE' },
        { id: 'br1-s3', stickerNumber: 3, x: 62, y: 52, orientation: 'PORTRAIT', angle: -2, compositeLayout: 'SINGLE' },
        { id: 'br1-s4', stickerNumber: 4, x: 86, y: 48, orientation: 'PORTRAIT', angle: 3, compositeLayout: 'SINGLE' },
      ]),
    },
  });

  const brPage2 = await prisma.albumPage.create({
    data: {
      albumId: albumBrasileirao.id,
      pageNumber: 2,
      title: 'Templos, Torcidas & Quadro Duplo',
      subtitle: 'Carta horizontal panorâmica + quadro composto de 2 partes (#06 e #07) com o mesmo tamanho oficial.',
      bgImageUrl: '/assets/generated/sticker-torcida.jpg',
      bgColor: '#FBF7EC',
      bgOpacity: 16,
      themeStyle: 'EDITORIAL',
      slotsJson: JSON.stringify([
        { id: 'br2-s5', stickerNumber: 5, x: 24, y: 30, orientation: 'LANDSCAPE', angle: -2, compositeLayout: 'SINGLE' },
        { id: 'br2-s8', stickerNumber: 8, x: 24, y: 74, orientation: 'PORTRAIT', angle: 2, compositeLayout: 'SINGLE' },
        { id: 'br2-s6', stickerNumber: 6, x: 63, y: 50, orientation: 'PORTRAIT', angle: 0, compositeGroup: 'br27-templo-duo', compositeLayout: 'DUO_HORIZONTAL', compositeIndex: 1 },
        { id: 'br2-s7', stickerNumber: 7, x: 81, y: 50, orientation: 'PORTRAIT', angle: 0, compositeGroup: 'br27-templo-duo', compositeLayout: 'DUO_HORIZONTAL', compositeIndex: 2 },
      ]),
    },
  });

  const brPage3 = await prisma.albumPage.create({
    data: {
      albumId: albumBrasileirao.id,
      pageNumber: 3,
      title: 'Pôster Especial — A Glória em 4 Partes',
      subtitle: 'Quadro quádruplo central (2×2) formado pelas figurinhas #09, #10, #11 e #12.',
      bgImageUrl: '/assets/generated/sticker-taca-ouro.jpg',
      bgColor: '#17141F',
      bgOpacity: 22,
      themeStyle: 'NOITE',
      slotsJson: JSON.stringify([
        { id: 'br3-s9', stickerNumber: 9, x: 38, y: 32, orientation: 'LANDSCAPE', angle: 0, compositeGroup: 'br27-final-quad', compositeLayout: 'QUAD_2X2', compositeIndex: 1 },
        { id: 'br3-s10', stickerNumber: 10, x: 62, y: 32, orientation: 'LANDSCAPE', angle: 0, compositeGroup: 'br27-final-quad', compositeLayout: 'QUAD_2X2', compositeIndex: 2 },
        { id: 'br3-s11', stickerNumber: 11, x: 38, y: 68, orientation: 'LANDSCAPE', angle: 0, compositeGroup: 'br27-final-quad', compositeLayout: 'QUAD_2X2', compositeIndex: 3 },
        { id: 'br3-s12', stickerNumber: 12, x: 62, y: 68, orientation: 'LANDSCAPE', angle: 0, compositeGroup: 'br27-final-quad', compositeLayout: 'QUAD_2X2', compositeIndex: 4 },
      ]),
    },
  });

  const brStickersData = [
    { pageId: brPage1.id, number: 1, name: 'O Camisa 10 do Título', category: 'Jogador', description: 'Protagonista da arrancada 2027', imageUrl: '/assets/generated/sticker-joia-2027.jpg', curiosity: 'Líder absoluto em passes decisivos e bolas paradas na temporada 2027, resgatando a escola clássica do drible curto brasileiro.', rarity: 'LEGENDARY', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: brPage1.id, number: 2, name: 'A Muralha da Meta', category: 'Lance', description: 'Defesa milagrosa nos acréscimos', imageUrl: '/assets/generated/sticker-muralha.jpg', curiosity: 'Voo plástico no ângulo aos 48 minutos do segundo tempo que garantiu a vitória fora de casa e virou capa da rodada.', rarity: 'UNCOMMON', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: brPage1.id, number: 3, name: 'O Xerife na Chuva', category: 'Jogador', description: 'Liderança sob temporal histórico', imageUrl: '/assets/generated/sticker-xerife.jpg', curiosity: 'Com braçadeira e raça, venceu todos os duelos aéreos debaixo de chuva torrencial em um clássico memorável.', rarity: 'RARE', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: brPage1.id, number: 4, name: 'Taça da Série A 2027', category: 'Taça', description: 'O troféu mais cobiçado do país', imageUrl: '/assets/generated/sticker-taca-ouro.jpg', curiosity: 'Objeto de desejo de 20 gigantes ao longo de 38 rodadas de pura emoção, reviravoltas e pontos corridos.', rarity: 'EPIC_GOLD', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: brPage2.id, number: 5, name: 'Gol de Placa ao Entardecer', category: 'Evento', description: 'Figurinha panorâmica horizontal da abertura', imageUrl: '/assets/generated/hero-banner.jpg', curiosity: 'Abertura oficial do campeonato com estádio lotado, bandeiras em verde e amarelo e atmosfera digna dos grandes almanaques.', rarity: 'RARE', orientation: 'LANDSCAPE', compositeType: 'SINGLE' },
    { pageId: brPage2.id, number: 6, name: 'Templo do Futebol (Parte 1/2)', category: 'Estádio', description: 'Lado esquerdo do painel panorâmico', imageUrl: '/assets/generated/sticker-maracana.jpg', curiosity: 'Palco de mais de 180 clássicos decisivos na história do Campeonato Brasileiro desde 1971.', rarity: 'UNCOMMON', orientation: 'PORTRAIT', compositeType: 'DUO_HORIZONTAL', compositeGroup: 'br27-templo-duo', compositeIndex: 1, compositeUseCrop: true },
    { pageId: brPage2.id, number: 7, name: 'Templo do Futebol (Parte 2/2)', category: 'Estádio', description: 'Lado direito do painel panorâmico', imageUrl: '/assets/generated/sticker-maracana.jpg', curiosity: 'Quando reunida com a figurinha #06, forma a vista panorâmica completa das arquibancadas iluminadas!', rarity: 'UNCOMMON', orientation: 'PORTRAIT', compositeType: 'DUO_HORIZONTAL', compositeGroup: 'br27-templo-duo', compositeIndex: 2, compositeUseCrop: true },
    { pageId: brPage2.id, number: 8, name: 'Força da Arquibancada', category: 'Torcida', description: 'Festa popular em bandeirões e bateria', imageUrl: '/assets/generated/sticker-torcida.jpg', curiosity: 'Mosaicos, charangas e bandeiras que transformam cada domingo no maior espetáculo cultural do esporte.', rarity: 'COMMON', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: brPage3.id, number: 9, name: 'Noite de Final — Pôster (1/4)', category: 'Evento', description: 'Quadrante superior esquerdo do pôster 4 partes', imageUrl: '/assets/generated/hero-banner.jpg', curiosity: 'Reúna as 4 partes (#09, #10, #11 e #12) para montar o mural gigante da grande decisão do Brasileirão 2027!', rarity: 'RARE', orientation: 'LANDSCAPE', compositeType: 'QUAD_2X2', compositeGroup: 'br27-final-quad', compositeIndex: 1, compositeUseCrop: true },
    { pageId: brPage3.id, number: 10, name: 'Noite de Final — Pôster (2/4)', category: 'Evento', description: 'Quadrante superior direito do pôster 4 partes', imageUrl: '/assets/generated/hero-banner.jpg', curiosity: 'O chute de efeito que atravessa o céu dourado com rastro de grafite brasileiro.', rarity: 'RARE', orientation: 'LANDSCAPE', compositeType: 'QUAD_2X2', compositeGroup: 'br27-final-quad', compositeIndex: 2, compositeUseCrop: true },
    { pageId: brPage3.id, number: 11, name: 'Noite de Final — Pôster (3/4)', category: 'Evento', description: 'Quadrante inferior esquerdo do pôster 4 partes', imageUrl: '/assets/generated/hero-banner.jpg', curiosity: 'A multidão em pé nas arquibancadas empurrando o time nos minutos finais.', rarity: 'EPIC_GOLD', orientation: 'LANDSCAPE', compositeType: 'QUAD_2X2', compositeGroup: 'br27-final-quad', compositeIndex: 3, compositeUseCrop: true },
    { pageId: brPage3.id, number: 12, name: 'Noite de Final — Pôster (4/4)', category: 'Evento', description: 'Quadrante inferior direito — peça final do pôster!', imageUrl: '/assets/generated/hero-banner.jpg', curiosity: 'A quarta e última peça que completa o mural lendário de 4 partes da temporada!', rarity: 'LEGENDARY', orientation: 'LANDSCAPE', compositeType: 'QUAD_2X2', compositeGroup: 'br27-final-quad', compositeIndex: 4, compositeUseCrop: true },
  ];

  const createdBrStickers = [];
  for (const s of brStickersData) {
    createdBrStickers.push(await prisma.sticker.create({ data: { ...s, albumId: albumBrasileirao.id } }));
  }

  // Album 2: Lendas Históricas
  const albumLendas = await prisma.album.create({
    data: {
      name: 'Lendas & Histórias do Futebol',
      slug: 'lendas-historicas',
      description: 'O arquivo definitivo do canal Almanaque Fut: relíquias em Nanquim HQ, chuteiras dos anos 90 e painéis duplos.',
      coverUrl: '/assets/generated/sticker-taca-ouro.jpg',
      completionReward: 900,
      active: true,
      sortOrder: 2,
    },
  });

  const lendasPage1 = await prisma.albumPage.create({
    data: {
      albumId: albumLendas.id,
      pageNumber: 1,
      title: 'Mestres em Nanquim & Ouro',
      subtitle: 'Homenagem em estilo história em quadrinhos às grandes lendas do passado.',
      bgImageUrl: '/assets/generated/sticker-maestro-classico.jpg',
      bgColor: '#F3ECD9',
      bgOpacity: 14,
      themeStyle: 'VINTAGE',
      slotsJson: JSON.stringify([
        { id: 'ln1-s1', stickerNumber: 1, x: 22, y: 50, orientation: 'PORTRAIT', angle: -3, compositeLayout: 'SINGLE' },
        { id: 'ln1-s2', stickerNumber: 2, x: 50, y: 48, orientation: 'PORTRAIT', angle: 0, compositeLayout: 'SINGLE' },
        { id: 'ln1-s3', stickerNumber: 3, x: 78, y: 50, orientation: 'PORTRAIT', angle: 3, compositeLayout: 'SINGLE' },
      ]),
    },
  });

  const lendasPage2 = await prisma.albumPage.create({
    data: {
      albumId: albumLendas.id,
      pageNumber: 2,
      title: 'Relíquias dos Anos 90 & Painel Histórico',
      subtitle: 'Carta horizontal clássica + painel duplo completo em destaque.',
      bgImageUrl: '/assets/generated/sticker-chuteira-90.jpg',
      bgColor: '#161A1E',
      bgOpacity: 20,
      themeStyle: 'GRAFITE',
      slotsJson: JSON.stringify([
        { id: 'ln2-s4', stickerNumber: 4, x: 25, y: 50, orientation: 'LANDSCAPE', angle: -3, compositeLayout: 'SINGLE' },
        { id: 'ln2-s5', stickerNumber: 5, x: 63, y: 50, orientation: 'PORTRAIT', angle: 2, compositeGroup: 'lendas-torcida-duo', compositeLayout: 'DUO_HORIZONTAL', compositeIndex: 1 },
        { id: 'ln2-s6', stickerNumber: 6, x: 81, y: 50, orientation: 'PORTRAIT', angle: 2, compositeGroup: 'lendas-torcida-duo', compositeLayout: 'DUO_HORIZONTAL', compositeIndex: 2 },
      ]),
    },
  });

  const lendasStickersData = [
    { pageId: lendasPage1.id, number: 1, name: 'Maestro do Nanquim', category: 'Jogador', description: 'Edição Especial HQ • Anos 70', imageUrl: '/assets/generated/sticker-maestro-classico.jpg', curiosity: 'Em 1970, a cadência no domínio de peito redefiniu o ritmo do futebol mundial. Carta em alto contraste nanquim.', rarity: 'EPIC_INK', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: lendasPage1.id, number: 2, name: 'A Taça de Ouro Imortal', category: 'Taça', description: 'Símbolo eterno de conquistas lendárias', imageUrl: '/assets/generated/sticker-taca-alt.jpg', curiosity: 'Erguida sob chuvas de papel picado em finais históricas relembradas nos episódios mais vistos do canal.', rarity: 'LEGENDARY', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: lendasPage1.id, number: 3, name: 'Voo do Goleiro 94', category: 'Lance', description: 'Defesa histórica com uniforme geométrico', imageUrl: '/assets/generated/sticker-muralha-alt.jpg', curiosity: 'Com uniformes estampados inesquecíveis dos anos 90, protagonizou a defesa de ponta de dedo que garantiu o título nos pênaltis.', rarity: 'RARE', orientation: 'PORTRAIT', compositeType: 'SINGLE' },
    { pageId: lendasPage2.id, number: 4, name: 'Chuteira Preta de Couro 1990', category: 'Relíquia', description: 'A chuteira clássica de língua dobrada', imageUrl: '/assets/generated/sticker-chuteira-90.jpg', curiosity: 'Antes das chuteiras neon ultraleves, o couro preto engraxado antes do jogo era sinônimo de chute seco e efeito na bola.', rarity: 'COMMON', orientation: 'LANDSCAPE', compositeType: 'SINGLE' },
    { pageId: lendasPage2.id, number: 5, name: 'Festa da Geral 1983 (Parte 1/2)', category: 'Torcida', description: 'Lado esquerdo do painel duplo histórico', imageUrl: '/assets/generated/sticker-torcida.jpg', curiosity: 'Mais de 155 mil torcedores registrados na arquibancada em uma das maiores festas populares do futebol brasileiro.', rarity: 'EPIC_GOLD', orientation: 'PORTRAIT', compositeType: 'DUO_HORIZONTAL', compositeGroup: 'lendas-torcida-duo', compositeIndex: 1, compositeUseCrop: true },
    { pageId: lendasPage2.id, number: 6, name: 'Festa da Geral 1983 (Parte 2/2)', category: 'Torcida', description: 'Lado direito do painel duplo histórico', imageUrl: '/assets/generated/sticker-torcida.jpg', curiosity: 'Unida à #05, completa a visão panorâmica da charanga e das bandeiras históricas!', rarity: 'EPIC_GOLD', orientation: 'PORTRAIT', compositeType: 'DUO_HORIZONTAL', compositeGroup: 'lendas-torcida-duo', compositeIndex: 2, compositeUseCrop: true },
  ];

  const createdLendasStickers = [];
  for (const s of lendasStickersData) {
    createdLendasStickers.push(await prisma.sticker.create({ data: { ...s, albumId: albumLendas.id } }));
  }

  // =====================================================================
  // PACKS DEMONSTRATING ALL 4 SCOPES (ALBUM_SPECIFIC, MULTI_ALBUM, GENERAL, CUSTOM_STICKERS)
  // =====================================================================
  const packBr = await prisma.packType.create({
    data: {
      name: 'Pacote Brasileirão 2027',
      description: 'Entrega exclusivamente 4 figurinhas do álbum oficial Brasileirão 2027.',
      imageUrl: '/assets/generated/pack-brasileirao.jpg',
      price: 120,
      stickerCount: 4,
      scope: 'ALBUM_SPECIFIC',
      albumId: albumBrasileirao.id,
      rarityWeightsJson: JSON.stringify({ COMMON: 38, UNCOMMON: 26, RARE: 18, EPIC_GOLD: 8, EPIC_INK: 4, LEGENDARY: 6 }),
      active: true,
    },
  });

  const packLendas = await prisma.packType.create({
    data: {
      name: 'Pacote Duplo: Brasileirão + Lendas',
      description: 'Pacote multi-álbuns combinando as coleções Brasileirão 2027 e Lendas Históricas.',
      imageUrl: '/assets/generated/pack-lendas.jpg',
      price: 150,
      stickerCount: 4,
      scope: 'MULTI_ALBUM',
      albumIdsJson: JSON.stringify([albumBrasileirao.id, albumLendas.id]),
      rarityWeightsJson: JSON.stringify({ COMMON: 32, UNCOMMON: 24, RARE: 18, EPIC_GOLD: 10, EPIC_INK: 10, LEGENDARY: 6 }),
      active: true,
    },
  });

  const packEspecialEstadios = await prisma.packType.create({
    data: {
      name: 'Pacote Especial: Estádios, Torcidas & Taças',
      description: 'Seleção especial curada pelo canal — entrega apenas figurinhas de Estádios, Torcidas e Taças!',
      imageUrl: '/assets/generated/pack-lendas.jpg',
      price: 175,
      stickerCount: 3,
      scope: 'CUSTOM_STICKERS',
      filterCategory: 'Estádios & Taças',
      stickerIdsJson: JSON.stringify([
        createdBrStickers[3].id,
        createdBrStickers[5].id,
        createdBrStickers[6].id,
        createdBrStickers[7].id,
        createdLendasStickers[1].id,
        createdLendasStickers[4].id,
        createdLendasStickers[5].id,
      ]),
      rarityWeightsJson: JSON.stringify({ COMMON: 25, UNCOMMON: 25, RARE: 20, EPIC_GOLD: 15, EPIC_INK: 5, LEGENDARY: 10 }),
      active: true,
    },
  });

  const packGeral = await prisma.packType.create({
    data: {
      name: 'Pacote Almanaque Geral — Prismatic',
      description: 'Sorteia 5 figurinhas de QUALQUER álbum ativo no portal com chances turbinadas de Lendária!',
      imageUrl: '/assets/generated/pack-geral.svg',
      price: 200,
      stickerCount: 5,
      scope: 'GENERAL',
      rarityWeightsJson: JSON.stringify({ COMMON: 26, UNCOMMON: 24, RARE: 22, EPIC_GOLD: 11, EPIC_INK: 7, LEGENDARY: 10 }),
      active: true,
    },
  });

  await prisma.userPack.createMany({
    data: [
      { userId: jogador.id, packTypeId: packBr.id, quantity: 2 },
      { userId: jogador.id, packTypeId: packGeral.id, quantity: 1 },
      { userId: jogador.id, packTypeId: packEspecialEstadios.id, quantity: 1 },
      { userId: rival.id, packTypeId: packLendas.id, quantity: 2 },
      { userId: admin.id, packTypeId: packGeral.id, quantity: 5 },
    ],
  });

  await prisma.userSticker.createMany({
    data: [
      { userId: jogador.id, stickerId: createdBrStickers[0].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdBrStickers[1].id, quantity: 2 },
      { userId: jogador.id, stickerId: createdBrStickers[2].id, quantity: 2 },
      { userId: jogador.id, stickerId: createdBrStickers[3].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdBrStickers[4].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdBrStickers[5].id, quantity: 2 },
      { userId: jogador.id, stickerId: createdBrStickers[7].id, quantity: 3 },
      { userId: jogador.id, stickerId: createdBrStickers[8].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdBrStickers[9].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdBrStickers[10].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdLendasStickers[0].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdLendasStickers[3].id, quantity: 2 },
      { userId: jogador.id, stickerId: createdLendasStickers[4].id, quantity: 1 },
      { userId: jogador.id, stickerId: createdLendasStickers[5].id, quantity: 1 },
    ],
  });

  await prisma.userSticker.createMany({
    data: [
      { userId: rival.id, stickerId: createdBrStickers[6].id, quantity: 3 },
      { userId: rival.id, stickerId: createdBrStickers[11].id, quantity: 2 },
      { userId: rival.id, stickerId: createdLendasStickers[1].id, quantity: 2 },
      { userId: rival.id, stickerId: createdLendasStickers[2].id, quantity: 2 },
      { userId: colecionador.id, stickerId: createdBrStickers[6].id, quantity: 2 },
      { userId: tatico.id, stickerId: createdLendasStickers[2].id, quantity: 2 },
    ],
  });

  await prisma.marketListing.createMany({
    data: [
      { sellerId: rival.id, itemType: 'STICKER', stickerId: createdBrStickers[6].id, price: 85, status: 'ACTIVE' },
      { sellerId: rival.id, itemType: 'STICKER', stickerId: createdBrStickers[11].id, price: 240, status: 'ACTIVE' },
      { sellerId: colecionador.id, itemType: 'STICKER', stickerId: createdLendasStickers[2].id, price: 110, status: 'ACTIVE' },
      { sellerId: rival.id, itemType: 'PACK', packTypeId: packLendas.id, price: 135, status: 'ACTIVE' },
    ],
  });

  await prisma.tradeOffer.createMany({
    data: [
      {
        proposerId: rival.id,
        recipientId: jogador.id,
        offeredStickersJson: JSON.stringify([{ stickerId: createdBrStickers[6].id, qty: 1 }]),
        requestedStickersJson: JSON.stringify([{ stickerId: createdBrStickers[2].id, qty: 1 }]),
        message: 'Fala Lucas! Te envio a Parte 2/2 do Templo do Futebol para você fechar o painel duplo!',
        status: 'PENDING',
      },
      {
        proposerId: colecionador.id,
        recipientId: tatico.id,
        offeredStickersJson: JSON.stringify([{ stickerId: createdBrStickers[6].id, qty: 1 }]),
        requestedStickersJson: JSON.stringify([{ stickerId: createdLendasStickers[2].id, qty: 1 }]),
        message: 'Troca fechada com sucesso no clube!',
        status: 'ACCEPTED',
        resolvedAt: new Date(now - 10 * hour),
      },
    ],
  });

  // Promo Codes
  await prisma.promoCode.createMany({
    data: [
      { code: 'ALMANAQUE2027', description: 'Código oficial de lançamento — ganha 300 moedas FUT!', rewardType: 'COINS', coinsAmount: 300, rewardQty: 1, expiresAt: new Date(now + 30 * day), maxUses: 500, active: true },
      { code: 'PACOTELIVE', description: 'Presente especial da live do YouTube — 1 Pacote Prismatic grátis!', rewardType: 'PACK', packTypeId: packGeral.id, rewardQty: 1, expiresAt: new Date(now + 14 * day), maxUses: 200, active: true },
      { code: 'LENDA10', description: 'Código secreto de colecionador — Figurinha Lendária exclusiva!', rewardType: 'STICKER', stickerId: createdLendasStickers[1].id, rewardQty: 1, expiresAt: new Date(now + 7 * day), maxUses: 100, active: true },
      { code: 'EXPIRADO2026', description: 'Código antigo expirado (para teste de validade)', rewardType: 'COINS', coinsAmount: 100, rewardQty: 1, expiresAt: new Date(now - 3 * day), maxUses: 50, active: true },
    ],
  });

  // Competitions & Matches
  const compBr = await prisma.competition.create({
    data: { name: 'Brasileirão Série A 2027', type: 'LIGA', season: '2027', country: 'Brasil', description: 'Palpites recreativos oficiais do canal Almanaque Fut.', active: true },
  });
  const compCopa = await prisma.competition.create({
    data: { name: 'Copa do Brasil 2027', type: 'COPA', season: '2027', country: 'Brasil', description: 'Mata-mata eletrizante valendo pontos extras e moedas FUT.', active: true },
  });

  const round1 = await prisma.round.create({ data: { competitionId: compBr.id, number: 1, name: 'Rodada 1 — Abertura', isActive: false, status: 'FINISHED' } });
  const round2 = await prisma.round.create({ data: { competitionId: compBr.id, number: 2, name: 'Rodada 2 — Clássicos Nacionais', isActive: true, status: 'ACTIVE' } });
  const copaOitavas = await prisma.round.create({ data: { competitionId: compCopa.id, number: 1, name: 'Oitavas de Final — Ida', isActive: true, status: 'ACTIVE' } });

  const r1m1 = await prisma.match.create({ data: { roundId: round1.id, homeTeam: 'Flamengo', homeColor: '#C1121F', awayTeam: 'Palmeiras', awayColor: '#0E7C3A', matchDate: new Date(now - 5 * day), coinsReward: 60, pointsReward: 15, status: 'FINISHED', result: 'HOME_WIN', homeScore: 2, awayScore: 1 } });
  const r1m2 = await prisma.match.create({ data: { roundId: round1.id, homeTeam: 'Corinthians', homeColor: '#111315', awayTeam: 'São Paulo', awayColor: '#D62828', matchDate: new Date(now - 5 * day + 2 * hour), coinsReward: 60, pointsReward: 15, status: 'FINISHED', result: 'DRAW', homeScore: 1, awayScore: 1 } });
  const r1m3 = await prisma.match.create({ data: { roundId: round1.id, homeTeam: 'Atlético-MG', homeColor: '#1D1E22', awayTeam: 'Grêmio', awayColor: '#0077B6', matchDate: new Date(now - 4 * day), coinsReward: 50, pointsReward: 15, status: 'FINISHED', result: 'HOME_WIN', homeScore: 3, awayScore: 0 } });
  const r1m4 = await prisma.match.create({ data: { roundId: round1.id, homeTeam: 'Botafogo', homeColor: '#111315', awayTeam: 'Cruzeiro', awayColor: '#023E8A', matchDate: new Date(now - 4 * day + 3 * hour), coinsReward: 50, pointsReward: 15, status: 'FINISHED', result: 'AWAY_WIN', homeScore: 1, awayScore: 2 } });

  await prisma.bet.createMany({
    data: [
      { userId: colecionador.id, matchId: r1m1.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 60, pointsEarned: 15 },
      { userId: colecionador.id, matchId: r1m3.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 50, pointsEarned: 15 },
      { userId: colecionador.id, matchId: r1m4.id, prediction: 'AWAY_WIN', status: 'WON', coinsEarned: 50, pointsEarned: 15 },
      { userId: rival.id, matchId: r1m1.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 60, pointsEarned: 15 },
      { userId: rival.id, matchId: r1m2.id, prediction: 'DRAW', status: 'WON', coinsEarned: 60, pointsEarned: 15 },
      { userId: rival.id, matchId: r1m3.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 50, pointsEarned: 15 },
      { userId: rival.id, matchId: r1m4.id, prediction: 'HOME_WIN', status: 'LOST', coinsEarned: 0, pointsEarned: 0 },
      { userId: jogador.id, matchId: r1m1.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 60, pointsEarned: 15 },
      { userId: jogador.id, matchId: r1m2.id, prediction: 'HOME_WIN', status: 'LOST', coinsEarned: 0, pointsEarned: 0 },
      { userId: jogador.id, matchId: r1m3.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 50, pointsEarned: 15 },
      { userId: jogador.id, matchId: r1m4.id, prediction: 'DRAW', status: 'LOST', coinsEarned: 0, pointsEarned: 0 },
      { userId: tatico.id, matchId: r1m2.id, prediction: 'DRAW', status: 'WON', coinsEarned: 60, pointsEarned: 15 },
      { userId: tatico.id, matchId: r1m3.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 50, pointsEarned: 15 },
      { userId: arquibancada.id, matchId: r1m1.id, prediction: 'HOME_WIN', status: 'WON', coinsEarned: 60, pointsEarned: 15 },
    ],
  });

  const scoreSeed = [
    { userId: rival.id, points: 45, hits: 3, totalBets: 4, coinsWon: 170 },
    { userId: colecionador.id, points: 45, hits: 3, totalBets: 3, coinsWon: 160 },
    { userId: tatico.id, points: 30, hits: 2, totalBets: 2, coinsWon: 110 },
    { userId: jogador.id, points: 30, hits: 2, totalBets: 4, coinsWon: 110 },
    { userId: arquibancada.id, points: 15, hits: 1, totalBets: 1, coinsWon: 60 },
  ];
  for (const sc of scoreSeed) {
    await prisma.roundScore.create({ data: { ...sc, roundId: round1.id } });
    await prisma.competitionScore.create({ data: { ...sc, competitionId: compBr.id } });
  }

  const r2Matches = [
    { roundId: round2.id, homeTeam: 'Palmeiras', homeColor: '#0E7C3A', awayTeam: 'Corinthians', awayColor: '#111315', matchDate: new Date(now + 18 * hour), coinsReward: 60, pointsReward: 15, status: 'SCHEDULED' },
    { roundId: round2.id, homeTeam: 'São Paulo', homeColor: '#D62828', awayTeam: 'Flamengo', awayColor: '#9B2226', matchDate: new Date(now + 24 * hour), coinsReward: 60, pointsReward: 15, status: 'SCHEDULED' },
    { roundId: round2.id, homeTeam: 'Internacional', homeColor: '#C1121F', awayTeam: 'Grêmio', awayColor: '#0077B6', matchDate: new Date(now + 30 * hour), coinsReward: 70, pointsReward: 20, status: 'SCHEDULED' },
    { roundId: round2.id, homeTeam: 'Fluminense', homeColor: '#780000', awayTeam: 'Vasco da Gama', awayColor: '#111315', matchDate: new Date(now + 44 * hour), coinsReward: 50, pointsReward: 15, status: 'SCHEDULED' },
    { roundId: round2.id, homeTeam: 'Bahia', homeColor: '#00509D', awayTeam: 'Fortaleza', awayColor: '#023E8A', matchDate: new Date(now + 50 * hour), coinsReward: 50, pointsReward: 15, status: 'SCHEDULED' },
    { roundId: round2.id, homeTeam: 'Santos', homeColor: '#2B2D42', awayTeam: 'Botafogo', awayColor: '#111315', matchDate: new Date(now - 2 * hour), coinsReward: 50, pointsReward: 15, status: 'SCHEDULED' },
  ];
  const createdR2 = [];
  for (const m of r2Matches) createdR2.push(await prisma.match.create({ data: m }));

  await prisma.match.createMany({
    data: [
      { roundId: copaOitavas.id, homeTeam: 'Cruzeiro', homeColor: '#023E8A', awayTeam: 'Atlético-MG', awayColor: '#1D1E22', matchDate: new Date(now + 36 * hour), coinsReward: 80, pointsReward: 20, status: 'SCHEDULED' },
      { roundId: copaOitavas.id, homeTeam: 'Flamengo', homeColor: '#C1121F', awayTeam: 'Bahia', awayColor: '#00509D', matchDate: new Date(now + 40 * hour), coinsReward: 65, pointsReward: 15, status: 'SCHEDULED' },
      { roundId: copaOitavas.id, homeTeam: 'Palmeiras', homeColor: '#0E7C3A', awayTeam: 'Botafogo', awayColor: '#111315', matchDate: new Date(now + 60 * hour), coinsReward: 80, pointsReward: 20, status: 'SCHEDULED' },
    ],
  });

  await prisma.bet.createMany({
    data: [
      { userId: jogador.id, matchId: createdR2[0].id, prediction: 'HOME_WIN', status: 'PENDING' },
      { userId: jogador.id, matchId: createdR2[5].id, prediction: 'AWAY_WIN', status: 'PENDING' },
      { userId: rival.id, matchId: createdR2[5].id, prediction: 'HOME_WIN', status: 'PENDING' },
    ],
  });

  // Videos
  await prisma.video.createMany({
    data: [
      { title: 'A História Secreta dos Álbuns de Futebol dos Anos 90 no Brasil', youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', youtubeId: 'aqz-KE-bpKQ', embedUrl: 'https://www.youtube.com/embed/aqz-KE-bpKQ', thumbnailUrl: '/assets/generated/sticker-chuteira-90.jpg', category: 'História', description: 'Como as bancas de jornal viraram ponto de encontro nacional para trocar figurinhas brilhantes e memórias inesquecíveis.', featured: true, publishedAt: new Date(now - 1 * day) },
      { title: 'Guia Tático da Rodada 2: Os 5 Clássicos Que Prometem Incendiar o Brasileirão 2027', youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', youtubeId: 'dQw4w9WgXcQ', embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', thumbnailUrl: '/assets/generated/hero-banner.jpg', category: 'Análise da Rodada', description: 'Números, prováveis escalações, lei do ex e as melhores dicas para seus palpites da rodada.', featured: false, publishedAt: new Date(now - 2 * day) },
      { title: '7 Curiosidades Bizarras Que Só Aconteceram no Campeonato Brasileiro', youtubeUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', youtubeId: 'jNQXAC9IVRw', embedUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw', thumbnailUrl: '/assets/generated/sticker-torcida.jpg', category: 'Curiosidades', description: 'De regulamentos com 94 times até gols feitos com bola murcha: os causos mais improváveis do nosso futebol.', featured: false, publishedAt: new Date(now - 4 * day) },
      { title: 'Por Que o Camisa 10 Clássico Está Voltando com Tudo em 2027?', youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE', youtubeId: 'M7lc1UVf-VE', embedUrl: 'https://www.youtube.com/embed/M7lc1UVf-VE', thumbnailUrl: '/assets/generated/sticker-joia-2027.jpg', category: 'Análise da Rodada', description: 'Análise completa dos novos meias armadores que dominam a Série A.', featured: false, publishedAt: new Date(now - 6 * day) },
      { title: 'Estádios Míticos: A Arquitetura dos Templos do Futebol Sul-Americano', youtubeUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U', youtubeId: 'ysz5S6PUM-U', embedUrl: 'https://www.youtube.com/embed/ysz5S6PUM-U', thumbnailUrl: '/assets/generated/sticker-maracana.jpg', category: 'História', description: 'Do concreto brutalista às arquibancadas pulsantes: a evolução dos maiores caldeirões do continente.', featured: false, publishedAt: new Date(now - 9 * day) },
      { title: 'As Camisas Mais Icônicas da Década de 90 — Ranking Definitivo', youtubeUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4', youtubeId: 'ScMzIvxBSi4', embedUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4', thumbnailUrl: '/assets/generated/sticker-maestro-classico.jpg', category: 'Curiosidades', description: 'Golas polo, marcas d’água no tecido e grafismos geométricos que inspiram o módulo Meu Time.', featured: false, publishedAt: new Date(now - 12 * day) },
    ],
  });

  // Seed initial Access & Activity Audit Logs so Admin Audit module is immediately rich
  await prisma.accessLog.createMany({
    data: [
      { userId: admin.id, action: 'LOGIN', details: 'Acesso ao Painel Administrativo', ipAddress: '127.0.0.1', createdAt: new Date(now - 15 * 60 * 1000) },
      { userId: jogador.id, action: 'LOGIN', details: 'Login na plataforma', ipAddress: '192.168.1.14', createdAt: new Date(now - 2 * hour) },
      { userId: rival.id, action: 'LOGIN', details: 'Login na plataforma', ipAddress: '192.168.1.28', createdAt: new Date(now - 4 * hour) },
      { userId: colecionador.id, action: 'TRADE_ACCEPT', details: 'Troca concluída com @rafa_tatico', ipAddress: '192.168.1.33', createdAt: new Date(now - 10 * hour) },
      { userId: jogador.id, action: 'PACK_OPEN', details: 'Abriu Pacote Brasileirão 2027 (4 figurinhas)', ipAddress: '192.168.1.14', createdAt: new Date(now - 14 * hour) },
      { userId: arquibancada.id, action: 'REGISTER', details: 'Nova conta cadastrada (+500 FUT)', ipAddress: '192.168.1.51', createdAt: new Date(now - 2 * day) },
    ],
  });

  await prisma.coinTransaction.createMany({
    data: [
      { userId: jogador.id, amount: 500, type: 'SIGNUP', description: 'Bônus inicial de cadastro (FUT)' },
      { userId: jogador.id, amount: 60, type: 'PICK_WIN', description: 'Palpite certeiro: Flamengo x Palmeiras (Rodada 1)' },
      { userId: jogador.id, amount: 50, type: 'PICK_WIN', description: 'Palpite certeiro: Atlético-MG x Grêmio (Rodada 1)' },
    ],
  });

  console.log('🚀 Seed completo v3 do Almanaque Fut criado!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
