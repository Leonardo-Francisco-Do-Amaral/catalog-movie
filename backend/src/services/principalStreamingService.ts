import axios from 'axios';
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
    | 'walk_of_fame'
    | 'boulevard'
    | 'birthday'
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
}

export interface StreamingMovieItem {
  uid: string;
  tmdbId: number | null;
  movieId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  runtime: number | null;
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
    | 'observatory'
    | 'universe'
    | 'world_wishlist'
    | 'time_machine_wishlist'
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

interface DiscoveryCacheEntry {
  at: number;
  dailySeedKey: string;
  lastMovieId: number | null;
  lastMovieTitle: string | null;
  seedTitle: string | null;
  tasteDiscoveries: any[];
  lastMovieSimilar: any[];
  brazilDiscoveries: any[];
  chosenCountry: { code: string; name: string; region?: string | null; wishlist?: any | null } | null;
  countryDiscoveries: any[];
  chosenYear: { year: number; decadeKey: string; xpReward: number; wishlist: any | null } | null;
  yearDiscoveries: any[];
  chosenDistributor: DistributorCatalogDef | null;
  distributorDiscoveries: any[];
}

const TASTE_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
let discoveryCache: DiscoveryCacheEntry | null = null;
let manualShuffleNonce = 0;
let catalogMutationNonce = 0;
let trailerTableEnsured = false;
const tmdbSearchQuickCache = new Map<string, { tmdbId: number; posterUrl: string | null; backdropUrl: string | null; overview: string | null; voteAverage: number | null } | null>();

export function invalidatePrincipalStreamingCache(): void {
  catalogMutationNonce += 1;
  discoveryCache = null;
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
    timeout: 9000,
  });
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
}): Promise<{
  lockedByCapsule: boolean;
  capsuleReason?: string | null;
  tmdbId: number | null;
  youtubeKey: string | null;
  videoName: string | null;
  videoLang: string | null;
  overview: string | null;
  backdropUrl: string | null;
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

    return {
      lockedByCapsule: false,
      tmdbId: c.tmdb_id ? Number(c.tmdb_id) : cleanTmdbId,
      youtubeKey: c.youtube_key || null,
      videoName: c.video_name || null,
      videoLang: c.video_lang || null,
      overview: c.overview || null,
      backdropUrl: c.backdrop_url || null,
    };
  }

  const tmdb = getTmdbClient();
  if (!tmdb) {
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
    try {
      const searchRes = await tmdb.get('/search/movie', {
        params: {
          query: cleanTitle,
          language: 'pt-BR',
          ...(cleanYear ? { year: cleanYear } : {}),
        },
      });
      const firstHit = (searchRes.data?.results || [])[0];
      if (firstHit?.id) {
        resolvedTmdbId = Number(firstHit.id);
      } else if (cleanYear) {
        const retryRes = await tmdb.get('/search/movie', {
          params: { query: cleanTitle, language: 'pt-BR' },
        });
        if (retryRes.data?.results?.[0]?.id) {
          resolvedTmdbId = Number(retryRes.data.results[0].id);
        }
      }
    } catch {
      resolvedTmdbId = null;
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

  try {
    const [ptRes, allVideosRes] = await Promise.allSettled([
      tmdb.get(`/movie/${resolvedTmdbId}`, {
        params: {
          language: 'pt-BR',
          append_to_response: 'videos',
        },
      }),
      tmdb.get(`/movie/${resolvedTmdbId}/videos`),
    ]);

    const ptData = ptRes.status === 'fulfilled' ? ptRes.value.data : null;
    const allVidData = allVideosRes.status === 'fulfilled' ? allVideosRes.value.data : null;

    if (ptData) {
      overview = ptData.overview ? String(ptData.overview).trim() : null;
      backdropUrl = ptData.backdrop_path ? toTmdbImageUrl(ptData.backdrop_path, 'w1280') : null;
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
    tags: [],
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

  try {
    const res = await tmdb.get('/search/movie', {
      params: {
        query: cleanTitle,
        language: 'pt-BR',
        ...(year ? { year } : {}),
      },
    });
    const hit = (res.data?.results || []).find((r: any) => r?.poster_path) || res.data?.results?.[0];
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
  } catch {
    return null;
  }
}

export interface WalkAlbumLookupIndexes {
  walkSummaryById: Map<string, any>;
  albumStarsByTmdb: Map<number, WalkStarDefinition[]>;
  albumStarsByNorm: Map<string, WalkStarDefinition[]>;
  albumStarsByTitleOnly: Map<string, WalkStarDefinition[]>;
  individualStars: WalkStarDefinition[];
  personCacheByKey: Map<string, any>;
  fandomByStarId: Map<string, any>;
}

export function buildWalkAlbumIndexes(params: {
  walkSummaryRes: any;
  walkCacheRows: any[];
  fandomCacheRows: any[];
}): WalkAlbumLookupIndexes {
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

  // Regra explícita: excluir figurinhas de casais, elencos e grupos!
  const individualStars = WALK_OF_FAME_STARS.filter(
    (s) => s.kind !== 'group' && s.alameda !== 'casais' && s.alameda !== 'grupos'
  );

  const albumStarsByTmdb = new Map<number, WalkStarDefinition[]>();
  const albumStarsByNorm = new Map<string, WalkStarDefinition[]>();
  const albumStarsByTitleOnly = new Map<string, WalkStarDefinition[]>();
  const pushStarMap = <K,>(map: Map<K, WalkStarDefinition[]>, key: K, star: WalkStarDefinition) => {
    const arr = map.get(key);
    if (!arr) {
      map.set(key, [star]);
      return;
    }
    if (!arr.some((s) => s.id === star.id)) arr.push(star);
  };

  for (const star of individualStars) {
    const curatedReqs = WALK_OF_FAME_CURATED_MOVIES[star.id] || [];
    for (const req of curatedReqs) {
      const cleanName = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      const rawTerms = [cleanName, ...(Array.isArray(req.patterns) ? req.patterns : [])].filter(Boolean);
      for (const term of rawTerms) {
        const cleanTerm = String(term).replace(/\s*\(\d{4}\)\s*$/, '').trim();
        for (const k of buildTitleYearKeys(cleanTerm, null, req.year ?? null)) {
          pushStarMap(albumStarsByNorm, k, star);
        }
        if (req.year == null) {
          const normOnly = normalizeCompareText(cleanTerm);
          if (normOnly.length >= 4) pushStarMap(albumStarsByTitleOnly, normOnly, star);
        }
      }
    }

    const cacheRow = personCacheByKey.get(star.id) || null;
    const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];
    for (const c of credits) {
      if (c?.id) pushStarMap(albumStarsByTmdb, Number(c.id), star);
      for (const k of buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null)) {
        pushStarMap(albumStarsByNorm, k, star);
      }
    }

    const fandomRow = fandomByStarId.get(star.id) || null;
    const works: any[] = Array.isArray(fandomRow?.works_json) ? fandomRow.works_json : [];
    for (const w of works) {
      const cleanTitle = String(w?.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      if (!cleanTitle) continue;
      for (const k of buildTitleYearKeys(cleanTitle, null, w?.year ?? null)) {
        pushStarMap(albumStarsByNorm, k, star);
      }
      if (w?.year == null) {
        const normOnly = normalizeCompareText(cleanTitle);
        if (normOnly.length >= 4) pushStarMap(albumStarsByTitleOnly, normOnly, star);
      }
    }
  }

  return {
    walkSummaryById,
    albumStarsByTmdb,
    albumStarsByNorm,
    albumStarsByTitleOnly,
    individualStars,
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
): { allAlbumCandidates: WalkStarDefinition[]; albumMatches: StreamingAlbumMatch[] } {
  const keys = buildTitleYearKeys(params.title, params.originalTitle, params.releaseYear);
  const normTitle = normalizeCompareText(params.title);
  const normOrig = normalizeCompareText(params.originalTitle);

  const albumMap = new Map<string, WalkStarDefinition>();
  if (params.tmdbId) {
    for (const st of indexes.albumStarsByTmdb.get(Number(params.tmdbId)) || []) {
      albumMap.set(st.id, st);
    }
  }
  for (const k of keys) {
    for (const st of indexes.albumStarsByNorm.get(k) || []) {
      albumMap.set(st.id, st);
    }
  }
  for (const nt of [normTitle, normOrig]) {
    if (nt) {
      for (const st of indexes.albumStarsByTitleOnly.get(nt) || []) {
        albumMap.set(st.id, st);
      }
    }
  }

  const allAlbumCandidates = Array.from(albumMap.values());
  if (allAlbumCandidates.length === 0) {
    return { allAlbumCandidates: [], albumMatches: [] };
  }

  allAlbumCandidates.sort((a, b) => {
    const wa = indexes.walkSummaryById.get(a.id);
    const wb = indexes.walkSummaryById.get(b.id);
    const aOpen = wa && wa.watchedCount > 0 && wa.watchedCount < wa.ceiling ? 1 : 0;
    const bOpen = wb && wb.watchedCount > 0 && wb.watchedCount < wb.ceiling ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;
    const pctDiff = Number(wb?.percentage || 0) - Number(wa?.percentage || 0);
    if (pctDiff !== 0) return pctDiff;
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

  const albumMatches: StreamingAlbumMatch[] = allAlbumCandidates.map((st) => {
    const ws = indexes.walkSummaryById.get(st.id);
    return {
      starId: st.id,
      name: st.name,
      kind: st.kind,
      roleLabel: KIND_ROLE_LABEL[st.kind] || 'Estrela',
      icon: st.icon || '⭐',
      albumNumber: ws?.albumNumber ?? st.albumNumber ?? null,
      scopeTarget: resolveAlbumScope(st.kind),
      rpgRank: String(ws?.rpgRank || 'E'),
      watchedCount: Number(ws?.watchedCount || 0),
      ceiling: Number(ws?.ceiling || 0),
      percentage: Number(ws?.percentage || 0),
      photoUrl: ws?.activePhotoUrl || ws?.photoUrl || null,
      isStickerUnlocked: Boolean(ws?.isStickerUnlocked),
      isStuck: Boolean(ws?.isStuck),
      statusTierKey: ws?.statusTierKey || null,
    };
  });

  return { allAlbumCandidates, albumMatches };
}

export async function buildPrincipalStreamingFeed(options: {
  refreshTaste?: boolean;
  includeLab?: boolean;
} = {}) {
  const includeLab = Boolean(options.includeLab);
  if (options.refreshTaste) {
    manualShuffleNonce += 1;
    discoveryCache = null;
  }

  const todayInfo = getSaoPauloDateParts();
  const dailySeedKey = `${todayInfo.ymd}:${manualShuffleNonce}:${catalogMutationNonce}`;

  await Promise.all([
    ensureSecretDrawTables(),
    ensureChimeraTables(),
    ensureFutureCapsulesTable(),
  ]);

  const [
    lockedIndex,
    catalogRes,
    secretStatusRes,
    poolRowsRes,
    chimeraStatusRes,
    observatoryStatusRes,
    universeCodexRes,
    worldChallengeRes,
    walkCacheRes,
    fandomCacheRes,
    walkSummaryRes,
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
      ORDER BY (resolved_json IS NOT NULL) DESC, id ASC
      LIMIT 120
    `),
    getChimeraStatus(false, { skipOracleHydrate: true }).catch(() => null),
    getObservatoryStatus().catch(() => null),
    evaluateAndBuildUniverseCodex({ persist: false }).catch(() => null),
    getCachedWorldChallengePayload().catch(() => null),
    query(`
      SELECT cache_key, tmdb_person_id, profile_json, credits_json, wiki_thumbnail
      FROM walk_of_fame_person_cache
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT star_id, birth_date_text, death_date_text, fandom_image_url, works_json
      FROM fandom_dubladores_cache
    `).catch(() => ({ rows: [] as any[] })),
    buildWalkOfFameSummaryPayload({ forceRefresh: false }).catch(() => null),
  ]);

  // Índices de cache do Álbum da Fama (para conexões em todos os filmes elegíveis + aniversariantes)
  const walkAlbumIndexes = buildWalkAlbumIndexes({
    walkSummaryRes,
    walkCacheRows: walkCacheRes.rows || [],
    fandomCacheRows: fandomCacheRes.rows || [],
  });
  const walkSummaryById = walkAlbumIndexes.walkSummaryById;
  const { individualStars, personCacheByKey, fandomByStarId } = walkAlbumIndexes;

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
  await resolveSmallBatchPoolCandidates(secretPoolRows, 5);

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
      return applyCapsuleLock(rawItem, lockedCapsule);
    }

    const item: StreamingMovieItem = {
      ...rawItem,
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
          const bestStar = badgeCandidates[0];
          const ws = walkSummaryById.get(bestStar.id);
          const albumScope = resolveAlbumScope(bestStar.kind);
          const othersCount = allAlbumCandidates.length - 1;
          const extraPeopleText =
            othersCount > 0 ? ` (+${othersCount} ${othersCount === 1 ? 'álbum' : 'álbuns'})` : '';
          const detailText = ws
            ? `Rank ${ws.rpgRank} • ${ws.watchedCount}/${ws.ceiling} no Álbum${extraPeopleText}`
            : `${KIND_ROLE_LABEL[bestStar.kind] || 'Estrela'} no Álbum da Fama${extraPeopleText}`;

          addConnection({
            kind: 'walk_of_fame',
            label: `⭐ Álbum: ${bestStar.name}`,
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
    }

    item.synergyScore = item.connections.reduce((acc, c) => {
      if (c.kind === 'chimera' || c.kind === 'observatory' || c.kind === 'secret_draw') return acc + 4;
      if (c.kind === 'walk_of_fame' || c.kind === 'universe' || c.kind === 'world_195' || c.kind === 'time_machine') return acc + 3;
      if (c.kind === 'boulevard') return acc + 2;
      return acc + 1;
    }, 0);

    return item;
  };

  // =========================================================================
  // DESCOBERTAS DIÁRIAS NO TMDB (GOSTO, ÚLTIMO FILME, BRASIL, PAÍS, ANO)
  // =========================================================================
  const tmdb = getTmdbClient();
  const topRatedSeeds = [...catalogMoviesList]
    .filter((m) => m.tmdb_id && Number(m.user_rating || 0) >= 8.2)
    .sort((a, b) => Number(b.user_rating || 0) - Number(a.user_rating || 0))
    .slice(0, 12);

  const chosenTasteSeed =
    seededShuffle(topRatedSeeds, `${dailySeedKey}:tasteSeed`)[0] ||
    catalogMoviesList.find((m) => m.tmdb_id) ||
    null;

  const latestMovieId = latestWatchedMovie?.movie_id ? Number(latestWatchedMovie.movie_id) : null;
  const needCacheRefresh =
    !discoveryCache ||
    options.refreshTaste ||
    discoveryCache.dailySeedKey !== dailySeedKey ||
    discoveryCache.lastMovieId !== latestMovieId ||
    Date.now() - discoveryCache.at > TASTE_CACHE_TTL_MS;

  if (tmdb && needCacheRefresh) {
    const genreIds = topGenres
      .map((g) => PT_GENRE_TO_TMDB_ID[normalizeCompareText(g.name)])
      .filter(Boolean)
      .slice(0, 2);

    const shuffledCountries = seededShuffle(
      [
        ...unconqueredCountriesList.filter((c) => c.wishlist),
        ...seededShuffle(unconqueredCountriesList.filter((c) => !c.wishlist), `${dailySeedKey}:countries`),
      ],
      `${dailySeedKey}:countryOrder`
    );

    const shuffledYears = seededShuffle(
      unconqueredYearEntries,
      `${dailySeedKey}:yearOrder`
    );
    const chosenYear = shuffledYears[0] || null;

    const resolveLastMovieSimilar = async () => {
      if (!latestWatchedMovie) return [];
      let lmTmdbId = latestWatchedMovie.tmdb_id ? Number(latestWatchedMovie.tmdb_id) : null;
      if (!lmTmdbId && latestWatchedMovie.title) {
        const s = await quickSearchTmdbBasic(latestWatchedMovie.title, latestWatchedMovie.release_year);
        lmTmdbId = s?.tmdbId || null;
      }
      if (!lmTmdbId) return [];
      const [recRes, simRes] = await Promise.allSettled([
        tmdb.get(`/movie/${lmTmdbId}/recommendations`, { params: { language: 'pt-BR', page: 1 } }),
        tmdb.get(`/movie/${lmTmdbId}/similar`, { params: { language: 'pt-BR', page: 1 } }),
      ]);
      const merged = [
        ...(recRes.status === 'fulfilled' ? recRes.value.data?.results || [] : []),
        ...(simRes.status === 'fulfilled' ? simRes.value.data?.results || [] : []),
      ];
      return merged;
    };

    const resolveCountryDiscoveries = async () => {
      for (const cand of shuffledCountries.slice(0, 6)) {
        for (const minVotes of [40, 5, 0]) {
          try {
            const resp = await tmdb.get('/discover/movie', {
              params: {
                with_origin_country: cand.code,
                sort_by: minVotes > 0 ? 'vote_average.desc' : 'popularity.desc',
                'vote_count.gte': minVotes,
                language: 'pt-BR',
                include_adult: false,
                page: 1,
              },
            });
            const usable = (resp.data?.results || []).filter(
              (r: any) =>
                r?.poster_path &&
                !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
            );
            if (usable.length >= 4 || (cand.wishlist && usable.length >= 1)) {
              return { chosenCountry: cand, countryDiscoveries: usable };
            }
          } catch {
            // tenta próximo candidato
          }
        }
      }
      return { chosenCountry: shuffledCountries[0] || null, countryDiscoveries: [] };
    };

    const resolveYearDiscoveries = async () => {
      if (!chosenYear) return [];
      for (const minVotes of [50, 10, 0]) {
        try {
          const resp = await tmdb.get('/discover/movie', {
            params: {
              primary_release_year: chosenYear.year,
              sort_by: 'popularity.desc',
              'vote_count.gte': minVotes,
              language: 'pt-BR',
              include_adult: false,
              page: 1,
            },
          });
          const usable = (resp.data?.results || []).filter(
            (r: any) =>
              r?.poster_path &&
              !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
          );
          if (usable.length >= 4 || minVotes === 0) {
            return usable;
          }
        } catch {
          // fallback para menor corte de votos
        }
      }
      return [];
    };

    const resolveBrazilDiscoveries = async () => {
      const page = (hashSeed(`${dailySeedKey}:br`) % 3) + 1;
      try {
        const resp = await tmdb.get('/discover/movie', {
          params: {
            with_origin_country: 'BR',
            sort_by: 'vote_average.desc',
            'vote_count.gte': 40,
            language: 'pt-BR',
            include_adult: false,
            page,
          },
        });
        return resp.data?.results || [];
      } catch {
        return [];
      }
    };

    const resolveTasteDiscoveries = async () => {
      const results: any[] = [];
      const reqs: Promise<any>[] = [];
      if (chosenTasteSeed?.tmdb_id) {
        reqs.push(
          tmdb
            .get(`/movie/${chosenTasteSeed.tmdb_id}/recommendations`, {
              params: { language: 'pt-BR', page: 1 },
            })
            .then((r) => r.data?.results || [])
            .catch(() => [])
        );
      }
      if (genreIds.length > 0) {
        const page = (hashSeed(`${dailySeedKey}:genre`) % 3) + 1;
        reqs.push(
          tmdb
            .get('/discover/movie', {
              params: {
                with_genres: genreIds.join('|'),
                sort_by: 'vote_average.desc',
                'vote_count.gte': 300,
                language: 'pt-BR',
                include_adult: false,
                page,
              },
            })
            .then((r) => r.data?.results || [])
            .catch(() => [])
        );
      }
      const settled = await Promise.all(reqs);
      for (const arr of settled) results.push(...arr);
      return results;
    };

    const resolveDistributorDiscoveries = async () => {
      const shuffledDistributors = seededShuffle(
        CATALOG_DISTRIBUTORS,
        `${dailySeedKey}:distributor`
      );
      for (const dist of shuffledDistributors.slice(0, 4)) {
        try {
          let companyIds = dist.fixedIds ? [...dist.fixedIds] : distributorCompanyIdCache.get(dist.id) || [];
          if (companyIds.length === 0) {
            const compResp = await tmdb.get('/search/company', {
              params: { query: dist.query },
            });
            const rawResults: any[] = compResp.data?.results || [];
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
          if (companyIds.length === 0) continue;

          const page = (hashSeed(`${dailySeedKey}:${dist.id}:pg`) % 2) + 1;
          const resp = await tmdb.get('/discover/movie', {
            params: {
              with_companies: companyIds.join('|'),
              sort_by: 'popularity.desc',
              'vote_count.gte': 80,
              language: 'pt-BR',
              include_adult: false,
              page,
            },
          });
          let usable = (resp.data?.results || []).filter(
            (r: any) =>
              r?.poster_path &&
              !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
          );
          if (usable.length < 4 && page > 1) {
            const fallbackResp = await tmdb.get('/discover/movie', {
              params: {
                with_companies: companyIds.join('|'),
                sort_by: 'popularity.desc',
                'vote_count.gte': 80,
                language: 'pt-BR',
                include_adult: false,
                page: 1,
              },
            });
            usable = (fallbackResp.data?.results || []).filter(
              (r: any) =>
                r?.poster_path &&
                !isAlreadyWatched(Number(r.id), r.title, r.original_title, parseYear(r.release_date))
            );
          }
          if (usable.length >= 4) {
            return { chosenDistributor: dist, distributorDiscoveries: usable };
          }
        } catch {
          // tenta próxima distribuidora
        }
      }
      return { chosenDistributor: null, distributorDiscoveries: [] };
    };

    const [
      tasteDiscoveries,
      lastMovieSimilar,
      brazilDiscoveries,
      countryRes,
      yearDiscoveries,
      distributorRes,
    ] = await Promise.all([
      resolveTasteDiscoveries(),
      resolveLastMovieSimilar(),
      resolveBrazilDiscoveries(),
      resolveCountryDiscoveries(),
      resolveYearDiscoveries(),
      resolveDistributorDiscoveries(),
    ]);

    discoveryCache = {
      at: Date.now(),
      dailySeedKey,
      lastMovieId: latestMovieId,
      lastMovieTitle: latestWatchedMovie?.title || null,
      seedTitle: chosenTasteSeed?.title || null,
      tasteDiscoveries,
      lastMovieSimilar,
      brazilDiscoveries,
      chosenCountry: countryRes.chosenCountry,
      countryDiscoveries: countryRes.countryDiscoveries,
      chosenYear,
      yearDiscoveries,
      chosenDistributor: distributorRes.chosenDistributor,
      distributorDiscoveries: distributorRes.distributorDiscoveries,
    };
  }

  // =========================================================================
  // ANIVERSARIANTES DO ÁLBUM DA FAMA (APENAS PESSOAS INDIVIDUAIS!)
  // =========================================================================

  interface BirthdayCandidate {
    star: WalkStarDefinition;
    cacheRow: any;
    fandomRow: any;
    birthIso: string;
    deathIso: string | null;
    daysUntil: number;
    age: number | null;
    isDeceased: boolean;
    photoUrl: string | null;
  }

  const birthdayCandidates: BirthdayCandidate[] = [];
  for (const star of individualStars) {
    const cacheRow = personCacheByKey.get(star.id) || null;
    const fandomRow = fandomByStarId.get(star.id) || null;
    const prof = cacheRow?.profile_json || {};
    const birthIso =
      (prof.birthday && /^\d{4}-\d{2}-\d{2}$/.test(String(prof.birthday))
        ? String(prof.birthday)
        : null) || parseBrazilianDateToIso(fandomRow?.birth_date_text);

    if (!birthIso) continue;
    const [by, bm, bd] = birthIso.split('-').map(Number);
    if (!by || !bm || !bd) continue;

    const deathIso =
      (prof.deathday && /^\d{4}-\d{2}-\d{2}$/.test(String(prof.deathday))
        ? String(prof.deathday)
        : null) || parseBrazilianDateToIso(fandomRow?.death_date_text);
    const isDeceased = Boolean(deathIso || star.isPosthumous);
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

    const photoUrl =
      (prof.profilePath ? toTmdbImageUrl(prof.profilePath, 'w500') : null) ||
      cacheRow?.wiki_thumbnail ||
      fandomRow?.fandom_image_url ||
      star.photoFallback ||
      null;

    birthdayCandidates.push({
      star,
      cacheRow,
      fandomRow,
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
    const { star, cacheRow, fandomRow } = cand;
    const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];
    const curatedReqs = WALK_OF_FAME_CURATED_MOVIES[star.id] || [];
    const roleLabel = KIND_ROLE_LABEL[star.kind] || 'Estrela';
    const [by, bm, bd] = cand.birthIso.split('-');
    const birthdayBr = `${bd}/${bm}/${by}`;

    const personItems: StreamingMovieItem[] = [];
    const seenPersonKeys = new Set<string>();

    const birthdayBadge: StreamingConnectionBadge = {
      kind: 'birthday',
      label:
        cand.daysUntil === 0
          ? `🎂 Hoje: ${star.name}`
          : `🎂 ${bd}/${bm}: ${star.name}`,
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

    // Resolve capas/TMDB IDs para até 8 filmes curados sem poster em cache (ex: dubladores BR!)
    for (let i = 0; i < curatedUnwatched.length; i++) {
      const cu = curatedUnwatched[i];
      if (!cu.creditMatch?.poster_path && toResolveFromTmdb.length < 8) {
        toResolveFromTmdb.push({ title: cu.title, year: cu.year, reqIdx: i });
      }
    }

    const resolvedExtraMap = new Map<number, Awaited<ReturnType<typeof quickSearchTmdbBasic>>>();
    if (toResolveFromTmdb.length > 0) {
      await Promise.allSettled(
        toResolveFromTmdb.map(async (item) => {
          const hit = await quickSearchTmdbBasic(item.title, item.year);
          resolvedExtraMap.set(item.reqIdx, hit);
        })
      );
    }

    curatedUnwatched.forEach((cu, idx) => {
      if (personItems.length >= 16) return;
      const cm = cu.creditMatch;
      const extra = resolvedExtraMap.get(idx) || null;
      const tmdbId = cm?.id ? Number(cm.id) : extra?.tmdbId || null;
      if (isAlreadyWatched(tmdbId, cu.title, cm?.original_title || null, cu.year)) return;
      const key = tmdbId ? `tmdb_${tmdbId}` : `${normalizeCompareText(cu.title)}::${cu.year ?? -1}`;
      if (seenPersonKeys.has(key)) return;
      seenPersonKeys.add(key);

      personItems.push(
        enrichStreamingItem({
          uid: `bday_${star.id}_${idx}`,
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
          directors: star.kind === 'director' ? [star.name] : [],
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
          actionHint: `Assistir obra de ${star.name}`,
          synergyScore: 0,
          connections: [birthdayBadge],
        })
      );
    });

    // 2. Complementa com créditos TMDB (para atores, diretores, compositores e dubladores internacionais)
    const isBrDublador = star.kind === 'dublador' && String(star.nationalityCode || '').toLowerCase() === 'br';
    if (!isBrDublador && personItems.length < 16) {
      const sortedCredits = [...credits]
        .filter((c: any) => c?.poster_path && c?.id)
        .sort((a: any, b: any) => Number(b.vote_count || 0) - Number(a.vote_count || 0));

      for (const c of sortedCredits) {
        if (personItems.length >= 16) break;
        const tmdbId = Number(c.id);
        if (isAlreadyWatched(tmdbId, c.title, c.original_title, c.release_year)) continue;
        const key = `tmdb_${tmdbId}`;
        if (seenPersonKeys.has(key)) continue;
        seenPersonKeys.add(key);

        personItems.push(
          enrichStreamingItem({
            uid: `bday_${star.id}_tmdb_${tmdbId}`,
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
            directors: star.kind === 'director' ? [star.name] : [],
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
            actionHint: `Assistir obra de ${star.name}`,
            synergyScore: 0,
            connections: [birthdayBadge],
          })
        );
      }
    } else if (isBrDublador && Array.isArray(fandomRow?.works_json) && personItems.length < 12) {
      const works: any[] = fandomRow.works_json;
      const extraWorks = works
        .filter((w) => w?.name && !isAlreadyWatched(null, String(w.name).replace(/\s*\(\d{4}\)\s*$/, ''), null, w.year))
        .slice(0, 8);
      for (let wi = 0; wi < extraWorks.length && personItems.length < 14; wi++) {
        const w = extraWorks[wi];
        const cleanTitle = String(w.name).replace(/\s*\(\d{4}\)\s*$/, '').trim();
        const key = `${normalizeCompareText(cleanTitle)}::${w.year ?? -1}`;
        if (seenPersonKeys.has(key)) continue;
        seenPersonKeys.add(key);
        const quickHit = await quickSearchTmdbBasic(cleanTitle, w.year ?? null);
        personItems.push(
          enrichStreamingItem({
            uid: `bday_${star.id}_fandom_${wi}`,
            tmdbId: quickHit?.tmdbId || null,
            movieId: null,
            title: cleanTitle,
            originalTitle: null,
            releaseYear: w.year ?? null,
            runtime: null,
            posterUrl: quickHit?.posterUrl || null,
            backdropUrl: quickHit?.backdropUrl || null,
            synopsis: quickHit?.overview || null,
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
            voteAverage: quickHit?.voteAverage || null,
            watched: false,
            capsuleLocked: false,
            trailerLocked: false,
            capsuleMeta: null,
            primarySource: 'birthday_star',
            actionHint: `Ouvir dublagem de ${star.name}`,
            synergyScore: 0,
            connections: [birthdayBadge],
          })
        );
      }
    }

    if (personItems.length > 0) {
      const walkStar = walkSummaryById.get(star.id) || null;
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
            kind: star.kind,
            isNewEraVisionary: Boolean(walkStar.isNewEraVisionary ?? star.isNewEraVisionary),
          })
        : null;

      const albumProgress: BirthdayAlbumProgress | null =
        walkStar && nextTarget
          ? {
              albumNumber: walkStar.albumNumber ?? star.albumNumber ?? null,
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
                name: star.name,
                kind: star.kind,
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
        starId: star.id,
        name: star.name,
        kind: star.kind,
        roleLabel,
        alameda: star.alameda,
        icon: star.icon,
        photoUrl: cand.photoUrl,
        birthdayBr,
        age: cand.age,
        isDeceased: cand.isDeceased,
        isBirthdayToday: cand.daysUntil === 0,
        daysUntilBirthday: cand.daysUntil,
        tagline: star.tagline,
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
        if (!pinnedItem.capsuleLocked) {
          pinnedChimeraItems.push(pinnedItem);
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

  // D) Cápsulas do Futuro — APENAS da aba do Passado (já lançados, sempre travados!)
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
    explicitConnectionKind?: StreamingConnectionBadge['kind']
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
      if (out.length >= 16) break;
    }
    return out;
  };

  const tasteItems = buildTmdbItems(
    seededShuffle(discoveryCache?.tasteDiscoveries || [], `${dailySeedKey}:tasteList`),
    'taste_dna',
    'taste_tmdb',
    `🧠 Parecido com seu Gosto`,
    'Descoberta do seu DNA',
    'amber',
    'analytics',
    null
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
  // HERO STAGE — OS 5 SLIDES EXATOS DO DESTAQUE DE "HOJE" (GARANTINDO TRAILER!)
  // =========================================================================
  const heroSlides: StreamingHeroSlide[] = [];
  const usedHeroUids = new Set<string>();

  const pushHeroSlide = (slide: StreamingHeroSlide | null) => {
    if (!slide || !slide.movie) return;
    if (usedHeroUids.has(slide.movie.uid)) return;
    usedHeroUids.add(slide.movie.uid);
    heroSlides.push(slide);
  };

  const pickWithTrailer = async (candidates: StreamingMovieItem[]): Promise<StreamingMovieItem | null> => {
    const cleanCands = candidates.filter((it) => it && !usedHeroUids.has(it.uid) && !it.capsuleLocked);
    for (const cand of cleanCands.slice(0, 5)) {
      const tr = await getStreamingTrailerForMovie({
        tmdbId: cand.tmdbId,
        title: cand.title,
        year: cand.releaseYear,
        includeLab,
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

  // Slide 1: Filme aleatório (seed diário) da Sessão Secreta
  const heroSecretPick = await pickWithTrailer(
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
  const heroChimeraPick =
    (pinnedChimeraItems.length > 0
      ? await pickWithTrailer(pinnedChimeraItems) || pinnedChimeraItems[0]
      : null) || (await pickWithTrailer(orderedHeroChimeraCandidates));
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

  // Slide 3: Um filme parecido com o meu gosto
  const heroTastePick = await pickWithTrailer(tasteItems);
  if (heroTastePick) {
    pushHeroSlide({
      id: `hero_taste_${heroTastePick.uid}`,
      eyebrow: '🧠 Parecido com Seu Gosto',
      eyebrowAccent: 'amber',
      headlineNote:
        discoveryCache?.seedTitle
          ? `Baseado em "${discoveryCache.seedTitle}" e seus gêneros favoritos`
          : 'Curadoria pelo seu perfil de notas altas',
      movie: heroTastePick,
    });
  }

  // Slide 4: Um filme parecido com o último filme assistido
  const heroLastSimilarPick = await pickWithTrailer(lastMovieSimilarItems);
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
  const heroConstPick = await pickWithTrailer(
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

  // =========================================================================
  // METADE 1 — FILEIRAS NA ORDEM PEDIDA PELO USUÁRIO
  // =========================================================================
  const watchNextRows: StreamingCarouselRow[] = [];

  // 1. ASSISTIR HOJE — MISTURA DE TUDO (Sessão Secreta selecionados + Quimera fila + Constelação + Universos + Cápsula do Passado travada)
  const allowInWatchTodayMix = (it: StreamingMovieItem) =>
    !it.capsuleLocked || it.capsuleMeta?.vaultEra === 'past';
  const mixBuckets: StreamingMovieItem[][] = [
    seededShuffle(secretItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixSecret`),
    [
      ...pinnedChimeraItems.filter(allowInWatchTodayMix),
      ...seededShuffle(
        otherChimeraItems.filter(allowInWatchTodayMix),
        `${dailySeedKey}:mixChimera`
      ),
    ],
    seededShuffle(constellationItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixConst`),
    seededShuffle(universeItems.filter(allowInWatchTodayMix), `${dailySeedKey}:mixUni`),
    seededShuffle(capsuleItems, `${dailySeedKey}:mixCapPast`),
  ];

  const watchTodayMix: StreamingMovieItem[] = [];
  const seenMixIds = new Set<string>();
  let cursor = 0;
  while (watchTodayMix.length < 24 && cursor < 20) {
    let addedInPass = false;
    for (const bucket of mixBuckets) {
      if (cursor < bucket.length) {
        const cand = bucket[cursor];
        const dedupKey = cand.tmdbId
          ? `tmdb_${cand.tmdbId}`
          : `${normalizeCompareText(cand.title)}::${cand.releaseYear ?? -1}`;
        if (!seenMixIds.has(dedupKey)) {
          seenMixIds.add(dedupKey);
          watchTodayMix.push(cand);
        }
        addedInPass = true;
        if (watchTodayMix.length >= 24) break;
      }
    }
    if (!addedInPass) break;
    cursor += 1;
  }

  if (watchTodayMix.length > 0) {
    watchNextRows.push({
      id: 'assistir_hoje_mix',
      section: 'watch_next',
      title: 'Assistir Hoje • Mix do Seu Universo',
      subtitle:
        'Mistura dos filmes já selecionados na Sessão Secreta, Quimera, Constelação, Sagas e Cofre do Passado (travado)',
      icon: '✨',
      accent: 'fuchsia',
      moodTags: ['all', 'queue', 'missions'],
      items: watchTodayMix,
    });
  }

  // 2. FILMES DO BRASIL (para assistir / descobrir)
  const brazilFromPool = secretPoolRows
    .filter((row) => {
      const countries: string[] = Array.isArray(row.resolved_json?.countries)
        ? row.resolved_json.countries
        : [];
      return countries.some((c) => normalizeCompareText(c) === 'brasil');
    })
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
    ['Brasil']
  );

  const brazilCombined: StreamingMovieItem[] = [];
  const seenBrKeys = new Set<string>();
  for (const item of [...brazilFromPool, ...brazilFromTmdb]) {
    const k = item.tmdbId ? `tmdb_${item.tmdbId}` : `${normalizeCompareText(item.title)}::${item.releaseYear ?? -1}`;
    if (seenBrKeys.has(k)) continue;
    seenBrKeys.add(k);
    brazilCombined.push(item);
  }

  if (brazilCombined.length > 0) {
    watchNextRows.push({
      id: 'filmes_do_brasil',
      section: 'watch_next',
      title: 'Filmes do Brasil',
      subtitle: 'Produções brasileiras da sua fila e destaques nacionais para assistir',
      icon: '🇧🇷',
      accent: 'emerald',
      moodTags: ['all', 'brazil', 'taste'],
      items: brazilCombined,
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
      [cInfo.name]
    );
    for (const it of cTmdbItems) {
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
      'time_machine'
    );
    for (const it of yTmdbItems) {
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

  // 5. DISTRIBUIDORA / ESTÚDIO ALEATÓRIO (A24, Blumhouse, Studio Ghibli, etc.)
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
      'boulevard'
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

  // 6. COFRE — CÁPSULA DO FUTURO (APENAS ABA DO PASSADO, SEMPRE TRAVADO E POR ÚLTIMO!)
  if (capsuleItems.length > 0) {
    watchNextRows.push({
      id: 'cofre_capsula',
      section: 'watch_next',
      title: 'Cofre • Cápsula do Passado',
      subtitle: 'Filmes da aba Passado já lançados — sinopse, trailer e notas totalmente travados até romper o selo',
      icon: '🔮',
      accent: 'purple',
      moodTags: ['all', 'capsule', 'queue'],
      portalTab: 'retrospective',
      portalScope: 'future',
      portalLabel: 'Abrir Cápsula do Futuro',
      items: capsuleItems,
    });
  }

  return {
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
      lastMovieTitle: latestWatchedMovie?.title || null,
      totalWatched: catalogMoviesList.length,
      poolAvailableCount: activeSecretPicks.length,
      activeCapsulesCount: capsuleItems.length,
      activeChimerasCount: activeChimeras.length,
      pendingConstellationStars: missingObsStars.length,
      incompleteSagasCount: incompleteSagas.length,
      countryWishlistCount: countryWishlists.length,
      chosenDistributorName: discoveryCache?.chosenDistributor?.name || null,
    },
  };
}
