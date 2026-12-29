import https from 'node:https';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { query } from '../config/database';
import {
  ensureSecretDrawTables,
  getSecretDrawStatus,
  normalizeCompareText,
} from './secretDrawService';
import { ensureChimeraTables, getChimeraStatus } from './chimeraService';
import { getObservatoryStatus } from './observatoryService';
import { evaluateAndBuildUniverseCodex } from './universeCodexService';
import { getCachedWorldChallengePayload } from './worldChallengeService';
import { buildTimeMachinePayload } from './timeMachineService';
import {
  ensureFutureCapsulesTable,
  resolveCapsuleVaultEra,
} from './futureCapsuleService';
import { fetchMovieDetailsByTitle, normalizeGenre } from './movieIntegration';
import {
  WALK_FILMS_PER_EXTRA_STAR,
  WALK_OF_FAME_STARS,
  WalkStarDefinition,
  WalkStarKind,
} from '../data/walkOfFameData';
import { WALK_OF_FAME_CURATED_MOVIES } from '../data/walkOfFameCuratedMovies';
import {
  buildWalkOfFameSummaryPayload,
  minFilmsForWalkPct,
} from './walkOfFameService';
import {
  ensureTmdbMetaBatch,
  getCachedTmdbMetaMap,
  isLikelySpecialOrVideoRaw,
  TmdbMovieMetaEntry,
  upsertTmdbMetaFromApiData,
} from './tmdbMetaCacheService';

const TMDB_IMG_W500 = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_W1280 = 'https://image.tmdb.org/t/p/w1280';

const TMDB_GENRE_ID_TO_PT: Record<number, string> = {
  28: 'Ação',
  12: 'Aventura',
  16: 'Animação',
  35: 'Comédia',
  80: 'Policial',
  99: 'Documentário',
  18: 'Drama',
  10751: 'Família',
  14: 'Fantasia',
  36: 'História',
  27: 'Terror',
  10402: 'Música',
  9648: 'Mistério',
  10749: 'Romance',
  878: 'Ficção Científica',
  10770: 'Cinema TV',
  53: 'Suspense',
  10752: 'Guerra',
  37: 'Faroeste',
};

const PT_GENRE_TO_TMDB_ID: Record<string, number> = {
  acao: 28,
  aventura: 12,
  animacao: 16,
  comedia: 35,
  policial: 80,
  crime: 80,
  documentario: 99,
  drama: 18,
  familia: 10751,
  fantasia: 14,
  historia: 36,
  terror: 27,
  horror: 27,
  musica: 10402,
  musical: 10402,
  misterio: 9648,
  romance: 10749,
  'ficcao cientifica': 878,
  suspense: 53,
  thriller: 53,
  guerra: 10752,
  faroeste: 37,
};

const KIND_ROLE_LABEL: Record<string, string> = {
  actor: 'Ator / Atriz',
  director: 'Diretor(a)',
  dublador: 'Dublador(a)',
  composer: 'Compositor(a)',
};

const PT_MONTHS: Record<string, number> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

export interface StreamingConnectionBadge {
  kind:
    | 'capsule'
    | 'secret_draw'
    | 'chimera'
    | 'observatory'
    | 'universe'
    | 'world_195'
    | 'time_machine'
    | 'physical_shelf'
    | 'walk_of_fame'
    | 'boulevard'
    | 'birthday'
    | 'tag'
    | 'taste'
    | 'catalog';
  label: string;
  detail?: string | null;
  tabTarget: string;
  scopeTarget?: string | null;
  accent: string;
}

export interface StreamingCapsuleMeta {
  id: number;
  status: 'sealed' | 'ready_to_reveal' | 'revealed';
  vaultEra: 'future' | 'present' | 'past';
  releaseDate: string | null;
  digitalReleaseDate: string | null;
  releaseChannel: string | null;
  releaseProvider: string | null;
  channelBadge: string | null;
  availabilityAlertLabel: string | null;
  hasActiveReleaseAlert: boolean;
  activeAlertKind: string | null;
  daysInVault: number;
}

export interface StreamingAlbumMatch {
  starId: string;
  targetStarId?: string;
  name: string;
  kind: WalkStarKind;
  roleLabel: string;
  icon: string;
  albumNumber: number | null;
  scopeTarget: 'actors' | 'directors' | 'dubladores' | 'composers';
  rpgRank: string;
  watchedCount: number;
  ceiling: number;
  percentage: number;
  photoUrl?: string | null;
  isStickerUnlocked?: boolean;
  isStuck?: boolean;
  statusTierKey?: string | null;
  groupName?: string | null;
}

export interface StreamingMovieItem {
  uid: string;
  tmdbId: number | null;
  movieId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  runtime: number | null;
  isShort?: boolean;
  posterUrl: string | null;
  backdropUrl: string | null;
  synopsis: string | null;
  genres: string[];
  tags: string[];
  countries: string[];
  directors: string[];
  studios: string[];
  platform: string | null;
  audioType: string | null;
  userRating: number | null;
  imdbRating: number | null;
  metacriticScore: number | null;
  rottenTomatoesScore: number | null;
  voteAverage: number | null;
  watched: boolean;
  capsuleLocked: boolean;
  trailerLocked: boolean;
  capsuleMeta: StreamingCapsuleMeta | null;
  primarySource:
    | 'capsule'
    | 'secret_pick'
    | 'secret_pool'
    | 'chimera'
    | 'physical_shelf'
    | 'observatory'
    | 'universe'
    | 'world_wishlist'
    | 'time_machine_wishlist'
    | 'high_rated_similar'
    | 'walk_of_fame'
    | 'tag_discovery'
    | 'meu_dna'
    | 'taste_tmdb'
    | 'brazil_tmdb'
    | 'country_discovery'
    | 'year_discovery'
    | 'distributor_tmdb'
    | 'birthday_star'
    | 'catalog';
  actionHint: string;
  synergyScore: number;
  connections: StreamingConnectionBadge[];
  albumMatches?: StreamingAlbumMatch[];
  secretDrawCardPayload?: any;
  catalogMovieRaw?: any;
  dnaMystery?: boolean;
  isPinned?: boolean;
  pinnedByChimera?: boolean;
  pinKey?: string;
  pinnedAt?: string | null;
}

export interface StreamingHeroSlide {
  id: string;
  eyebrow: string;
  eyebrowAccent: string;
  headlineNote: string;
  movie: StreamingMovieItem;
}

export interface StreamingCarouselRow {
  id: string;
  section: 'watch_next' | 'catalog';
  title: string;
  subtitle: string;
  icon: string;
  accent: string;
  moodTags: string[];
  portalTab?: string | null;
  portalScope?: string | null;
  portalLabel?: string | null;
  badgeTag?: string | null;
  items: StreamingMovieItem[];
}

export interface BirthdayAlbumProgress {
  albumNumber: number | null;
  watchedCount: number;
  ceiling: number;
  percentage: number;
  rpgRank: string;
  rpgClassLabel: string | null;
  nextRank: string | null;
  filmsToNextRank: number | null;
  nextRankIsExtraStar: boolean;
  extraStars: number;
  statusTierKey: string;
  statusTierLabel: string;
  avgUserRating: number | null;
  isStickerUnlocked: boolean;
  isInaugurated: boolean;
  isDiamond: boolean;
  creativeLine: string;
}

export interface BirthdayCelebrationPerson {
  starId: string;
  name: string;
  kind: WalkStarKind;
  roleLabel: string;
  alameda: string;
  icon: string;
  photoUrl: string | null;
  birthdayBr: string;
  age: number | null;
  isDeceased: boolean;
  isBirthdayToday: boolean;
  daysUntilBirthday: number;
  tagline: string;
  albumProgress: BirthdayAlbumProgress | null;
  items: StreamingMovieItem[];
}

const WALK_TIER_LABEL_PT: Record<string, string> = {
  cement: 'Cimento Fresco',
  carving: 'Cinzelando a Estrela',
  bronze: 'Estrela de Bronze',
  silver: 'Estrela de Prata',
  gold: 'Estrela de Ouro',
  epic: 'Estrela Épica',
  mythic: 'Estrela Mítica',
  diamond: 'Estrela Diamante',
};

function resolveNextRankTarget(params: {
  watchedCount: number;
  ceiling: number;
  rpgRank: string;
  kind: WalkStarKind;
  isNewEraVisionary: boolean;
}): {
  nextRank: string;
  filmsToNextRank: number;
  nextRankIsExtraStar: boolean;
} {
  const { watchedCount, ceiling, rpgRank, kind, isNewEraVisionary } = params;
  const safeCeiling = Math.max(1, ceiling);
  const isDirector = kind === 'director';

  const pctLadder =
    isDirector && isNewEraVisionary
      ? [
          { rank: 'X', pct: 40 },
          { rank: 'X+', pct: 80 },
          { rank: 'X++', pct: 100 },
        ]
      : isDirector
        ? [
            { rank: 'C', pct: 20 },
            { rank: 'B', pct: 40 },
            { rank: 'A', pct: 60 },
            { rank: 'A+', pct: 80 },
            { rank: 'S', pct: 90 },
          ]
        : [
            { rank: 'D', pct: 15 },
            { rank: 'C', pct: 30 },
            { rank: 'B', pct: 45 },
            { rank: 'A', pct: 60 },
            { rank: 'A+', pct: 75 },
            { rank: 'S', pct: 90 },
          ];

  if (rpgRank === 'SS' || (isDirector && isNewEraVisionary && rpgRank === 'X++')) {
    const extraFilms = Math.max(0, watchedCount - safeCeiling);
    const filmsToExtra =
      WALK_FILMS_PER_EXTRA_STAR - (extraFilms % WALK_FILMS_PER_EXTRA_STAR);
    return {
      nextRank: '+1 ★ Extra',
      filmsToNextRank: Math.max(1, filmsToExtra),
      nextRankIsExtraStar: true,
    };
  }

  if (rpgRank === 'S' && !(isDirector && isNewEraVisionary)) {
    const targetForSs = safeCeiling + WALK_FILMS_PER_EXTRA_STAR;
    return {
      nextRank: 'SS',
      filmsToNextRank: Math.max(1, targetForSs - watchedCount),
      nextRankIsExtraStar: false,
    };
  }

  const curIdx = pctLadder.findIndex((step) => step.rank === rpgRank);
  const nextStep = curIdx >= 0 ? pctLadder[curIdx + 1] : pctLadder[0];
  if (nextStep) {
    const targetFilms = minFilmsForWalkPct(safeCeiling, nextStep.pct);
    return {
      nextRank: nextStep.rank,
      filmsToNextRank: Math.max(1, targetFilms - watchedCount),
      nextRankIsExtraStar: false,
    };
  }

  const targetForSs = safeCeiling + WALK_FILMS_PER_EXTRA_STAR;
  return {
    nextRank: 'SS',
    filmsToNextRank: Math.max(1, targetForSs - watchedCount),
    nextRankIsExtraStar: false,
  };
}

function buildCreativeAlbumLine(params: {
  name: string;
  kind: WalkStarKind;
  watchedCount: number;
  ceiling: number;
  percentage: number;
  rpgRank: string;
  rpgClassLabel: string | null;
  nextRank: string;
  filmsToNextRank: number;
  nextRankIsExtraStar: boolean;
  extraStars: number;
  isBirthdayToday: boolean;
  isDiamond: boolean;
}): string {
  const {
    name,
    kind,
    watchedCount,
    ceiling,
    percentage,
    rpgRank,
    rpgClassLabel,
    nextRank,
    filmsToNextRank,
    nextRankIsExtraStar,
    extraStars,
    isBirthdayToday,
    isDiamond,
  } = params;

  const subjectWord =
    kind === 'director'
      ? 'desse diretor'
      : kind === 'dublador'
        ? 'desse dublador'
        : kind === 'composer'
          ? 'desse compositor'
          : 'desse ator';

  const pluralFilmes = watchedCount === 1 ? 'filme' : 'filmes';
  const verbFalta = filmsToNextRank === 1 ? 'falta só' : 'faltam só';
  const pluralNext = filmsToNextRank === 1 ? 'filme' : 'filmes';
  const rankTag = `Rank ${rpgRank}${rpgClassLabel ? ` (${rpgClassLabel})` : ''}`;

  const nextRankPhrase = nextRankIsExtraStar
    ? `para acender mais uma Estrela Extra (+★) no Álbum, ${verbFalta} ${filmsToNextRank} ${pluralNext}`
    : nextRank === 'SS'
      ? `para alcançar o Rank máximo SS (com Estrela Extra), ${verbFalta} ${filmsToNextRank} ${pluralNext}`
      : `para chegar no próximo rank (Rank ${nextRank}), ${verbFalta} ${filmsToNextRank} ${pluralNext}`;

  if (watchedCount <= 0) {
    return `O holofote ainda espera sua primeira sessão ${subjectWord}! Você viu 0 de ${ceiling} filmes do teto (${rankTag}) — ${nextRankPhrase}. ${
      isBirthdayToday ? 'O aniversário de hoje' : 'Esta homenagem'
    } é a chance perfeita para inaugurar a estrela de ${name}!`;
  }

  if (ceiling > 0 && watchedCount >= ceiling) {
    const extraLabel =
      extraStars > 0
        ? ` e já acumula +${extraStars} ${extraStars === 1 ? 'estrela extra' : 'estrelas extras'}`
        : '';
    if (isDiamond) {
      return `Estrela Diamante consagrada! Você já viu ${watchedCount} ${pluralFilmes} ${subjectWord}, superou o teto de ${ceiling} (${percentage}%) e brilha no ${rankTag}${extraLabel} — ${nextRankPhrase}!`;
    }
    return `Teto dominado! Você já viu ${watchedCount} ${pluralFilmes} ${subjectWord}, completou o teto de ${ceiling} (${percentage}%) e está no ${rankTag}${extraLabel} — ${nextRankPhrase}!`;
  }

  if (percentage >= 60) {
    return `Reta final na Calçada da Fama! Você já viu ${watchedCount} ${pluralFilmes} ${subjectWord}, está no ${rankTag} com teto de ${ceiling} (${percentage}%) — ${nextRankPhrase}!`;
  }

  if (percentage >= 25) {
    return `Maratona em ritmo forte! Você já viu ${watchedCount} ${pluralFilmes} ${subjectWord}, está no ${rankTag} com teto de ${ceiling} (${percentage}%) — ${nextRankPhrase}!`;
  }

  return `Você já viu ${watchedCount} ${pluralFilmes} ${subjectWord}, está no ${rankTag} com teto de ${ceiling} (${percentage}%) — ${nextRankPhrase}!`;
}

export interface LockedCapsuleRecord {
  id: number;
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  status: 'sealed' | 'ready_to_reveal' | 'revealed';
  vaultEra: 'future' | 'present' | 'past';
  releaseDate: string | null;
  digitalReleaseDate: string | null;
  releaseChannel: string | null;
  releaseProvider: string | null;
  channelBadge: string | null;
  availabilityAlertLabel: string | null;
  hasActiveReleaseAlert: boolean;
  activeAlertKind: string | null;
  daysInVault: number;
  posterUrl: string | null;
}

interface DistributorCatalogDef {
  id: string;
  name: string;
  query: string;
  fixedIds?: number[];
  tagline: string;
  icon: string;
  accent: string;
  boulevardStudioId?: string | null;
}

const CATALOG_DISTRIBUTORS: DistributorCatalogDef[] = [
  {
    id: 'a24',
    name: 'A24',
    query: 'A24',
    fixedIds: [41077],
    tagline: 'Cinema autoral, terror elevado e favoritos de festival',
    icon: '🎬',
    accent: 'rose',
  },
  {
    id: 'blumhouse',
    name: 'Blumhouse',
    query: 'Blumhouse Productions',
    fixedIds: [3172],
    tagline: 'Pesadelos de baixo orçamento, sustos de alto impacto',
    icon: '🏚️',
    accent: 'rose',
    boulevardStudioId: 'blumhouse',
  },
  {
    id: 'neon',
    name: 'NEON',
    query: 'NEON',
    tagline: 'Obras premiadas em Cannes, cult modernos e ousadia visual',
    icon: '⚡',
    accent: 'fuchsia',
  },
  {
    id: 'ghibli',
    name: 'Studio Ghibli',
    query: 'Studio Ghibli',
    tagline: 'Animações lendárias de fantasia, emoção e artesanato',
    icon: '🍃',
    accent: 'emerald',
  },
  {
    id: 'pixar',
    name: 'Pixar',
    query: 'Pixar',
    tagline: 'Animação cheia de coração, humor e criatividade',
    icon: '💡',
    accent: 'sky',
  },
  {
    id: 'searchlight',
    name: 'Searchlight Pictures',
    query: 'Searchlight Pictures',
    tagline: 'Dramas afiados, comédias ácidas e destaques de premiação',
    icon: '🔦',
    accent: 'amber',
  },
  {
    id: 'focus',
    name: 'Focus Features',
    query: 'Focus Features',
    tagline: 'Histórias refinadas, thrillers elegantes e cinema independente',
    icon: '🎞️',
    accent: 'indigo',
  },
  {
    id: 'lionsgate',
    name: 'Lionsgate',
    query: 'Lionsgate',
    tagline: 'Ação estilizada, suspense e franquias marcantes',
    icon: '🦁',
    accent: 'amber',
  },
  {
    id: 'miramax',
    name: 'Miramax',
    query: 'Miramax',
    tagline: 'Clássicos cult dos anos 90/2000 e narrativas afiadas',
    icon: '📽️',
    accent: 'purple',
  },
  {
    id: 'mubi',
    name: 'MUBI',
    query: 'MUBI',
    tagline: 'Curadoria mundial e descobertas contemporâneas de festival',
    icon: '🌐',
    accent: 'cyan',
  },
  {
    id: 'warner',
    name: 'Warner Bros.',
    query: 'Warner Bros. Pictures',
    tagline: 'Grandes épicos de estúdio, mistérios e sucessos históricos',
    icon: '🛡️',
    accent: 'sky',
  },
  {
    id: 'universal',
    name: 'Universal Pictures',
    query: 'Universal Pictures',
    tagline: 'Aventuras clássicas, monstros, ficção e grandes estreias',
    icon: '🌎',
    accent: 'emerald',
  },
];

const distributorCompanyIdCache = new Map<string, number[]>();

interface StreamingTagCatalogDef {
  tag: string;
  icon: string;
  keywordIds: number[];
  accent: string;
}

const STREAMING_TAG_DEFS: StreamingTagCatalogDef[] = [
  { tag: 'Personagem LGBT', icon: '🏳️‍🌈', keywordIds: [158718, 363345, 264386, 250606], accent: 'fuchsia' },
  { tag: 'Super Poder', icon: '⚡', keywordIds: [9715, 33637], accent: 'amber' },
  { tag: 'Demônio', icon: '😈', keywordIds: [15001, 2626, 161261], accent: 'rose' },
  { tag: 'Aliens', icon: '👽', keywordIds: [9951, 9739], accent: 'emerald' },
  { tag: 'Bruxo', icon: '🧙', keywordIds: [616, 177912, 40931], accent: 'purple' },
  { tag: 'Vampiro', icon: '🧛', keywordIds: [3133, 261274], accent: 'rose' },
  { tag: 'Fantasma', icon: '👻', keywordIds: [162846, 3358, 3350], accent: 'indigo' },
  { tag: 'Viagem no Tempo', icon: '⏳', keywordIds: [4379, 10854], accent: 'cyan' },
  { tag: 'Zumbi', icon: '🧟', keywordIds: [12377, 186565], accent: 'emerald' },
  { tag: 'Lobisomem', icon: '🐺', keywordIds: [12564], accent: 'amber' },
  { tag: 'Dragão', icon: '🐉', keywordIds: [12554], accent: 'rose' },
  { tag: 'Natal', icon: '🎄', keywordIds: [207317, 1991], accent: 'rose' },
  { tag: 'Halloween', icon: '🎃', keywordIds: [3335], accent: 'amber' },
  { tag: 'Dystopia/Apocalipse', icon: '☢️', keywordIds: [4565, 359337], accent: 'amber' },
  { tag: 'Robô', icon: '🤖', keywordIds: [14544, 679, 803], accent: 'sky' },
  { tag: 'Espaço', icon: '🚀', keywordIds: [252634, 1612, 3801], accent: 'indigo' },
  { tag: 'Multiverso', icon: '🌀', keywordIds: [336874, 243230], accent: 'purple' },
  { tag: 'Animais Antropomórficos', icon: '🦊', keywordIds: [11477, 267848], accent: 'emerald' },
  { tag: 'Colégio/Escola', icon: '🎒', keywordIds: [6270, 10873], accent: 'sky' },
  { tag: 'Sequestro', icon: '🪢', keywordIds: [1930, 1562], accent: 'rose' },
  { tag: 'Serial Killer', icon: '🔪', keywordIds: [10714, 12339], accent: 'rose' },
  { tag: 'Vírus / Epidemia', icon: '🦠', keywordIds: [188957, 188973, 9744], accent: 'emerald' },
  { tag: 'Fatos Reais', icon: '📜', keywordIds: [9672], accent: 'amber' },
  { tag: 'Crime Real', icon: '🕵️', keywordIds: [33722], accent: 'amber' },
  { tag: 'Baseado em Anime', icon: '⛩️', keywordIds: [13141, 210024], accent: 'fuchsia' },
  { tag: 'Baseado em Jogo', icon: '🎮', keywordIds: [41645], accent: 'cyan' },
  { tag: 'Baseado em Livro', icon: '📖', keywordIds: [818], accent: 'amber' },
  { tag: 'Paródia', icon: '🤡', keywordIds: [9755, 11931], accent: 'fuchsia' },
  { tag: 'Remake', icon: '🎞️', keywordIds: [9714], accent: 'sky' },
  { tag: 'Preto e Branco', icon: '🎬', keywordIds: [12999], accent: 'indigo' },
  { tag: 'Religião', icon: '⛪', keywordIds: [11001, 6158], accent: 'amber' },
  { tag: 'Preconceito', icon: '⚖️', keywordIds: [12425, 186782, 1013], accent: 'cyan' },
  { tag: 'Stephen King', icon: '📚', keywordIds: [373809], accent: 'rose' },
  { tag: 'Marvel', icon: '🦸', keywordIds: [180547], accent: 'rose' },
  { tag: 'DC', icon: '🦇', keywordIds: [229266], accent: 'sky' },
  { tag: 'X-Men', icon: '✖️', keywordIds: [388964, 1852], accent: 'amber' },
];

interface MeuDnaTmdbThemeDef {
  id: string;
  label: string;
  maxPage: number;
  params: Record<string, string | number | boolean>;
}

const MEU_DNA_TMDB_THEMES: MeuDnaTmdbThemeDef[] = [
  {
    id: 'lgbt_youth',
    label: 'LGBT+ Jovem',
    maxPage: 3,
    params: { with_keywords: '247821|325223|333976|315665|289844|282251', 'vote_count.gte': 15 },
  },
  {
    id: 'lgbt_family',
    label: 'Casamento & Adoção LGBT+',
    maxPage: 1,
    params: { with_keywords: '15130|186621', 'vote_count.gte': 10 },
  },
  {
    id: 'lgbt_brazil',
    label: 'LGBT+ no Brasil',
    maxPage: 2,
    params: { with_keywords: '158718|363345|264386|250606', with_origin_country: 'BR', 'vote_count.gte': 5 },
  },
  {
    id: 'coming_of_age',
    label: 'Amadurecimento',
    maxPage: 3,
    params: { with_keywords: '10683|381664', 'vote_count.gte': 40 },
  },
  {
    id: 'childhood_resilience',
    label: 'Infância & Superação',
    maxPage: 3,
    params: { with_keywords: '516|163117|232106|972', 'vote_count.gte': 25 },
  },
  {
    id: 'creepy_child',
    label: 'Criança Misteriosa',
    maxPage: 3,
    params: { with_keywords: '177201|210458|375749', 'vote_count.gte': 30 },
  },
  {
    id: 'multiple_perspectives',
    label: 'Múltiplas Perspectivas',
    maxPage: 1,
    params: { with_keywords: '180635|327412', 'vote_count.gte': 25 },
  },
  {
    id: 'multiverse_parallel',
    label: 'Multiverso & Mundo Paralelo',
    maxPage: 3,
    params: { with_keywords: '336874|33465|243230', 'vote_count.gte': 25 },
  },
  {
    id: 'a24',
    label: 'A24',
    maxPage: 3,
    params: { with_companies: '41077', 'vote_count.gte': 40 },
  },
];

const MEU_DNA_BUCKET_QUERIES: MeuDnaTmdbThemeDef[] = [
  {
    id: 'bucket_coa_lgbt',
    label: 'Balde: Amadurecimento + LGBT+',
    maxPage: 3,
    params: { with_keywords: '10683,158718', 'vote_count.gte': 25 },
  },
  {
    id: 'bucket_a24_dt',
    label: 'Balde: A24 Drama/Terror',
    maxPage: 2,
    params: { with_companies: '41077', with_genres: '18|27', 'vote_count.gte': 35 },
  },
  {
    id: 'bucket_intense_worlds',
    label: 'Balde: Superação, Mistério & Mundos',
    maxPage: 3,
    params: {
      with_keywords: '516|972|177201|210458|336874|33465',
      with_genres: '18|53|27|878',
      'vote_count.gte': 30,
    },
  },
  {
    id: 'bucket_rare_themes',
    label: 'Balde: Combinação Temática Rara',
    maxPage: 2,
    params: {
      with_keywords: '247821|325223|333976|315665|289844|15130|186621|180635',
      'vote_count.gte': 20,
    },
  },
];

const MEU_DNA_WALK_IDS: string[] = [
  'cf_futuro_fora_eua',
  'cf_jack_dylan_grazer',
  'cf_stranger_things_kids',
  'cf_jacob_tremblay',
  'cf_stewart_mckellen',
  'cf_infancia_ouro_br',
  'cf_heartstopper_nelson_truham',
  'cf_trio_de_derry',
  'cf_james_wan',
  'cf_shyamalan',
  'cf_yorgos_lanthimos',
  'cf_trio_prisma_lgbt',
];

interface DiscoveryCacheEntry {
  at: number;
  dailySeedKey: string;
  lastMovieId: number | null;
  lastMovieTitle: string | null;
  seedTitle: string | null;
  seedRating: number | null;
  incomplete: boolean;
  highRatedDiscoveries: any[];
  lastMovieSimilar: any[];
  brazilDiscoveries: any[];
  chosenCountry: { code: string; name: string; region?: string | null; wishlist?: any | null } | null;
  countryDiscoveries: any[];
  chosenYear: { year: number; decadeKey: string; xpReward: number; wishlist: any | null } | null;
  yearDiscoveries: any[];
  chosenDistributor: DistributorCatalogDef | null;
  distributorDiscoveries: any[];
  chosenRowTag: StreamingTagCatalogDef | null;
  rowTagDiscoveries: any[];
  chosenHeroTag: StreamingTagCatalogDef | null;
  heroTagDiscoveries: any[];
  dnaRowDiscoveries: any[];
  dnaHeroDiscoveries: any[];
  partialFlags?: {
    highRated?: boolean;
    lastSim?: boolean;
    country?: boolean;
    year?: boolean;
    tags?: boolean;
    dna?: boolean;
  };
}

const TASTE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_INCOMPLETE_RETRY_MS = 2 * 60 * 1000;
const FEED_RESPONSE_CACHE_MS = 30 * 1000;
const TMDB_COOLDOWN_MS = 45 * 1000;
let discoveryCache: DiscoveryCacheEntry | null = null;
let backgroundDiscoveryInFlight: Promise<void> | null = null;
const feedResponseCache = new Map<string, { at: number; seedKey: string; payload: any }>();
let manualShuffleNonce = 0;
let heroDailyLockCache: {
  dailySeedKey: string;
  lastMovieId: number | null;
  picksBySlot: Map<string, string>;
} | null = null;
let trailerTableEnsured = false;
let streamingPinsTableEnsured = false;
let dailyStateTableEnsured = false;
let tmdbConsecutiveFailures = 0;
let tmdbCooldownUntil = 0;
const tmdbSearchQuickCache = new Map<string, { tmdbId: number; posterUrl: string | null; backdropUrl: string | null; overview: string | null; voteAverage: number | null } | null>();

const tmdbKeepAliveAgent = new https.Agent({
  family: 4,
  keepAlive: true,
  maxSockets: 8,
});

function isTmdbCoolingDown(): boolean {
  return Date.now() < tmdbCooldownUntil;
}

export function invalidatePrincipalStreamingCache(): void {
  // Mantém dailySeedKey, discoveryCache e Hero fixos até a virada do dia; limpa apenas a resposta em cache para refletir novo filme/fixado/observatório/sagas
  feedResponseCache.clear();
}

function invalidatePrincipalStreamingPinsCache(): void {
  feedResponseCache.clear();
}

function getTmdbClient() {
  const token = process.env.TMDB_BEARER_TOKEN;
  if (!token) return null;
  return axios.create({
    baseURL: 'https://api.themoviedb.org/3',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    httpsAgent: tmdbKeepAliveAgent,
    timeout: 8500,
  });
}

function isRetryableTmdbError(err: any): boolean {
  const code = String(err?.code || '').toUpperCase();
  const status = Number(err?.response?.status || 0);
  if (
    code === 'ECONNABORTED' ||
    code === 'ECONNRESET' ||
    code === 'ETIMEDOUT' ||
    code === 'EAI_AGAIN' ||
    code === 'ENOTFOUND' ||
    code === 'EPIPE'
  ) {
    return true;
  }
  return status === 429 || status >= 500;
}

async function tmdbGetSafe<T = any>(
  tmdb: AxiosInstance,
  url: string,
  config?: AxiosRequestConfig,
  retries = 0
): Promise<T | null> {
  if (isTmdbCoolingDown()) return null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const resp = await tmdb.get<T>(url, config);
      tmdbConsecutiveFailures = 0;
      tmdbCooldownUntil = 0;
      return resp.data;
    } catch (err: any) {
      const retryable = isRetryableTmdbError(err);
      if (retryable) {
        tmdbConsecutiveFailures += 1;
        if (tmdbConsecutiveFailures >= 3) {
          tmdbCooldownUntil = Date.now() + TMDB_COOLDOWN_MS;
        }
      }
      if (attempt < retries && retryable && !isTmdbCoolingDown()) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      console.warn(
        `[PrincipalStreaming][TMDB] Falha em ${url}: ${err?.code || err?.response?.status || err?.message}`
      );
      return null;
    }
  }
  return null;
}

async function runBounded<T>(
  tasks: Array<() => Promise<T>>,
  concurrency = 2
): Promise<T[]> {
  if (tasks.length === 0) return [];
  const results = new Array<T>(tasks.length);
  let nextIdx = 0;
  const workerCount = Math.min(Math.max(1, concurrency), tasks.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (nextIdx < tasks.length) {
      const idx = nextIdx++;
      results[idx] = await tasks[idx]();
    }
  });
  await Promise.all(workers);
  return results;
}

function getSaoPauloDateParts(now = new Date()): {
  ymd: string;
  year: number;
  month: number;
  day: number;
} {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const ymd = fmt.format(now);
    const [y, m, d] = ymd.split('-').map(Number);
    if (y && m && d) {
      return { ymd, year: y, month: m, day: d };
    }
  } catch {
    // fallback abaixo
  }
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return {
    ymd: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    year: y,
    month: m,
    day: d,
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let state = hashSeed(seedStr) || 1;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseYear(dateStr?: string | null): number | null {
  const y = Number(String(dateStr || '').slice(0, 4));
  return Number.isFinite(y) && y > 1880 ? y : null;
}

function toTmdbImageUrl(pathOrUrl: string | null | undefined, size: 'w500' | 'w1280' = 'w500'): string | null {
  if (!pathOrUrl) return null;
  const raw = String(pathOrUrl).trim();
  if (!raw) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    if (raw.startsWith('/') && !raw.startsWith('/posters') && !raw.startsWith('/uploads')) {
      return `${size === 'w1280' ? TMDB_IMG_W1280 : TMDB_IMG_W500}${raw}`;
    }
    return raw;
  }
  return `${size === 'w1280' ? TMDB_IMG_W1280 : TMDB_IMG_W500}/${raw}`;
}

export function buildTitleYearKeys(
  title?: string | null,
  originalTitle?: string | null,
  year?: number | null
): string[] {
  const keys: string[] = [];
  const y = year && Number.isFinite(Number(year)) ? Number(year) : -1;
  for (const t of [title, originalTitle]) {
    const norm = normalizeCompareText(t);
    if (!norm) continue;
    keys.push(`${norm}::${y}`);
    if (y === -1) {
      keys.push(`${norm}::any`);
    }
  }
  return keys;
}

function parseBrazilianDateToIso(rawText?: string | null): string | null {
  if (!rawText) return null;
  const clean = String(rawText).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;

  const slashMatch = clean.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const dd = String(Number(slashMatch[1])).padStart(2, '0');
    const mm = String(Number(slashMatch[2])).padStart(2, '0');
    const yyyy = slashMatch[3];
    return `${yyyy}-${mm}-${dd}`;
  }

  const norm = normalizeCompareText(clean);
  const ptMatch = norm.match(/(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})/);
  if (ptMatch) {
    const dd = String(Number(ptMatch[1])).padStart(2, '0');
    const mmNum = PT_MONTHS[ptMatch[2]];
    const yyyy = ptMatch[3];
    if (mmNum) {
      return `${yyyy}-${String(mmNum).padStart(2, '0')}-${dd}`;
    }
  }
  return null;
}

function computeDaysUntilBirthday(
  birthMonth: number,
  birthDay: number,
  todayYear: number,
  todayMonth: number,
  todayDay: number
): number {
  const safeDay = birthMonth === 2 && birthDay === 29 ? 28 : birthDay;
  if (birthMonth === todayMonth && birthDay === todayDay) return 0;

  const todayUtc = Date.UTC(todayYear, todayMonth - 1, todayDay);
  let targetUtc = Date.UTC(todayYear, birthMonth - 1, safeDay);
  if (targetUtc <= todayUtc) {
    targetUtc = Date.UTC(todayYear + 1, birthMonth - 1, safeDay);
  }
  return Math.round((targetUtc - todayUtc) / 86400000);
}

export function buildStreamingPinKey(params: {
  tmdbId?: number | null;
  title?: string | null;
  originalTitle?: string | null;
  releaseYear?: number | null;
}): string {
  const tid = params.tmdbId != null && Number.isFinite(Number(params.tmdbId)) && Number(params.tmdbId) > 0
    ? Number(params.tmdbId)
    : null;
  if (tid) return `tmdb:${tid}`;
  const norm = normalizeCompareText(params.title || params.originalTitle);
  const yr =
    params.releaseYear != null && Number.isFinite(Number(params.releaseYear))
      ? Number(params.releaseYear)
      : 'any';
  return `title:${norm || 'untitled'}:${yr}`;
}

export async function ensureStreamingPinsTable(): Promise<void> {
  if (streamingPinsTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS principal_streaming_pins (
      id SERIAL PRIMARY KEY,
      pin_key VARCHAR(220) UNIQUE NOT NULL,
      tmdb_id INTEGER NULL,
      title VARCHAR(255) NOT NULL,
      original_title VARCHAR(255) NULL,
      release_year INTEGER NULL,
      poster_url TEXT NULL,
      backdrop_url TEXT NULL,
      synopsis TEXT NULL,
      item_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
      pinned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  streamingPinsTableEnsured = true;
}

async function ensureDailyStateTable(): Promise<void> {
  if (dailyStateTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS principal_streaming_daily_state (
      state_key VARCHAR(40) PRIMARY KEY,
      today_ymd VARCHAR(16) NOT NULL,
      shuffle_nonce INTEGER NOT NULL DEFAULT 0,
      seed_key VARCHAR(64) NOT NULL,
      discovery_json JSONB NULL,
      hero_picks_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      last_movie_id INTEGER NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  dailyStateTableEnsured = true;
}

async function loadPersistedDailyState(todayYmd: string): Promise<void> {
  if (discoveryCache && heroDailyLockCache && heroDailyLockCache.dailySeedKey.startsWith(`${todayYmd}:`)) {
    return;
  }
  await ensureDailyStateTable();
  const res = await query(
    `SELECT today_ymd, shuffle_nonce, seed_key, discovery_json, hero_picks_json, last_movie_id
     FROM principal_streaming_daily_state
     WHERE state_key = 'active' AND today_ymd = $1
     LIMIT 1`,
    [todayYmd]
  );
  if (res.rows.length === 0) return;
  const row = res.rows[0];
  manualShuffleNonce = Number(row.shuffle_nonce || 0);
  if (!discoveryCache && row.discovery_json && typeof row.discovery_json === 'object') {
    discoveryCache = row.discovery_json as DiscoveryCacheEntry;
  }
  if (!heroDailyLockCache && row.hero_picks_json && typeof row.hero_picks_json === 'object') {
    const picksMap = new Map<string, string>();
    for (const [k, v] of Object.entries(row.hero_picks_json)) {
      if (typeof v === 'string' && v) picksMap.set(k, v);
    }
    heroDailyLockCache = {
      dailySeedKey: String(row.seed_key || `${todayYmd}:${manualShuffleNonce}`),
      lastMovieId: row.last_movie_id != null ? Number(row.last_movie_id) : null,
      picksBySlot: picksMap,
    };
  }
}

async function persistDailyState(todayYmd: string): Promise<void> {
  await ensureDailyStateTable();
  const heroObj: Record<string, string> = {};
  if (heroDailyLockCache) {
    for (const [k, v] of heroDailyLockCache.picksBySlot.entries()) {
      heroObj[k] = v;
    }
  }
  const seedKey = `${todayYmd}:${manualShuffleNonce}`;
  await query(
    `INSERT INTO principal_streaming_daily_state
      (state_key, today_ymd, shuffle_nonce, seed_key, discovery_json, hero_picks_json, last_movie_id, updated_at)
     VALUES ('active', $1, $2, $3, $4::jsonb, $5::jsonb, $6, CURRENT_TIMESTAMP)
     ON CONFLICT (state_key) DO UPDATE SET
       today_ymd = EXCLUDED.today_ymd,
       shuffle_nonce = EXCLUDED.shuffle_nonce,
       seed_key = EXCLUDED.seed_key,
       discovery_json = EXCLUDED.discovery_json,
       hero_picks_json = EXCLUDED.hero_picks_json,
       last_movie_id = EXCLUDED.last_movie_id,
       updated_at = CURRENT_TIMESTAMP`,
    [
      todayYmd,
      manualShuffleNonce,
      seedKey,
      discoveryCache ? JSON.stringify(discoveryCache) : null,
      JSON.stringify(heroObj),
      heroDailyLockCache?.lastMovieId ?? discoveryCache?.lastMovieId ?? null,
    ]
  );
}

export async function togglePrincipalStreamingPin(rawItem: any): Promise<{
  pinned: boolean;
  pinnedByChimera?: boolean;
  pinKey: string;
}> {
  await ensureStreamingPinsTable();
  const title = String(rawItem?.title || '').trim();
  const originalTitle = rawItem?.originalTitle ? String(rawItem.originalTitle).trim() : null;
  const releaseYear =
    rawItem?.releaseYear != null && Number.isFinite(Number(rawItem.releaseYear))
      ? Number(rawItem.releaseYear)
      : null;
  const tmdbId =
    rawItem?.tmdbId != null && Number.isFinite(Number(rawItem.tmdbId)) && Number(rawItem.tmdbId) > 0
      ? Number(rawItem.tmdbId)
      : null;

  if (!title && !tmdbId) {
    throw new Error('Título ou TMDB ID é obrigatório para fixar o filme.');
  }

  const pinKey = buildStreamingPinKey({ tmdbId, title, originalTitle, releaseYear });

  // Filmes fixados em Quimeras ativas só podem ser desafixados lá na aba Quimeras
  const chimeraCheck = await getChimeraStatus(false, { skipOracleHydrate: true }).catch(() => null);
  const matchesActiveChimeraPin = (chimeraCheck?.activeChimeras || []).some((ch: any) => {
    const pt = ch?.recipe?.pinnedTarget;
    if (!pt) return false;
    if (tmdbId && pt.tmdbId && Number(pt.tmdbId) === tmdbId) return true;
    const cKey = buildStreamingPinKey({
      tmdbId: pt.tmdbId ? Number(pt.tmdbId) : null,
      title: pt.title || null,
      originalTitle: pt.originalTitle || null,
      releaseYear: pt.releaseYear ?? null,
    });
    return Boolean(cKey && cKey === pinKey);
  });
  if (matchesActiveChimeraPin) {
    return { pinned: true, pinnedByChimera: true, pinKey };
  }

  const existing = await query(
    `SELECT id, pin_key FROM principal_streaming_pins
     WHERE pin_key = $1
        OR ($2::integer IS NOT NULL AND tmdb_id = $2::integer)
     LIMIT 1`,
    [pinKey, tmdbId]
  );

  if (existing.rows.length > 0) {
    await query(`DELETE FROM principal_streaming_pins WHERE id = $1`, [existing.rows[0].id]);
    invalidatePrincipalStreamingPinsCache();
    return { pinned: false, pinKey: String(existing.rows[0].pin_key || pinKey) };
  }

  const safeConnections = Array.isArray(rawItem?.connections)
    ? rawItem.connections.slice(0, 6)
    : [];
  const snapshot = {
    runtime: rawItem?.runtime ?? null,
    genres: Array.isArray(rawItem?.genres) ? rawItem.genres : [],
    tags: Array.isArray(rawItem?.tags) ? rawItem.tags : [],
    countries: Array.isArray(rawItem?.countries) ? rawItem.countries : [],
    directors: Array.isArray(rawItem?.directors) ? rawItem.directors : [],
    studios: Array.isArray(rawItem?.studios) ? rawItem.studios : [],
    voteAverage: rawItem?.voteAverage ?? null,
    imdbRating: rawItem?.imdbRating ?? null,
    primarySource: rawItem?.primarySource || 'catalog',
    actionHint: rawItem?.actionHint || 'Fixado para assistir depois',
    connections: safeConnections,
  };

  await query(
    `INSERT INTO principal_streaming_pins
      (pin_key, tmdb_id, title, original_title, release_year, poster_url, backdrop_url, synopsis, item_snapshot, pinned_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, CURRENT_TIMESTAMP)
     ON CONFLICT (pin_key) DO UPDATE SET
       tmdb_id = COALESCE(EXCLUDED.tmdb_id, principal_streaming_pins.tmdb_id),
       title = EXCLUDED.title,
       original_title = COALESCE(EXCLUDED.original_title, principal_streaming_pins.original_title),
       release_year = COALESCE(EXCLUDED.release_year, principal_streaming_pins.release_year),
       poster_url = COALESCE(EXCLUDED.poster_url, principal_streaming_pins.poster_url),
       backdrop_url = COALESCE(EXCLUDED.backdrop_url, principal_streaming_pins.backdrop_url),
       synopsis = COALESCE(EXCLUDED.synopsis, principal_streaming_pins.synopsis),
       item_snapshot = EXCLUDED.item_snapshot,
       pinned_at = CURRENT_TIMESTAMP`,
    [
      pinKey,
      tmdbId,
      title || 'Filme Fixado',
      originalTitle,
      releaseYear,
      rawItem?.capsuleLocked ? null : rawItem?.posterUrl || null,
      rawItem?.capsuleLocked ? null : rawItem?.backdropUrl || null,
      rawItem?.capsuleLocked ? null : rawItem?.synopsis || null,
      JSON.stringify(snapshot),
    ]
  );

  invalidatePrincipalStreamingPinsCache();
  return { pinned: true, pinKey };
}

async function ensureTrailerCacheTable(): Promise<void> {
  if (trailerTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS movie_trailer_cache (
      cache_key VARCHAR(180) PRIMARY KEY,
      tmdb_id INTEGER NULL,
      youtube_key VARCHAR(64) NULL,
      video_name TEXT NULL,
      video_site VARCHAR(32) NULL,
      video_type VARCHAR(32) NULL,
      video_lang VARCHAR(16) NULL,
      overview TEXT NULL,
      backdrop_url TEXT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  trailerTableEnsured = true;
}

export async function loadLockedCapsulesIndex(includeLab: boolean): Promise<{
  list: LockedCapsuleRecord[];
  byTmdbId: Map<number, LockedCapsuleRecord>;
  byTitleYear: Map<string, LockedCapsuleRecord>;
  byTitleOnly: Map<string, LockedCapsuleRecord>;
}> {
  await ensureFutureCapsulesTable();
  const whereLab = includeLab ? '' : 'AND is_lab = FALSE';
  const res = await query(`
    SELECT id, tmdb_id, title, original_title, release_year, release_date,
           digital_release_date, release_channel, release_provider, poster_url,
           sealed_at, status, is_lab,
           lab_simulated_alert, release_alert_dismissed_at, release_alert_snoozed_until,
           lab_simulated_digital_alert, digital_alert_dismissed_at, digital_alert_snoozed_until,
           notify_on_digital
    FROM future_capsules
    WHERE status IN ('sealed', 'ready_to_reveal')
      ${whereLab}
    ORDER BY sealed_at DESC, id DESC
  `);

  const todayYmd = getSaoPauloDateParts().ymd;
  const nowMs = Date.now();
  const list: LockedCapsuleRecord[] = [];
  const byTmdbId = new Map<number, LockedCapsuleRecord>();
  const byTitleYear = new Map<string, LockedCapsuleRecord>();
  const byTitleOnly = new Map<string, LockedCapsuleRecord>();

  for (const row of res.rows || []) {
    const sealedMs = row.sealed_at ? new Date(row.sealed_at).getTime() : nowMs;
    const daysInVault = Math.max(0, Math.floor((nowMs - sealedMs) / 86400000));
    const cleanRelDate = row.release_date ? String(row.release_date).slice(0, 10) : null;
    const cleanDigitalDate = row.digital_release_date ? String(row.digital_release_date).slice(0, 10) : null;
    const releaseYear = row.release_year != null ? Number(row.release_year) : null;
    const vaultEra = resolveCapsuleVaultEra(cleanRelDate, releaseYear);

    const snoozedUntil = row.release_alert_snoozed_until
      ? new Date(row.release_alert_snoozed_until).getTime()
      : 0;
    const digitalSnoozedUntil = row.digital_alert_snoozed_until
      ? new Date(row.digital_alert_snoozed_until).getTime()
      : 0;

    const isPremiereDue =
      Boolean(cleanRelDate && cleanRelDate <= todayYmd && !row.release_alert_dismissed_at && snoozedUntil <= nowMs) ||
      Boolean(row.lab_simulated_alert && !row.release_alert_dismissed_at && snoozedUntil <= nowMs);
    const isDigitalDue =
      Boolean(
        cleanDigitalDate &&
          cleanDigitalDate <= todayYmd &&
          row.notify_on_digital &&
          !row.digital_alert_dismissed_at &&
          digitalSnoozedUntil <= nowMs
      ) ||
      Boolean(row.lab_simulated_digital_alert && !row.digital_alert_dismissed_at && digitalSnoozedUntil <= nowMs);

    const activeAlertKind = isDigitalDue ? 'digital_arrival' : isPremiereDue ? 'premiere' : null;
    const hasActiveReleaseAlert = activeAlertKind !== null;

    let channelBadge: string | null = null;
    if (vaultEra !== 'past') {
      if (row.release_channel === 'cinema') {
        channelBadge = isDigitalDue
          ? `📺 Chegou no Digital${row.release_provider ? ` • ${row.release_provider}` : ''}`
          : isPremiereDue
            ? '🎟️ Em Cartaz nos Cinemas'
            : '🎬 Cinema';
      } else if (row.release_channel === 'streaming') {
        channelBadge = row.release_provider
          ? `📺 ${row.release_provider}`
          : '📺 Streaming';
      } else if (row.release_channel === 'digital') {
        channelBadge = '💿 Lançamento Digital';
      }
    }

    let availabilityAlertLabel: string | null = null;
    if (row.status === 'ready_to_reveal') {
      availabilityAlertLabel = '✨ Pronto para romper o selo!';
    } else if (activeAlertKind === 'digital_arrival') {
      availabilityAlertLabel = `📺 Chegou no Streaming/Digital${row.release_provider ? ` (${row.release_provider})` : ''}!`;
    } else if (activeAlertKind === 'premiere') {
      availabilityAlertLabel = '🎟️ Já estreou — disponível para assistir!';
    } else if (cleanRelDate && cleanRelDate > todayYmd) {
      const targetMs = new Date(`${cleanRelDate}T12:00:00Z`).getTime();
      const daysLeft = Math.max(1, Math.ceil((targetMs - nowMs) / 86400000));
      availabilityAlertLabel = `⏳ Estreia em ${daysLeft} dia${daysLeft === 1 ? '' : 's'}`;
    } else {
      availabilityAlertLabel = '🔒 Selada no Cofre Anti-Spoiler';
    }

    const rec: LockedCapsuleRecord = {
      id: Number(row.id),
      tmdbId: row.tmdb_id != null ? Number(row.tmdb_id) : null,
      title: String(row.title || ''),
      originalTitle: row.original_title ? String(row.original_title) : null,
      releaseYear,
      status: String(row.status || 'sealed') as any,
      vaultEra,
      releaseDate: cleanRelDate,
      digitalReleaseDate: cleanDigitalDate,
      releaseChannel: row.release_channel || null,
      releaseProvider: row.release_provider || null,
      channelBadge,
      availabilityAlertLabel,
      hasActiveReleaseAlert,
      activeAlertKind,
      daysInVault,
      posterUrl: row.poster_url ? String(row.poster_url).trim() : null,
    };

    list.push(rec);
    if (rec.tmdbId) byTmdbId.set(rec.tmdbId, rec);
    for (const key of buildTitleYearKeys(rec.title, rec.originalTitle, rec.releaseYear)) {
      if (key.endsWith('::any')) continue;
      byTitleYear.set(key, rec);
    }
    for (const t of [rec.title, rec.originalTitle]) {
      const norm = normalizeCompareText(t);
      if (norm) byTitleOnly.set(norm, rec);
    }
  }

  return { list, byTmdbId, byTitleYear, byTitleOnly };
}

export function findMatchingLockedCapsule(
  params: {
    tmdbId?: number | null;
    title?: string | null;
    originalTitle?: string | null;
    releaseYear?: number | null;
  },
  index: Awaited<ReturnType<typeof loadLockedCapsulesIndex>>
): LockedCapsuleRecord | null {
  if (params.tmdbId && index.byTmdbId.has(Number(params.tmdbId))) {
    return index.byTmdbId.get(Number(params.tmdbId)) || null;
  }
  const y = params.releaseYear && Number.isFinite(Number(params.releaseYear)) ? Number(params.releaseYear) : null;
  for (const t of [params.title, params.originalTitle]) {
    const norm = normalizeCompareText(t);
    if (!norm) continue;
    if (y !== null) {
      const exact = index.byTitleYear.get(`${norm}::${y}`);
      if (exact) return exact;
      const fuzzyNoYear = index.byTitleYear.get(`${norm}::-1`);
      if (fuzzyNoYear) return fuzzyNoYear;
    } else {
      const byOnly = index.byTitleOnly.get(norm);
      if (byOnly) return byOnly;
    }
  }
  return null;
}

function applyCapsuleLock(
  item: StreamingMovieItem,
  capsule: LockedCapsuleRecord | null
): StreamingMovieItem {
  if (!capsule) return item;

  // Regra estrita: filmes do Cofre (Cápsula do Futuro) NÃO exibem conexões com outros módulos do site
  return {
    ...item,
    posterUrl: item.posterUrl || capsule.posterUrl || null,
    backdropUrl: null,
    synopsis: null,
    userRating: null,
    imdbRating: null,
    metacriticScore: null,
    rottenTomatoesScore: null,
    voteAverage: null,
    capsuleLocked: true,
    trailerLocked: true,
    capsuleMeta: {
      id: capsule.id,
      status: capsule.status,
      vaultEra: capsule.vaultEra,
      releaseDate: capsule.releaseDate,
      digitalReleaseDate: capsule.digitalReleaseDate,
      releaseChannel: capsule.releaseChannel,
      releaseProvider: capsule.releaseProvider,
      channelBadge: capsule.channelBadge,
      availabilityAlertLabel: capsule.availabilityAlertLabel,
      hasActiveReleaseAlert: capsule.hasActiveReleaseAlert,
      activeAlertKind: capsule.activeAlertKind,
      daysInVault: capsule.daysInVault,
    },
    actionHint:
      capsule.status === 'ready_to_reveal'
        ? 'Romper Selo na Cápsula'
        : 'Abrir Cofre (Anti-Spoiler)',
    synergyScore: 0,
    connections: [],
    albumMatches: [],
  };
}

/**
 * Busca trailer oficial no YouTube via TMDB com proteção estrita anti-spoiler para Cápsulas do Futuro.
 */
export async function getStreamingTrailerForMovie(params: {
  tmdbId?: number | null;
  title?: string | null;
  year?: number | null;
  includeLab?: boolean;
  skipRemoteIfCoolingDown?: boolean;
}): Promise<{
  lockedByCapsule: boolean;
  capsuleReason?: string | null;
  tmdbId: number | null;
  youtubeKey: string | null;
  videoName: string | null;
  videoLang: string | null;
  overview: string | null;
  backdropUrl: string | null;
  countries?: string[];
  runtime?: number | null;
  isShort?: boolean;
}> {
  const lockedIndex = await loadLockedCapsulesIndex(Boolean(params.includeLab));
  const initialLock = findMatchingLockedCapsule(
    {
      tmdbId: params.tmdbId,
      title: params.title,
      releaseYear: params.year,
    },
    lockedIndex
  );

  if (initialLock) {
    return {
      lockedByCapsule: true,
      capsuleReason: initialLock.availabilityAlertLabel || 'Selo anti-spoiler da Cápsula do Futuro ativo.',
      tmdbId: initialLock.tmdbId,
      youtubeKey: null,
      videoName: null,
      videoLang: null,
      overview: null,
      backdropUrl: null,
    };
  }

  await ensureTrailerCacheTable();
  const cleanTmdbId =
    params.tmdbId && Number.isFinite(Number(params.tmdbId)) && Number(params.tmdbId) > 0
      ? Number(params.tmdbId)
      : null;
  const cleanTitle = String(params.title || '').trim();
  const cleanYear =
    params.year && Number.isFinite(Number(params.year)) && Number(params.year) > 1880
      ? Number(params.year)
      : null;

  const cacheKey = cleanTmdbId
    ? `tmdb:${cleanTmdbId}`
    : `title:${normalizeCompareText(cleanTitle)}:${cleanYear ?? 'any'}`;

  const cachedRes = await query(
    `SELECT * FROM movie_trailer_cache
     WHERE cache_key = $1
       AND (
         (youtube_key IS NOT NULL AND updated_at > NOW() - INTERVAL '14 days')
         OR (youtube_key IS NULL AND updated_at > NOW() - INTERVAL '1 hour')
       )
     LIMIT 1`,
    [cacheKey]
  );

  if (cachedRes.rows.length > 0) {
    const c = cachedRes.rows[0];
    const cachedLock = findMatchingLockedCapsule(
      {
        tmdbId: c.tmdb_id ? Number(c.tmdb_id) : cleanTmdbId,
        title: cleanTitle,
        releaseYear: cleanYear,
      },
      lockedIndex
    );
    if (cachedLock) {
      return {
        lockedByCapsule: true,
        capsuleReason: cachedLock.availabilityAlertLabel,
        tmdbId: cachedLock.tmdbId,
        youtubeKey: null,
        videoName: null,
        videoLang: null,
        overview: null,
        backdropUrl: null,
      };
    }

    const resolvedCachedTid = c.tmdb_id ? Number(c.tmdb_id) : cleanTmdbId;
    let metaHit: TmdbMovieMetaEntry | undefined;
    if (resolvedCachedTid) {
      const metaMap = await ensureTmdbMetaBatch([resolvedCachedTid], {
        maxFetch: 1,
        budgetMs: 1200,
        skipIfCoolingDown: params.skipRemoteIfCoolingDown || isTmdbCoolingDown(),
      }).catch(() => new Map<number, TmdbMovieMetaEntry>());
      metaHit = metaMap.get(resolvedCachedTid);
    }

    return {
      lockedByCapsule: false,
      tmdbId: resolvedCachedTid,
      youtubeKey: c.youtube_key || null,
      videoName: c.video_name || null,
      videoLang: c.video_lang || null,
      overview: c.overview || null,
      backdropUrl: c.backdrop_url || null,
      countries: metaHit?.countries || [],
      runtime: metaHit?.runtime ?? null,
      isShort: Boolean(metaHit?.isShort),
    };
  }

  const tmdb = getTmdbClient();
  if (!tmdb || (params.skipRemoteIfCoolingDown && isTmdbCoolingDown())) {
    return {
      lockedByCapsule: false,
      tmdbId: cleanTmdbId,
      youtubeKey: null,
      videoName: null,
      videoLang: null,
      overview: null,
      backdropUrl: null,
    };
  }

  let resolvedTmdbId = cleanTmdbId;
  if (!resolvedTmdbId && cleanTitle) {
    const searchData = await tmdbGetSafe<any>(tmdb, '/search/movie', {
      params: {
        query: cleanTitle,
        language: 'pt-BR',
        ...(cleanYear ? { year: cleanYear } : {}),
      },
    });
    const firstHit = (searchData?.results || [])[0];
    if (firstHit?.id) {
      resolvedTmdbId = Number(firstHit.id);
    } else if (cleanYear) {
      const retryData = await tmdbGetSafe<any>(tmdb, '/search/movie', {
        params: { query: cleanTitle, language: 'pt-BR' },
      });
      if (retryData?.results?.[0]?.id) {
        resolvedTmdbId = Number(retryData.results[0].id);
      }
    }
  }

  if (!resolvedTmdbId) {
    return {
      lockedByCapsule: false,
      tmdbId: null,
      youtubeKey: null,
      videoName: null,
      videoLang: null,
      overview: null,
      backdropUrl: null,
    };
  }

  const resolvedLock = findMatchingLockedCapsule(
    { tmdbId: resolvedTmdbId, title: cleanTitle, releaseYear: cleanYear },
    lockedIndex
  );
  if (resolvedLock) {
    return {
      lockedByCapsule: true,
      capsuleReason: resolvedLock.availabilityAlertLabel,
      tmdbId: resolvedTmdbId,
      youtubeKey: null,
      videoName: null,
      videoLang: null,
      overview: null,
      backdropUrl: null,
    };
  }

  let overview: string | null = null;
  let backdropUrl: string | null = null;
  let chosenVideo: any = null;
  let metaEntry: TmdbMovieMetaEntry | null = null;

  try {
    const [ptData, allVidData] = await Promise.all([
      tmdbGetSafe<any>(tmdb, `/movie/${resolvedTmdbId}`, {
        params: {
          language: 'pt-BR',
          append_to_response: 'videos,keywords',
        },
      }),
      tmdbGetSafe<any>(tmdb, `/movie/${resolvedTmdbId}/videos`),
    ]);

    if (ptData) {
      overview = ptData.overview ? String(ptData.overview).trim() : null;
      backdropUrl = ptData.backdrop_path ? toTmdbImageUrl(ptData.backdrop_path, 'w1280') : null;
      if (resolvedTmdbId) {
        metaEntry = await upsertTmdbMetaFromApiData(resolvedTmdbId, ptData).catch(() => null);
      }
    }

    const ptVideos = Array.isArray(ptData?.videos?.results)
      ? ptData.videos.results.map((v: any) => ({ ...v, __lang: v.iso_639_1 || 'pt' }))
      : [];
    const anyLangVideos = Array.isArray(allVidData?.results)
      ? allVidData.results.map((v: any) => ({ ...v, __lang: v.iso_639_1 || 'en' }))
      : [];

    const allYt = [...ptVideos, ...anyLangVideos].filter(
      (v) => String(v.site || '').toLowerCase() === 'youtube' && v.key
    );

    const scoreVideo = (v: any) => {
      let score = 0;
      const type = String(v.type || '').toLowerCase();
      if (type === 'trailer') score += 50;
      else if (type === 'teaser') score += 30;
      else score += 10;
      const lang = String(v.__lang || '').toLowerCase();
      if (lang.startsWith('pt')) score += 25;
      else if (lang.startsWith('en')) score += 15;
      else score += 5;
      if (v.official) score += 15;
      return score;
    };

    allYt.sort((a, b) => scoreVideo(b) - scoreVideo(a));
    chosenVideo = allYt[0] || null;

    await query(
      `INSERT INTO movie_trailer_cache
        (cache_key, tmdb_id, youtube_key, video_name, video_site, video_type, video_lang, overview, backdrop_url, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
       ON CONFLICT (cache_key) DO UPDATE SET
         tmdb_id = EXCLUDED.tmdb_id,
         youtube_key = EXCLUDED.youtube_key,
         video_name = EXCLUDED.video_name,
         video_site = EXCLUDED.video_site,
         video_type = EXCLUDED.video_type,
         video_lang = EXCLUDED.video_lang,
         overview = COALESCE(EXCLUDED.overview, movie_trailer_cache.overview),
         backdrop_url = COALESCE(EXCLUDED.backdrop_url, movie_trailer_cache.backdrop_url),
         updated_at = CURRENT_TIMESTAMP`,
      [
        cacheKey,
        resolvedTmdbId,
        chosenVideo?.key || null,
        chosenVideo?.name || null,
        chosenVideo?.site || null,
        chosenVideo?.type || null,
        chosenVideo?.__lang || null,
        overview,
        backdropUrl,
      ]
    );
  } catch (err: any) {
    console.warn('[StreamingTrailer] Falha ao buscar vídeo no TMDB:', err.message);
  }

  return {
    lockedByCapsule: false,
    tmdbId: resolvedTmdbId,
    youtubeKey: chosenVideo?.key || null,
    videoName: chosenVideo?.name || null,
    videoLang: chosenVideo?.__lang || null,
    overview,
    backdropUrl,
    countries: metaEntry?.countries || [],
    runtime: metaEntry?.runtime ?? null,
    isShort: Boolean(metaEntry?.isShort),
  };
}

function mapTmdbRawToItem(
  raw: any,
  opts: {
    uidPrefix: string;
    primarySource: StreamingMovieItem['primarySource'];
    actionHint: string;
    extraConnections?: StreamingConnectionBadge[];
    countries?: string[];
    tags?: string[];
  }
): StreamingMovieItem {
  const genreIds: number[] = Array.isArray(raw.genre_ids) ? raw.genre_ids : [];
  const genres = genreIds
    .map((id) => TMDB_GENRE_ID_TO_PT[Number(id)])
    .filter(Boolean);

  return {
    uid: `${opts.uidPrefix}_${raw.id}`,
    tmdbId: Number(raw.id),
    movieId: null,
    title: String(raw.title || raw.original_title || 'Sem Título'),
    originalTitle: raw.original_title ? String(raw.original_title) : null,
    releaseYear: parseYear(raw.release_date),
    runtime: null,
    posterUrl: toTmdbImageUrl(raw.poster_path, 'w500'),
    backdropUrl: toTmdbImageUrl(raw.backdrop_path, 'w1280'),
    synopsis: raw.overview ? String(raw.overview).trim() : null,
    genres,
    tags: opts.tags ? [...opts.tags] : [],
    countries: opts.countries ? [...opts.countries] : [],
    directors: [],
    studios: [],
    platform: null,
    audioType: null,
    userRating: null,
    imdbRating: null,
    metacriticScore: null,
    rottenTomatoesScore: null,
    voteAverage:
      typeof raw.vote_average === 'number' && raw.vote_average > 0
        ? Number(raw.vote_average.toFixed(1))
        : null,
    watched: false,
    capsuleLocked: false,
    trailerLocked: false,
    capsuleMeta: null,
    primarySource: opts.primarySource,
    actionHint: opts.actionHint,
    synergyScore: 0,
    connections: opts.extraConnections ? [...opts.extraConnections] : [],
  };
}

async function resolveSmallBatchPoolCandidates(rows: any[], maxToResolve = 5): Promise<void> {
  if (!process.env.TMDB_BEARER_TOKEN) return;
  const unresolved = rows.filter((r) => !r.resolved_json).slice(0, maxToResolve);
  if (unresolved.length === 0) return;

  await Promise.allSettled(
    unresolved.map(async (row) => {
      try {
        const cleanedTitle = String(row.cleaned_title || row.raw_title || '').trim();
        if (!cleanedTitle) return;
        const releaseYear = row.release_year != null ? Number(row.release_year) : undefined;
        const resolved = await fetchMovieDetailsByTitle(cleanedTitle, releaseYear);
        row.resolved_json = resolved;
        row.tmdb_id = resolved.tmdb_id ?? null;
        await query(
          `UPDATE secret_draw_pool
           SET tmdb_id = $2, imdb_id = $3, resolved_json = $4::jsonb, last_checked_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [row.id, resolved.tmdb_id ?? null, resolved.imdb_id ?? null, JSON.stringify(resolved)]
        );
      } catch {
        // Ignora silenciosamente filmes não encontrados
      }
    })
  );
}

async function quickSearchTmdbBasic(title: string, year?: number | null) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return null;
  const cacheKey = `${normalizeCompareText(cleanTitle)}::${year ?? 'any'}`;
  if (tmdbSearchQuickCache.has(cacheKey)) {
    return tmdbSearchQuickCache.get(cacheKey) || null;
  }
  const tmdb = getTmdbClient();
  if (!tmdb) return null;

  const data = await tmdbGetSafe<any>(tmdb, '/search/movie', {
    params: {
      query: cleanTitle,
      language: 'pt-BR',
      ...(year ? { year } : {}),
    },
  });
  if (!data) return null;
  const hit = (data?.results || []).find((r: any) => r?.poster_path) || data?.results?.[0];
  if (!hit) {
    tmdbSearchQuickCache.set(cacheKey, null);
    return null;
  }
  const val = {
    tmdbId: Number(hit.id),
    posterUrl: toTmdbImageUrl(hit.poster_path, 'w500'),
    backdropUrl: toTmdbImageUrl(hit.backdrop_path, 'w1280'),
    overview: hit.overview ? String(hit.overview).trim() : null,
    voteAverage:
      typeof hit.vote_average === 'number' && hit.vote_average > 0
        ? Number(hit.vote_average.toFixed(1))
        : null,
  };
  tmdbSearchQuickCache.set(cacheKey, val);
  return val;
}

function normalizeWalkMemberSlug(name: string): string {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+/g, '_');
}

export interface IndexedAlbumEntry {
  entryId: string;
  targetStarId: string;
  name: string;
  kind: WalkStarKind;
  alameda: string;
  icon: string;
  albumNumber: number | null;
  isGroupMember: boolean;
  parentGroupName: string | null;
  isPosthumous: boolean;
  isNewEraVisionary: boolean;
  tagline: string;
  photoFallback: string | null;
  cacheRow: any;
  fandomRow: any;
  credits: any[];
  curatedReqs: any[];
}

export interface WalkAlbumLookupIndexes {
  walkSummaryById: Map<string, any>;
  albumStarsByTmdb: Map<number, IndexedAlbumEntry[]>;
  albumStarsByNorm: Map<string, IndexedAlbumEntry[]>;
  albumStarsByTitleOnly: Map<string, IndexedAlbumEntry[]>;
  individualStars: WalkStarDefinition[];
  indexedEntries: IndexedAlbumEntry[];
  personCacheByKey: Map<string, any>;
  fandomByStarId: Map<string, any>;
}

export function buildWalkAlbumIndexes(
  params: {
    walkSummaryRes: any;
    walkCacheRows: any[];
    fandomCacheRows: any[];
  },
  options: {
    includeDubladores?: boolean;
    includeGroupMembers?: boolean;
  } = {}
): WalkAlbumLookupIndexes {
  const includeDubladores = options.includeDubladores !== false;
  const includeGroupMembers = Boolean(options.includeGroupMembers);

  const walkSummaryById = new Map<string, any>();
  if (Array.isArray(params.walkSummaryRes?.stars)) {
    for (const ws of params.walkSummaryRes.stars) {
      if (ws?.id) walkSummaryById.set(String(ws.id), ws);
    }
  }

  const personCacheByKey = new Map<string, any>();
  for (const row of params.walkCacheRows || []) {
    personCacheByKey.set(String(row.cache_key), row);
  }
  const fandomByStarId = new Map<string, any>();
  for (const row of params.fandomCacheRows || []) {
    fandomByStarId.set(String(row.star_id), row);
  }

  const individualStars = WALK_OF_FAME_STARS.filter(
    (s) =>
      (includeDubladores || s.kind !== 'dublador') &&
      s.kind !== 'group' &&
      s.alameda !== 'casais' &&
      s.alameda !== 'grupos'
  );

  const albumStarsByTmdb = new Map<number, IndexedAlbumEntry[]>();
  const albumStarsByNorm = new Map<string, IndexedAlbumEntry[]>();
  const albumStarsByTitleOnly = new Map<string, IndexedAlbumEntry[]>();
  const pushStarMap = <K,>(map: Map<K, IndexedAlbumEntry[]>, key: K, entry: IndexedAlbumEntry) => {
    const arr = map.get(key);
    if (!arr) {
      map.set(key, [entry]);
      return;
    }
    if (!arr.some((s) => s.entryId === entry.entryId)) arr.push(entry);
  };

  const indexedEntries: IndexedAlbumEntry[] = [];
  const seenPersonNorms = new Set<string>();

  const indexSingleEntry = (entry: IndexedAlbumEntry) => {
    indexedEntries.push(entry);
    for (const req of entry.curatedReqs) {
      const cleanName = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      const rawTerms = [cleanName, ...(Array.isArray(req.patterns) ? req.patterns : [])].filter(Boolean);
      for (const term of rawTerms) {
        const cleanTerm = String(term).replace(/\s*\(\d{4}\)\s*$/, '').trim();
        for (const k of buildTitleYearKeys(cleanTerm, null, req.year ?? null)) {
          pushStarMap(albumStarsByNorm, k, entry);
        }
        if (req.year == null) {
          const normOnly = normalizeCompareText(cleanTerm);
          if (normOnly.length >= 4) pushStarMap(albumStarsByTitleOnly, normOnly, entry);
        }
      }
    }

    for (const c of entry.credits) {
      if (c?.id) pushStarMap(albumStarsByTmdb, Number(c.id), entry);
      for (const k of buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null)) {
        pushStarMap(albumStarsByNorm, k, entry);
      }
    }

    const works: any[] = Array.isArray(entry.fandomRow?.works_json) ? entry.fandomRow.works_json : [];
    for (const w of works) {
      const cleanTitle = String(w?.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      if (!cleanTitle) continue;
      for (const k of buildTitleYearKeys(cleanTitle, null, w?.year ?? null)) {
        pushStarMap(albumStarsByNorm, k, entry);
      }
      if (w?.year == null) {
        const normOnly = normalizeCompareText(cleanTitle);
        if (normOnly.length >= 4) pushStarMap(albumStarsByTitleOnly, normOnly, entry);
      }
    }
  };

  for (const star of individualStars) {
    const cacheRow = personCacheByKey.get(star.id) || null;
    const fandomRow = includeDubladores ? fandomByStarId.get(star.id) || null : null;
    const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];
    const curatedReqs = WALK_OF_FAME_CURATED_MOVIES[star.id] || [];

    const personNorm = normalizeCompareText(star.name);
    if (personNorm) seenPersonNorms.add(personNorm);

    indexSingleEntry({
      entryId: star.id,
      targetStarId: star.id,
      name: star.name,
      kind: star.kind,
      alameda: star.alameda,
      icon: star.icon || '⭐',
      albumNumber: star.albumNumber ?? null,
      isGroupMember: false,
      parentGroupName: null,
      isPosthumous: Boolean(star.isPosthumous),
      isNewEraVisionary: Boolean(star.isNewEraVisionary),
      tagline: star.tagline,
      photoFallback: star.photoFallback || null,
      cacheRow,
      fandomRow,
      credits,
      curatedReqs,
    });
  }

  if (includeGroupMembers) {
    for (const star of WALK_OF_FAME_STARS) {
      if (!includeDubladores && star.kind === 'dublador') continue;
      if (!Array.isArray(star.groupMembers) || star.groupMembers.length === 0) continue;

      const parentCuratedReqs = WALK_OF_FAME_CURATED_MOVIES[star.id] || [];
      const memberKind: WalkStarKind =
        star.kind === 'director'
          ? 'director'
          : star.kind === 'composer'
            ? 'composer'
            : 'actor';

      for (const gm of star.groupMembers) {
        const gmNorm = normalizeCompareText(gm.name);
        if (!gmNorm || seenPersonNorms.has(gmNorm)) continue;
        seenPersonNorms.add(gmNorm);

        const memberKey = `${star.id}::${normalizeWalkMemberSlug(gm.name)}`;
        const cacheRow = personCacheByKey.get(memberKey) || null;
        const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];

        const creditTmdbSet = new Set<number>(
          credits.map((c: any) => Number(c?.id || 0)).filter(Boolean)
        );
        const creditTitleKeys = new Set<string>();
        for (const c of credits) {
          for (const k of buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null)) {
            creditTitleKeys.add(k);
          }
          const tNorm = normalizeCompareText(c?.title);
          if (tNorm) creditTitleKeys.add(`${tNorm}::any`);
          const oNorm = normalizeCompareText(c?.original_title);
          if (oNorm) creditTitleKeys.add(`${oNorm}::any`);
        }

        const memberCuratedReqs = parentCuratedReqs.filter((req: any) => {
          if (Array.isArray(req.memberNames) && req.memberNames.length > 0) {
            return req.memberNames.some((mn: string) => normalizeCompareText(mn) === gmNorm);
          }
          if (credits.length === 0) return true;
          const cleanName = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
          const terms = [cleanName, ...(Array.isArray(req.patterns) ? req.patterns : [])].filter(Boolean);
          for (const term of terms) {
            const cleanTerm = String(term).replace(/\s*\(\d{4}\)\s*$/, '').trim();
            for (const k of buildTitleYearKeys(cleanTerm, null, req.year ?? null)) {
              if (creditTitleKeys.has(k)) return true;
            }
            const tNorm = normalizeCompareText(cleanTerm);
            if (tNorm && creditTitleKeys.has(`${tNorm}::any`)) return true;
          }
          return false;
        });

        // Caso um membro ainda não tenha nenhum crédito nem curadoria específica, evita indexar vazio
        if (credits.length === 0 && memberCuratedReqs.length === 0 && !cacheRow?.profile_json?.birthday) {
          continue;
        }
        void creditTmdbSet;

        indexSingleEntry({
          entryId: memberKey,
          targetStarId: star.id,
          name: gm.name,
          kind: memberKind,
          alameda: star.alameda,
          icon: star.icon || '⭐',
          albumNumber: star.albumNumber ?? null,
          isGroupMember: true,
          parentGroupName: star.name,
          isPosthumous: Boolean(gm.isPosthumous),
          isNewEraVisionary: Boolean(star.isNewEraVisionary),
          tagline: `${star.name}${gm.roleLabel ? ` • ${gm.roleLabel}` : ''}`,
          photoFallback: star.photoFallback || null,
          cacheRow,
          fandomRow: null,
          credits,
          curatedReqs: memberCuratedReqs,
        });
      }
    }
  }

  return {
    walkSummaryById,
    albumStarsByTmdb,
    albumStarsByNorm,
    albumStarsByTitleOnly,
    individualStars,
    indexedEntries,
    personCacheByKey,
    fandomByStarId,
  };
}

export function matchWalkAlbumStarsForFilm(
  params: {
    tmdbId?: number | null;
    title?: string | null;
    originalTitle?: string | null;
    releaseYear?: number | null;
  },
  indexes: WalkAlbumLookupIndexes
): { allAlbumCandidates: IndexedAlbumEntry[]; albumMatches: StreamingAlbumMatch[] } {
  const keys = buildTitleYearKeys(params.title, params.originalTitle, params.releaseYear);
  const normTitle = normalizeCompareText(params.title);
  const normOrig = normalizeCompareText(params.originalTitle);

  const albumMap = new Map<string, IndexedAlbumEntry>();
  if (params.tmdbId) {
    for (const st of indexes.albumStarsByTmdb.get(Number(params.tmdbId)) || []) {
      albumMap.set(st.entryId, st);
    }
  }
  for (const k of keys) {
    for (const st of indexes.albumStarsByNorm.get(k) || []) {
      albumMap.set(st.entryId, st);
    }
  }
  for (const nt of [normTitle, normOrig]) {
    if (nt) {
      for (const st of indexes.albumStarsByTitleOnly.get(nt) || []) {
        albumMap.set(st.entryId, st);
      }
    }
  }

  const allAlbumCandidates = Array.from(albumMap.values());
  if (allAlbumCandidates.length === 0) {
    return { allAlbumCandidates: [], albumMatches: [] };
  }

  allAlbumCandidates.sort((a, b) => {
    const wa = indexes.walkSummaryById.get(a.targetStarId);
    const wb = indexes.walkSummaryById.get(b.targetStarId);
    const aOpen = wa && wa.watchedCount > 0 && wa.watchedCount < wa.ceiling ? 1 : 0;
    const bOpen = wb && wb.watchedCount > 0 && wb.watchedCount < wb.ceiling ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;
    const pctDiff = Number(wb?.percentage || 0) - Number(wa?.percentage || 0);
    if (pctDiff !== 0) return pctDiff;
    if (a.isGroupMember !== b.isGroupMember) return a.isGroupMember ? 1 : -1;
    return Number(a.albumNumber || 999) - Number(b.albumNumber || 999);
  });

  const resolveAlbumScope = (k: WalkStarKind): StreamingAlbumMatch['scopeTarget'] =>
    k === 'director'
      ? 'directors'
      : k === 'dublador'
        ? 'dubladores'
        : k === 'composer'
          ? 'composers'
          : 'actors';

  const albumMatches: StreamingAlbumMatch[] = allAlbumCandidates.map((entry) => {
    const ws = indexes.walkSummaryById.get(entry.targetStarId);
    const baseRole = KIND_ROLE_LABEL[entry.kind] || 'Estrela';
    const groupPrefix = entry.alameda === 'casais' ? 'Casal' : 'Grupo';
    const roleLabel = entry.isGroupMember && entry.parentGroupName
      ? `${baseRole} • ${groupPrefix}: ${entry.parentGroupName}`
      : baseRole;
    const memberProfilePhoto = entry.cacheRow?.profile_json?.profilePath
      ? toTmdbImageUrl(entry.cacheRow.profile_json.profilePath, 'w500')
      : null;

    return {
      starId: entry.entryId,
      targetStarId: entry.targetStarId,
      name: entry.name,
      kind: entry.kind,
      roleLabel,
      icon: entry.icon || '⭐',
      albumNumber: ws?.albumNumber ?? entry.albumNumber ?? null,
      scopeTarget: resolveAlbumScope(entry.kind),
      rpgRank: String(ws?.rpgRank || 'E'),
      watchedCount: Number(ws?.watchedCount || 0),
      ceiling: Number(ws?.ceiling || 0),
      percentage: Number(ws?.percentage || 0),
      photoUrl: entry.isGroupMember
        ? memberProfilePhoto || entry.cacheRow?.wiki_thumbnail || ws?.activePhotoUrl || ws?.photoUrl || null
        : ws?.activePhotoUrl || ws?.photoUrl || memberProfilePhoto || null,
      isStickerUnlocked: Boolean(ws?.isStickerUnlocked),
      isStuck: Boolean(ws?.isStuck),
      statusTierKey: ws?.statusTierKey || null,
      groupName: entry.parentGroupName,
    };
  });

  return { allAlbumCandidates, albumMatches };
}

export async function buildPrincipalStreamingFeed(options: {
  refreshTaste?: boolean;
  includeLab?: boolean;
} = {}) {
  const includeLab = Boolean(options.includeLab);
  const todayInfo = getSaoPauloDateParts();

  if (options.refreshTaste) {
    manualShuffleNonce += 1;
    discoveryCache = null;
    heroDailyLockCache = null;
    feedResponseCache.clear();
    tmdbConsecutiveFailures = 0;
    tmdbCooldownUntil = 0;
  } else {
    await loadPersistedDailyState(todayInfo.ymd).catch(() => {});
  }

  const dailySeedKey = `${todayInfo.ymd}:${manualShuffleNonce}`;
  const respCacheKey = `${includeLab ? 'lab' : 'prod'}:${dailySeedKey}`;
  const cachedResp = feedResponseCache.get(respCacheKey);
  if (
    !options.refreshTaste &&
    cachedResp &&
    Date.now() - cachedResp.at < FEED_RESPONSE_CACHE_MS
  ) {
    return cachedResp.payload;
  }

  await Promise.all([
    ensureSecretDrawTables(),
    ensureChimeraTables(),
    ensureFutureCapsulesTable(),
    ensureStreamingPinsTable(),
  ]);

  const [
    lockedIndex,
    catalogRes,
    secretStatusRes,
    poolRowsRes,
    brazilPoolRes,
    poolResolvedSampleRes,
    chimeraStatusRes,
    observatoryStatusRes,
    universeCodexRes,
    worldChallengeRes,
    walkCacheRes,
    walkSummaryRes,
    streamingPinsRes,
    physicalShelfRes,
  ] = await Promise.all([
    loadLockedCapsulesIndex(includeLab),
    query(`
      SELECT mv.id, m.id AS movie_id, m.imdb_id, m.tmdb_id, m.title, m.original_title,
             m.release_year, m.runtime, m.synopsis, m.poster_url, m.imdb_rating,
             m.metacritic_score, m.rotten_tomatoes_score, m.is_custom,
             m.oscar_wins, m.oscar_nominations, m.vote_count, m.distributor,
             m.raw_api_data->'tmdb'->>'backdrop_path' AS tmdb_backdrop_path,
             m.raw_api_data->'tmdb'->'images'->'backdrops'->0->>'file_path' AS tmdb_first_backdrop,
             mv.user_rating, mv.month_seen, mv.year_seen, mv.audio_type, mv.platform, mv.review_notes, mv.watched_at,
             COALESCE(array_agg(DISTINCT ut.name) FILTER (WHERE ut.name IS NOT NULL), '{}') AS tags,
             COALESCE(array_agg(DISTINCT ag.name) FILTER (WHERE ag.name IS NOT NULL), '{}') AS genres,
             COALESCE(array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), '{}') AS countries,
             COALESCE(array_agg(DISTINCT d.name) FILTER (WHERE d.name IS NOT NULL), '{}') AS directors,
             COALESCE(array_agg(DISTINCT s.name) FILTER (WHERE s.name IS NOT NULL), '{}') AS studios
      FROM movie_views mv
      JOIN movies m ON mv.movie_id = m.id
      LEFT JOIN movie_tags mt ON m.id = mt.movie_id
      LEFT JOIN user_tags ut ON mt.tag_id = ut.id
      LEFT JOIN movie_api_genres mag ON m.id = mag.movie_id
      LEFT JOIN api_genres ag ON mag.genre_id = ag.id
      LEFT JOIN movie_countries mc ON m.id = mc.movie_id
      LEFT JOIN countries c ON mc.country_id = c.id
      LEFT JOIN movie_directors md ON m.id = md.movie_id
      LEFT JOIN directors d ON md.director_id = d.id
      LEFT JOIN movie_studios ms ON m.id = ms.movie_id
      LEFT JOIN studios s ON ms.studio_id = s.id
      GROUP BY m.id, mv.id
      ORDER BY mv.year_seen DESC NULLS LAST, mv.month_seen DESC NULLS LAST, mv.watched_at DESC, mv.id DESC
    `),
    getSecretDrawStatus().catch(() => null),
    query(`
      SELECT id, raw_title, cleaned_title, clean_norm, release_year, notes_extracted, tmdb_id, resolved_json, status
      FROM secret_draw_pool
      WHERE status = 'available' AND matched_movie_id IS NULL
      ORDER BY id ASC
      LIMIT 120
    `),
    query(`
      SELECT id, raw_title, cleaned_title, clean_norm, release_year, tmdb_id, resolved_json
      FROM secret_draw_pool
      WHERE status = 'available'
        AND matched_movie_id IS NULL
        AND resolved_json IS NOT NULL
        AND resolved_json->'countries' @> '["Brasil"]'::jsonb
      ORDER BY id ASC
      LIMIT 40
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, raw_title, cleaned_title, clean_norm, release_year, tmdb_id,
             resolved_json->>'title' AS res_title,
             resolved_json->>'original_title' AS res_original_title,
             resolved_json->>'poster_url' AS res_poster_url,
             resolved_json->>'synopsis' AS res_synopsis,
             resolved_json->>'imdb_rating' AS res_imdb_rating,
             resolved_json->'countries' AS res_countries,
             resolved_json->'genres' AS res_genres,
             resolved_json->'raw_api_data'->'tmdb'->>'backdrop_path' AS res_backdrop_path
      FROM secret_draw_pool
      WHERE status = 'available'
        AND matched_movie_id IS NULL
        AND resolved_json IS NOT NULL
      ORDER BY id DESC
      LIMIT 400
    `).catch(() => ({ rows: [] as any[] })),
    getChimeraStatus(false, { skipOracleHydrate: true }).catch(() => null),
    getObservatoryStatus().catch(() => null),
    evaluateAndBuildUniverseCodex({ persist: false }).catch(() => null),
    getCachedWorldChallengePayload().catch(() => null),
    query(`
      SELECT cache_key, tmdb_person_id, profile_json, credits_json, wiki_thumbnail
      FROM walk_of_fame_person_cache
    `).catch(() => ({ rows: [] as any[] })),
    buildWalkOfFameSummaryPayload({ forceRefresh: false, skipExternalFetch: true }).catch(() => null),
    query(`
      SELECT id, pin_key, tmdb_id, title, original_title, release_year, poster_url, backdrop_url, synopsis, item_snapshot, pinned_at
      FROM principal_streaming_pins
      ORDER BY pinned_at DESC, id DESC
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, category, display_title, edition_label, is_box_set, films_json
      FROM physical_shelf_items
      ORDER BY COALESCE(sort_order, 100000) ASC, created_at ASC, display_title ASC
    `).catch(() => ({ rows: [] as any[] })),
  ]);

  // Índices de cache do Álbum da Fama no Saguão: sem dubladores e com desempacotamento de casais/grupos (igual à Estante Física)
  const walkAlbumIndexes = buildWalkAlbumIndexes(
    {
      walkSummaryRes,
      walkCacheRows: walkCacheRes.rows || [],
      fandomCacheRows: [],
    },
    { includeDubladores: false, includeGroupMembers: true }
  );
  const walkSummaryById = walkAlbumIndexes.walkSummaryById;
  const { indexedEntries } = walkAlbumIndexes;

  const timeMachineData = await buildTimeMachinePayload(worldChallengeRes || undefined).catch(() => null);

  // Deduplica visualizações para representar filmes únicos do catálogo
  const watchedTmdbIds = new Set<number>();
  const watchedTitleYearSet = new Set<string>();
  const catalogMoviesList: any[] = [];
  const seenCatalogIds = new Set<number>();

  for (const r of catalogRes.rows || []) {
    const mid = Number(r.movie_id);
    if (r.tmdb_id) watchedTmdbIds.add(Number(r.tmdb_id));
    for (const k of buildTitleYearKeys(r.title, r.original_title, r.release_year)) {
      if (!k.endsWith('::any')) watchedTitleYearSet.add(k);
    }
    if (!seenCatalogIds.has(mid)) {
      seenCatalogIds.add(mid);
      catalogMoviesList.push(r);
    }
  }

  // Último filme cadastrado/assistido (por id mais recente de criação/visualização)
  const latestWatchedMovie =
    [...catalogMoviesList].sort((a, b) => Number(b.movie_id || 0) - Number(a.movie_id || 0))[0] ||
    catalogMoviesList[0] ||
    null;

  const isAlreadyWatched = (
    tmdbId?: number | null,
    title?: string | null,
    originalTitle?: string | null,
    year?: number | null
  ) => {
    if (tmdbId && watchedTmdbIds.has(Number(tmdbId))) return true;
    for (const k of buildTitleYearKeys(title, originalTitle, year)) {
      if (!k.endsWith('::any') && watchedTitleYearSet.has(k)) return true;
    }
    return false;
  };

  // Índice de filmes fixados pelo usuário no Saguão (limpando automaticamente se já foram assistidos)
  const pinnedKeySet = new Set<string>();
  const pinnedTmdbIds = new Set<number>();
  const pinnedAtByKey = new Map<string, string>();
  const activePinnedRows: any[] = [];
  const watchedPinIds: number[] = [];
  for (const prow of streamingPinsRes.rows || []) {
    if (isAlreadyWatched(prow.tmdb_id, prow.title, prow.original_title, prow.release_year)) {
      watchedPinIds.push(Number(prow.id));
      continue;
    }
    activePinnedRows.push(prow);
    const pKey = String(prow.pin_key || buildStreamingPinKey({
      tmdbId: prow.tmdb_id,
      title: prow.title,
      originalTitle: prow.original_title,
      releaseYear: prow.release_year,
    }));
    pinnedKeySet.add(pKey);
    if (prow.tmdb_id) pinnedTmdbIds.add(Number(prow.tmdb_id));
    if (prow.pinned_at) pinnedAtByKey.set(pKey, new Date(prow.pinned_at).toISOString());
  }
  if (watchedPinIds.length > 0) {
    void query(`DELETE FROM principal_streaming_pins WHERE id = ANY($1::int[])`, [watchedPinIds]).catch(() => {});
  }

  // Inclui alvos travados (pinnedTarget) das Quimeras ativas automaticamente como Fixados no Saguão
  const pinnedChimeraKeySet = new Set<string>();
  const pinnedChimeraTmdbIds = new Set<number>();
  for (const ch of chimeraStatusRes?.activeChimeras || []) {
    const pt = ch?.recipe?.pinnedTarget;
    if (!pt || isAlreadyWatched(pt.tmdbId || null, pt.title, pt.originalTitle || null, pt.releaseYear || null)) {
      continue;
    }
    const cKey = buildStreamingPinKey({
      tmdbId: pt.tmdbId ? Number(pt.tmdbId) : null,
      title: pt.title || null,
      originalTitle: pt.originalTitle || null,
      releaseYear: pt.releaseYear ?? null,
    });
    if (cKey) {
      pinnedKeySet.add(cKey);
      pinnedChimeraKeySet.add(cKey);
    }
    if (pt.tmdbId) {
      pinnedTmdbIds.add(Number(pt.tmdbId));
      pinnedChimeraTmdbIds.add(Number(pt.tmdbId));
    }
  }

  const resolvePinMeta = (item: { tmdbId?: number | null; title?: string | null; originalTitle?: string | null; releaseYear?: number | null }) => {
    const pKey = buildStreamingPinKey(item);
    const pinnedByChimera =
      pinnedChimeraKeySet.has(pKey) ||
      Boolean(item.tmdbId && pinnedChimeraTmdbIds.has(Number(item.tmdbId)));
    const isPinned =
      pinnedByChimera ||
      pinnedKeySet.has(pKey) ||
      Boolean(item.tmdbId && pinnedTmdbIds.has(Number(item.tmdbId)));
    return {
      pinKey: pKey,
      isPinned,
      pinnedByChimera,
      pinnedAt: pinnedAtByKey.get(pKey) || null,
    };
  };

  // Índice da Estante Física (mídias não assistidas para badge 💿 e Mix/Destaque)
  const SHELF_MEDIA_LABEL: Record<string, string> = {
    bluray_original: 'Blu-ray',
    bluray_alternativo: 'Blu-ray Alt',
    dvd_original: 'DVD',
  };
  interface ShelfLookupEntry {
    mediaLabel: string;
    editionLabel: string | null;
    displayTitle: string;
  }
  const shelfByTmdbId = new Map<number, ShelfLookupEntry>();
  const shelfByNormKey = new Map<string, ShelfLookupEntry>();
  for (const row of physicalShelfRes.rows || []) {
    const mediaLabel = SHELF_MEDIA_LABEL[String(row.category || '')] || 'Disco';
    const entry: ShelfLookupEntry = {
      mediaLabel,
      editionLabel: row.edition_label ? String(row.edition_label) : null,
      displayTitle: String(row.display_title || 'Estante Física'),
    };
    const films = Array.isArray(row.films_json) ? row.films_json : [];
    for (const f of films) {
      const fTmdbId = f?.tmdbId ? Number(f.tmdbId) : null;
      if (fTmdbId && !shelfByTmdbId.has(fTmdbId)) {
        shelfByTmdbId.set(fTmdbId, entry);
      }
      for (const k of buildTitleYearKeys(f?.title, f?.originalTitle, f?.releaseYear)) {
        if (!shelfByNormKey.has(k)) shelfByNormKey.set(k, entry);
      }
    }
  }

  // =========================================================================
  // ANÁLISE DE DNA / GOSTO DO USUÁRIO
  // =========================================================================
  const genreStats = new Map<string, { score: number; count: number }>();
  const tagStats = new Map<string, { score: number; count: number }>();
  const directorStats = new Map<string, { score: number; count: number; totalRating: number }>();
  const studioStats = new Map<string, { score: number; count: number }>();

  for (const m of catalogMoviesList) {
    const rating = Number(m.user_rating || 0);
    const weight = rating >= 9 ? 3 : rating >= 8 ? 2 : rating >= 7 ? 1 : 0.4;

    for (const g of m.genres || []) {
      const clean = normalizeGenre(String(g));
      if (!clean) continue;
      const cur = genreStats.get(clean) || { score: 0, count: 0 };
      cur.score += weight;
      cur.count += 1;
      genreStats.set(clean, cur);
    }
    for (const t of m.tags || []) {
      const clean = String(t).trim();
      if (!clean) continue;
      const cur = tagStats.get(clean) || { score: 0, count: 0 };
      cur.score += weight;
      cur.count += 1;
      tagStats.set(clean, cur);
    }
    for (const d of m.directors || []) {
      const clean = String(d).trim();
      if (!clean) continue;
      const cur = directorStats.get(clean) || { score: 0, count: 0, totalRating: 0 };
      cur.score += weight;
      cur.count += 1;
      cur.totalRating += rating;
      directorStats.set(clean, cur);
    }
    for (const s of m.studios || []) {
      const clean = String(s).trim();
      if (!clean) continue;
      const cur = studioStats.get(clean) || { score: 0, count: 0 };
      cur.score += weight;
      cur.count += 1;
      studioStats.set(clean, cur);
    }
  }

  const topGenres = Array.from(genreStats.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 5)
    .map(([name, info]) => ({ name, count: info.count }));

  const topTags = Array.from(tagStats.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 6)
    .map(([name, info]) => ({ name, count: info.count }));

  const topDirectors = Array.from(directorStats.entries())
    .filter(([, info]) => info.count >= 2)
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 5)
    .map(([name, info]) => ({
      name,
      count: info.count,
      avgRating: Number((info.totalRating / info.count).toFixed(2)),
    }));

  const topStudios = Array.from(studioStats.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 5)
    .map(([name, info]) => ({ name, count: info.count }));

  // =========================================================================
  // ÍNDICES CRUZADOS DE MISSÕES DO SITE (SINERGIA TOTAL)
  // =========================================================================
  const secretPoolRows = seededShuffle(poolRowsRes.rows || [], `${dailySeedKey}:pool`).slice(0, 45);
  // Resolve apenas em background para nunca travar a resposta do Saguão
  void resolveSmallBatchPoolCandidates(secretPoolRows, 2).catch(() => {});

  const secretPoolByTmdb = new Map<number, any>();
  const secretPoolByNorm = new Map<string, any>();
  for (const row of secretPoolRows) {
    if (row.tmdb_id) secretPoolByTmdb.set(Number(row.tmdb_id), row);
    secretPoolByNorm.set(`${row.clean_norm}::${row.release_year ?? -1}`, row);
    secretPoolByNorm.set(`${row.clean_norm}::any`, row);
  }

  const activeSecretPicks = (secretStatusRes?.miniCatalog || []).filter(
    (p: any) => p.status === 'active' || p.status === 'ready_to_claim'
  );
  const activeSecretByTmdb = new Map<number, any>();
  const activeSecretByNorm = new Map<string, any>();
  for (const p of activeSecretPicks) {
    const r = p.card?.resolved || null;
    const pl = p.card?.planilha || null;
    const tId = r?.tmdbId ? Number(r.tmdbId) : null;
    if (tId) activeSecretByTmdb.set(tId, p);
    for (const k of buildTitleYearKeys(r?.title || pl?.cleanedTitle, r?.originalTitle, r?.releaseYear ?? pl?.parsedYear)) {
      activeSecretByNorm.set(k, p);
    }
  }
  const activeChimeras = chimeraStatusRes?.activeChimeras || [];
  const missingObsStars = observatoryStatusRes?.missingMoviesInGalaxy || [];
  const obsByNorm = new Map<string, any>();
  for (const st of missingObsStars) {
    for (const k of buildTitleYearKeys(st.title, st.originalTitle, st.year)) {
      obsByNorm.set(k, st);
    }
  }

  const incompleteSagas = (universeCodexRes?.sagas || [])
    .filter((s: any) => !s.isCompleted && Array.isArray(s.movies) && s.movies.some((m: any) => !m.watched))
    .sort((a: any, b: any) => {
      if ((b.watchedCount > 0 ? 1 : 0) !== (a.watchedCount > 0 ? 1 : 0)) {
        return (b.watchedCount > 0 ? 1 : 0) - (a.watchedCount > 0 ? 1 : 0);
      }
      return (b.progressPct || 0) - (a.progressPct || 0);
    });

  const universeMissingByNorm = new Map<string, { saga: any; movie: any }>();
  for (const saga of incompleteSagas) {
    for (const mv of saga.movies || []) {
      if (mv.watched) continue;
      for (const k of buildTitleYearKeys(mv.title, mv.originalTitle, mv.year)) {
        if (!universeMissingByNorm.has(k)) {
          universeMissingByNorm.set(k, { saga, movie: mv });
        }
      }
    }
  }

  // Desafio 195: países ainda não conquistados
  const unconqueredCountriesList: Array<{ code: string; name: string; region?: string | null; wishlist: any | null }> = [];
  const unconqueredCountryNames = new Set<string>();
  const countryWishlists: any[] = [];
  if (worldChallengeRes) {
    for (const c of [...(worldChallengeRes.countries || []), ...(worldChallengeRes.historicalCountries || [])]) {
      if (c.status !== 'conquered') {
        unconqueredCountryNames.add(normalizeCompareText(c.name));
        if (c.code && String(c.code).trim().length === 2) {
          unconqueredCountriesList.push({
            code: String(c.code).toUpperCase(),
            name: c.name,
            region: (c as any).continent || (c as any).region || null,
            wishlist: c.status === 'wishlist' && c.wishlist?.title ? c.wishlist : null,
          });
        }
      }
      if (c.status === 'wishlist' && c.wishlist?.title) {
        countryWishlists.push({ country: c, wishlist: c.wishlist });
      }
    }
  }

  // Máquina do Tempo: anos oficiais vazios & wishlists
  const unconqueredYears = new Set<number>();
  const unconqueredYearEntries: Array<{ year: number; decadeKey: string; xpReward: number; wishlist: any | null }> = [];
  const yearWishlists: any[] = [];
  if (timeMachineData) {
    for (const dec of timeMachineData.decades || []) {
      for (const yr of dec.years || []) {
        if (yr.status !== 'conquered') {
          const yNum = Number(yr.year);
          unconqueredYears.add(yNum);
          if (yNum >= 1920 && yNum <= todayInfo.year) {
            unconqueredYearEntries.push({
              year: yNum,
              decadeKey: yr.decadeKey || dec.id,
              xpReward: Number(yr.xpReward || 20),
              wishlist: yr.wishlist?.title ? yr.wishlist : null,
            });
          }
          if (yr.wishlist?.title) {
            yearWishlists.push({ yearEntry: yr, wishlist: yr.wishlist });
          }
        }
      }
    }
  }

  // Enriquecedor universal de conexões com o site + trava estrita de cápsula
  const enrichStreamingItem = (rawItem: StreamingMovieItem): StreamingMovieItem => {
    const pinMeta = resolvePinMeta(rawItem);
    const lockedCapsule = findMatchingLockedCapsule(
      {
        tmdbId: rawItem.tmdbId,
        title: rawItem.title,
        originalTitle: rawItem.originalTitle,
        releaseYear: rawItem.releaseYear,
      },
      lockedIndex
    );
    if (lockedCapsule) {
      return {
        ...applyCapsuleLock(rawItem, lockedCapsule),
        ...pinMeta,
      };
    }

    const item: StreamingMovieItem = {
      ...rawItem,
      ...pinMeta,
      connections: [...(rawItem.connections || [])],
    };

    const existingKinds = new Set(item.connections.map((c) => c.kind));
    const addConnection = (badge: StreamingConnectionBadge) => {
      if (!existingKinds.has(badge.kind)) {
        existingKinds.add(badge.kind);
        item.connections.push(badge);
      }
    };

    const keys = buildTitleYearKeys(item.title, item.originalTitle, item.releaseYear);
    const normTitle = normalizeCompareText(item.title);
    const normOrig = normalizeCompareText(item.originalTitle);

    // Conexão com o Álbum da Fama para todos os filmes elegíveis (exceto Cofre já filtrado acima)
    {
      const { allAlbumCandidates, albumMatches } = matchWalkAlbumStarsForFilm(
        {
          tmdbId: item.tmdbId,
          title: item.title,
          originalTitle: item.originalTitle,
          releaseYear: item.releaseYear,
        },
        walkAlbumIndexes
      );
      item.albumMatches = albumMatches;

      if (allAlbumCandidates.length > 0) {
        const resolveAlbumScope = (k: WalkStarKind): StreamingAlbumMatch['scopeTarget'] =>
          k === 'director'
            ? 'directors'
            : k === 'dublador'
              ? 'dubladores'
              : k === 'composer'
                ? 'composers'
                : 'actors';

        const bdayBadgeLabels = item.connections
          .filter((c) => c.kind === 'birthday')
          .map((c) => normalizeCompareText(c.label));
        const badgeCandidates = allAlbumCandidates.filter((st) => {
          if (bdayBadgeLabels.length === 0) return true;
          const stNorm = normalizeCompareText(st.name);
          return !bdayBadgeLabels.some((lbl) => lbl.includes(stNorm));
        });

        if (badgeCandidates.length > 0) {
          const bestEntry = badgeCandidates[0];
          const ws = walkSummaryById.get(bestEntry.targetStarId);
          const albumScope = resolveAlbumScope(bestEntry.kind);
          const othersCount = allAlbumCandidates.length - 1;
          const extraPeopleText =
            othersCount > 0 ? ` (+${othersCount} ${othersCount === 1 ? 'álbum' : 'álbuns'})` : '';
          const groupTag =
            bestEntry.isGroupMember && bestEntry.parentGroupName
              ? `${bestEntry.alameda === 'casais' ? 'Casal' : 'Grupo'}: ${bestEntry.parentGroupName} • `
              : '';
          const detailText = ws
            ? `${groupTag}Rank ${ws.rpgRank} • ${ws.watchedCount}/${ws.ceiling} no Álbum${extraPeopleText}`
            : `${groupTag}${KIND_ROLE_LABEL[bestEntry.kind] || 'Estrela'} no Álbum da Fama${extraPeopleText}`;

          addConnection({
            kind: 'walk_of_fame',
            label: `⭐ Álbum: ${bestEntry.name}`,
            detail: detailText,
            tabTarget: 'walk_of_fame',
            scopeTarget: albumScope,
            accent: 'amber',
          });
        }
      }
    }

    if (!item.watched) {
      const inActiveSecret =
        (item.tmdbId && activeSecretByTmdb.get(item.tmdbId)) ||
        keys.map((k) => activeSecretByNorm.get(k)).find(Boolean) ||
        (normTitle && activeSecretByNorm.get(`${normTitle}::any`)) ||
        (normOrig && activeSecretByNorm.get(`${normOrig}::any`));
      if (inActiveSecret) {
        addConnection({
          kind: 'secret_draw',
          label: '🃏 Na Fila da Sessão Secreta',
          detail: `Carta selecionada na sua fila ativa`,
          tabTarget: 'guilda',
          scopeTarget: 'secret_draw',
          accent: 'fuchsia',
        });
      }

      const obsHit = keys.map((k) => obsByNorm.get(k)).find(Boolean);
      if (obsHit) {
        addConnection({
          kind: 'observatory',
          label: `${obsHit.constellationSymbol || '🔭'} Constelação ${obsHit.constellationName}`,
          detail: `+${obsHit.rewardPreviewXp} XP • +${obsHit.rewardPreviewGold} Ouro`,
          tabTarget: 'guilda',
          scopeTarget: 'observatory',
          accent: 'cyan',
        });
      }

      const uniHit = keys.map((k) => universeMissingByNorm.get(k)).find(Boolean);
      if (uniHit) {
        const rem = Math.max(0, (uniHit.saga.totalCount || 0) - (uniHit.saga.watchedCount || 0));
        addConnection({
          kind: 'universe',
          label: `${uniHit.saga.icon || '🌌'} ${uniHit.saga.title}`,
          detail:
            rem === 1
              ? 'Falta só ESTE filme para 100% da saga!'
              : `${uniHit.saga.watchedCount}/${uniHit.saga.totalCount} vistos`,
          tabTarget: 'catalog',
          scopeTarget: 'universes',
          accent: 'indigo',
        });
      }

      for (const ch of activeChimeras) {
        const r = ch.recipe;
        if (!r) continue;
        const isListedSuggestion =
          item.tmdbId &&
          Array.isArray(r.tmdbSuggestions) &&
          r.tmdbSuggestions.some((s: any) => Number(s.tmdbId) === Number(item.tmdbId));
        const yrOk =
          item.releaseYear &&
          item.releaseYear >= Number(r.minYear || 0) &&
          item.releaseYear <= Number(r.maxYear || 9999);
        const genreOk =
          Array.isArray(r.genres) &&
          item.genres.some((g) => r.genres.some((rg: string) => normalizeCompareText(rg) === normalizeCompareText(g)));
        const blockCountries: string[] = Array.isArray(r.blockCountries) ? r.blockCountries : [];
        const countryOk =
          blockCountries.length > 0 &&
          item.countries.length > 0 &&
          item.countries.some((c) =>
            blockCountries.some((bc) => normalizeCompareText(bc) === normalizeCompareText(c))
          );

        if (isListedSuggestion || (yrOk && genreOk && countryOk)) {
          addConnection({
            kind: 'chimera',
            label: `🧬 ${r.creatureTitle || `Quimera #${ch.id}`}`,
            detail: `${r.minYear}–${r.maxYear} • ${(r.genres || []).join(' / ')}`,
            tabTarget: 'guilda',
            scopeTarget: 'chimera',
            accent: 'emerald',
          });
          break;
        }
      }

      if (item.countries.some((cn) => unconqueredCountryNames.has(normalizeCompareText(cn)))) {
        const newC = item.countries.find((cn) => unconqueredCountryNames.has(normalizeCompareText(cn)));
        addConnection({
          kind: 'world_195',
          label: `🌍 Destrava ${newC}`,
          detail: 'País ainda não conquistado no Desafio 195',
          tabTarget: 'home',
          scopeTarget: 'challenge',
          accent: 'emerald',
        });
      }

      if (item.releaseYear && unconqueredYears.has(Number(item.releaseYear))) {
        addConnection({
          kind: 'time_machine',
          label: `⏳ Preenche ${item.releaseYear}`,
          detail: 'Ano ainda vazio na Máquina do Tempo',
          tabTarget: 'retrospective',
          scopeTarget: 'time_machine',
          accent: 'cyan',
        });
      }

      const shelfHit =
        (item.tmdbId && shelfByTmdbId.get(Number(item.tmdbId))) ||
        keys.map((k) => shelfByNormKey.get(k)).find(Boolean) ||
        null;
      if (shelfHit) {
        addConnection({
          kind: 'physical_shelf',
          label: `💿 Disco • ${shelfHit.mediaLabel}`,
          detail: `${shelfHit.displayTitle}${shelfHit.editionLabel ? ` (${shelfHit.editionLabel})` : ''} • Na sua Estante Física`,
          tabTarget: 'home',
          scopeTarget: 'physical_shelf',
          accent: 'sky',
        });
      }
    }

    item.synergyScore = item.connections.reduce((acc, c) => {
      if (c.kind === 'chimera' || c.kind === 'observatory' || c.kind === 'secret_draw') return acc + 4;
      if (c.kind === 'physical_shelf' || c.kind === 'walk_of_fame' || c.kind === 'universe' || c.kind === 'world_195' || c.kind === 'time_machine') return acc + 3;
      if (c.kind === 'boulevard') return acc + 2;
      return acc + 1;
    }, 0);

    return item;
  };

  // =========================================================================
  // DESCOBERTAS DIÁRIAS NO TMDB (NOTA > 9, ÚLTIMO FILME, BRASIL, PAÍS, ANO)
  // =========================================================================
  const tmdb = getTmdbClient();
  const highRatedOver9Seeds = catalogMoviesList.filter(
    (m) => m.tmdb_id && Number(m.user_rating || 0) > 9
  );
  const highRatedGe9Seeds =
    highRatedOver9Seeds.length > 0
      ? highRatedOver9Seeds
      : catalogMoviesList.filter((m) => m.tmdb_id && Number(m.user_rating || 0) >= 9);
  const chosenHighRatedSeed =
    seededShuffle(
      highRatedGe9Seeds.length > 0
        ? highRatedGe9Seeds
        : catalogMoviesList.filter((m) => m.tmdb_id),
      `${dailySeedKey}:highRatedSeed`
    )[0] || null;

  const latestMovieId = latestWatchedMovie?.movie_id ? Number(latestWatchedMovie.movie_id) : null;
  const activeCacheTtlMs = discoveryCache?.incomplete ? CACHE_INCOMPLETE_RETRY_MS : TASTE_CACHE_TTL_MS;
  const isSameDaySeed = Boolean(discoveryCache) && discoveryCache!.dailySeedKey === dailySeedKey;
  const isSameDayAndMovie =
    isSameDaySeed &&
    discoveryCache!.lastMovieId === latestMovieId;
  const isCacheExpired = !discoveryCache || Date.now() - discoveryCache.at > activeCacheTtlMs;
  const shouldTriggerBackgroundSwr =
    !options.refreshTaste &&
    isSameDaySeed &&
    Boolean(discoveryCache?.incomplete) &&
    isCacheExpired;
  const needBlockingRefresh =
    !discoveryCache ||
    Boolean(options.refreshTaste) ||
    !isSameDayAndMovie ||
    (!discoveryCache.incomplete && isCacheExpired);

  if (needBlockingRefresh || shouldTriggerBackgroundSwr) {
    const DISCOVERY_BUDGET_MS = 22000;
    const discoveryStartedAt = Date.now();
    const isBudgetExhausted = () => isTmdbCoolingDown() || Date.now() - discoveryStartedAt > DISCOVERY_BUDGET_MS;

    const prevCache = !options.refreshTaste && isSameDaySeed ? discoveryCache : null;

    const shuffledCountries = seededShuffle(
      [
        ...unconqueredCountriesList.filter((c) => c.wishlist),
        ...seededShuffle(unconqueredCountriesList.filter((c) => !c.wishlist), `${dailySeedKey}:countries`),
      ],
      `${dailySeedKey}:countryOrder`
    );

    const shuffledYears = seededShuffle(
      [
        ...unconqueredYearEntries.filter((y) => y.wishlist),
        ...seededShuffle(unconqueredYearEntries.filter((y) => !y.wishlist), `${dailySeedKey}:years`),
      ],
      `${dailySeedKey}:yearOrder`
    );

    const poolRowToRawDiscover = (row: any) => {
      const genresArr: string[] = Array.isArray(row.res_genres) ? row.res_genres : [];
      const genreIdsMapped = genresArr
        .map((g) => PT_GENRE_TO_TMDB_ID[normalizeCompareText(String(g))])
        .filter(Boolean);
      return {
        id: Number(row.tmdb_id),
        title: row.res_title || row.cleaned_title || row.raw_title,
        original_title: row.res_original_title || null,
        release_date: row.release_year ? `${row.release_year}-01-01` : null,
        poster_path: row.res_poster_url || null,
        backdrop_path: row.res_backdrop_path || null,
        overview: row.res_synopsis || null,
        vote_average: row.res_imdb_rating ? Number(row.res_imdb_rating) : null,
        genre_ids: genreIdsMapped,
      };
    };

    const resolveLastMovieSimilar = async () => {
      if (tmdb && latestWatchedMovie && !isBudgetExhausted()) {
        let lmTmdbId = latestWatchedMovie.tmdb_id ? Number(latestWatchedMovie.tmdb_id) : null;
        if (!lmTmdbId && latestWatchedMovie.title) {
          const s = await quickSearchTmdbBasic(latestWatchedMovie.title, latestWatchedMovie.release_year);
          lmTmdbId = s?.tmdbId || null;
        }
        if (lmTmdbId && !isBudgetExhausted()) {
          const [recData, simData] = await Promise.all([
            tmdbGetSafe<any>(tmdb, `/movie/${lmTmdbId}/recommendations`, { params: { language: 'pt-BR', page: 1 } }),
            tmdbGetSafe<any>(tmdb, `/movie/${lmTmdbId}/similar`, { params: { language: 'pt-BR', page: 1 } }),
          ]);
          const merged = [
            ...(Array.isArray(recData?.results) ? recData.results : []),
            ...(Array.isArray(simData?.results) ? simData.results : []),
          ];
          if (merged.length > 0) {
            return { items: merged, fromPoolOnly: false };
          }
        }
      }

      // Fallback local na secret_draw_pool pelos gêneros do último filme assistido
      if (latestWatchedMovie) {
        const lastGenreNorms = new Set(
          (latestWatchedMovie.genres || []).map((g: any) => normalizeCompareText(String(g))).filter(Boolean)
        );
        const poolMatches = seededShuffle(poolResolvedSampleRes.rows || [], `${dailySeedKey}:lastSimPool`)
          .filter((r: any) => {
            if (!r?.tmdb_id || !r?.res_poster_url) return false;
            if (isAlreadyWatched(Number(r.tmdb_id), r.res_title || r.cleaned_title, r.res_original_title, r.release_year)) {
              return false;
            }
            if (lastGenreNorms.size === 0) return false;
            const genresArr: string[] = Array.isArray(r.res_genres) ? r.res_genres : [];
            return genresArr.some((g) => lastGenreNorms.has(normalizeCompareText(String(g))));
          })
          .slice(0, 12)
          .map(poolRowToRawDiscover);
        if (poolMatches.length > 0) {
          return { items: poolMatches, fromPoolOnly: true };
        }
      }
      return { items: [], fromPoolOnly: true };
    };

    const collectDiscoverSteps = async (
      baseParams: Record<string, string | number | boolean>,
      steps: Array<{ sortBy: string; minVotes: number; page: number }>,
      targetCount = 10
    ) => {
      const collected: any[] = [];
      const seenIds = new Set<number>();
      let lastKnownTotalPages = 1;
      let prevSig = '';

      for (const st of steps) {
        if (collected.length >= targetCount || !tmdb || isBudgetExhausted()) break;
        const sig = `${st.sortBy}:${st.minVotes}`;
        if (sig === prevSig && st.page > lastKnownTotalPages) continue;

        const data = await tmdbGetSafe<any>(tmdb, '/discover/movie', {
          params: {
            ...baseParams,
            sort_by: st.sortBy,
            'vote_count.gte': st.minVotes,
            language: 'pt-BR',
            include_adult: false,
            page: st.page,
          },
        });
        if (!data) break;
        prevSig = sig;
        lastKnownTotalPages = Math.max(1, Number(data.total_pages || 1));

        for (const r of data.results || []) {
          if (!r?.id || !r?.poster_path) continue;
          const tid = Number(r.id);
          if (seenIds.has(tid)) continue;
          if (isAlreadyWatched(tid, r.title, r.original_title, parseYear(r.release_date))) continue;
          seenIds.add(tid);
          collected.push(r);
          if (collected.length >= targetCount + 2) break;
        }
      }
      return collected;
    };

    const resolveCountryDiscoveries = async () => {
      let bestPartial: { chosenCountry: typeof shuffledCountries[number]; countryDiscoveries: any[] } | null = null;
      if (tmdb) {
        for (const cand of shuffledCountries.slice(0, 6)) {
          if (isBudgetExhausted()) break;
          const collected = await collectDiscoverSteps(
            { with_origin_country: cand.code },
            [
              { sortBy: 'vote_average.desc', minVotes: 20, page: 1 },
              { sortBy: 'popularity.desc', minVotes: 0, page: 1 },
              { sortBy: 'popularity.desc', minVotes: 0, page: 2 },
            ],
            cand.wishlist ? 9 : 10
          );
          if (collected.length > (bestPartial?.countryDiscoveries.length || 0)) {
            bestPartial = { chosenCountry: cand, countryDiscoveries: collected };
          }
          if (collected.length >= 6 || (cand.wishlist && collected.length >= 1)) {
            return { chosenCountry: cand, countryDiscoveries: collected, fromPoolOnly: false };
          }
        }
      }
      if (bestPartial && bestPartial.countryDiscoveries.length > 0) {
        return { ...bestPartial, fromPoolOnly: false };
      }

      // Fallback local na secret_draw_pool caso o TMDB não retorne resultados (priorizando wishlist e países com mais títulos no pool)
      const poolRows: any[] = poolResolvedSampleRes.rows || [];
      let bestPoolFallback: { chosenCountry: typeof shuffledCountries[number]; countryDiscoveries: any[] } | null = null;
      for (const cand of shuffledCountries) {
        const candNorm = normalizeCompareText(cand.name);
        const matches = poolRows.filter((r) => {
          if (!r?.tmdb_id || !r?.res_poster_url) return false;
          const countries: string[] = Array.isArray(r.res_countries) ? r.res_countries : [];
          return (
            countries.some((cn) => normalizeCompareText(cn) === candNorm) &&
            !isAlreadyWatched(Number(r.tmdb_id), r.res_title || r.cleaned_title, r.res_original_title, r.release_year)
          );
        });
        if (matches.length === 0) continue;
        if (cand.wishlist) {
          return {
            chosenCountry: cand,
            countryDiscoveries: matches.slice(0, 16).map(poolRowToRawDiscover),
            fromPoolOnly: true,
          };
        }
        if (!bestPoolFallback || matches.length > bestPoolFallback.countryDiscoveries.length) {
          bestPoolFallback = {
            chosenCountry: cand,
            countryDiscoveries: matches.slice(0, 16).map(poolRowToRawDiscover),
          };
        }
      }
      if (bestPoolFallback) {
        return { ...bestPoolFallback, fromPoolOnly: true };
      }

      return { chosenCountry: shuffledCountries[0] || null, countryDiscoveries: [], fromPoolOnly: true };
    };

    const resolveYearDiscoveries = async () => {
      let bestPartial: { chosenYear: typeof shuffledYears[number]; yearDiscoveries: any[] } | null = null;
      if (tmdb) {
        for (const candYear of shuffledYears.slice(0, 5)) {
          if (isBudgetExhausted()) break;
          const collected = await collectDiscoverSteps(
            { primary_release_year: candYear.year },
            [
              { sortBy: 'popularity.desc', minVotes: 30, page: 1 },
              { sortBy: 'popularity.desc', minVotes: 30, page: 2 },
              { sortBy: 'popularity.desc', minVotes: 30, page: 3 },
              { sortBy: 'popularity.desc', minVotes: 0, page: 1 },
            ],
            candYear.wishlist ? 9 : 10
          );
          if (collected.length > (bestPartial?.yearDiscoveries.length || 0)) {
            bestPartial = { chosenYear: candYear, yearDiscoveries: collected };
          }
          if (collected.length >= 6 || (candYear.wishlist && collected.length >= 1)) {
            return { chosenYear: candYear, yearDiscoveries: collected, fromPoolOnly: false };
          }
        }
      }
      if (bestPartial && bestPartial.yearDiscoveries.length > 0) {
        return { ...bestPartial, fromPoolOnly: false };
      }

      // Fallback local na secret_draw_pool caso o TMDB esteja indisponível (priorizando wishlist e anos com mais títulos no pool)
      const poolRows: any[] = poolResolvedSampleRes.rows || [];
      let bestPoolYear: { chosenYear: typeof shuffledYears[number]; yearDiscoveries: any[] } | null = null;
      for (const candYear of shuffledYears) {
        const matches = poolRows.filter(
          (r) =>
            r?.tmdb_id &&
            r?.res_poster_url &&
            Number(r.release_year) === Number(candYear.year) &&
            !isAlreadyWatched(Number(r.tmdb_id), r.res_title || r.cleaned_title, r.res_original_title, r.release_year)
        );
        if (matches.length === 0) continue;
        if (candYear.wishlist) {
          return {
            chosenYear: candYear,
            yearDiscoveries: matches.slice(0, 16).map(poolRowToRawDiscover),
            fromPoolOnly: true,
          };
        }
        if (!bestPoolYear || matches.length > bestPoolYear.yearDiscoveries.length) {
          bestPoolYear = {
            chosenYear: candYear,
            yearDiscoveries: matches.slice(0, 16).map(poolRowToRawDiscover),
          };
        }
      }
      if (bestPoolYear) {
        return { ...bestPoolYear, fromPoolOnly: true };
      }

      return { chosenYear: shuffledYears[0] || null, yearDiscoveries: [], fromPoolOnly: true };
    };

    const resolveBrazilDiscoveries = async () => {
      if (!tmdb || isBudgetExhausted()) return [];
      const page = (hashSeed(`${dailySeedKey}:br`) % 3) + 1;
      const data = await tmdbGetSafe<any>(tmdb, '/discover/movie', {
        params: {
          with_origin_country: 'BR',
          sort_by: 'vote_average.desc',
          'vote_count.gte': 40,
          language: 'pt-BR',
          include_adult: false,
          page,
        },
      });
      if (Array.isArray(data?.results) && data.results.length > 0) {
        return data.results;
      }
      if (data !== null && page > 1 && !isBudgetExhausted()) {
        const fallback = await tmdbGetSafe<any>(tmdb, '/discover/movie', {
          params: {
            with_origin_country: 'BR',
            sort_by: 'vote_average.desc',
            'vote_count.gte': 40,
            language: 'pt-BR',
            include_adult: false,
            page: 1,
          },
        });
        return Array.isArray(fallback?.results) ? fallback.results : [];
      }
      return [];
    };

    const resolveHighRatedDiscoveries = async () => {
      if (tmdb && chosenHighRatedSeed?.tmdb_id && !isBudgetExhausted()) {
        const [recData, simData] = await Promise.all([
          tmdbGetSafe<any>(tmdb, `/movie/${chosenHighRatedSeed.tmdb_id}/recommendations`, {
            params: { language: 'pt-BR', page: 1 },
          }),
          tmdbGetSafe<any>(tmdb, `/movie/${chosenHighRatedSeed.tmdb_id}/similar`, {
            params: { language: 'pt-BR', page: 1 },
          }),
        ]);
        const merged = [
          ...(Array.isArray(recData?.results) ? recData.results : []),
          ...(Array.isArray(simData?.results) ? simData.results : []),
        ];
        if (merged.length > 0) {
          return { items: merged, fromPoolOnly: false };
        }
      }

      // Fallback local na secret_draw_pool pelos gêneros do filme nota > 9 escolhido
      const seedGenreNorms = new Set<string>(
        (Array.isArray(chosenHighRatedSeed?.genres) ? chosenHighRatedSeed.genres : []).map((g: string) =>
          normalizeCompareText(g)
        )
      );
      const fallbackGenreNorms =
        seedGenreNorms.size > 0
          ? seedGenreNorms
          : new Set(topGenres.slice(0, 3).map((g) => normalizeCompareText(g.name)));
      const poolMatches = (poolResolvedSampleRes.rows || [])
        .filter((r: any) => {
          if (!r?.tmdb_id || !r?.res_poster_url) return false;
          if (isAlreadyWatched(Number(r.tmdb_id), r.res_title || r.cleaned_title, r.res_original_title, r.release_year)) {
            return false;
          }
          const genresArr: string[] = Array.isArray(r.res_genres) ? r.res_genres : [];
          return genresArr.some((g) => fallbackGenreNorms.has(normalizeCompareText(String(g))));
        })
        .slice(0, 16)
        .map(poolRowToRawDiscover);
      return { items: poolMatches, fromPoolOnly: true };
    };

    const resolveDistributorDiscoveries = async () => {
      if (!tmdb || isBudgetExhausted()) return { chosenDistributor: null, distributorDiscoveries: [] };
      const shuffledDistributors = seededShuffle(
        CATALOG_DISTRIBUTORS,
        `${dailySeedKey}:distributor`
      );
      for (const dist of shuffledDistributors.slice(0, 3)) {
        if (isBudgetExhausted()) break;
        let companyIds = dist.fixedIds ? [...dist.fixedIds] : distributorCompanyIdCache.get(dist.id) || [];
        if (companyIds.length === 0) {
          const compData = await tmdbGetSafe<any>(tmdb, '/search/company', {
            params: { query: dist.query },
          });
          if (!compData) continue;
          const rawResults: any[] = compData.results || [];
          const qLower = dist.query.trim().toLowerCase();
          const exact = rawResults.filter(
            (c: any) => String(c?.name || '').trim().toLowerCase() === qLower
          );
          const partial = rawResults.filter((c: any) =>
            String(c?.name || '').toLowerCase().includes(qLower)
          );
          const chosen = (exact.length > 0 ? exact : partial).slice(0, 3);
          companyIds = chosen
            .map((c: any) => Number(c.id))
            .filter((n: number) => Number.isFinite(n) && n > 0);
          if (companyIds.length > 0) {
            distributorCompanyIdCache.set(dist.id, companyIds);
          }
        }
        if (companyIds.length === 0 || isBudgetExhausted()) continue;

        const page = (hashSeed(`${dailySeedKey}:${dist.id}:pg`) % 2) + 1;
        const data = await tmdbGetSafe<any>(tmdb, '/discover/movie', {
          params: {
            with_companies: companyIds.join('|'),
            sort_by: 'popularity.desc',
            'vote_count.gte': 80,
            language: 'pt-BR',
            include_adult: false,
            page,
          },
        });
        if (!data) continue;
        let usable = (data.results || []).filter(
          (r: any) =>
            r?.poster_path &&
            !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
        );
        if (usable.length < 4 && page > 1 && !isBudgetExhausted()) {
          const fallbackData = await tmdbGetSafe<any>(tmdb, '/discover/movie', {
            params: {
              with_companies: companyIds.join('|'),
              sort_by: 'popularity.desc',
              'vote_count.gte': 80,
              language: 'pt-BR',
              include_adult: false,
              page: 1,
            },
          });
          if (fallbackData) {
            usable = (fallbackData.results || []).filter(
              (r: any) =>
                r?.poster_path &&
                !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
            );
          }
        }
        if (usable.length >= 4) {
          return { chosenDistributor: dist, distributorDiscoveries: usable };
        }
      }
      return { chosenDistributor: null, distributorDiscoveries: [] };
    };

    const discoverForSingleTag = async (
      tagDefs: StreamingTagCatalogDef[],
      minNeeded: number,
      seedSuffix: string
    ) => {
      let bestPartial: { chosenTag: StreamingTagCatalogDef; items: any[] } | null = null;
      if (tmdb) {
        for (const tDef of tagDefs.slice(0, 4)) {
          if (isBudgetExhausted()) break;
          const page = (hashSeed(`${dailySeedKey}:${seedSuffix}:${tDef.tag}:pg`) % 3) + 1;
          const fetchPage = async (pg: number) =>
            tmdbGetSafe<any>(tmdb, '/discover/movie', {
              params: {
                with_keywords: tDef.keywordIds.join('|'),
                sort_by: 'popularity.desc',
                'vote_count.gte': 40,
                language: 'pt-BR',
                include_adult: false,
                page: pg,
              },
            });
          const data = await fetchPage(page);
          let usable = (data?.results || []).filter(
            (r: any) =>
              r?.poster_path &&
              !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
          );
          if (usable.length < minNeeded && page > 1 && data !== null && !isBudgetExhausted()) {
            const p1Data = await fetchPage(1);
            usable = (p1Data?.results || []).filter(
              (r: any) =>
                r?.poster_path &&
                !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
            );
          }
          if (usable.length >= minNeeded) {
            return { chosenTag: tDef, items: usable, fromPoolOnly: false };
          }
          if (usable.length > (bestPartial?.items.length || 0)) {
            bestPartial = { chosenTag: tDef, items: usable };
          }
        }
      }
      if (bestPartial && bestPartial.items.length > 0) {
        return { ...bestPartial, fromPoolOnly: false };
      }
      return { chosenTag: null as StreamingTagCatalogDef | null, items: [] as any[], fromPoolOnly: true };
    };

    const resolveTagPairDiscoveries = async () => {
      const rowOrder = seededShuffle(STREAMING_TAG_DEFS, `${dailySeedKey}:tagRowOrder`);
      const rowRes = await discoverForSingleTag(rowOrder, 6, 'tagRow');
      const excludeName = rowRes.chosenTag?.tag || '';
      const heroOrder = seededShuffle(
        STREAMING_TAG_DEFS.filter((t) => t.tag !== excludeName),
        `${dailySeedKey}:tagHeroOrder`
      );
      const heroRes = await discoverForSingleTag(heroOrder, 1, 'tagHero');
      return { rowRes, heroRes };
    };

    const resolveMeuDnaDiscoveries = async () => {
      const toDnaRawFromWalk = (c: any, isBr: boolean) => ({
        id: Number(c.id),
        title: c.title || c.original_title || 'Sem Título',
        original_title: c.original_title || null,
        release_date: c.release_date || (c.release_year ? `${c.release_year}-01-01` : null),
        poster_path: c.poster_path,
        backdrop_path: c.backdrop_path || null,
        overview: null,
        genre_ids: Array.isArray(c.genre_ids) ? c.genre_ids : [],
        vote_average: typeof c.vote_average === 'number' ? c.vote_average : null,
        vote_count: Number(c.vote_count || 0),
        countries: isBr ? ['Brasil'] : [],
      });

      const walkPoolByStar = new Map<string, any[]>();
      for (const starId of MEU_DNA_WALK_IDS) {
        const entries = indexedEntries.filter((e) => e.targetStarId === starId);
        const seenCid = new Set<number>();
        const strongList: any[] = [];
        const fallbackList: any[] = [];
        const isBrStar = starId === 'cf_infancia_ouro_br';

        for (const entry of entries) {
          for (const c of entry.credits || []) {
            if (!c?.id || !c?.poster_path) continue;
            const cid = Number(c.id);
            if (seenCid.has(cid)) continue;
            seenCid.add(cid);
            if (isAlreadyWatched(cid, c.title, c.original_title, c.release_year ?? null)) continue;
            if (isLikelySpecialOrVideoRaw({ title: c.title, original_title: c.original_title, genre_ids: c.genre_ids })) {
              continue;
            }

            const gids: number[] = Array.isArray(c.genre_ids) ? c.genre_ids.map(Number) : [];
            const vc = Number(c.vote_count || 0);
            if (gids.includes(99) && vc < 100) continue;

            const rawObj = toDnaRawFromWalk(c, isBrStar);
            if (vc >= 20) strongList.push(rawObj);
            else fallbackList.push(rawObj);
          }
        }

        const mergedWalk = [
          ...seededShuffle(strongList, `${dailySeedKey}:dnaWalkS:${starId}`),
          ...seededShuffle(fallbackList, `${dailySeedKey}:dnaWalkF:${starId}`),
        ];
        if (mergedWalk.length > 0) {
          walkPoolByStar.set(starId, mergedWalk);
        }
      }

      const fetchDnaTmdbQuery = async (def: MeuDnaTmdbThemeDef, seedTag: string) => {
        if (!tmdb || isBudgetExhausted()) return { items: [] as any[], ok: false };
        const pg = (hashSeed(`${dailySeedKey}:${seedTag}:${def.id}:pg`) % Math.max(1, def.maxPage)) + 1;
        const doGet = (pageNum: number) =>
          tmdbGetSafe<any>(tmdb, '/discover/movie', {
            params: {
              ...def.params,
              sort_by: 'popularity.desc',
              language: 'pt-BR',
              include_adult: false,
              page: pageNum,
            },
          });

        const data = await doGet(pg);
        let usable = (data?.results || [])
          .filter(
            (r: any) =>
              r?.id &&
              r?.poster_path &&
              !isLikelySpecialOrVideoRaw(r) &&
              !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
          )
          .map((r: any) =>
            def.params.with_origin_country === 'BR' ? { ...r, countries: ['Brasil'] } : r
          );

        if (usable.length < 2 && pg > 1 && data !== null && !isBudgetExhausted()) {
          const p1 = await doGet(1);
          usable = (p1?.results || [])
            .filter(
              (r: any) =>
                r?.id &&
                r?.poster_path &&
                !isLikelySpecialOrVideoRaw(r) &&
                !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
            )
            .map((r: any) =>
              def.params.with_origin_country === 'BR' ? { ...r, countries: ['Brasil'] } : r
            );
        }

        return {
          items: seededShuffle(usable, `${dailySeedKey}:${seedTag}:${def.id}:shuf`),
          ok: data !== null,
        };
      };

      const shuffledTmdbThemes = seededShuffle(MEU_DNA_TMDB_THEMES, `${dailySeedKey}:dnaTmdbOrder`);
      const shuffledWalkIds = seededShuffle(MEU_DNA_WALK_IDS, `${dailySeedKey}:dnaWalkOrder`);
      const shuffledBucketDefs = seededShuffle(MEU_DNA_BUCKET_QUERIES, `${dailySeedKey}:dnaBucketOrder`);

      let tmdbSucceededCount = 0;
      const tmdbThemeBatches: any[][] = [];
      for (const tDef of shuffledTmdbThemes) {
        if (tmdbThemeBatches.length >= 6 || isBudgetExhausted()) break;
        const { items, ok } = await fetchDnaTmdbQuery(tDef, 'dnaTheme');
        if (ok) tmdbSucceededCount += 1;
        if (items.length > 0) tmdbThemeBatches.push(items);
      }

      const tmdbBucketRaw: any[] = [];
      for (const bDef of shuffledBucketDefs.slice(0, 2)) {
        if (isBudgetExhausted()) break;
        const { items, ok } = await fetchDnaTmdbQuery(bDef, 'dnaBucket');
        if (ok) tmdbSucceededCount += 1;
        tmdbBucketRaw.push(...items);
      }

      // Valida candidatos contra TMDB /movie/{id}?append_to_response=keywords (eliminando OVAs, especiais, reuniões, vídeos; mantendo curtas!)
      const metaCheckIds: number[] = [];
      const pushMetaId = (id: any) => {
        const n = Number(id || 0);
        if (n > 0 && !metaCheckIds.includes(n)) metaCheckIds.push(n);
      };
      for (const list of tmdbThemeBatches) {
        list.slice(0, 4).forEach((it) => pushMetaId(it.id));
      }
      for (const starId of shuffledWalkIds) {
        (walkPoolByStar.get(starId) || []).slice(0, 3).forEach((it) => pushMetaId(it.id));
      }
      tmdbBucketRaw.slice(0, 14).forEach((it) => pushMetaId(it.id));

      const dnaMetaMap = await ensureTmdbMetaBatch(metaCheckIds, {
        maxFetch: 36,
        budgetMs: 4200,
        concurrency: 6,
        skipIfCoolingDown: isBudgetExhausted(),
      });

      const enrichAndAllowDnaCand = (cand: any): any | null => {
        const tid = Number(cand?.id || 0);
        if (!tid || !cand?.poster_path) return null;
        if (isLikelySpecialOrVideoRaw(cand)) return null;
        const meta = dnaMetaMap.get(tid);
        if (meta?.isSpecialOrVideo) return null;
        const countries =
          Array.isArray(cand.countries) && cand.countries.length > 0
            ? cand.countries
            : meta?.countries || [];
        return {
          ...cand,
          countries,
          runtime: cand.runtime ?? meta?.runtime ?? null,
          isShort: Boolean(meta?.isShort || cand.isShort),
        };
      };

      const usedIds = new Set<number>();
      const themePicks: any[] = [];
      const extraCandidates: any[] = [];

      // 1) Até 5 temas vindos das tags / A24 via TMDB (sem repetir filme nem tema)
      let tmdbThemeCount = 0;
      for (const batch of tmdbThemeBatches) {
        let pickedForTheme = false;
        for (const rawItem of batch) {
          const cleanItem = enrichAndAllowDnaCand(rawItem);
          if (!cleanItem) continue;
          const tid = Number(cleanItem.id);
          if (!pickedForTheme && tmdbThemeCount < 5 && !usedIds.has(tid)) {
            pickedForTheme = true;
            usedIds.add(tid);
            themePicks.push(cleanItem);
            tmdbThemeCount += 1;
          } else {
            extraCandidates.push(cleanItem);
          }
        }
      }

      // 2) Completa até 10 temas usando os álbuns da Calçada da Fama escolhidos
      for (const starId of shuffledWalkIds) {
        if (themePicks.length >= 10) break;
        const pool = walkPoolByStar.get(starId) || [];
        for (const rawCand of pool) {
          if (usedIds.has(Number(rawCand.id))) continue;
          const cleanItem = enrichAndAllowDnaCand(rawCand);
          if (!cleanItem) continue;
          usedIds.add(Number(cleanItem.id));
          themePicks.push(cleanItem);
          break;
        }
      }

      // 3) Balde de combinações cruzadas (5 filmes misturando critérios no TMDB + créditos remanescentes por gênero favorito)
      const topTmdbGenreIds = new Set<number>(
        topGenres
          .slice(0, 4)
          .map((g) => PT_GENRE_TO_TMDB_ID[normalizeCompareText(g.name)])
          .filter(Boolean)
      );
      const walkRemainingAll: any[] = [];
      const seenWalkRem = new Set<number>();
      for (const starId of shuffledWalkIds) {
        for (const item of walkPoolByStar.get(starId) || []) {
          const tid = Number(item.id);
          if (usedIds.has(tid) || seenWalkRem.has(tid)) continue;
          seenWalkRem.add(tid);
          const cleanItem = enrichAndAllowDnaCand(item);
          if (cleanItem) walkRemainingAll.push(cleanItem);
        }
      }
      const walkGenreMatches =
        topTmdbGenreIds.size > 0
          ? walkRemainingAll.filter(
              (it) =>
                Array.isArray(it.genre_ids) &&
                it.genre_ids.some((gid: number) => topTmdbGenreIds.has(Number(gid)))
            )
          : walkRemainingAll;

      const cleanBucketRaw = tmdbBucketRaw
        .map(enrichAndAllowDnaCand)
        .filter(Boolean);

      const bucketPoolShuffled = seededShuffle(
        [
          ...cleanBucketRaw,
          ...seededShuffle(extraCandidates, `${dailySeedKey}:dnaExtraForBucket`).slice(0, 12),
          ...seededShuffle(walkGenreMatches, `${dailySeedKey}:dnaWalkBucket`).slice(0, 15),
          ...seededShuffle(walkRemainingAll, `${dailySeedKey}:dnaWalkRest`).slice(0, 15),
        ],
        `${dailySeedKey}:dnaBucketMix`
      );

      const bucketPicks: any[] = [];
      const overflowForHero: any[] = [];
      for (const cand of bucketPoolShuffled) {
        const tid = Number(cand?.id || 0);
        if (!tid || !cand?.poster_path) continue;
        if (usedIds.has(tid)) continue;
        if (bucketPicks.length < 5 || themePicks.length + bucketPicks.length < 15) {
          usedIds.add(tid);
          bucketPicks.push(cand);
        } else {
          overflowForHero.push(cand);
        }
      }

      const rowMerged: any[] = [];
      const seenRowIds = new Set<number>();
      for (const item of [...themePicks, ...bucketPicks]) {
        const tid = Number(item?.id || 0);
        if (!tid || seenRowIds.has(tid)) continue;
        seenRowIds.add(tid);
        rowMerged.push(item);
        if (rowMerged.length >= 15) break;
      }

      const dnaRowDiscoveries = seededShuffle(rowMerged, `${dailySeedKey}:dnaRowFinal`);

      const heroPoolRaw: any[] = [];
      const seenHeroCandIds = new Set<number>(seenRowIds);
      for (const cand of [...overflowForHero, ...extraCandidates, ...walkRemainingAll]) {
        const tid = Number(cand?.id || 0);
        if (!tid || !cand?.poster_path || seenHeroCandIds.has(tid)) continue;
        seenHeroCandIds.add(tid);
        heroPoolRaw.push(cand);
      }
      const dnaHeroDiscoveries = seededShuffle(heroPoolRaw, `${dailySeedKey}:dnaHeroFinal`).slice(0, 14);

      // Segundo passe garante que todos os 15+hero escolhidos tenham país e runtime/curta cacheados no Postgres
      const finalChosenIds = [...dnaRowDiscoveries, ...dnaHeroDiscoveries].map((c) => Number(c.id));
      const finalMetaMap = await ensureTmdbMetaBatch(finalChosenIds, {
        maxFetch: 20,
        budgetMs: 2500,
        concurrency: 6,
        skipIfCoolingDown: isBudgetExhausted(),
      });
      const attachFinalMeta = (cand: any) => {
        const m = finalMetaMap.get(Number(cand.id));
        if (!m) return cand;
        return {
          ...cand,
          countries: Array.isArray(cand.countries) && cand.countries.length > 0 ? cand.countries : m.countries,
          runtime: cand.runtime ?? m.runtime ?? null,
          isShort: Boolean(m.isShort || cand.isShort),
        };
      };

      return {
        rowItems: dnaRowDiscoveries.map(attachFinalMeta),
        heroItems: dnaHeroDiscoveries.map(attachFinalMeta).filter((c) => !finalMetaMap.get(Number(c.id))?.isSpecialOrVideo),
        fromPoolOnly: Boolean(tmdb) && tmdbSucceededCount === 0,
      };
    };

    const runDiscoveryRefresh = async () => {
      const prevFlags = prevCache?.partialFlags || {};
      const chosenCountryStillUnconquered = Boolean(
        prevCache?.chosenCountry?.code &&
          unconqueredCountriesList.some((c) => c.code === prevCache.chosenCountry!.code)
      );
      const chosenYearStillUnconquered = Boolean(
        prevCache?.chosenYear?.year != null &&
          unconqueredYearEntries.some((y) => Number(y.year) === Number(prevCache.chosenYear!.year))
      );
      const needHighRated =
        !prevCache || prevCache.highRatedDiscoveries.length === 0 || Boolean(prevFlags.highRated);
      const needLastSim =
        !prevCache ||
        prevCache.lastMovieId !== latestMovieId ||
        prevCache.lastMovieSimilar.length === 0 ||
        Boolean(prevFlags.lastSim);
      const needBrazil = !prevCache || prevCache.brazilDiscoveries.length === 0;
      const needCountry =
        !prevCache ||
        prevCache.countryDiscoveries.length === 0 ||
        Boolean(prevFlags.country) ||
        (unconqueredCountriesList.length > 0 && !chosenCountryStillUnconquered);
      const needYear =
        !prevCache ||
        prevCache.yearDiscoveries.length === 0 ||
        Boolean(prevFlags.year) ||
        (unconqueredYearEntries.length > 0 && !chosenYearStillUnconquered);
      const needDistributor = !prevCache || prevCache.distributorDiscoveries.length === 0;
      const needTags =
        !prevCache ||
        !prevCache.chosenRowTag ||
        prevCache.rowTagDiscoveries.length === 0 ||
        !prevCache.chosenHeroTag ||
        prevCache.heroTagDiscoveries.length === 0 ||
        Boolean(prevFlags.tags);
      const needDna =
        !prevCache ||
        !Array.isArray(prevCache.dnaRowDiscoveries) ||
        prevCache.dnaRowDiscoveries.length === 0 ||
        !Array.isArray(prevCache.dnaHeroDiscoveries) ||
        prevCache.dnaHeroDiscoveries.length === 0 ||
        Boolean(prevFlags.dna);

      let highRatedDiscoveries = prevCache?.highRatedDiscoveries || [];
      let highRatedFromPoolOnly = false;
      let lastMovieSimilar =
        prevCache && prevCache.lastMovieId === latestMovieId ? prevCache.lastMovieSimilar : [];
      let lastSimFromPoolOnly = false;
      let brazilDiscoveries = prevCache?.brazilDiscoveries || [];
      let countryRes: { chosenCountry: any; countryDiscoveries: any[]; fromPoolOnly?: boolean } = {
        chosenCountry: prevCache?.chosenCountry || null,
        countryDiscoveries: prevCache?.countryDiscoveries || [],
        fromPoolOnly: Boolean(prevFlags.country),
      };
      let yearRes: { chosenYear: any; yearDiscoveries: any[]; fromPoolOnly?: boolean } = {
        chosenYear: prevCache?.chosenYear || null,
        yearDiscoveries: prevCache?.yearDiscoveries || [],
        fromPoolOnly: Boolean(prevFlags.year),
      };
      let distributorRes: { chosenDistributor: DistributorCatalogDef | null; distributorDiscoveries: any[] } = {
        chosenDistributor: prevCache?.chosenDistributor || null,
        distributorDiscoveries: prevCache?.distributorDiscoveries || [],
      };
      let chosenRowTag: StreamingTagCatalogDef | null = prevCache?.chosenRowTag || null;
      let rowTagDiscoveries: any[] = prevCache?.rowTagDiscoveries || [];
      let chosenHeroTag: StreamingTagCatalogDef | null = prevCache?.chosenHeroTag || null;
      let heroTagDiscoveries: any[] = prevCache?.heroTagDiscoveries || [];
      let tagsFromPoolOnly = false;
      let dnaRowDiscoveries: any[] = prevCache?.dnaRowDiscoveries || [];
      let dnaHeroDiscoveries: any[] = prevCache?.dnaHeroDiscoveries || [];
      let dnaFromPoolOnly = false;

      // Prioriza Country/Year/Distributor/Tags primeiro (consultas leves) antes de Meu DNA para não sofrer com timeout
      const discoveryTasks: Array<() => Promise<void>> = [];
      if (needCountry) {
        discoveryTasks.push(async () => {
          countryRes = await resolveCountryDiscoveries();
        });
      }
      if (needYear) {
        discoveryTasks.push(async () => {
          yearRes = await resolveYearDiscoveries();
        });
      }
      if (needDistributor) {
        discoveryTasks.push(async () => {
          distributorRes = await resolveDistributorDiscoveries();
        });
      }
      if (needTags) {
        discoveryTasks.push(async () => {
          const { rowRes, heroRes } = await resolveTagPairDiscoveries();
          if (rowRes.chosenTag && rowRes.items.length > 0) {
            chosenRowTag = rowRes.chosenTag;
            rowTagDiscoveries = rowRes.items;
          }
          if (heroRes.chosenTag && heroRes.items.length > 0) {
            chosenHeroTag = heroRes.chosenTag;
            heroTagDiscoveries = heroRes.items;
          }
          tagsFromPoolOnly = Boolean(rowRes.fromPoolOnly || heroRes.fromPoolOnly);
        });
      }
      if (needHighRated) {
        discoveryTasks.push(async () => {
          const res = await resolveHighRatedDiscoveries();
          highRatedDiscoveries = res.items;
          highRatedFromPoolOnly = res.fromPoolOnly;
        });
      }
      if (needLastSim) {
        discoveryTasks.push(async () => {
          const res = await resolveLastMovieSimilar();
          lastMovieSimilar = res.items;
          lastSimFromPoolOnly = res.fromPoolOnly;
        });
      }
      if (needBrazil) {
        discoveryTasks.push(async () => {
          brazilDiscoveries = await resolveBrazilDiscoveries();
        });
      }
      if (needDna) {
        discoveryTasks.push(async () => {
          const dnaRes = await resolveMeuDnaDiscoveries();
          if (dnaRes.rowItems.length > 0) {
            dnaRowDiscoveries = dnaRes.rowItems;
          }
          if (dnaRes.heroItems.length > 0) {
            dnaHeroDiscoveries = dnaRes.heroItems;
          }
          dnaFromPoolOnly = Boolean(dnaRes.fromPoolOnly);
        });
      }

      await runBounded(discoveryTasks, 5);

      const partialFlags = {
        highRated: highRatedDiscoveries.length === 0 || highRatedFromPoolOnly,
        lastSim: Boolean(latestWatchedMovie) && (lastMovieSimilar.length === 0 || lastSimFromPoolOnly),
        country: shuffledCountries.length > 0 && (countryRes.countryDiscoveries.length === 0 || Boolean(countryRes.fromPoolOnly)),
        year: shuffledYears.length > 0 && (yearRes.yearDiscoveries.length === 0 || Boolean(yearRes.fromPoolOnly)),
        tags: rowTagDiscoveries.length === 0 || heroTagDiscoveries.length === 0 || tagsFromPoolOnly,
        dna: dnaRowDiscoveries.length === 0 || dnaFromPoolOnly,
      };

      const incomplete =
        partialFlags.highRated ||
        partialFlags.lastSim ||
        brazilDiscoveries.length === 0 ||
        partialFlags.country ||
        partialFlags.year ||
        distributorDiscoveriesIsEmpty(distributorRes.distributorDiscoveries) ||
        partialFlags.tags ||
        partialFlags.dna;

      discoveryCache = {
        at: Date.now(),
        dailySeedKey,
        lastMovieId: latestMovieId,
        lastMovieTitle: latestWatchedMovie?.title || null,
        seedTitle: prevCache?.seedTitle || chosenHighRatedSeed?.title || null,
        seedRating:
          prevCache?.seedRating ??
          (chosenHighRatedSeed?.user_rating != null ? Number(chosenHighRatedSeed.user_rating) : null),
        incomplete,
        partialFlags,
        highRatedDiscoveries,
        lastMovieSimilar,
        brazilDiscoveries,
        chosenCountry: countryRes.chosenCountry,
        countryDiscoveries: countryRes.countryDiscoveries,
        chosenYear: yearRes.chosenYear,
        yearDiscoveries: yearRes.yearDiscoveries,
        chosenDistributor: distributorRes.chosenDistributor,
        distributorDiscoveries: distributorRes.distributorDiscoveries,
        chosenRowTag,
        rowTagDiscoveries,
        chosenHeroTag,
        heroTagDiscoveries,
        dnaRowDiscoveries,
        dnaHeroDiscoveries,
      };
      feedResponseCache.clear();
    };

    if (needBlockingRefresh) {
      await runDiscoveryRefresh();
    } else if (shouldTriggerBackgroundSwr && !backgroundDiscoveryInFlight) {
      // Atualiza em segundo plano sem travar a abertura do Saguão
      backgroundDiscoveryInFlight = runDiscoveryRefresh()
        .catch(() => {})
        .finally(() => {
          backgroundDiscoveryInFlight = null;
        });
    }
  }

  function distributorDiscoveriesIsEmpty(arr: any[]) {
    return !Array.isArray(arr) || arr.length === 0;
  }

  // =========================================================================
  // ANIVERSARIANTES DO ÁLBUM DA FAMA (INDIVIDUAIS + MEMBROS DE CASAIS/GRUPOS, SEM DUBLADORES)
  // =========================================================================

  interface BirthdayCandidate {
    entry: IndexedAlbumEntry;
    birthIso: string;
    deathIso: string | null;
    daysUntil: number;
    age: number | null;
    isDeceased: boolean;
    photoUrl: string | null;
  }

  const birthdayCandidates: BirthdayCandidate[] = [];
  const seenBirthdayNorms = new Set<string>();
  for (const entry of indexedEntries) {
    if (entry.kind === 'dublador') continue;
    const normPersonName = normalizeCompareText(entry.name);
    if (!normPersonName || seenBirthdayNorms.has(normPersonName)) continue;

    const cacheRow = entry.cacheRow || null;
    const prof = cacheRow?.profile_json || {};
    const birthIso =
      prof.birthday && /^\d{4}-\d{2}-\d{2}$/.test(String(prof.birthday))
        ? String(prof.birthday)
        : null;

    if (!birthIso) continue;
    const [by, bm, bd] = birthIso.split('-').map(Number);
    if (!by || !bm || !bd) continue;

    seenBirthdayNorms.add(normPersonName);

    const deathIso =
      prof.deathday && /^\d{4}-\d{2}-\d{2}$/.test(String(prof.deathday))
        ? String(prof.deathday)
        : null;
    const isDeceased = Boolean(deathIso || entry.isPosthumous);
    const daysUntil = computeDaysUntilBirthday(bm, bd, todayInfo.year, todayInfo.month, todayInfo.day);

    let age: number | null = null;
    if (!isDeceased) {
      age = todayInfo.year - by;
      if (todayInfo.month < bm || (todayInfo.month === bm && todayInfo.day < bd)) {
        age -= 1;
      }
    } else if (deathIso) {
      const [dy, dm, dd] = deathIso.split('-').map(Number);
      age = dy - by - (dm < bm || (dm === bm && dd < bd) ? 1 : 0);
    }

    const ws = walkSummaryById.get(entry.targetStarId);
    const photoUrl =
      (prof.profilePath ? toTmdbImageUrl(prof.profilePath, 'w500') : null) ||
      cacheRow?.wiki_thumbnail ||
      (entry.isGroupMember ? null : ws?.activePhotoUrl || ws?.photoUrl) ||
      entry.photoFallback ||
      null;

    birthdayCandidates.push({
      entry,
      birthIso,
      deathIso,
      daysUntil,
      age,
      isDeceased,
      photoUrl,
    });
  }

  const todayBirthdayPeople = birthdayCandidates.filter((c) => c.daysUntil === 0);
  let selectedBirthdayPeople: BirthdayCandidate[] = [];
  if (todayBirthdayPeople.length > 0) {
    // Se tiver mais de um aniversariante hoje, coloca TODOS!
    selectedBirthdayPeople = todayBirthdayPeople;
  } else if (birthdayCandidates.length > 0) {
    // Se não tiver hoje, coloca o(s) próximo(s) que estão na frente no calendário!
    const minAhead = Math.min(...birthdayCandidates.map((c) => c.daysUntil));
    selectedBirthdayPeople = birthdayCandidates.filter((c) => c.daysUntil === minAhead);
  }

  const birthdayCelebrations: BirthdayCelebrationPerson[] = [];
  for (const cand of selectedBirthdayPeople.slice(0, 8)) {
    const { entry } = cand;
    const credits: any[] = entry.credits;
    const curatedReqs = entry.curatedReqs;
    const baseRole = KIND_ROLE_LABEL[entry.kind] || 'Estrela';
    const groupPrefix = entry.alameda === 'casais' ? 'Casal' : 'Grupo';
    const roleLabel =
      entry.isGroupMember && entry.parentGroupName
        ? `${baseRole} • ${groupPrefix}: ${entry.parentGroupName}`
        : baseRole;
    const [by, bm, bd] = cand.birthIso.split('-');
    const birthdayBr = `${bd}/${bm}/${by}`;

    const personItems: StreamingMovieItem[] = [];
    const seenPersonKeys = new Set<string>();

    const birthdayBadge: StreamingConnectionBadge = {
      kind: 'birthday',
      label:
        cand.daysUntil === 0
          ? `🎂 Hoje: ${entry.name}`
          : `🎂 ${bd}/${bm}: ${entry.name}`,
      detail: `${roleLabel} no Álbum da Fama`,
      tabTarget: 'home',
      scopeTarget: 'walk_of_fame',
      accent: 'amber',
    };

    // 1. Filmes curados do Álbum que ainda não foram assistidos
    const toResolveFromTmdb: Array<{ title: string; year: number | null; reqIdx: number }> = [];
    const curatedUnwatched: Array<{ title: string; year: number | null; creditMatch: any | null }> = [];

    for (const req of curatedReqs) {
      const cleanTitle = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      const reqYear = req.year ?? null;
      if (!cleanTitle || isAlreadyWatched(null, cleanTitle, null, reqYear)) continue;

      const patSet = new Set((req.patterns || [cleanTitle]).map((p: string) => normalizeCompareText(p)));
      const creditMatch =
        credits.find(
          (c: any) =>
            patSet.has(normalizeCompareText(c.title)) ||
            patSet.has(normalizeCompareText(c.original_title))
        ) || null;

      curatedUnwatched.push({ title: cleanTitle, year: reqYear || creditMatch?.release_year || null, creditMatch });
    }

    // Resolve capas/TMDB IDs para até 4 filmes curados sem poster em cache
    for (let i = 0; i < curatedUnwatched.length; i++) {
      const cu = curatedUnwatched[i];
      if (!cu.creditMatch?.poster_path && toResolveFromTmdb.length < 4) {
        toResolveFromTmdb.push({ title: cu.title, year: cu.year, reqIdx: i });
      }
    }

    const resolvedExtraMap = new Map<number, Awaited<ReturnType<typeof quickSearchTmdbBasic>>>();
    if (toResolveFromTmdb.length > 0) {
      await runBounded(
        toResolveFromTmdb.map((item) => async () => {
          const hit = await quickSearchTmdbBasic(item.title, item.year);
          resolvedExtraMap.set(item.reqIdx, hit);
        }),
        2
      );
    }

    curatedUnwatched.forEach((cu, idx) => {
      if (personItems.length >= 10) return;
      const cm = cu.creditMatch;
      const extra = resolvedExtraMap.get(idx) || null;
      const tmdbId = cm?.id ? Number(cm.id) : extra?.tmdbId || null;
      if (isAlreadyWatched(tmdbId, cu.title, cm?.original_title || null, cu.year)) return;
      const key = tmdbId ? `tmdb_${tmdbId}` : `${normalizeCompareText(cu.title)}::${cu.year ?? -1}`;
      if (seenPersonKeys.has(key)) return;
      seenPersonKeys.add(key);

      personItems.push(
        enrichStreamingItem({
          uid: `bday_${entry.entryId}_${idx}`,
          tmdbId,
          movieId: null,
          title: cu.title,
          originalTitle: cm?.original_title || null,
          releaseYear: cu.year,
          runtime: null,
          posterUrl: cm?.poster_path ? toTmdbImageUrl(cm.poster_path, 'w500') : extra?.posterUrl || null,
          backdropUrl: cm?.backdrop_path ? toTmdbImageUrl(cm.backdrop_path, 'w1280') : extra?.backdropUrl || null,
          synopsis: extra?.overview || null,
          genres: Array.isArray(cm?.genre_ids)
            ? cm.genre_ids.map((gid: number) => TMDB_GENRE_ID_TO_PT[Number(gid)]).filter(Boolean)
            : [],
          tags: [],
          countries: [],
          directors: entry.kind === 'director' ? [entry.name] : [],
          studios: [],
          platform: null,
          audioType: null,
          userRating: null,
          imdbRating: null,
          metacriticScore: null,
          rottenTomatoesScore: null,
          voteAverage: cm?.vote_average ? Number(Number(cm.vote_average).toFixed(1)) : extra?.voteAverage || null,
          watched: false,
          capsuleLocked: false,
          trailerLocked: false,
          capsuleMeta: null,
          primarySource: 'birthday_star',
          actionHint: `Assistir obra de ${entry.name}`,
          synergyScore: 0,
          connections: [birthdayBadge],
        })
      );
    });

    // 2. Complementa com créditos TMDB individuais (atores, diretores e compositores)
    if (personItems.length < 10) {
      const sortedCredits = [...credits]
        .filter((c: any) => c?.poster_path && c?.id)
        .sort((a: any, b: any) => Number(b.vote_count || 0) - Number(a.vote_count || 0));

      for (const c of sortedCredits) {
        if (personItems.length >= 10) break;
        const tmdbId = Number(c.id);
        if (isAlreadyWatched(tmdbId, c.title, c.original_title, c.release_year)) continue;
        const key = `tmdb_${tmdbId}`;
        if (seenPersonKeys.has(key)) continue;
        seenPersonKeys.add(key);

        personItems.push(
          enrichStreamingItem({
            uid: `bday_${entry.entryId}_tmdb_${tmdbId}`,
            tmdbId,
            movieId: null,
            title: String(c.title || c.original_title || 'Filme'),
            originalTitle: c.original_title || null,
            releaseYear: c.release_year || null,
            runtime: null,
            posterUrl: toTmdbImageUrl(c.poster_path, 'w500'),
            backdropUrl: toTmdbImageUrl(c.backdrop_path, 'w1280'),
            synopsis: null,
            genres: Array.isArray(c.genre_ids)
              ? c.genre_ids.map((gid: number) => TMDB_GENRE_ID_TO_PT[Number(gid)]).filter(Boolean)
              : [],
            tags: [],
            countries: [],
            directors: entry.kind === 'director' ? [entry.name] : [],
            studios: [],
            platform: null,
            audioType: null,
            userRating: null,
            imdbRating: null,
            metacriticScore: null,
            rottenTomatoesScore: null,
            voteAverage: c.vote_average ? Number(Number(c.vote_average).toFixed(1)) : null,
            watched: false,
            capsuleLocked: false,
            trailerLocked: false,
            capsuleMeta: null,
            primarySource: 'birthday_star',
            actionHint: `Assistir obra de ${entry.name}`,
            synergyScore: 0,
            connections: [birthdayBadge],
          })
        );
      }
    }

    if (personItems.length > 0) {
      const walkStar = walkSummaryById.get(entry.targetStarId) || null;
      const tierKey = String(walkStar?.statusTierKey || 'cement');
      const watchedCountNum = Number(walkStar?.watchedCount || 0);
      const ceilingNum = Number(walkStar?.ceiling || 0);
      const percentageNum = Number(walkStar?.percentage || 0);
      const rpgRankStr = String(walkStar?.rpgRank || 'E');
      const rpgClassStr = walkStar?.rpgClassLabel ? String(walkStar.rpgClassLabel) : null;
      const extraStarsNum = Number(walkStar?.extraStars || 0);
      const avgUserRatingNum =
        walkStar?.avgUserRating != null ? Number(walkStar.avgUserRating) : null;
      const isDiamondBool = Boolean(walkStar?.isDiamond);
      const nextTarget = walkStar
        ? resolveNextRankTarget({
            watchedCount: watchedCountNum,
            ceiling: ceilingNum,
            rpgRank: rpgRankStr,
            kind: entry.kind,
            isNewEraVisionary: Boolean(walkStar.isNewEraVisionary ?? entry.isNewEraVisionary),
          })
        : null;

      const albumProgress: BirthdayAlbumProgress | null =
        walkStar && nextTarget
          ? {
              albumNumber: walkStar.albumNumber ?? entry.albumNumber ?? null,
              watchedCount: watchedCountNum,
              ceiling: ceilingNum,
              percentage: percentageNum,
              rpgRank: rpgRankStr,
              rpgClassLabel: rpgClassStr,
              nextRank: nextTarget.nextRank,
              filmsToNextRank: nextTarget.filmsToNextRank,
              nextRankIsExtraStar: nextTarget.nextRankIsExtraStar,
              extraStars: extraStarsNum,
              statusTierKey: tierKey,
              statusTierLabel: WALK_TIER_LABEL_PT[tierKey] || 'Estrela da Calçada',
              avgUserRating: avgUserRatingNum,
              isStickerUnlocked: Boolean(walkStar.isStickerUnlocked),
              isInaugurated: Boolean(walkStar.isInaugurated),
              isDiamond: isDiamondBool,
              creativeLine: buildCreativeAlbumLine({
                name: entry.name,
                kind: entry.kind,
                watchedCount: watchedCountNum,
                ceiling: ceilingNum,
                percentage: percentageNum,
                rpgRank: rpgRankStr,
                rpgClassLabel: rpgClassStr,
                nextRank: nextTarget.nextRank,
                filmsToNextRank: nextTarget.filmsToNextRank,
                nextRankIsExtraStar: nextTarget.nextRankIsExtraStar,
                extraStars: extraStarsNum,
                isBirthdayToday: cand.daysUntil === 0,
                isDiamond: isDiamondBool,
              }),
            }
          : null;

      birthdayCelebrations.push({
        starId: entry.entryId,
        name: entry.name,
        kind: entry.kind,
        roleLabel,
        alameda: entry.alameda,
        icon: entry.icon,
        photoUrl: cand.photoUrl,
        birthdayBr,
        age: cand.age,
        isDeceased: cand.isDeceased,
        isBirthdayToday: cand.daysUntil === 0,
        daysUntilBirthday: cand.daysUntil,
        tagline: entry.tagline,
        albumProgress,
        items: personItems,
      });
    }
  }

  // =========================================================================
  // CONSTRUÇÃO DOS POOLS PARA O HERO + "O QUE ASSISTIR HOJE"
  // =========================================================================
  // A) Sessão Secreta — SOMENTE os filmes selecionados na fila ativa (miniCatalog active / ready_to_claim)
  const secretItems: StreamingMovieItem[] = [];
  const seenSecretKeys = new Set<string>();

  for (const pick of activeSecretPicks) {
    const resMv = pick.card?.resolved || null;
    const plan = pick.card?.planilha || null;
    const title = resMv?.title || plan?.cleanedTitle || 'Carta Secreta';
    const year = resMv?.releaseYear ?? plan?.parsedYear ?? null;
    const tmdbId = resMv?.tmdbId ? Number(resMv.tmdbId) : null;
    if (isAlreadyWatched(tmdbId, title, resMv?.originalTitle, year)) continue;
    const key = tmdbId ? `tmdb_${tmdbId}` : `${normalizeCompareText(title)}::${year ?? -1}`;
    if (seenSecretKeys.has(key)) continue;
    seenSecretKeys.add(key);

    secretItems.push(
      enrichStreamingItem({
        uid: `secret_pick_${pick.id}`,
        tmdbId,
        movieId: null,
        title,
        originalTitle: resMv?.originalTitle || null,
        releaseYear: year,
        runtime: resMv?.runtime || null,
        posterUrl: resMv?.posterUrl || null,
        backdropUrl: null,
        synopsis: resMv?.synopsis || null,
        genres: Array.isArray(resMv?.genres) ? resMv.genres : [],
        tags: [],
        countries: Array.isArray(resMv?.countries) ? resMv.countries : [],
        directors: Array.isArray(resMv?.directors) ? resMv.directors : [],
        studios: Array.isArray(resMv?.studios) ? resMv.studios : [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: resMv?.imdbRating ?? null,
        metacriticScore: resMv?.metacriticScore ?? null,
        rottenTomatoesScore: resMv?.rottenTomatoesScore ?? null,
        voteAverage: null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'secret_pick',
        actionHint: 'Assistir da Fila da Sessão Secreta',
        synergyScore: 0,
        connections: [
          {
            kind: 'secret_draw',
            label: `🃏 Sessão Secreta (+${pick.rewardMode === 'gold' ? `${pick.goldReward} 🪙` : `${pick.xpReward} XP`})`,
            detail: `Selecionado na sua fila ativa • ${pick.difficulty}`,
            tabTarget: 'guilda',
            scopeTarget: 'secret_draw',
            accent: 'fuchsia',
          },
        ],
        secretDrawCardPayload: pick.card || null,
      })
    );
  }

  // B) Quimera Cinéfila (prioriza alvos travados pelo usuário via pinnedTarget!)
  const chimeraItems: StreamingMovieItem[] = [];
  const pinnedChimeraItems: StreamingMovieItem[] = [];
  const seenChimeraKeys = new Set<string>();

  for (const ch of activeChimeras) {
    const pt = ch.recipe?.pinnedTarget || null;
    if (pt && !isAlreadyWatched(pt.tmdbId || null, pt.title, pt.originalTitle || null, pt.releaseYear || null)) {
      const pKey = pt.tmdbId
        ? `tmdb_${pt.tmdbId}`
        : `${normalizeCompareText(pt.title)}::${pt.releaseYear ?? -1}`;
      if (!seenChimeraKeys.has(pKey)) {
        seenChimeraKeys.add(pKey);
        const creatureTitle = ch.recipe?.creatureTitle || `Quimera #${ch.id}`;
        const pinnedItem = enrichStreamingItem({
          uid: `chimera_pinned_${ch.id}_${pt.tmdbId || normalizeCompareText(pt.title).slice(0, 18)}`,
          tmdbId: pt.tmdbId ? Number(pt.tmdbId) : null,
          movieId: null,
          title: pt.title,
          originalTitle: pt.originalTitle || null,
          releaseYear: pt.releaseYear || null,
          runtime: pt.runtime || null,
          posterUrl: pt.posterUrl || null,
          backdropUrl: pt.backdropUrl || null,
          synopsis: null,
          genres: Array.isArray(pt.genres) ? pt.genres : [],
          tags: [],
          countries: Array.isArray(pt.countries) ? pt.countries : [],
          directors: Array.isArray(pt.directors) ? pt.directors : [],
          studios: [],
          platform: null,
          audioType: null,
          userRating: null,
          imdbRating: null,
          metacriticScore: null,
          rottenTomatoesScore: null,
          voteAverage: null,
          watched: false,
          capsuleLocked: false,
          trailerLocked: false,
          capsuleMeta: null,
          primarySource: 'chimera',
          actionHint: pt.note ? `📌 ${pt.note}` : `📌 Alvo travado • ${creatureTitle}`,
          synergyScore: 0,
          connections: [
            {
              kind: 'chimera',
              label: `📌 Alvo Quimera: ${creatureTitle}`,
              detail:
                pt.note ||
                pt.oraclePitch ||
                `${ch.recipe?.minYear}–${ch.recipe?.maxYear} • ${(ch.recipe?.genres || []).join(' / ')}`,
              tabTarget: 'guilda',
              scopeTarget: 'chimera',
              accent: 'emerald',
            },
          ],
        });
        pinnedChimeraItems.push(pinnedItem);
        if (!pinnedItem.capsuleLocked) {
          chimeraItems.push(pinnedItem);
        }
      }
    }
  }

  for (const ch of activeChimeras) {
    const sugs = Array.isArray(ch.recipe?.tmdbSuggestions) ? ch.recipe.tmdbSuggestions : [];
    for (const s of sugs) {
      if (!s?.tmdbId) continue;
      const sKey = `tmdb_${Number(s.tmdbId)}`;
      if (seenChimeraKeys.has(sKey)) continue;
      if (isAlreadyWatched(Number(s.tmdbId), s.title, s.originalTitle, s.releaseYear)) continue;
      seenChimeraKeys.add(sKey);
      chimeraItems.push(
        enrichStreamingItem({
          uid: `chimera_${ch.id}_${s.tmdbId}`,
          tmdbId: Number(s.tmdbId),
          movieId: null,
          title: s.title,
          originalTitle: s.originalTitle || null,
          releaseYear: s.releaseYear || null,
          runtime: s.runtime || null,
          posterUrl: s.posterUrl || null,
          backdropUrl: s.backdropUrl || null,
          synopsis: null,
          genres: Array.isArray(s.genres) ? s.genres : [],
          tags: [],
          countries: Array.isArray(s.countries) ? s.countries : [],
          directors: Array.isArray(s.directors) ? s.directors : [],
          studios: [],
          platform: null,
          audioType: null,
          userRating: null,
          imdbRating: null,
          metacriticScore: null,
          rottenTomatoesScore: null,
          voteAverage: null,
          watched: false,
          capsuleLocked: false,
          trailerLocked: false,
          capsuleMeta: null,
          primarySource: 'chimera',
          actionHint: s.oraclePitch || 'Concluir Quimera',
          synergyScore: 0,
          connections: [
            {
              kind: 'chimera',
              label: `🧬 ${ch.recipe?.creatureTitle || `Quimera #${ch.id}`}`,
              detail: `${ch.recipe?.minYear}–${ch.recipe?.maxYear} • ${(ch.recipe?.genres || []).join(' / ')}`,
              tabTarget: 'guilda',
              scopeTarget: 'chimera',
              accent: 'emerald',
            },
          ],
        })
      );
    }
  }

  // C) Constelação (Observatório) & Códice dos Universos
  const constellationItems: StreamingMovieItem[] = [];
  const seenConstKeys = new Set<string>();
  for (const star of missingObsStars.slice(0, 14)) {
    const safeTitle = String(star.title || star.originalTitle || star.starName || 'Estrela');
    const key = `${normalizeCompareText(safeTitle)}::${star.year ?? -1}`;
    if (seenConstKeys.has(key)) continue;
    if (isAlreadyWatched(null, safeTitle, star.originalTitle, star.year)) continue;
    seenConstKeys.add(key);

    constellationItems.push(
      enrichStreamingItem({
        uid: `obs_${star.constellationId}_${star.nodeIndex}`,
        tmdbId: null,
        movieId: null,
        title: safeTitle,
        originalTitle: star.originalTitle || null,
        releaseYear: star.year || null,
        runtime: null,
        posterUrl: star.posterUrl || null,
        backdropUrl: null,
        synopsis: null,
        genres: [],
        tags: [],
        countries: [],
        directors: [],
        studios: [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'observatory',
        actionHint: 'Iluminar Constelação',
        synergyScore: 0,
        connections: [
          {
            kind: 'observatory',
            label: `${star.constellationSymbol || '🔭'} ${star.constellationName}`,
            detail: `${star.starName || 'Estrela'} • +${star.rewardPreviewXp} XP`,
            tabTarget: 'guilda',
            scopeTarget: 'observatory',
            accent: 'cyan',
          },
        ],
      })
    );
  }

  const universeItems: StreamingMovieItem[] = [];
  for (const saga of incompleteSagas.slice(0, 8)) {
    const nextMissing = (saga.movies || []).find((m: any) => !m.watched);
    if (!nextMissing) continue;
    const key = `${normalizeCompareText(nextMissing.title)}::${nextMissing.year ?? -1}`;
    if (seenConstKeys.has(key)) continue;
    seenConstKeys.add(key);

    universeItems.push(
      enrichStreamingItem({
        uid: `uni_${saga.id}_${nextMissing.order}`,
        tmdbId: null,
        movieId: null,
        title: nextMissing.title,
        originalTitle: nextMissing.originalTitle || null,
        releaseYear: nextMissing.year || null,
        runtime: null,
        posterUrl: nextMissing.posterUrl || null,
        backdropUrl: null,
        synopsis: null,
        genres: [],
        tags: [],
        countries: [],
        directors: [],
        studios: [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'universe',
        actionHint: 'Avançar Saga do Códice',
        synergyScore: 0,
        connections: [
          {
            kind: 'universe',
            label: `${saga.icon || '🌌'} ${saga.title}`,
            detail: `${saga.watchedCount}/${saga.totalCount} concluídos`,
            tabTarget: 'catalog',
            scopeTarget: 'universes',
            accent: 'indigo',
          },
        ],
      })
    );
  }

  // D) Estante Física — mídias físicas (Blu-ray / DVD) que ainda não foram assistidas
  const physicalShelfItems: StreamingMovieItem[] = [];
  const seenPhysicalKeys = new Set<string>();
  for (const row of physicalShelfRes.rows || []) {
    const mediaLabel = SHELF_MEDIA_LABEL[String(row.category || '')] || 'Disco';
    const films = Array.isArray(row.films_json) ? row.films_json : [];
    for (const f of films) {
      const fTitle = String(f?.title || f?.originalTitle || '').trim();
      if (!fTitle) continue;
      const fTmdbId = f?.tmdbId && Number(f.tmdbId) > 0 ? Number(f.tmdbId) : null;
      const fYear = f?.releaseYear != null ? Number(f.releaseYear) : null;
      if (isAlreadyWatched(fTmdbId, fTitle, f?.originalTitle, fYear)) continue;
      const key = fTmdbId ? `tmdb_${fTmdbId}` : `${normalizeCompareText(fTitle)}::${fYear ?? -1}`;
      if (seenPhysicalKeys.has(key)) continue;
      seenPhysicalKeys.add(key);

      physicalShelfItems.push(
        enrichStreamingItem({
          uid: `shelf_${row.id}_${fTmdbId || normalizeCompareText(fTitle).slice(0, 18)}`,
          tmdbId: fTmdbId,
          movieId: null,
          title: fTitle,
          originalTitle: f?.originalTitle ? String(f.originalTitle) : null,
          releaseYear: fYear,
          runtime: f?.runtime != null ? Number(f.runtime) : null,
          posterUrl: f?.posterUrl ? String(f.posterUrl) : null,
          backdropUrl: f?.backdropUrl ? String(f.backdropUrl) : null,
          synopsis: f?.overview ? String(f.overview) : null,
          genres: Array.isArray(f?.genres) ? f.genres : [],
          tags: [],
          countries: Array.isArray(f?.countries) ? f.countries : [],
          directors: Array.isArray(f?.directors) ? f.directors : [],
          studios: Array.isArray(f?.studios) ? f.studios : [],
          platform: null,
          audioType: null,
          userRating: null,
          imdbRating: null,
          metacriticScore: null,
          rottenTomatoesScore: null,
          voteAverage:
            f?.voteAverage != null && Number(f.voteAverage) > 0
              ? Number(Number(f.voteAverage).toFixed(1))
              : null,
          watched: false,
          capsuleLocked: false,
          trailerLocked: false,
          capsuleMeta: null,
          primarySource: 'physical_shelf',
          actionHint: `Assistir da Estante Física (${mediaLabel})`,
          synergyScore: 0,
          connections: [
            {
              kind: 'physical_shelf',
              label: `💿 Disco • ${mediaLabel}`,
              detail: `${row.display_title || fTitle}${row.edition_label ? ` (${row.edition_label})` : ''} • Não assistido`,
              tabTarget: 'home',
              scopeTarget: 'physical_shelf',
              accent: 'sky',
            },
          ],
        })
      );
    }
  }

  // E) Cápsulas do Futuro — APENAS da aba do Passado (já lançados, sempre travados!)
  const capsulePastList = lockedIndex.list.filter((cap) => cap.vaultEra === 'past');
  const capsuleItems: StreamingMovieItem[] = capsulePastList.map((cap) =>
    enrichStreamingItem({
      uid: `capsule_${cap.id}`,
      tmdbId: cap.tmdbId,
      movieId: null,
      title: cap.title,
      originalTitle: cap.originalTitle,
      releaseYear: cap.releaseYear,
      runtime: null,
      posterUrl: cap.posterUrl,
      backdropUrl: null,
      synopsis: null,
      genres: [],
      tags: [],
      countries: [],
      directors: [],
      studios: [],
      platform: cap.releaseProvider || null,
      audioType: null,
      userRating: null,
      imdbRating: null,
      metacriticScore: null,
      rottenTomatoesScore: null,
      voteAverage: null,
      watched: false,
      capsuleLocked: true,
      trailerLocked: true,
      capsuleMeta: {
        id: cap.id,
        status: cap.status,
        vaultEra: cap.vaultEra,
        releaseDate: cap.releaseDate,
        digitalReleaseDate: cap.digitalReleaseDate,
        releaseChannel: cap.releaseChannel,
        releaseProvider: cap.releaseProvider,
        channelBadge: cap.channelBadge,
        availabilityAlertLabel: cap.availabilityAlertLabel,
        hasActiveReleaseAlert: cap.hasActiveReleaseAlert,
        activeAlertKind: cap.activeAlertKind,
        daysInVault: cap.daysInVault,
      },
      primarySource: 'capsule',
      actionHint: 'Abrir no Cofre',
      synergyScore: 5,
      connections: [],
    })
  );

  // Helper para converter descobertas TMDB
  const buildTmdbItems = (
    list: any[],
    prefix: string,
    primarySource: StreamingMovieItem['primarySource'],
    reasonLabel: string,
    actionHint: string,
    accent: string,
    tabTarget: string,
    scopeTarget: string | null = null,
    countries: string[] = [],
    explicitConnectionKind?: StreamingConnectionBadge['kind'],
    maxItems = 16,
    tags: string[] = []
  ) => {
    const out: StreamingMovieItem[] = [];
    const seen = new Set<number>();
    const resolvedKind: StreamingConnectionBadge['kind'] =
      explicitConnectionKind ||
      (countries.length > 0 && countries[0] !== 'Brasil' ? 'world_195' : 'taste');
    for (const raw of list || []) {
      if (!raw?.id || !raw?.poster_path) continue;
      const tid = Number(raw.id);
      if (seen.has(tid)) continue;
      const yr = parseYear(raw.release_date);
      if (isAlreadyWatched(tid, raw.title, raw.original_title, yr)) continue;
      seen.add(tid);

      out.push(
        enrichStreamingItem(
          mapTmdbRawToItem(raw, {
            uidPrefix: prefix,
            primarySource,
            actionHint,
            countries,
            tags,
            extraConnections: [
              {
                kind: resolvedKind,
                label: reasonLabel,
                detail: actionHint || null,
                tabTarget,
                scopeTarget,
                accent,
              },
            ],
          })
        )
      );
      if (out.length >= maxItems) break;
    }
    return out;
  };

  const highRatedSeedRatingLabel =
    discoveryCache?.seedRating != null
      ? Number(discoveryCache.seedRating).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')
      : '9+';
  const highRatedItems = buildTmdbItems(
    seededShuffle(discoveryCache?.highRatedDiscoveries || [], `${dailySeedKey}:highRatedList`),
    'high_rated_sim',
    'high_rated_similar',
    discoveryCache?.seedTitle
      ? `⭐ Parecido com ${discoveryCache.seedTitle}`
      : '⭐ Parecido com Nota 9+',
    discoveryCache?.seedTitle
      ? `Lembra "${discoveryCache.seedTitle}" (nota ${highRatedSeedRatingLabel})`
      : 'Semelhante a um filme com nota acima de 9 no catálogo',
    'amber',
    'catalog',
    'movies'
  );

  const lastMovieSimilarItems = buildTmdbItems(
    discoveryCache?.lastMovieSimilar || [],
    'last_sim',
    'taste_tmdb',
    `🎬 Parecido com ${discoveryCache?.lastMovieTitle || 'Último Filme'}`,
    'Similar ao último filme visto',
    'rose',
    'catalog',
    'movies'
  );

  // =========================================================================
  // HERO STAGE — DESTAQUES DE "HOJE" (+ BRASIL E MEU DNA, GARANTINDO TRAILER!)
  // =========================================================================
  const heroSlides: StreamingHeroSlide[] = [];
  const usedHeroUids = new Set<string>();
  const usedHeroTmdbIds = new Set<number>();

  const pushHeroSlide = (slide: StreamingHeroSlide | null) => {
    if (!slide || !slide.movie) return;
    if (usedHeroUids.has(slide.movie.uid)) return;
    if (slide.movie.tmdbId && usedHeroTmdbIds.has(Number(slide.movie.tmdbId))) return;
    usedHeroUids.add(slide.movie.uid);
    if (slide.movie.tmdbId) usedHeroTmdbIds.add(Number(slide.movie.tmdbId));
    heroSlides.push(slide);
  };

  const HERO_TRAILER_BUDGET_MS = 7500;
  const heroStartedAt = Date.now();
  const pickWithTrailer = async (candidates: StreamingMovieItem[]): Promise<StreamingMovieItem | null> => {
    const cleanCands = candidates.filter(
      (it) =>
        it &&
        !usedHeroUids.has(it.uid) &&
        !(it.tmdbId && usedHeroTmdbIds.has(Number(it.tmdbId))) &&
        !it.capsuleLocked
    );
    for (const cand of cleanCands.slice(0, 2)) {
      if (Date.now() - heroStartedAt > HERO_TRAILER_BUDGET_MS) break;
      const tr = await getStreamingTrailerForMovie({
        tmdbId: cand.tmdbId,
        title: cand.title,
        year: cand.releaseYear,
        includeLab,
        skipRemoteIfCoolingDown: true,
      }).catch(() => null);
      if (tr && !tr.lockedByCapsule && tr.youtubeKey) {
        return {
          ...cand,
          tmdbId: cand.tmdbId || tr.tmdbId || null,
          backdropUrl: cand.backdropUrl || tr.backdropUrl || null,
          synopsis: cand.synopsis || tr.overview || null,
        };
      }
    }
    return cleanCands[0] || null;
  };

  if (!heroDailyLockCache || heroDailyLockCache.dailySeedKey !== dailySeedKey) {
    heroDailyLockCache = {
      dailySeedKey,
      lastMovieId: latestMovieId,
      picksBySlot: new Map(),
    };
  } else if (heroDailyLockCache.lastMovieId !== latestMovieId) {
    // Ao cadastrar/alterar o último filme visto, apenas o destaque "Parecido com Último Filme" reavalia
    heroDailyLockCache.lastMovieId = latestMovieId;
    heroDailyLockCache.picksBySlot.delete('last');
  }

  const pickHeroSlot = async (
    slotKey: string,
    candidates: StreamingMovieItem[],
    opts?: { preferUidPrefix?: string }
  ): Promise<StreamingMovieItem | null> => {
    const cleanCands = candidates.filter(
      (it) =>
        it &&
        !usedHeroUids.has(it.uid) &&
        !(it.tmdbId && usedHeroTmdbIds.has(Number(it.tmdbId))) &&
        !it.capsuleLocked
    );
    if (cleanCands.length === 0) return null;

    const lockedToken = heroDailyLockCache?.picksBySlot.get(slotKey);
    if (lockedToken) {
      const lockedMatch = cleanCands.find(
        (c) => c.uid === lockedToken || (c.tmdbId && lockedToken === `tmdb:${Number(c.tmdbId)}`)
      );
      const shouldPreferPin =
        Boolean(opts?.preferUidPrefix) &&
        cleanCands.some((c) => c.uid.startsWith(opts!.preferUidPrefix!)) &&
        !lockedMatch?.uid.startsWith(opts!.preferUidPrefix!);

      if (lockedMatch && !shouldPreferPin) {
        if (!lockedMatch.backdropUrl || !lockedMatch.synopsis) {
          const tr = await getStreamingTrailerForMovie({
            tmdbId: lockedMatch.tmdbId,
            title: lockedMatch.title,
            year: lockedMatch.releaseYear,
            includeLab,
            skipRemoteIfCoolingDown: true,
          }).catch(() => null);
          if (tr && !tr.lockedByCapsule) {
            return {
              ...lockedMatch,
              tmdbId: lockedMatch.tmdbId || tr.tmdbId || null,
              backdropUrl: lockedMatch.backdropUrl || tr.backdropUrl || null,
              synopsis: lockedMatch.synopsis || tr.overview || null,
            };
          }
        }
        return lockedMatch;
      }
    }

    const picked = await pickWithTrailer(cleanCands);
    if (picked) {
      heroDailyLockCache?.picksBySlot.set(
        slotKey,
        picked.tmdbId ? `tmdb:${Number(picked.tmdbId)}` : picked.uid
      );
    }
    return picked;
  };

  // Slide 1: Filme aleatório (seed diário) da Sessão Secreta
  const heroSecretPick = await pickHeroSlot(
    'secret',
    seededShuffle(
      secretItems.filter((it) => it.posterUrl && !it.capsuleLocked),
      `${dailySeedKey}:heroSecret`
    )
  );
  if (heroSecretPick) {
    pushHeroSlide({
      id: `hero_secret_${heroSecretPick.uid}`,
      eyebrow: '🎲 Sessão Secreta de Hoje',
      eyebrowAccent: 'fuchsia',
      headlineNote:
        heroSecretPick.connections.map((c) => c.label).slice(0, 2).join(' • ') ||
        'Sorteado da sua fila de filmes para assistir',
      movie: heroSecretPick,
    });
  }

  // Slide 2: Um filme da Quimera (prioriza filme travado pelo usuário na Quimera!)
  const otherChimeraItems = chimeraItems.filter((it) => !it.uid.startsWith('chimera_pinned_'));
  const orderedHeroChimeraCandidates = [
    ...seededShuffle(pinnedChimeraItems, `${dailySeedKey}:heroChimeraPinned`),
    ...seededShuffle(otherChimeraItems, `${dailySeedKey}:heroChimera`),
  ];
  const heroChimeraPick = await pickHeroSlot('chimera', orderedHeroChimeraCandidates, {
    preferUidPrefix: 'chimera_pinned_',
  });
  if (heroChimeraPick) {
    const isPinnedHero = heroChimeraPick.uid.startsWith('chimera_pinned_');
    pushHeroSlide({
      id: `hero_chimera_${heroChimeraPick.uid}`,
      eyebrow: isPinnedHero ? '📌 Alvo Travado na Quimera' : '🧬 Quimera de Hoje',
      eyebrowAccent: 'emerald',
      headlineNote:
        heroChimeraPick.connections[0]?.detail || 'Completa um contrato ativo da Quimera Cinéfila',
      movie: heroChimeraPick,
    });
  }

  // Slide 3: Um filme parecido com um filme nota > 9 do catálogo (substituindo "Seu DNA")
  const heroHighRatedPick = await pickHeroSlot('high_rated', highRatedItems);
  if (heroHighRatedPick) {
    pushHeroSlide({
      id: `hero_high_rated_${heroHighRatedPick.uid}`,
      eyebrow: discoveryCache?.seedTitle
        ? `⭐ Nota ${highRatedSeedRatingLabel} • Parecido com "${discoveryCache.seedTitle}"`
        : '⭐ Parecido com Nota 9+',
      eyebrowAccent: 'amber',
      headlineNote: discoveryCache?.seedTitle
        ? `Recomendado porque lembra "${discoveryCache.seedTitle}" (sua nota ${highRatedSeedRatingLabel})`
        : 'Recomendado a partir de um dos seus filmes com nota acima de 9',
      movie: heroHighRatedPick,
    });
  }

  // Slide 4: Um filme parecido com o último filme assistido
  const heroLastSimilarPick = await pickHeroSlot('last', lastMovieSimilarItems);
  if (heroLastSimilarPick) {
    pushHeroSlide({
      id: `hero_last_${heroLastSimilarPick.uid}`,
      eyebrow: `🎬 Parecido com "${latestWatchedMovie?.title || 'Seu Último Filme'}"`,
      eyebrowAccent: 'rose',
      headlineNote: 'Recomendado na sequência do último filme que você cadastrou',
      movie: heroLastSimilarPick,
    });
  }

  // Slide 5: Um filme da Constelação (Observatório Astral)
  const heroConstPick = await pickHeroSlot(
    'const',
    seededShuffle(constellationItems, `${dailySeedKey}:heroConst`)
  );
  if (heroConstPick) {
    pushHeroSlide({
      id: `hero_const_${heroConstPick.uid}`,
      eyebrow: '🔭 Constelação de Hoje',
      eyebrowAccent: 'cyan',
      headlineNote:
        heroConstPick.connections[0]?.detail || 'Acenda mais uma estrela no Observatório Astral',
      movie: heroConstPick,
    });
  }

  // Slide 6: Um filme da Estante Física ainda não assistido
  const heroShelfPick = await pickHeroSlot(
    'shelf',
    seededShuffle(
      physicalShelfItems.filter((it) => it.posterUrl && !it.capsuleLocked),
      `${dailySeedKey}:heroShelf`
    )
  );
  if (heroShelfPick) {
    pushHeroSlide({
      id: `hero_shelf_${heroShelfPick.uid}`,
      eyebrow: '💿 Estante Física • Disco de Hoje',
      eyebrowAccent: 'sky',
      headlineNote:
        heroShelfPick.connections.find((c) => c.kind === 'physical_shelf')?.detail ||
        'Edição da sua Estante Física que você ainda não assistiu',
      movie: heroShelfPick,
    });
  }

  // Slide 7: 1 filme sorteado de uma Tag temática diferente da fileira
  const heroTagInfo = discoveryCache?.chosenHeroTag || null;
  const heroTagSlug = heroTagInfo
    ? normalizeCompareText(heroTagInfo.tag).replace(/\s+/g, '_')
    : 'tag';
  const heroTagItems = heroTagInfo
    ? buildTmdbItems(
        seededShuffle(discoveryCache?.heroTagDiscoveries || [], `${dailySeedKey}:heroTagList`),
        `tag_hero_${heroTagSlug}`,
        'tag_discovery',
        `${heroTagInfo.icon} Tag: ${heroTagInfo.tag}`,
        `Descobrir filme da tag "${heroTagInfo.tag}"`,
        heroTagInfo.accent,
        'catalog',
        'movies',
        [],
        'tag',
        8,
        [heroTagInfo.tag]
      )
    : [];
  const heroTagPick = await pickHeroSlot('tag', heroTagItems);
  if (heroTagPick && heroTagInfo) {
    pushHeroSlide({
      id: `hero_tag_${heroTagPick.uid}`,
      eyebrow: `${heroTagInfo.icon} Tag do Dia: ${heroTagInfo.tag}`,
      eyebrowAccent: heroTagInfo.accent,
      headlineNote: `1 filme sorteado com a tag temática "${heroTagInfo.tag}" do seu Catálogo`,
      movie: heroTagPick,
    });
  }

  // Slide 8: 1 filme do Brasil sorteado para o Destaque Principal
  const brazilPoolMerged: any[] = [];
  const seenBrPoolIds = new Set<number>();
  for (const row of brazilPoolRes.rows || []) {
    const rid = Number(row.id);
    if (seenBrPoolIds.has(rid)) continue;
    const countries: string[] = Array.isArray(row.resolved_json?.countries)
      ? row.resolved_json.countries
      : [];
    if (!countries.some((c) => normalizeCompareText(c) === 'brasil')) continue;
    seenBrPoolIds.add(rid);
    brazilPoolMerged.push(row);
  }

  const brazilFromPool = seededShuffle(brazilPoolMerged, `${dailySeedKey}:brPool`)
    .slice(0, 10)
    .map((row) => {
      const resMv = row.resolved_json || null;
      return enrichStreamingItem({
        uid: `br_pool_${row.id}`,
        tmdbId: resMv?.tmdb_id ? Number(resMv.tmdb_id) : row.tmdb_id ? Number(row.tmdb_id) : null,
        movieId: null,
        title: resMv?.title || row.cleaned_title || row.raw_title,
        originalTitle: resMv?.original_title || null,
        releaseYear: resMv?.release_year ?? row.release_year ?? null,
        runtime: resMv?.runtime || null,
        posterUrl: resMv?.poster_url || null,
        backdropUrl: toTmdbImageUrl(resMv?.raw_api_data?.tmdb?.backdrop_path, 'w1280'),
        synopsis: resMv?.synopsis || null,
        genres: Array.isArray(resMv?.genres) ? resMv.genres : [],
        tags: [],
        countries: ['Brasil'],
        directors: Array.isArray(resMv?.directors) ? resMv.directors : [],
        studios: Array.isArray(resMv?.studios) ? resMv.studios : [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: resMv?.imdb_rating ?? null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'brazil_tmdb',
        actionHint: 'Assistir Cinema Brasileiro',
        synergyScore: 0,
        connections: [
          {
            kind: 'secret_draw',
            label: '🇧🇷 Brasil • Na Sua Fila',
            detail: 'Filme brasileiro da sua lista pessoal',
            tabTarget: 'guilda',
            scopeTarget: 'secret_draw',
            accent: 'emerald',
          },
        ],
      });
    });

  const brazilFromTmdb = buildTmdbItems(
    discoveryCache?.brazilDiscoveries || [],
    'br_tmdb',
    'brazil_tmdb',
    '🇧🇷 Cinema Brasileiro',
    'Descobrir filme brasileiro',
    'emerald',
    'catalog',
    'movies',
    ['Brasil'],
    undefined,
    10
  );

  const brazilCombined: StreamingMovieItem[] = [];
  const seenBrKeys = new Set<string>();
  const maxBrLen = Math.max(brazilFromPool.length, brazilFromTmdb.length);
  for (let i = 0; i < maxBrLen && brazilCombined.length < 10; i += 1) {
    for (const srcList of [brazilFromPool, brazilFromTmdb]) {
      const item = srcList[i];
      if (!item) continue;
      const k = item.tmdbId ? `tmdb_${item.tmdbId}` : `${normalizeCompareText(item.title)}::${item.releaseYear ?? -1}`;
      if (seenBrKeys.has(k)) continue;
      seenBrKeys.add(k);
      brazilCombined.push(item);
      if (brazilCombined.length >= 10) break;
    }
  }

  const heroBrazilPick = await pickHeroSlot(
    'brazil',
    seededShuffle(brazilCombined, `${dailySeedKey}:heroBrazil`)
  );
  if (heroBrazilPick) {
    pushHeroSlide({
      id: `hero_brazil_${heroBrazilPick.uid}`,
      eyebrow: '🇧🇷 Filmes do Brasil',
      eyebrowAccent: 'emerald',
      headlineNote:
        heroBrazilPick.connections
          .filter((c) => !String(c.label || '').includes('🇧🇷'))
          .map((c) => c.label)
          .slice(0, 2)
          .join(' • ') ||
        'Destaque do cinema brasileiro selecionado especialmente para hoje',
      movie: heroBrazilPick,
    });
  }

  // Build dos 15 filmes da fileira "Meu DNA" + 1 filme exclusivo no Hero Banner
  const buildDnaItems = (
    rawList: any[],
    prefix: string,
    maxItems: number,
    excludeTmdbIds?: Set<number>
  ) => {
    const out: StreamingMovieItem[] = [];
    const seen = new Set<number>();
    for (const raw of rawList || []) {
      if (!raw?.id || !raw?.poster_path) continue;
      const tid = Number(raw.id);
      if (seen.has(tid) || (excludeTmdbIds && excludeTmdbIds.has(tid))) continue;
      const yr = parseYear(raw.release_date);
      if (isAlreadyWatched(tid, raw.title, raw.original_title, yr)) continue;
      seen.add(tid);

      const baseItem = mapTmdbRawToItem(raw, {
        uidPrefix: prefix,
        primarySource: 'meu_dna',
        actionHint: 'Descoberta do seu DNA cinematográfico',
        countries: Array.isArray(raw.countries) ? raw.countries : [],
        tags: [],
        extraConnections: [
          {
            kind: 'taste',
            label: '🧬 Meu DNA',
            detail: 'Sorteado a partir dos seus parâmetros favoritos',
            tabTarget: 'catalog',
            scopeTarget: 'movies',
            accent: 'purple',
          },
        ],
      });
      if (raw.runtime != null) baseItem.runtime = Number(raw.runtime);
      if (raw.isShort) baseItem.isShort = true;
      baseItem.dnaMystery = true;
      out.push(enrichStreamingItem(baseItem));
      if (out.length >= maxItems) break;
    }
    return out;
  };

  const meuDnaRowItems = buildDnaItems(
    discoveryCache?.dnaRowDiscoveries || [],
    'dna_row',
    15
  );
  const dnaRowTmdbIds = new Set<number>(
    meuDnaRowItems.map((it) => Number(it.tmdbId || 0)).filter(Boolean)
  );
  const heroDnaCandidates = buildDnaItems(
    discoveryCache?.dnaHeroDiscoveries || [],
    'dna_hero',
    10,
    dnaRowTmdbIds
  );

  // Slide 9: 1 filme exclusivo de Meu DNA no Hero Banner (sem revelar qual tema ou estrela originou)
  const heroDnaPick = await pickHeroSlot(
    'dna',
    seededShuffle(heroDnaCandidates, `${dailySeedKey}:heroDna`)
  );
  if (heroDnaPick) {
    pushHeroSlide({
      id: `hero_dna_${heroDnaPick.uid}`,
      eyebrow: '🧬 Meu DNA',
      eyebrowAccent: 'purple',
      headlineNote: 'Descoberta sorteada especialmente a partir do seu DNA cinematográfico',
      movie: heroDnaPick,
    });
  }

  // =========================================================================
  // METADE 1 — FILEIRAS NA ORDEM PEDIDA PELO USUÁRIO
  // =========================================================================
  const watchNextRows: StreamingCarouselRow[] = [];

  // 0. FIXADOS PELO USUÁRIO (sempre no topo de "O Que Assistir Hoje")
  const pinnedWatchItems: StreamingMovieItem[] = activePinnedRows.map((prow) => {
    const snap = prow.item_snapshot && typeof prow.item_snapshot === 'object' ? prow.item_snapshot : {};
    return enrichStreamingItem({
      uid: `pinned_${prow.id}`,
      tmdbId: prow.tmdb_id ? Number(prow.tmdb_id) : null,
      movieId: null,
      title: String(prow.title || 'Filme Fixado'),
      originalTitle: prow.original_title ? String(prow.original_title) : null,
      releaseYear: prow.release_year != null ? Number(prow.release_year) : null,
      runtime: snap.runtime != null ? Number(snap.runtime) : null,
      posterUrl: prow.poster_url ? String(prow.poster_url) : null,
      backdropUrl: prow.backdrop_url ? String(prow.backdrop_url) : null,
      synopsis: prow.synopsis ? String(prow.synopsis) : null,
      genres: Array.isArray(snap.genres) ? snap.genres : [],
      tags: Array.isArray(snap.tags) ? snap.tags : [],
      countries: Array.isArray(snap.countries) ? snap.countries : [],
      directors: Array.isArray(snap.directors) ? snap.directors : [],
      studios: Array.isArray(snap.studios) ? snap.studios : [],
      platform: null,
      audioType: null,
      userRating: null,
      imdbRating: snap.imdbRating != null ? Number(snap.imdbRating) : null,
      metacriticScore: null,
      rottenTomatoesScore: null,
      voteAverage: snap.voteAverage != null ? Number(snap.voteAverage) : null,
      watched: false,
      capsuleLocked: false,
      trailerLocked: false,
      capsuleMeta: null,
      primarySource: (snap.primarySource as any) || 'catalog',
      actionHint: snap.actionHint ? String(snap.actionHint) : 'Fixado para assistir depois',
      synergyScore: 0,
      connections: Array.isArray(snap.connections) ? snap.connections : [],
      isPinned: true,
      pinKey: String(prow.pin_key),
      pinnedAt: prow.pinned_at ? new Date(prow.pinned_at).toISOString() : null,
    });
  });

  // 1. ASSISTIR HOJE — MIX DO SEU UNIVERSO (Todos os Fixados sempre em primeiro fora do teto + até 25 aleatórios)
  const allowInWatchTodayMix = (it: StreamingMovieItem) =>
    !it.capsuleLocked || it.capsuleMeta?.vaultEra === 'past';

  const getMixDedupKey = (cand: StreamingMovieItem) =>
    cand.tmdbId
      ? `tmdb_${cand.tmdbId}`
      : `${normalizeCompareText(cand.title)}::${cand.releaseYear ?? -1}`;

  const pinnedMixItems: StreamingMovieItem[] = [];
  const seenMixIds = new Set<string>();
  for (const pinnedItem of [...pinnedWatchItems, ...pinnedChimeraItems]) {
    const dk = getMixDedupKey(pinnedItem);
    if (seenMixIds.has(dk)) continue;
    seenMixIds.add(dk);
    pinnedMixItems.push(pinnedItem);
  }

  const rawMixBuckets: StreamingMovieItem[][] = [
    seededShuffle(secretItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixSecret`),
    seededShuffle(physicalShelfItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixShelf`),
    seededShuffle(constellationItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixConst`),
    seededShuffle(universeItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixUni`),
    seededShuffle(capsuleItems, `${dailySeedKey}:mixCapPast`),
  ].filter((b) => b.length > 0);
  const mixBuckets = seededShuffle(rawMixBuckets, `${dailySeedKey}:mixBuckets`);

  const WATCH_TODAY_MIX_LIMIT = 25;
  const dailyMixCore: StreamingMovieItem[] = [];
  const maxBucketLen = mixBuckets.reduce((m, b) => Math.max(m, b.length), 0);
  for (let cursor = 0; cursor < maxBucketLen && dailyMixCore.length < WATCH_TODAY_MIX_LIMIT; cursor += 1) {
    for (const bucket of mixBuckets) {
      if (cursor >= bucket.length) continue;
      const cand = bucket[cursor];
      const dedupKey = getMixDedupKey(cand);
      if (!seenMixIds.has(dedupKey)) {
        seenMixIds.add(dedupKey);
        dailyMixCore.push(cand);
        if (dailyMixCore.length >= WATCH_TODAY_MIX_LIMIT) break;
      }
    }
  }
  const watchTodayMix = [
    ...pinnedMixItems,
    ...seededShuffle(dailyMixCore, `${dailySeedKey}:mixCoreOrder`),
  ];

  if (watchTodayMix.length > 0) {
    watchNextRows.push({
      id: 'assistir_hoje_mix',
      section: 'watch_next',
      title: 'Assistir Hoje • Mix do Seu Universo',
      subtitle:
        'Seus Fixados sempre nos primeiros lugares (sem contar no teto de 25) + mistura do dia com 25 de Sessão Secreta, Quimeras fixadas, Estante Física (💿), Constelação, Sagas e Cofre do Passado (travado)',
      icon: '✨',
      accent: 'fuchsia',
      moodTags:
        pinnedMixItems.length > 0
          ? ['all', 'queue', 'pinned', 'missions']
          : ['all', 'queue', 'missions'],
      items: watchTodayMix,
    });
  }

  // 2. MEU DNA (logo após o Álbum da Fama — teto 15: 10 temáticos + 5 misturas)
  if (meuDnaRowItems.length > 0) {
    watchNextRows.push({
      id: 'meu_dna',
      section: 'watch_next',
      title: 'Meu DNA',
      subtitle: 'Seleção sorteada dos seus temas, estúdios e estrelas favoritos (10 temáticos + 5 misturas)',
      icon: '🧬',
      accent: 'purple',
      moodTags: ['all', 'dna', 'taste', 'discovery'],
      items: meuDnaRowItems,
    });
  }

  // 3. QUASE LÁ • FALTA 1 FILME! (Sagas, Álbum da Fama, Constelações & Boxes da Estante a 1–2 passos de concluir — teto 10)
  const buildAlmostCompleteRowItems = (): StreamingMovieItem[] => {
    const p1Sagas: StreamingMovieItem[] = [];
    const p2Sagas: StreamingMovieItem[] = [];
    for (const saga of universeCodexRes?.sagas || []) {
      if (saga.isCompleted || Number(saga.watchedCount || 0) <= 0) continue;
      const missingMovies = (saga.movies || []).filter(
        (m: any) => !m.watched && !isAlreadyWatched(m.tmdbId ? Number(m.tmdbId) : null, m.title, m.originalTitle, m.year)
      );
      if (missingMovies.length !== 1 && missingMovies.length !== 2) continue;
      const rem = missingMovies.length;
      const targetMv = missingMovies[0];
      const enriched = enrichStreamingItem({
        uid: `almost_uni_${saga.id}_${targetMv.order}`,
        tmdbId: (targetMv as any).tmdbId ? Number((targetMv as any).tmdbId) : null,
        movieId: null,
        title: targetMv.title,
        originalTitle: targetMv.originalTitle || null,
        releaseYear: targetMv.year || null,
        runtime: null,
        posterUrl: targetMv.posterUrl || null,
        backdropUrl: null,
        synopsis: null,
        genres: [],
        tags: [],
        countries: [],
        directors: [],
        studios: [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'universe',
        actionHint: rem === 1 ? `Falta só ESTE filme para 100% da saga!` : `Faltam ${rem} filmes para fechar a saga`,
        synergyScore: 0,
        connections: [
          {
            kind: 'universe',
            label: `🎯 Falta ${rem} • ${saga.title}`,
            detail: `${saga.watchedCount}/${saga.totalCount} concluídos • Fecha 100% da saga`,
            tabTarget: 'catalog',
            scopeTarget: 'universes',
            accent: 'indigo',
          },
        ],
      });
      if (enriched.capsuleLocked) continue;
      (rem === 1 ? p1Sagas : p2Sagas).push(enriched);
    }

    const resolveAlbumScopeLocal = (k: WalkStarKind): 'actors' | 'directors' | 'dubladores' | 'composers' =>
      k === 'director' ? 'directors' : k === 'dublador' ? 'dubladores' : k === 'composer' ? 'composers' : 'actors';

    const p1Walk: StreamingMovieItem[] = [];
    const p2Walk: StreamingMovieItem[] = [];
    const seenWalkTargetStarIds = new Set<string>();
    for (const entry of walkAlbumIndexes.indexedEntries) {
      if (seenWalkTargetStarIds.has(entry.targetStarId)) continue;
      const ws = walkSummaryById.get(entry.targetStarId);
      if (!ws || Number(ws.watchedCount || 0) <= 0 || entry.credits.length === 0) continue;
      const nextTarget = resolveNextRankTarget({
        watchedCount: Number(ws.watchedCount || 0),
        ceiling: Number(ws.ceiling || 0),
        rpgRank: String(ws.rpgRank || 'E'),
        kind: entry.kind,
        isNewEraVisionary: Boolean(ws.isNewEraVisionary ?? entry.isNewEraVisionary),
      });
      if (nextTarget.filmsToNextRank !== 1 && nextTarget.filmsToNextRank !== 2) continue;

      let chosenCredit: any = null;
      for (const req of entry.curatedReqs || []) {
        const cleanReq = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
        const patSet = new Set((req.patterns || [cleanReq]).map((p: string) => normalizeCompareText(p)));
        const hit = entry.credits.find(
          (c: any) =>
            c?.poster_path &&
            c?.id &&
            (patSet.has(normalizeCompareText(c.title)) || patSet.has(normalizeCompareText(c.original_title))) &&
            !isAlreadyWatched(Number(c.id), c.title, c.original_title, c.release_year) &&
            !findMatchingLockedCapsule({ tmdbId: Number(c.id), title: c.title, originalTitle: c.original_title, releaseYear: c.release_year }, lockedIndex)
        );
        if (hit) {
          chosenCredit = hit;
          break;
        }
      }
      if (!chosenCredit) {
        chosenCredit = [...entry.credits]
          .filter(
            (c: any) =>
              c?.poster_path &&
              c?.id &&
              !isAlreadyWatched(Number(c.id), c.title, c.original_title, c.release_year) &&
              !findMatchingLockedCapsule({ tmdbId: Number(c.id), title: c.title, originalTitle: c.original_title, releaseYear: c.release_year }, lockedIndex)
          )
          .sort((a: any, b: any) => Number(b.vote_count || 0) - Number(a.vote_count || 0))[0];
      }
      if (!chosenCredit) continue;

      seenWalkTargetStarIds.add(entry.targetStarId);
      const rem = nextTarget.filmsToNextRank;
      const targetRankStr = nextTarget.nextRankIsExtraStar ? '+1 ★ Extra' : `Rank ${nextTarget.nextRank}`;
      const enriched = enrichStreamingItem({
        uid: `almost_walk_${entry.entryId}_${chosenCredit.id}`,
        tmdbId: Number(chosenCredit.id),
        movieId: null,
        title: String(chosenCredit.title || chosenCredit.original_title || 'Filme'),
        originalTitle: chosenCredit.original_title || null,
        releaseYear: chosenCredit.release_year || null,
        runtime: null,
        posterUrl: toTmdbImageUrl(chosenCredit.poster_path, 'w500'),
        backdropUrl: toTmdbImageUrl(chosenCredit.backdrop_path, 'w1280'),
        synopsis: null,
        genres: Array.isArray(chosenCredit.genre_ids)
          ? chosenCredit.genre_ids.map((gid: number) => TMDB_GENRE_ID_TO_PT[Number(gid)]).filter(Boolean)
          : [],
        tags: [],
        countries: [],
        directors: entry.kind === 'director' ? [entry.name] : [],
        studios: [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: chosenCredit.vote_average ? Number(Number(chosenCredit.vote_average).toFixed(1)) : null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'walk_of_fame',
        actionHint: `Falta ${rem} para ${targetRankStr} de ${entry.name}`,
        synergyScore: 0,
        connections: [
          {
            kind: 'walk_of_fame',
            label: `⭐ Falta ${rem} • ${entry.name}`,
            detail: `Sobe para ${targetRankStr} (${ws.watchedCount}/${ws.ceiling} filmes)`,
            tabTarget: 'walk_of_fame',
            scopeTarget: resolveAlbumScopeLocal(entry.kind),
            accent: 'amber',
          },
        ],
      });
      if (enriched.capsuleLocked) continue;
      (rem === 1 ? p1Walk : p2Walk).push(enriched);
    }

    const p1Obs: StreamingMovieItem[] = [];
    const p2Obs: StreamingMovieItem[] = [];
    for (const c of observatoryStatusRes?.constellations || []) {
      const movieStars = (Array.isArray(c.stars) ? c.stars : []).filter((s: any) => s.role === 'movie');
      const watchedAny = movieStars.some((s: any) => s.watched || s.catalogWatched);
      if (!watchedAny) continue;
      const unwatchedStars = movieStars.filter(
        (s: any) =>
          !s.watched &&
          !s.catalogWatched &&
          !isAlreadyWatched(null, s.title || s.starName, s.originalTitle, s.year)
      );
      if (unwatchedStars.length !== 1 && unwatchedStars.length !== 2) continue;
      const rem = unwatchedStars.length;
      const node = unwatchedStars[0];
      const safeTitle = String(node.title || node.originalTitle || node.starName || 'Estrela');
      const enriched = enrichStreamingItem({
        uid: `almost_obs_${c.id}_${node.nodeIndex ?? 0}`,
        tmdbId: null,
        movieId: null,
        title: safeTitle,
        originalTitle: node.originalTitle || null,
        releaseYear: node.year || null,
        runtime: null,
        posterUrl: node.posterUrl || null,
        backdropUrl: null,
        synopsis: null,
        genres: [],
        tags: [],
        countries: [],
        directors: [],
        studios: [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'observatory',
        actionHint: `Falta ${rem} estrela para fechar ${c.name}`,
        synergyScore: 0,
        connections: [
          {
            kind: 'observatory',
            label: `${c.symbol || '🔭'} Falta ${rem} • ${c.name}`,
            detail: `${node.starName || 'Estrela final'} • Ilumina 100% da constelação`,
            tabTarget: 'guilda',
            scopeTarget: 'observatory',
            accent: 'cyan',
          },
        ],
      });
      if (enriched.capsuleLocked) continue;
      (rem === 1 ? p1Obs : p2Obs).push(enriched);
    }

    const p1Boxes: StreamingMovieItem[] = [];
    const p2Boxes: StreamingMovieItem[] = [];
    for (const row of physicalShelfRes.rows || []) {
      const films: any[] = Array.isArray(row.films_json) ? row.films_json : [];
      if (films.length <= 1) continue;
      let watchedInBox = 0;
      const missingInBox: any[] = [];
      for (const f of films) {
        if (!f?.title) continue;
        if (isAlreadyWatched(f.tmdbId ? Number(f.tmdbId) : null, f.title, f.originalTitle, f.releaseYear)) {
          watchedInBox += 1;
        } else {
          missingInBox.push(f);
        }
      }
      if (watchedInBox <= 0 || (missingInBox.length !== 1 && missingInBox.length !== 2)) continue;
      const rem = missingInBox.length;
      const f = missingInBox[0];
      const enriched = enrichStreamingItem({
        uid: `almost_box_${row.id}_${f.tmdbId || normalizeCompareText(f.title).slice(0, 14)}`,
        tmdbId: f.tmdbId ? Number(f.tmdbId) : null,
        movieId: null,
        title: String(f.title),
        originalTitle: f.originalTitle || null,
        releaseYear: f.releaseYear ?? null,
        runtime: f.runtime ?? null,
        posterUrl: f.posterUrl || null,
        backdropUrl: f.backdropUrl || null,
        synopsis: f.overview || null,
        genres: Array.isArray(f.genres) ? f.genres : [],
        tags: [],
        countries: Array.isArray(f.countries) ? f.countries : [],
        directors: Array.isArray(f.directors) ? f.directors : [],
        studios: Array.isArray(f.studios) ? f.studios : [],
        platform: null,
        audioType: null,
        userRating: null,
        imdbRating: null,
        metacriticScore: null,
        rottenTomatoesScore: null,
        voteAverage: f.voteAverage != null ? Number(f.voteAverage) : null,
        watched: false,
        capsuleLocked: false,
        trailerLocked: false,
        capsuleMeta: null,
        primarySource: 'physical_shelf',
        actionHint: `Falta ${rem} para fechar ${row.display_title}`,
        synergyScore: 0,
        connections: [
          {
            kind: 'physical_shelf',
            label: `💿 Falta ${rem} • ${row.display_title}`,
            detail: `${watchedInBox}/${films.length} vistos • Completa o box da Estante`,
            tabTarget: 'home',
            scopeTarget: 'physical_shelf',
            accent: 'sky',
          },
        ],
      });
      if (enriched.capsuleLocked) continue;
      (rem === 1 ? p1Boxes : p2Boxes).push(enriched);
    }

    const out: StreamingMovieItem[] = [];
    const seenKeys = new Set<string>();
    const pushBucketsInterleaved = (buckets: StreamingMovieItem[][]) => {
      const shuffled = buckets.filter((b) => b.length > 0);
      const maxL = shuffled.reduce((m, b) => Math.max(m, b.length), 0);
      for (let i = 0; i < maxL && out.length < 10; i += 1) {
        for (const b of shuffled) {
          const it = b[i];
          if (!it) continue;
          const k = it.tmdbId ? `tmdb_${it.tmdbId}` : `${normalizeCompareText(it.title)}::${it.releaseYear ?? -1}`;
          if (seenKeys.has(k)) continue;
          seenKeys.add(k);
          out.push(it);
          if (out.length >= 10) break;
        }
      }
    };

    pushBucketsInterleaved([
      seededShuffle(p1Sagas, `${dailySeedKey}:almostSagas1`),
      seededShuffle(p1Walk, `${dailySeedKey}:almostWalk1`),
      seededShuffle(p1Obs, `${dailySeedKey}:almostObs1`),
      seededShuffle(p1Boxes, `${dailySeedKey}:almostBoxes1`),
    ]);
    if (out.length < 10) {
      pushBucketsInterleaved([
        seededShuffle(p2Sagas, `${dailySeedKey}:almostSagas2`),
        seededShuffle(p2Walk, `${dailySeedKey}:almostWalk2`),
        seededShuffle(p2Obs, `${dailySeedKey}:almostObs2`),
        seededShuffle(p2Boxes, `${dailySeedKey}:almostBoxes2`),
      ]);
    }
    return out;
  };

  const almostCompleteItems = buildAlmostCompleteRowItems();
  if (almostCompleteItems.length > 0) {
    watchNextRows.push({
      id: 'quase_la_falta_um',
      section: 'watch_next',
      title: 'Quase Lá • Falta 1 Filme!',
      subtitle: 'Sagas do Códice, Ranks do Álbum da Fama, Constelações e Boxes da Estante a 1 passo de concluir',
      icon: '🎯',
      accent: 'indigo',
      moodTags: ['all', 'missions', 'queue'],
      portalTab: 'catalog',
      portalScope: 'universes',
      portalLabel: 'Ver Códice',
      items: almostCompleteItems,
    });
  }

  // 3. PAÍS QUE VOCÊ AINDA NÃO TEM (Desafio 195)
  if (discoveryCache?.chosenCountry) {
    const cInfo = discoveryCache.chosenCountry;
    const countryItems: StreamingMovieItem[] = [];
    const seenCKeys = new Set<string>();

    if (cInfo.wishlist?.title && !isAlreadyWatched(cInfo.wishlist.tmdb_id, cInfo.wishlist.title, null, cInfo.wishlist.year)) {
      const w = cInfo.wishlist;
      const k = w.tmdb_id ? `tmdb_${w.tmdb_id}` : `${normalizeCompareText(w.title)}::${w.year ?? -1}`;
      seenCKeys.add(k);
      countryItems.push(
        enrichStreamingItem({
          uid: `country_wish_${cInfo.code}`,
          tmdbId: w.tmdb_id ? Number(w.tmdb_id) : null,
          movieId: null,
          title: w.title,
          originalTitle: null,
          releaseYear: w.year ? Number(w.year) : null,
          runtime: null,
          posterUrl: w.poster_url || null,
          backdropUrl: null,
          synopsis: w.notes || null,
          genres: [],
          tags: [],
          countries: [cInfo.name],
          directors: w.director ? [w.director] : [],
          studios: [],
          platform: null,
          audioType: null,
          userRating: null,
          imdbRating: null,
          metacriticScore: null,
          rottenTomatoesScore: null,
          voteAverage: null,
          watched: false,
          capsuleLocked: false,
          trailerLocked: false,
          capsuleMeta: null,
          primarySource: 'world_wishlist',
          actionHint: `Conquistar ${cInfo.name}`,
          synergyScore: 0,
          connections: [
            {
              kind: 'world_195',
              label: `🎯 Wishlist: ${cInfo.name}`,
              detail: 'Seu filme-alvo salvo no Desafio 195',
              tabTarget: 'home',
              scopeTarget: 'challenge',
              accent: 'emerald',
            },
          ],
        })
      );
    }

    const cTmdbItems = buildTmdbItems(
      discoveryCache.countryDiscoveries || [],
      `country_${cInfo.code}`,
      'country_discovery',
      `🌍 Conquista ${cInfo.name}`,
      `Destravar ${cInfo.name} no Desafio 195`,
      'emerald',
      'home',
      'challenge',
      [cInfo.name],
      undefined,
      10
    );
    for (const it of cTmdbItems) {
      if (countryItems.length >= 10) break;
      const k = it.tmdbId ? `tmdb_${it.tmdbId}` : `${normalizeCompareText(it.title)}::${it.releaseYear ?? -1}`;
      if (seenCKeys.has(k)) continue;
      seenCKeys.add(k);
      countryItems.push(it);
    }

    if (countryItems.length > 0) {
      watchNextRows.push({
        id: 'pais_inedito',
        section: 'watch_next',
        title: `País Ainda Não Conquistado: ${cInfo.name}`,
        subtitle: `Explore filmes de ${cInfo.name} (${cInfo.region || 'Desafio 195'}) para conquistar este território no Globo 3D`,
        icon: '🌍',
        accent: 'emerald',
        moodTags: ['all', 'missions', 'discovery'],
        portalTab: 'home',
        portalScope: 'challenge',
        portalLabel: 'Abrir Desafio 195',
        badgeTag: cInfo.code,
        items: countryItems,
      });
    }
  }

  // 4. ANO QUE VOCÊ AINDA NÃO DESCOBRIU (Máquina do Tempo)
  if (discoveryCache?.chosenYear) {
    const yInfo = discoveryCache.chosenYear;
    const yearItems: StreamingMovieItem[] = [];
    const seenYKeys = new Set<string>();

    if (yInfo.wishlist?.title && !isAlreadyWatched(null, yInfo.wishlist.title, null, yInfo.year)) {
      const w = yInfo.wishlist;
      const k = `${normalizeCompareText(w.title)}::${yInfo.year}`;
      seenYKeys.add(k);
      yearItems.push(
        enrichStreamingItem({
          uid: `year_wish_${yInfo.year}`,
          tmdbId: null,
          movieId: null,
          title: w.title,
          originalTitle: null,
          releaseYear: yInfo.year,
          runtime: null,
          posterUrl: w.poster_url || null,
          backdropUrl: null,
          synopsis: w.notes || null,
          genres: [],
          tags: [],
          countries: [],
          directors: w.director ? [w.director] : [],
          studios: [],
          platform: null,
          audioType: null,
          userRating: null,
          imdbRating: null,
          metacriticScore: null,
          rottenTomatoesScore: null,
          voteAverage: null,
          watched: false,
          capsuleLocked: false,
          trailerLocked: false,
          capsuleMeta: null,
          primarySource: 'time_machine_wishlist',
          actionHint: `Desbloquear ${yInfo.year}`,
          synergyScore: 0,
          connections: [
            {
              kind: 'time_machine',
              label: `⏳ Alvo ${yInfo.year}`,
              detail: `+${yInfo.xpReward} XP na Máquina do Tempo`,
              tabTarget: 'retrospective',
              scopeTarget: 'time_machine',
              accent: 'cyan',
            },
          ],
        })
      );
    }

    const yTmdbItems = buildTmdbItems(
      discoveryCache.yearDiscoveries || [],
      `year_${yInfo.year}`,
      'year_discovery',
      `⏳ Desbloqueia ${yInfo.year}`,
      `Preencher ano ${yInfo.year} (+${yInfo.xpReward} XP)`,
      'cyan',
      'retrospective',
      'time_machine',
      [],
      'time_machine',
      10
    );
    for (const it of yTmdbItems) {
      if (yearItems.length >= 10) break;
      const k = it.tmdbId ? `tmdb_${it.tmdbId}` : `${normalizeCompareText(it.title)}::${it.releaseYear ?? -1}`;
      if (seenYKeys.has(k)) continue;
      seenYKeys.add(k);
      yearItems.push(it);
    }

    if (yearItems.length > 0) {
      watchNextRows.push({
        id: 'ano_inedito',
        section: 'watch_next',
        title: `Ano Ainda Não Descoberto: ${yInfo.year}`,
        subtitle: `Lançamentos de ${yInfo.year} (+${yInfo.xpReward} XP) para preencher este marco na Máquina do Tempo`,
        icon: '⏳',
        accent: 'cyan',
        moodTags: ['all', 'missions', 'discovery'],
        portalTab: 'retrospective',
        portalScope: 'time_machine',
        portalLabel: 'Abrir Máquina do Tempo',
        items: yearItems,
      });
    }
  }

  // 5. DISTRIBUIDORA / ESTÚDIO ALEATÓRIO (A24, Blumhouse, Studio Ghibli, etc. — teto 10)
  if (discoveryCache?.chosenDistributor && (discoveryCache.distributorDiscoveries || []).length > 0) {
    const dInfo = discoveryCache.chosenDistributor;
    const distItems = buildTmdbItems(
      discoveryCache.distributorDiscoveries || [],
      `dist_${dInfo.id}`,
      'distributor_tmdb',
      `${dInfo.icon} ${dInfo.name}`,
      `Descobrir catálogo ${dInfo.name}`,
      dInfo.accent,
      dInfo.boulevardStudioId ? 'studio_boulevard' : 'catalog',
      dInfo.boulevardStudioId ? null : 'movies',
      [],
      'boulevard',
      10
    );
    if (distItems.length > 0) {
      watchNextRows.push({
        id: 'distribuidora_aleatoria',
        section: 'watch_next',
        title: `Estúdio & Distribuidora: ${dInfo.name}`,
        subtitle: `${dInfo.tagline} • Seleção sorteada para descobrir`,
        icon: dInfo.icon,
        accent: dInfo.accent,
        moodTags: ['all', 'taste', 'discovery'],
        portalTab: dInfo.boulevardStudioId ? 'studio_boulevard' : null,
        portalScope: null,
        portalLabel: dInfo.boulevardStudioId ? 'Abrir no Boulevard' : null,
        badgeTag: dInfo.name,
        items: distItems,
      });
    }
  }

  // 6. TAG TEMÁTICA DO DIA (tag sorteada diferente da tag do Hero — teto 10)
  if (discoveryCache?.chosenRowTag && (discoveryCache.rowTagDiscoveries || []).length > 0) {
    const tInfo = discoveryCache.chosenRowTag;
    const rowTagSlug = normalizeCompareText(tInfo.tag).replace(/\s+/g, '_');
    const tagRowItems = buildTmdbItems(
      seededShuffle(discoveryCache.rowTagDiscoveries || [], `${dailySeedKey}:rowTagList`),
      `tag_row_${rowTagSlug}`,
      'tag_discovery',
      `${tInfo.icon} Tag: ${tInfo.tag}`,
      `Descobrir filme com a tag "${tInfo.tag}"`,
      tInfo.accent,
      'catalog',
      'movies',
      [],
      'tag',
      10,
      [tInfo.tag]
    );
    if (tagRowItems.length > 0) {
      watchNextRows.push({
        id: 'tag_aleatoria',
        section: 'watch_next',
        title: `Tag do Dia: ${tInfo.tag}`,
        subtitle: `Filmes sorteados com a tag temática "${tInfo.tag}" do seu Catálogo`,
        icon: tInfo.icon,
        accent: tInfo.accent,
        moodTags: ['all', 'taste', 'discovery'],
        badgeTag: tInfo.tag,
        items: tagRowItems,
      });
    }
  }

  // Hidrata Países, Duração e selo Curta (<= 40 min) em TODOS os filmes desbloqueados do Saguão via cache TMDB
  const allVisibleItems: StreamingMovieItem[] = [
    ...heroSlides.map((s) => s.movie),
    ...watchNextRows.flatMap((r) => r.items || []),
    ...birthdayCelebrations.flatMap((b) => b.items || []),
  ];

  // Resolve tmdbId faltantes (ex.: itens do Observatório e Sagas do Códice) antes da hidratação de país
  const itemsMissingTmdb = allVisibleItems.filter((it) => it && !it.capsuleLocked && !it.tmdbId && it.title);
  if (itemsMissingTmdb.length > 0) {
    const localTitleToTmdb = new Map<string, number>();
    for (const entry of walkAlbumIndexes.indexedEntries) {
      for (const c of entry.credits || []) {
        if (!c?.id) continue;
        for (const k of buildTitleYearKeys(c.title, c.original_title, c.release_year)) {
          if (!localTitleToTmdb.has(k)) localTitleToTmdb.set(k, Number(c.id));
        }
      }
    }
    for (const row of [...secretPoolRows, ...(poolResolvedSampleRes.rows || [])]) {
      if (!row?.tmdb_id) continue;
      for (const k of buildTitleYearKeys(
        row.res_title || row.cleaned_title || row.raw_title,
        row.res_original_title,
        row.release_year
      )) {
        if (!localTitleToTmdb.has(k)) localTitleToTmdb.set(k, Number(row.tmdb_id));
      }
    }

    const toSearchUnresolved: StreamingMovieItem[] = [];
    for (const it of itemsMissingTmdb) {
      const localHit = buildTitleYearKeys(it.title, it.originalTitle, it.releaseYear)
        .map((k) => localTitleToTmdb.get(k))
        .find(Boolean);
      if (localHit) {
        it.tmdbId = Number(localHit);
      } else {
        toSearchUnresolved.push(it);
      }
    }

    if (toSearchUnresolved.length > 0 && tmdb && !isTmdbCoolingDown()) {
      const searchTasks = toSearchUnresolved.slice(0, 18).map((it) => async () => {
        const hit = await quickSearchTmdbBasic(it.title, it.releaseYear);
        if (hit?.tmdbId) {
          it.tmdbId = Number(hit.tmdbId);
          if (!it.posterUrl && hit.posterUrl) it.posterUrl = hit.posterUrl;
          if (!it.backdropUrl && hit.backdropUrl) it.backdropUrl = hit.backdropUrl;
          if (!it.synopsis && hit.overview) it.synopsis = hit.overview;
        }
      });
      await runBounded(searchTasks, 6);
    }
  }

  const idsToHydrateMeta: number[] = [];
  const seenHydrateIds = new Set<number>();
  for (const it of allVisibleItems) {
    if (!it || it.capsuleLocked || !it.tmdbId) continue;
    const tid = Number(it.tmdbId);
    if (seenHydrateIds.has(tid)) continue;
    seenHydrateIds.add(tid);
    idsToHydrateMeta.push(tid);
  }

  const feedMetaMap = await ensureTmdbMetaBatch(idsToHydrateMeta, {
    maxFetch: 65,
    budgetMs: 4200,
    concurrency: 8,
    skipIfCoolingDown: isTmdbCoolingDown(),
  }).catch(() => new Map<number, TmdbMovieMetaEntry>());

  const remainingMissingMeta = idsToHydrateMeta.filter((id) => !feedMetaMap.has(id));
  if (remainingMissingMeta.length > 0 && !isTmdbCoolingDown()) {
    void ensureTmdbMetaBatch(remainingMissingMeta.slice(0, 80), {
      maxFetch: 60,
      budgetMs: 8000,
      concurrency: 5,
    })
      .then(() => {
        feedResponseCache.clear();
      })
      .catch(() => {});
  }

  const applyMetaToStreamingItem = (it: StreamingMovieItem) => {
    if (!it || it.capsuleLocked) return;
    const meta = it.tmdbId ? feedMetaMap.get(Number(it.tmdbId)) : null;
    if (meta) {
      if ((!it.countries || it.countries.length === 0) && meta.countries.length > 0) {
        it.countries = [...meta.countries];
      }
      if (it.runtime == null && meta.runtime != null) {
        it.runtime = meta.runtime;
      }
      it.isShort = Boolean(meta.isShort || (it.runtime != null && it.runtime > 0 && it.runtime <= 40));
    } else if (it.runtime != null && it.runtime > 0 && it.runtime <= 40) {
      it.isShort = true;
    }
  };

  for (const sl of heroSlides) applyMetaToStreamingItem(sl.movie);
  for (const row of watchNextRows) {
    for (const it of row.items || []) applyMetaToStreamingItem(it);
  }
  for (const bday of birthdayCelebrations) {
    bday.items = (bday.items || []).filter((it) => {
      applyMetaToStreamingItem(it);
      if (it.tmdbId && feedMetaMap.get(Number(it.tmdbId))?.isSpecialOrVideo) return false;
      return !isLikelySpecialOrVideoRaw({ title: it.title, original_title: it.originalTitle });
    });
  }

  const resultPayload = {
    generatedAt: new Date().toISOString(),
    todayYmd: todayInfo.ymd,
    heroSlides,
    watchNextRows,
    birthdayCelebrations,
    catalogRows: [],
    tasteProfile: {
      topGenres,
      topTags,
      topDirectors,
      topStudios,
      seedTitle: discoveryCache?.seedTitle || null,
      highRatedSeedTitle: discoveryCache?.seedTitle || null,
      highRatedSeedRating: discoveryCache?.seedRating ?? null,
      lastMovieTitle: latestWatchedMovie?.title || null,
      totalWatched: catalogMoviesList.length,
      poolAvailableCount: activeSecretPicks.length,
      physicalShelfAvailableCount: physicalShelfItems.length,
      activeCapsulesCount: capsuleItems.length,
      activeChimerasCount: activeChimeras.length,
      pendingConstellationStars: missingObsStars.length,
      incompleteSagasCount: incompleteSagas.length,
      countryWishlistCount: countryWishlists.length,
      chosenDistributorName: discoveryCache?.chosenDistributor?.name || null,
      chosenRowTagName: discoveryCache?.chosenRowTag?.tag || null,
      chosenHeroTagName: discoveryCache?.chosenHeroTag?.tag || null,
      dnaRowCount: meuDnaRowItems.length,
    },
  };

  feedResponseCache.set(respCacheKey, {
    at: Date.now(),
    seedKey: dailySeedKey,
    payload: resultPayload,
  });

  await persistDailyState(todayInfo.ymd).catch(() => {});

  return resultPayload;
}
