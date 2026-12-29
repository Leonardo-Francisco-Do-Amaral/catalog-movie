import axios from 'axios';
import { query } from '../config/database';
import {
  PHYSICAL_SHELF_CATEGORIES,
  PHYSICAL_SHELF_ITEMS,
  PhysicalMediaCategory,
  PhysicalShelfFilmSeed,
  PhysicalShelfItemSeed,
} from '../data/physicalShelfData';
import { WALK_OF_FAME_STARS, WalkStarDefinition } from '../data/walkOfFameData';
import { WALK_OF_FAME_CURATED_MOVIES } from '../data/walkOfFameCuratedMovies';
import { normalizeGenre, translateIsoCountryToPt } from './movieIntegration';
import { resolveFutureCapsulesBatchFromTmdb, searchTmdbAntiSpoiler } from './futureCapsuleService';
import { normalizeCompareText } from './secretDrawService';
import { ensureChimeraTables, getChimeraStatus } from './chimeraService';
import { getObservatoryStatus } from './observatoryService';
import { evaluateAndBuildUniverseCodex } from './universeCodexService';
import { getCachedWorldChallengePayload } from './worldChallengeService';
import { buildTimeMachinePayload } from './timeMachineService';
import { buildWalkOfFameSummaryPayload } from './walkOfFameService';
import {
  buildTitleYearKeys,
  buildWalkAlbumIndexes,
  findMatchingLockedCapsule,
  loadLockedCapsulesIndex,
  matchWalkAlbumStarsForFilm,
  StreamingAlbumMatch,
  StreamingCapsuleMeta,
  StreamingConnectionBadge,
  WalkAlbumLookupIndexes,
} from './principalStreamingService';

export interface PhysicalUniverseNode {
  order: number;
  title: string;
  year: number | null;
  watched: boolean;
  isCurrent: boolean;
}

export interface PhysicalUniverseDetail {
  id: string;
  title: string;
  icon: string;
  tier: string;
  watchedCount: number;
  totalCount: number;
  progressPct: number;
  nodes: PhysicalUniverseNode[];
}

export interface PhysicalAlbumUserRanking {
  watchedRatedCount: number;
  rankInActorFilms: number;
  currentRating: number;
  userAverageForStar: number;
  creativePhrase: string;
}

export interface PhysicalAlbumStarDossier {
  starId: string;
  targetStarId: string;
  name: string;
  kind: 'actor' | 'director' | 'dublador';
  roleLabel: string;
  icon: string;
  photoUrl: string | null;
  scopeTarget: 'actors' | 'directors' | 'dubladores';
  rpgRank: string;
  watchedCount: number;
  ceiling: number;
  percentage: number;
  isStickerUnlocked: boolean;
  isStuck: boolean;
  ageAtRelease: number | null;
  ageNote: string | null;
  placeOfBirth: string | null;
  characterName: string | null;
  creditOrder: number | null;
  billingLabel: string | null;
  creditCreativeNote: string | null;
  isAdditionalVoices: boolean;
  careerOrder: number | null;
  careerTotalWorks: number | null;
  careerNote: string | null;
  oscarInFilm: {
    status: 'won' | 'nominated';
    label: string;
  } | null;
  groupMembership: {
    groupStarId: string;
    groupName: string;
    alameda: 'casais' | 'grupos';
    scopeTarget: 'actors';
  } | null;
  userRanking: PhysicalAlbumUserRanking | null;
}

export interface PhysicalWatchRecommendation {
  uid: string;
  source: 'physical_shelf' | 'secret_draw' | 'chimera_pinned' | 'observatory';
  sourceLabel: string;
  title: string;
  originalTitle: string | null;
  year: number | null;
  tmdbId: number | null;
  posterUrl: string | null;
  reason: string;
  matchedStarName: string | null;
  shelfItemId?: string;
  tabTarget: 'physical_shelf' | 'guilda';
  scopeTarget?: 'secret_draw' | 'chimera' | 'observatory';
  extraBadge?: string | null;
}

export interface PhysicalShelfFilmStatus extends PhysicalShelfFilmSeed {
  watched: boolean;
  movieId: number | null;
  catalogTitle: string | null;
  userRating: number | null;
  oscarWins: number;
  oscarNominations: number;
  platformsWatched: string[];
  tags: string[];
  capsuleLocked: boolean;
  trailerLocked: boolean;
  capsuleMeta: StreamingCapsuleMeta | null;
  connections: StreamingConnectionBadge[];
  albumMatches: StreamingAlbumMatch[];
  universeDetails: PhysicalUniverseDetail[];
  unconqueredCountries: string[];
  albumDossier: PhysicalAlbumStarDossier[];
  watchNowRecommendations: PhysicalWatchRecommendation[];
}

export interface PhysicalShelfRitualRecord {
  ritualId: number;
  itemId: string;
  displayTitle: string;
  category: PhysicalMediaCategory;
  tmdbId: number | null;
  filmTitle: string;
  posterUrl: string | null;
  matchedAt: string;
  isBoxSet: boolean;
  capsuleLocked: boolean;
}

export interface PhysicalShelfItemView {
  id: string;
  category: PhysicalMediaCategory;
  displayTitle: string;
  editionLabel: string | null;
  isBoxSet: boolean;
  spineStyle: {
    bg: string;
    accent: string;
    text?: string;
  };
  primaryPosterUrl: string | null;
  primaryBackdropUrl: string | null;
  releaseYear: number | null;
  watchedCount: number;
  totalFilms: number;
  allWatched: boolean;
  anyWatched: boolean;
  anyCapsuleLocked: boolean;
  hasPendingReturn: boolean;
  pendingRituals: PhysicalShelfRitualRecord[];
  bestUserRating: number | null;
  films: PhysicalShelfFilmStatus[];
}

export interface PhysicalShelfSection {
  id: PhysicalMediaCategory;
  title: string;
  shortLabel: string;
  subtitle: string;
  badgeLabel: string;
  caseCount: number;
  filmCount: number;
  watchedFilmCount: number;
  items: PhysicalShelfItemView[];
}

export interface PhysicalShelfPayload {
  shelves: PhysicalShelfSection[];
  summary: {
    totalCases: number;
    totalFilms: number;
    uniqueFilms: number;
    watchedFilms: number;
    lockedFilms: number;
    pendingReturnCount: number;
  };
}

interface CatalogMovieRow {
  movieId: number;
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  posterUrl: string | null;
  userRating: number | null;
  oscarWins: number;
  oscarNominations: number;
  platforms: string[];
  tags: string[];
  directors: string[];
  countries: string[];
}

interface UnpackedMemberEntry {
  cacheKey: string;
  memberName: string;
  groupStar: WalkStarDefinition;
  alameda: 'casais' | 'grupos';
  kind: 'actor' | 'director';
  roleLabel: string;
  oscarWins: number;
  oscarNominations: number;
  tmdbId: number | null;
  profile: any;
  credits: any[];
}

interface RecommendationCandidate {
  uid: string;
  source: 'physical_shelf' | 'secret_draw' | 'chimera_pinned' | 'observatory';
  sourceLabel: string;
  title: string;
  originalTitle: string | null;
  year: number | null;
  tmdbId: number | null;
  posterUrl: string | null;
  genres: string[];
  directors: string[];
  cast: string[];
  albumNames: string[];
  shelfItemId?: string;
  tabTarget: 'physical_shelf' | 'guilda';
  scopeTarget?: 'secret_draw' | 'chimera' | 'observatory';
  extraBadge?: string | null;
}

interface ShelfSynergyContext {
  catalogByTmdb: Map<number, CatalogMovieRow>;
  catalogByNormKey: Map<string, CatalogMovieRow>;
  lockedIndex: Awaited<ReturnType<typeof loadLockedCapsulesIndex>>;
  walkAlbumIndexes: WalkAlbumLookupIndexes;
  universeAllByNorm: Map<string, { saga: any; movie: any }[]>;
  activeChimeras: any[];
  obsByNorm: Map<string, any>;
  unconqueredCountryNames: Set<string>;
  unconqueredYears: Set<number>;
  membersByTmdb: Map<number, UnpackedMemberEntry[]>;
  membersByNormName: Map<string, UnpackedMemberEntry>;
  starById: Map<string, WalkStarDefinition>;
  groupMembershipByNormName: Map<string, { groupStar: WalkStarDefinition; alameda: 'casais' | 'grupos' }>;
  shelfDiscsByTmdb: Map<number, { itemId: string; film: PhysicalShelfFilmSeed }[]>;
  recommendationCandidates: RecommendationCandidate[];
}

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

function normalizeLookupTextLocal(str: string | null | undefined): string {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolvePersonPhotoUrl(rawPath: string | null | undefined): string | null {
  const val = String(rawPath || '').trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val) || val.startsWith('/images/')) return val;
  if (val.startsWith('/')) return `https://image.tmdb.org/t/p/w342${val}`;
  return val;
}

function parseFlexibleBirthDate(raw: string | null | undefined): { year: number; month: number; day: number } | null {
  const txt = String(raw || '').trim();
  if (!txt) return null;

  const iso = txt.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  }

  const norm = normalizeLookupTextLocal(txt);
  const ptMatch = norm.match(/(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})/);
  if (ptMatch && PT_MONTHS[ptMatch[2]]) {
    return {
      day: Number(ptMatch[1]),
      month: PT_MONTHS[ptMatch[2]],
      year: Number(ptMatch[3]),
    };
  }

  const yearOnly = norm.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearOnly) {
    return { year: Number(yearOnly[1]), month: 1, day: 1 };
  }
  return null;
}

function parseReleaseDate(
  releaseDateRaw: string | null | undefined,
  releaseYear: number | null
): { year: number; month: number; day: number } | null {
  const txt = String(releaseDateRaw || '').trim();
  const iso = txt.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  }
  if (releaseYear && releaseYear > 1900) {
    return { year: Number(releaseYear), month: 7, day: 1 };
  }
  return null;
}

function computeAgeMeta(params: {
  birthdayRaw: string | null | undefined;
  deathdayRaw: string | null | undefined;
  releaseDateRaw: string | null | undefined;
  releaseYear: number | null;
}): { ageAtRelease: number | null; ageNote: string | null } {
  const birth = parseFlexibleBirthDate(params.birthdayRaw);
  const release = parseReleaseDate(params.releaseDateRaw, params.releaseYear);
  if (!birth || !release) return { ageAtRelease: null, ageNote: null };

  const death = parseFlexibleBirthDate(params.deathdayRaw);
  if (death) {
    const dVal = death.year * 10000 + death.month * 100 + death.day;
    const rVal = release.year * 10000 + release.month * 100 + release.day;
    if (dVal < rVal) {
      return { ageAtRelease: null, ageNote: 'Lançamento póstumo' };
    }
  }

  let age = release.year - birth.year;
  if (release.month < birth.month || (release.month === birth.month && release.day < birth.day)) {
    age -= 1;
  }
  if (age < 0 || age > 110) return { ageAtRelease: null, ageNote: null };

  return {
    ageAtRelease: age,
    ageNote: `${age} ${age === 1 ? 'ano' : 'anos'} na estreia`,
  };
}

function findCreditForFilm(credits: any[], film: { tmdbId: number; title: string; originalTitle: string | null; releaseYear: number | null }): any | null {
  if (!Array.isArray(credits) || credits.length === 0) return null;
  const byId = credits.find((c) => Number(c?.id) === Number(film.tmdbId));
  if (byId) return byId;

  const targetKeys = new Set(buildTitleYearKeys(film.title, film.originalTitle, film.releaseYear));
  return (
    credits.find((c) =>
      buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null).some((k) => targetKeys.has(k))
    ) || null
  );
}

function findMatchingFandomWork(
  works: any[],
  film: { title: string; originalTitle: string | null; releaseYear: number | null }
): any | null {
  if (!Array.isArray(works) || works.length === 0) return null;
  const keys = new Set(buildTitleYearKeys(film.title, film.originalTitle, film.releaseYear));
  const normPt = normalizeCompareText(film.title);
  const normOrig = normalizeCompareText(film.originalTitle);

  for (const w of works) {
    const cleanTitle = String(w?.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
    const wKeys = buildTitleYearKeys(cleanTitle, null, w?.year ?? null);
    if (wKeys.some((k) => keys.has(k))) return w;
    if (w?.year == null || film.releaseYear == null || Math.abs(Number(w.year) - Number(film.releaseYear)) <= 1) {
      const candidates = [normalizeCompareText(cleanTitle), ...(Array.isArray(w?.patterns) ? w.patterns.map((p: string) => normalizeCompareText(p)) : [])];
      if (candidates.some((c) => c && (c === normPt || (normOrig && c === normOrig)))) return w;
    }
  }
  return null;
}

function computeCareerSequence(
  credits: any[],
  targetCredit: any,
  tmdbId: number,
  starName: string
): { careerOrder: number | null; careerTotalWorks: number | null; careerNote: string | null } {
  if (!Array.isArray(credits) || credits.length === 0 || !targetCredit) {
    return { careerOrder: null, careerTotalWorks: null, careerNote: null };
  }

  const uniqueMap = new Map<number, any>();
  for (const c of credits) {
    const cid = Number(c?.id || 0);
    if (!cid || uniqueMap.has(cid)) continue;
    uniqueMap.set(cid, c);
  }

  const sorted = Array.from(uniqueMap.values()).sort((a, b) => {
    const da = String(a?.release_date || `${a?.release_year || 9999}-01-01`);
    const db = String(b?.release_date || `${b?.release_year || 9999}-01-01`);
    return da.localeCompare(db);
  });

  const idx = sorted.findIndex((c) => Number(c?.id) === Number(targetCredit?.id || tmdbId));
  if (idx < 0) return { careerOrder: null, careerTotalWorks: sorted.length, careerNote: null };

  const careerOrder = idx + 1;
  const careerTotalWorks = sorted.length;
  let careerNote: string;
  if (careerOrder === 1) {
    careerNote = `🌟 Marca o 1º registro da filmografia de ${starName} na época!`;
  } else if (careerOrder <= 3) {
    careerNote = `🌱 Início de jornada — apenas o ${careerOrder}º filme da carreira na época (de ${careerTotalWorks}).`;
  } else {
    careerNote = `🎞️ Foi o ${careerOrder}º longa da filmografia na época (entre ${careerTotalWorks} obras no TMDB).`;
  }

  return { careerOrder, careerTotalWorks, careerNote };
}

function buildActorDirectorBillingMeta(
  kind: 'actor' | 'director',
  credit: any,
  tmdbId: number
): {
  characterName: string | null;
  creditOrder: number | null;
  billingLabel: string | null;
  creditCreativeNote: string | null;
} {
  if (kind === 'director') {
    const rt = credit?.roleType;
    const label = rt === 'both' ? 'Direção & Roteiro' : rt === 'writer' ? 'Roteiro' : 'Direção';
    return {
      characterName: label,
      creditOrder: null,
      billingLabel: 'Função neste filme',
      creditCreativeNote: rt === 'both' ? '🎥✍️ Comando duplo nas câmeras e no texto!' : null,
    };
  }

  const rawChar = String(credit?.character || '').trim();
  const isUncredited = /\buncredited\b|n[ãa]o creditad[oa]/i.test(rawChar);
  const cleanChar = rawChar
    .replace(/\s*\((uncredited|n[ãa]o creditad[oa])\)\s*/gi, '')
    .trim();
  const order = typeof credit?.order === 'number' && Number.isFinite(credit.order) ? Number(credit.order) : null;

  if (isUncredited) {
    return {
      characterName: cleanChar || 'Participação sem créditos',
      creditOrder: order,
      billingLabel: 'Sem Créditos',
      creditCreativeNote: 'Ué… como ele está no filme se nem apareceu nos créditos oficiais?! 🕵️‍♂️👀',
    };
  }

  if (order === null) {
    return {
      characterName: cleanChar || null,
      creditOrder: null,
      billingLabel: 'Elenco',
      creditCreativeNote: null,
    };
  }

  if (order === 0) {
    return {
      characterName: cleanChar || null,
      creditOrder: order,
      billingLabel: 'Protagonista (#1)',
      creditCreativeNote: '👑 Topo absoluto do cartaz!',
    };
  }
  if (order <= 2) {
    return {
      characterName: cleanChar || null,
      creditOrder: order,
      billingLabel: `Elenco Principal (#${order + 1})`,
      creditCreativeNote: null,
    };
  }
  if (order <= 7) {
    return {
      characterName: cleanChar || null,
      creditOrder: order,
      billingLabel: `Elenco de Apoio (#${order + 1})`,
      creditCreativeNote: null,
    };
  }
  if (order <= 13) {
    return {
      characterName: cleanChar || null,
      creditOrder: order,
      billingLabel: `Participação (#${order + 1})`,
      creditCreativeNote: null,
    };
  }

  const jokes = [
    'Peraí… ele realmente está nesse filme?! 👀 Se piscar, perde!',
    'Missão Lupa! 🔎 Aparição relâmpago nos créditos.',
    'Achou ele no filme? 😅 Quase escondido lá no final!',
  ];
  return {
    characterName: cleanChar || null,
    creditOrder: order,
    billingLabel: `Crédito #${order + 1}`,
    creditCreativeNote: jokes[(Number(tmdbId) + order) % jokes.length],
  };
}

function computeUserPersonalStarRanking(params: {
  starId: string;
  starName: string;
  credits: any[];
  fandomWorks: any[];
  currentFilmMatched: CatalogMovieRow | null;
  ctx: ShelfSynergyContext;
}): PhysicalAlbumUserRanking | null {
  const { starId, starName, credits, fandomWorks, currentFilmMatched, ctx } = params;
  if (!currentFilmMatched || !(currentFilmMatched.userRating && currentFilmMatched.userRating > 0)) {
    return null;
  }

  const seenCatalogIds = new Map<number, CatalogMovieRow>();
  const registerHit = (row: CatalogMovieRow | undefined | null) => {
    if (!row || !(row.userRating && row.userRating > 0)) return;
    seenCatalogIds.set(row.movieId, row);
  };

  registerHit(currentFilmMatched);

  for (const c of credits || []) {
    if (c?.id && ctx.catalogByTmdb.has(Number(c.id))) {
      registerHit(ctx.catalogByTmdb.get(Number(c.id)));
      continue;
    }
    for (const k of buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null)) {
      if (ctx.catalogByNormKey.has(k)) registerHit(ctx.catalogByNormKey.get(k));
    }
  }

  for (const req of WALK_OF_FAME_CURATED_MOVIES[starId] || []) {
    const clean = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
    for (const term of [clean, ...(req.patterns || [])]) {
      const cleanTerm = String(term).replace(/\s*\(\d{4}\)\s*$/, '').trim();
      for (const k of buildTitleYearKeys(cleanTerm, null, req.year ?? null)) {
        if (ctx.catalogByNormKey.has(k)) registerHit(ctx.catalogByNormKey.get(k));
      }
    }
  }

  for (const fw of fandomWorks || []) {
    const clean = String(fw?.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
    for (const k of buildTitleYearKeys(clean, null, fw?.year ?? null)) {
      if (ctx.catalogByNormKey.has(k)) registerHit(ctx.catalogByNormKey.get(k));
    }
  }

  const ratedRows = Array.from(seenCatalogIds.values());
  if (ratedRows.length < 3) return null;

  ratedRows.sort((a, b) => Number(b.userRating) - Number(a.userRating) || a.title.localeCompare(b.title));
  const rankIdx = ratedRows.findIndex((r) => r.movieId === currentFilmMatched.movieId);
  if (rankIdx < 0) return null;

  const rankInActorFilms = rankIdx + 1;
  const watchedRatedCount = ratedRows.length;
  const currentRating = Number(currentFilmMatched.userRating);
  const sum = ratedRows.reduce((acc, r) => acc + Number(r.userRating || 0), 0);
  const userAverageForStar = Number((sum / watchedRatedCount).toFixed(2));
  const scoreStr = currentRating.toFixed(2);
  const avgStr = userAverageForStar.toFixed(2);

  let creativePhrase: string;
  if (rankInActorFilms === 1) {
    creativePhrase = `👑 Você acredita que este é o SEU trabalho favorito de ${starName}? Ocupa o seu Top #1 entre os ${watchedRatedCount} vistos, com nota ${scoreStr}!`;
  } else if (rankInActorFilms === 2) {
    creativePhrase = `🥈 Medalha de Prata! Este filme é o seu Top #2 de ${starName} (nota ${scoreStr} entre ${watchedRatedCount} filmes avaliados).`;
  } else if (rankInActorFilms === 3) {
    creativePhrase = `🥉 Pódio garantido! Fecha o seu Top #3 pessoal de ${starName} com nota ${scoreStr} (de ${watchedRatedCount} vistos).`;
  } else if (currentRating >= userAverageForStar) {
    creativePhrase = `🎬 Ocupa a #${rankInActorFilms}ª posição entre os ${watchedRatedCount} filmes de ${starName} que você já avaliou (nota ${scoreStr}, acima da sua média de ${avgStr})!`;
  } else {
    creativePhrase = `📽️ Fica em #${rankInActorFilms}º lugar no seu ranking de ${starName} (nota ${scoreStr} entre ${watchedRatedCount} filmes) — não bateu o pódio, mas marca presença na estante!`;
  }

  return {
    watchedRatedCount,
    rankInActorFilms,
    currentRating,
    userAverageForStar,
    creativePhrase,
  };
}

async function fetchCatalogMoviesIndex(): Promise<{
  byTmdb: Map<number, CatalogMovieRow>;
  byNormKey: Map<string, CatalogMovieRow>;
}> {
  const res = await query(`
    SELECT
      m.id AS movie_id,
      m.tmdb_id,
      m.title,
      m.original_title,
      m.release_year,
      m.poster_url,
      COALESCE(m.oscar_wins, 0) AS oscar_wins,
      COALESCE(m.oscar_nominations, 0) AS oscar_nominations,
      MAX(mv.user_rating) AS user_rating,
      COALESCE(ARRAY_REMOVE(ARRAY_AGG(DISTINCT mv.platform), NULL), '{}') AS platforms,
      COALESCE(ARRAY_REMOVE(ARRAY_AGG(DISTINCT ut.name), NULL), '{}') AS tags,
      COALESCE(ARRAY_REMOVE(ARRAY_AGG(DISTINCT d.name), NULL), '{}') AS directors,
      COALESCE(ARRAY_REMOVE(ARRAY_AGG(DISTINCT c.name), NULL), '{}') AS countries
    FROM movies m
    JOIN movie_views mv ON mv.movie_id = m.id
    LEFT JOIN movie_tags mt ON m.id = mt.movie_id
    LEFT JOIN user_tags ut ON mt.tag_id = ut.id
    LEFT JOIN movie_directors md ON m.id = md.movie_id
    LEFT JOIN directors d ON md.director_id = d.id
    LEFT JOIN movie_countries mc ON m.id = mc.movie_id
    LEFT JOIN countries c ON mc.country_id = c.id
    GROUP BY m.id
  `);

  const byTmdb = new Map<number, CatalogMovieRow>();
  const byNormKey = new Map<string, CatalogMovieRow>();

  for (const r of res.rows) {
    const row: CatalogMovieRow = {
      movieId: Number(r.movie_id),
      tmdbId: r.tmdb_id ? Number(r.tmdb_id) : null,
      title: String(r.title || ''),
      originalTitle: r.original_title ? String(r.original_title) : null,
      releaseYear: r.release_year ? Number(r.release_year) : null,
      posterUrl: r.poster_url ? String(r.poster_url) : null,
      userRating: r.user_rating != null ? Number(r.user_rating) : null,
      oscarWins: Number(r.oscar_wins || 0),
      oscarNominations: Number(r.oscar_nominations || 0),
      platforms: Array.isArray(r.platforms) ? r.platforms.filter(Boolean) : [],
      tags: Array.isArray(r.tags) ? r.tags.filter(Boolean) : [],
      directors: Array.isArray(r.directors) ? r.directors.filter(Boolean) : [],
      countries: Array.isArray(r.countries) ? r.countries.filter(Boolean) : [],
    };

    if (row.tmdbId) {
      byTmdb.set(row.tmdbId, row);
    }
    const y = row.releaseYear ?? -1;
    if (row.title) {
      byNormKey.set(`${normalizeCompareText(row.title)}::${y}`, row);
    }
    if (row.originalTitle) {
      byNormKey.set(`${normalizeCompareText(row.originalTitle)}::${y}`, row);
    }
  }

  return { byTmdb, byNormKey };
}

function isCandidateWatchedOrLocked(
  cand: { tmdbId?: number | null; title?: string | null; originalTitle?: string | null; year?: number | null },
  ctx: {
    byTmdb: Map<number, CatalogMovieRow>;
    byNormKey: Map<string, CatalogMovieRow>;
    lockedIndex: Awaited<ReturnType<typeof loadLockedCapsulesIndex>>;
  }
): boolean {
  if (cand.tmdbId && ctx.byTmdb.has(Number(cand.tmdbId))) return true;
  const years = cand.year ? [cand.year, cand.year - 1, cand.year + 1] : [-1];
  for (const y of years) {
    if (cand.title && ctx.byNormKey.has(`${normalizeCompareText(cand.title)}::${y}`)) return true;
    if (cand.originalTitle && ctx.byNormKey.has(`${normalizeCompareText(cand.originalTitle)}::${y}`)) return true;
  }

  const locked = findMatchingLockedCapsule(
    {
      tmdbId: cand.tmdbId ?? null,
      title: cand.title ?? '',
      originalTitle: cand.originalTitle ?? null,
      releaseYear: cand.year ?? null,
    },
    ctx.lockedIndex
  );
  return Boolean(locked);
}

async function loadShelfSynergyContext(
  includeLab: boolean,
  preloadedShelfItems?: PhysicalShelfItemSeed[]
): Promise<ShelfSynergyContext> {
  await ensureChimeraTables();

  const [
    catalogIndex,
    lockedIndex,
    chimeraStatusRes,
    observatoryStatusRes,
    universeCodexRes,
    worldChallengeRes,
    walkCacheRes,
    fandomCacheRes,
    walkSummaryRes,
    secretPicksRes,
  ] = await Promise.all([
    fetchCatalogMoviesIndex(),
    loadLockedCapsulesIndex(includeLab),
    getChimeraStatus(false, { skipOracleHydrate: true }).catch(() => null),
    getObservatoryStatus().catch(() => null),
    evaluateAndBuildUniverseCodex({ persist: false }).catch(() => null),
    getCachedWorldChallengePayload().catch(() => null),
    query(`SELECT cache_key, tmdb_person_id, profile_json, credits_json, wiki_thumbnail FROM walk_of_fame_person_cache`).catch(
      () => ({ rows: [] as any[] })
    ),
    query(
      `SELECT star_id, fandom_page, fandom_image_url, birth_date_text, death_date_text, works_json FROM walk_of_fame_fandom_credits`
    ).catch(() => ({ rows: [] as any[] })),
    buildWalkOfFameSummaryPayload({ forceRefresh: false }).catch(() => null),
    query(`SELECT id, card_json FROM secret_draw_picks WHERE status = 'active'`).catch(() => ({ rows: [] as any[] })),
  ]);

  const timeMachineData = await buildTimeMachinePayload(worldChallengeRes || undefined).catch(() => null);

  const walkAlbumIndexes = buildWalkAlbumIndexes({
    walkSummaryRes,
    walkCacheRows: walkCacheRes.rows || [],
    fandomCacheRows: fandomCacheRes.rows || [],
  });

  const starById = new Map<string, WalkStarDefinition>();
  const groupMembershipByNormName = new Map<string, { groupStar: WalkStarDefinition; alameda: 'casais' | 'grupos' }>();
  const membersByTmdb = new Map<number, UnpackedMemberEntry[]>();
  const membersByNormName = new Map<string, UnpackedMemberEntry>();

  for (const st of WALK_OF_FAME_STARS) {
    starById.set(st.id, st);
    const isGroupAlameda = st.kind === 'group' || st.alameda === 'casais' || st.alameda === 'grupos';
    if (!isGroupAlameda || !Array.isArray(st.groupMembers)) continue;
    if (st.kind === 'composer') continue;

    const alameda: 'casais' | 'grupos' = st.alameda === 'casais' ? 'casais' : 'grupos';
    for (const gm of st.groupMembers) {
      const gmNorm = normalizeCompareText(gm.name);
      if (gmNorm && !groupMembershipByNormName.has(gmNorm)) {
        groupMembershipByNormName.set(gmNorm, { groupStar: st, alameda });
      }

      const memberKey = `${st.id}::${normalizeLookupTextLocal(gm.name).replace(/\s+/g, '_')}`;
      const cacheRow = walkAlbumIndexes.personCacheByKey.get(memberKey);
      const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];
      const memberKind: 'actor' | 'director' = st.kind === 'director' ? 'director' : 'actor';

      const entry: UnpackedMemberEntry = {
        cacheKey: memberKey,
        memberName: gm.name,
        groupStar: st,
        alameda,
        kind: memberKind,
        roleLabel: gm.roleLabel || (memberKind === 'director' ? 'Diretor(a)' : 'Ator / Atriz'),
        oscarWins: Number(gm.oscarWins || 0),
        oscarNominations: Number(gm.oscarNominations || 0),
        tmdbId: gm.tmdbId ?? (cacheRow?.tmdb_person_id ? Number(cacheRow.tmdb_person_id) : null),
        profile: cacheRow?.profile_json || {},
        credits,
      };

      if (gmNorm && !membersByNormName.has(gmNorm)) {
        membersByNormName.set(gmNorm, entry);
      }
      for (const c of credits) {
        const cid = Number(c?.id || 0);
        if (!cid) continue;
        const arr = membersByTmdb.get(cid) || [];
        if (!arr.some((x) => x.cacheKey === memberKey)) {
          arr.push(entry);
          membersByTmdb.set(cid, arr);
        }
      }
    }
  }

  // Índice de todas as mídias físicas por tmdbId (lidas dinamicamente do PostgreSQL)
  const shelfItems = preloadedShelfItems || (await loadAllPhysicalShelfItems());
  const shelfDiscsByTmdb = new Map<number, { itemId: string; film: PhysicalShelfFilmSeed }[]>();
  const recommendationCandidates: RecommendationCandidate[] = [];
  const checkCtx = { byTmdb: catalogIndex.byTmdb, byNormKey: catalogIndex.byNormKey, lockedIndex };

  for (const item of shelfItems) {
    for (const f of item.films) {
      const list = shelfDiscsByTmdb.get(f.tmdbId) || [];
      if (!list.some((x) => x.itemId === item.id)) {
        list.push({ itemId: item.id, film: f });
        shelfDiscsByTmdb.set(f.tmdbId, list);
      }

      if (
        !isCandidateWatchedOrLocked(
          { tmdbId: f.tmdbId, title: f.title, originalTitle: f.originalTitle, year: f.releaseYear },
          checkCtx
        )
      ) {
        recommendationCandidates.push({
          uid: `shelf_${item.id}_${f.tmdbId}`,
          source: 'physical_shelf',
          sourceLabel: 'Estante Física',
          title: f.title,
          originalTitle: f.originalTitle || null,
          year: f.releaseYear,
          tmdbId: f.tmdbId,
          posterUrl: f.posterUrl,
          genres: f.genres || [],
          directors: f.directors || [],
          cast: f.cast || [],
          albumNames: [],
          shelfItemId: item.id,
          tabTarget: 'physical_shelf',
        });
      }
    }
  }

  // Sorteados ativos do Sorteio Secreto
  for (const row of secretPicksRes.rows || []) {
    const r = row?.card_json?.resolved;
    if (!r?.title) continue;
    const candInfo = {
      tmdbId: r.tmdbId ? Number(r.tmdbId) : null,
      title: String(r.title),
      originalTitle: r.originalTitle ? String(r.originalTitle) : null,
      year: r.releaseYear ? Number(r.releaseYear) : null,
    };
    if (isCandidateWatchedOrLocked(candInfo, checkCtx)) continue;

    recommendationCandidates.push({
      uid: `secret_${row.id}`,
      source: 'secret_draw',
      sourceLabel: 'Sorteado',
      title: candInfo.title,
      originalTitle: candInfo.originalTitle,
      year: candInfo.year,
      tmdbId: candInfo.tmdbId,
      posterUrl: r.posterUrl || null,
      genres: Array.isArray(r.genres) ? r.genres : [],
      directors: Array.isArray(r.directors) ? r.directors : [],
      cast: Array.isArray(r.cast) ? r.cast : [],
      albumNames: [],
      tabTarget: 'guilda',
      scopeTarget: 'secret_draw',
    });
  }

  // Filmes fixados na Quimera
  for (const ch of chimeraStatusRes?.activeChimeras || []) {
    const pt = ch?.recipe?.pinnedTarget;
    if (!pt?.title) continue;
    const candInfo = {
      tmdbId: pt.tmdbId ? Number(pt.tmdbId) : null,
      title: String(pt.title),
      originalTitle: pt.originalTitle ? String(pt.originalTitle) : null,
      year: pt.releaseYear ? Number(pt.releaseYear) : null,
    };
    if (isCandidateWatchedOrLocked(candInfo, checkCtx)) continue;

    recommendationCandidates.push({
      uid: `chimera_${ch.id}`,
      source: 'chimera_pinned',
      sourceLabel: 'Fixado na Quimera',
      title: candInfo.title,
      originalTitle: candInfo.originalTitle,
      year: candInfo.year,
      tmdbId: candInfo.tmdbId,
      posterUrl: pt.posterUrl || null,
      genres: Array.isArray(pt.genres) ? pt.genres : [],
      directors: Array.isArray(pt.directors) ? pt.directors : [],
      cast: [],
      albumNames: Array.isArray(pt.albumNames) ? pt.albumNames : [],
      tabTarget: 'guilda',
      scopeTarget: 'chimera',
      extraBadge: ch?.recipe?.creatureTitle || null,
    });
  }

  // Disponíveis no Observatório Astral
  const seenObsKeys = new Set<string>();
  for (const obs of observatoryStatusRes?.missingMoviesInGalaxy || []) {
    if (!obs?.title || obs.catalogWatched) continue;
    const dedupeKey = `${normalizeCompareText(obs.title)}::${obs.year || ''}`;
    if (seenObsKeys.has(dedupeKey)) continue;
    seenObsKeys.add(dedupeKey);

    const rawObsTmdbId = (obs as { tmdbId?: number | null }).tmdbId;
    const candInfo = {
      tmdbId: rawObsTmdbId ? Number(rawObsTmdbId) : null,
      title: String(obs.title),
      originalTitle: obs.originalTitle ? String(obs.originalTitle) : null,
      year: obs.year ? Number(obs.year) : null,
    };
    if (isCandidateWatchedOrLocked(candInfo, checkCtx)) continue;

    recommendationCandidates.push({
      uid: `obs_${obs.constellationId || ''}_${obs.nodeIndex ?? ''}_${dedupeKey}`,
      source: 'observatory',
      sourceLabel: 'Observatório Astral',
      title: candInfo.title,
      originalTitle: candInfo.originalTitle,
      year: candInfo.year,
      tmdbId: candInfo.tmdbId,
      posterUrl: obs.posterUrl || null,
      genres: [],
      directors: [],
      cast: [],
      albumNames: [],
      tabTarget: 'guilda',
      scopeTarget: 'observatory',
      extraBadge: obs.constellationName
        ? `${obs.constellationSymbol || '🔭'} ${obs.constellationName}`
        : null,
    });
  }

  // Universo: indexar sagas
  const universeAllByNorm = new Map<string, { saga: any; movie: any }[]>();
  for (const saga of universeCodexRes?.sagas || []) {
    for (const mv of saga.movies || []) {
      for (const k of buildTitleYearKeys(mv.title, mv.originalTitle, mv.year)) {
        const list = universeAllByNorm.get(k) || [];
        if (!list.some((x) => x.saga.id === saga.id)) {
          list.push({ saga, movie: mv });
          universeAllByNorm.set(k, list);
        }
      }
    }
  }

  const activeChimeras = chimeraStatusRes?.activeChimeras || [];

  const obsByNorm = new Map<string, any>();
  for (const st of observatoryStatusRes?.missingMoviesInGalaxy || []) {
    for (const k of buildTitleYearKeys(st.title, st.originalTitle, st.year)) {
      obsByNorm.set(k, st);
    }
  }

  const unconqueredCountryNames = new Set<string>();
  if (worldChallengeRes) {
    for (const c of [...(worldChallengeRes.countries || []), ...(worldChallengeRes.historicalCountries || [])]) {
      if (c.status !== 'conquered') {
        unconqueredCountryNames.add(normalizeCompareText(c.name));
      }
    }
  }

  const unconqueredYears = new Set<number>();
  if (timeMachineData) {
    for (const dec of timeMachineData.decades || []) {
      for (const yr of dec.years || []) {
        if (yr.status !== 'conquered') {
          unconqueredYears.add(Number(yr.year));
        }
      }
    }
  }

  return {
    catalogByTmdb: catalogIndex.byTmdb,
    catalogByNormKey: catalogIndex.byNormKey,
    lockedIndex,
    walkAlbumIndexes,
    universeAllByNorm,
    activeChimeras,
    obsByNorm,
    unconqueredCountryNames,
    unconqueredYears,
    membersByTmdb,
    membersByNormName,
    starById,
    groupMembershipByNormName,
    shelfDiscsByTmdb,
    recommendationCandidates,
  };
}

function matchCatalogFilm(
  film: PhysicalShelfFilmSeed,
  ctx: ShelfSynergyContext
): CatalogMovieRow | null {
  if (film.tmdbId && ctx.catalogByTmdb.has(film.tmdbId)) {
    return ctx.catalogByTmdb.get(film.tmdbId)!;
  }

  const years = film.releaseYear ? [film.releaseYear, film.releaseYear - 1, film.releaseYear + 1] : [-1];
  for (const y of years) {
    const keyPt = `${normalizeCompareText(film.title)}::${y}`;
    if (ctx.catalogByNormKey.has(keyPt)) return ctx.catalogByNormKey.get(keyPt)!;

    if (film.originalTitle) {
      const keyOrig = `${normalizeCompareText(film.originalTitle)}::${y}`;
      if (ctx.catalogByNormKey.has(keyOrig)) return ctx.catalogByNormKey.get(keyOrig)!;
    }
  }

  return null;
}

const FILM_SPECIFIC_PERSON_OSCARS: Record<string, { status: 'won' | 'nominated'; label: string }> = {
  '13::tom hanks': {
    status: 'won',
    label: 'Venceu o Oscar de Melhor Ator por este filme!',
  },
  '44826::martin scorsese': {
    status: 'nominated',
    label: 'Indicado ao Oscar (Melhor Direção & Filme) por este filme!',
  },
  '329865::denis villeneuve': {
    status: 'nominated',
    label: 'Indicado ao Oscar de Melhor Diretor por este filme!',
  },
  '68718::quentin tarantino': {
    status: 'won',
    label: 'Venceu o Oscar de Melhor Roteiro Original por este filme!',
  },
  '515001::taika waititi': {
    status: 'won',
    label: 'Venceu o Oscar de Melhor Roteiro Adaptado por este filme!',
  },
  '515001::scarlett johansson': {
    status: 'nominated',
    label: 'Indicada ao Oscar de Melhor Atriz Coadjuvante por este filme!',
  },
};

function getFilmSpecificPersonOscar(
  tmdbId: number,
  personName: string
): { status: 'won' | 'nominated'; label: string } | null {
  const key = `${Number(tmdbId)}::${normalizeCompareText(personName)}`;
  return FILM_SPECIFIC_PERSON_OSCARS[key] || null;
}

function buildAlbumDossierForFilm(params: {
  seed: PhysicalShelfFilmSeed;
  matchedCatalog: CatalogMovieRow | null;
  albumMatches: StreamingAlbumMatch[];
  effectiveTitle: string;
  effectiveOrig: string | null;
  effectiveYear: number | null;
  ctx: ShelfSynergyContext;
}): PhysicalAlbumStarDossier[] {
  const { seed, matchedCatalog, albumMatches, effectiveTitle, effectiveOrig, effectiveYear, ctx } = params;
  const filmProbe = {
    tmdbId: seed.tmdbId,
    title: effectiveTitle,
    originalTitle: effectiveOrig,
    releaseYear: effectiveYear,
  };

  const dossier: PhysicalAlbumStarDossier[] = [];
  const includedNormNames = new Set<string>();

  // 1. Estrelas individuais (atores, diretores e dubladores)
  const prelimActorsDirectors: Array<{ alb: StreamingAlbumMatch; star: WalkStarDefinition; credit: any; credits: any[]; profile: any }> = [];
  const prelimDubladores: Array<{ alb: StreamingAlbumMatch; star: WalkStarDefinition }> = [];

  for (const alb of albumMatches) {
    if (alb.kind === 'composer') continue;
    const star = ctx.starById.get(alb.starId);
    if (!star) continue;

    if (alb.kind === 'dublador') {
      prelimDubladores.push({ alb, star });
      continue;
    }

    const cacheRow = ctx.walkAlbumIndexes.personCacheByKey.get(star.id);
    const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];
    const profile = cacheRow?.profile_json || {};
    const credit = findCreditForFilm(credits, filmProbe);

    // Evita falso positivo em diretor cujo nome não bate nem com diretor do filme nem com créditos TMDB do filme
    if (alb.kind === 'director' && !credit) {
      const starNorm = normalizeCompareText(star.name);
      const isActualDirector = (seed.directors || []).some((d) => normalizeCompareText(d) === starNorm);
      if (!isActualDirector) continue;
    }

    prelimActorsDirectors.push({ alb, star, credit, credits, profile });
  }

  // 2. Descompactar membros individuais de Grupos & Casais que atuam/dirigem NESTE filme
  const candidateMembers: UnpackedMemberEntry[] = [];
  for (const m of ctx.membersByTmdb.get(Number(seed.tmdbId)) || []) {
    candidateMembers.push(m);
  }
  for (const rawName of [...(seed.cast || []), ...(seed.directors || [])]) {
    const m = ctx.membersByNormName.get(normalizeCompareText(rawName));
    if (m && !candidateMembers.some((x) => x.cacheKey === m.cacheKey)) {
      candidateMembers.push(m);
    }
  }

  for (const item of prelimActorsDirectors) {
    const { alb, star, credit, credits, profile } = item;
    const starNorm = normalizeCompareText(star.name);
    includedNormNames.add(starNorm);

    const kind: 'actor' | 'director' = alb.kind === 'director' ? 'director' : 'actor';
    const ageMeta = computeAgeMeta({
      birthdayRaw: profile?.birthday,
      deathdayRaw: profile?.deathday,
      releaseDateRaw: credit?.release_date,
      releaseYear: effectiveYear,
    });
    const billingMeta = buildActorDirectorBillingMeta(kind, credit, seed.tmdbId);
    const careerMeta = computeCareerSequence(credits, credit, seed.tmdbId, star.name);
    const groupRel = ctx.groupMembershipByNormName.get(starNorm);
    const userRanking = computeUserPersonalStarRanking({
      starId: star.id,
      starName: star.name,
      credits,
      fandomWorks: [],
      currentFilmMatched: matchedCatalog,
      ctx,
    });

    dossier.push({
      starId: star.id,
      targetStarId: star.id,
      name: star.name,
      kind,
      roleLabel: alb.roleLabel,
      icon: alb.icon,
      photoUrl: alb.photoUrl || resolvePersonPhotoUrl(profile?.profilePath),
      scopeTarget: kind === 'director' ? 'directors' : 'actors',
      rpgRank: alb.rpgRank,
      watchedCount: alb.watchedCount,
      ceiling: alb.ceiling,
      percentage: alb.percentage,
      isStickerUnlocked: Boolean(alb.isStickerUnlocked),
      isStuck: Boolean(alb.isStuck),
      ageAtRelease: ageMeta.ageAtRelease,
      ageNote: ageMeta.ageNote,
      placeOfBirth: profile?.placeOfBirth ? String(profile.placeOfBirth) : null,
      characterName: billingMeta.characterName,
      creditOrder: billingMeta.creditOrder,
      billingLabel: billingMeta.billingLabel,
      creditCreativeNote: billingMeta.creditCreativeNote,
      isAdditionalVoices: false,
      careerOrder: careerMeta.careerOrder,
      careerTotalWorks: careerMeta.careerTotalWorks,
      careerNote: careerMeta.careerNote,
      oscarInFilm: getFilmSpecificPersonOscar(seed.tmdbId, star.name),
      groupMembership: groupRel
        ? {
            groupStarId: groupRel.groupStar.id,
            groupName: groupRel.groupStar.name,
            alameda: groupRel.alameda,
            scopeTarget: 'actors',
          }
        : null,
      userRanking,
    });
  }

  for (const m of candidateMembers) {
    const mNorm = normalizeCompareText(m.memberName);
    if (!mNorm || includedNormNames.has(mNorm)) continue;
    includedNormNames.add(mNorm);

    const credit = findCreditForFilm(m.credits, filmProbe);
    const inSeedCastOrDir = [...(seed.cast || []), ...(seed.directors || [])].some(
      (n) => normalizeCompareText(n) === mNorm
    );
    if (!credit && !inSeedCastOrDir) continue;

    const ws = ctx.walkAlbumIndexes.walkSummaryById.get(m.groupStar.id);
    const ageMeta = computeAgeMeta({
      birthdayRaw: m.profile?.birthday,
      deathdayRaw: m.profile?.deathday,
      releaseDateRaw: credit?.release_date,
      releaseYear: effectiveYear,
    });
    const billingMeta = buildActorDirectorBillingMeta(m.kind, credit, seed.tmdbId);
    const careerMeta = computeCareerSequence(m.credits, credit, seed.tmdbId, m.memberName);
    const userRanking = computeUserPersonalStarRanking({
      starId: m.groupStar.id,
      starName: m.memberName,
      credits: m.credits,
      fandomWorks: [],
      currentFilmMatched: matchedCatalog,
      ctx,
    });

    dossier.push({
      starId: m.cacheKey,
      targetStarId: m.groupStar.id,
      name: m.memberName,
      kind: m.kind,
      roleLabel: m.kind === 'director' ? 'Diretor(a)' : 'Ator / Atriz',
      icon: m.groupStar.icon || '⭐',
      photoUrl: resolvePersonPhotoUrl(m.profile?.profilePath) || ws?.activePhotoUrl || ws?.photoUrl || null,
      scopeTarget: m.kind === 'director' ? 'directors' : 'actors',
      rpgRank: String(ws?.rpgRank || 'E'),
      watchedCount: Number(ws?.watchedCount || 0),
      ceiling: Number(ws?.ceiling || 0),
      percentage: Number(ws?.percentage || 0),
      isStickerUnlocked: Boolean(ws?.isStickerUnlocked),
      isStuck: Boolean(ws?.isStuck),
      ageAtRelease: ageMeta.ageAtRelease,
      ageNote: ageMeta.ageNote,
      placeOfBirth: m.profile?.placeOfBirth ? String(m.profile.placeOfBirth) : null,
      characterName: billingMeta.characterName,
      creditOrder: billingMeta.creditOrder,
      billingLabel: billingMeta.billingLabel,
      creditCreativeNote: billingMeta.creditCreativeNote,
      isAdditionalVoices: false,
      careerOrder: careerMeta.careerOrder,
      careerTotalWorks: careerMeta.careerTotalWorks,
      careerNote: careerMeta.careerNote,
      oscarInFilm: getFilmSpecificPersonOscar(seed.tmdbId, m.memberName),
      groupMembership: {
        groupStarId: m.groupStar.id,
        groupName: m.groupStar.name,
        alameda: m.alameda,
        scopeTarget: 'actors',
      },
      userRanking,
    });
  }

  // Ordenar atores/diretores: Protagonista primeiro, depois diretores, por order crescente
  dossier.sort((a, b) => {
    const ao = a.creditOrder ?? (a.kind === 'director' ? 1 : 99);
    const bo = b.creditOrder ?? (b.kind === 'director' ? 1 : 99);
    return ao - bo;
  });

  const hasActorOrDirector = dossier.length > 0;

  // 3. Dubladores com frases criativas ("E você ouviu a voz de..." e "Vozes adicionais"!)
  for (const { alb, star } of prelimDubladores) {
    const fandomRow = ctx.walkAlbumIndexes.fandomByStarId.get(star.id);
    const works: any[] = Array.isArray(fandomRow?.works_json) ? fandomRow.works_json : [];
    const matchedWork = findMatchingFandomWork(works, filmProbe);
    const curatedHit = (WALK_OF_FAME_CURATED_MOVIES[star.id] || []).find((req) => {
      const clean = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      const reqKeys = buildTitleYearKeys(clean, null, req.year ?? null);
      const filmKeys = buildTitleYearKeys(effectiveTitle, effectiveOrig, effectiveYear);
      return reqKeys.some((k) => filmKeys.includes(k));
    });

    const rawChar = String(matchedWork?.character || curatedHit?.character || '').trim();
    const isAdditionalVoices = /vozes?\s*adicionais?|vozes\s*adicional/i.test(rawChar);
    const cleanChar = isAdditionalVoices ? 'Vozes adicionais' : rawChar || null;

    const ageMeta = computeAgeMeta({
      birthdayRaw: fandomRow?.birth_date_text,
      deathdayRaw: fandomRow?.death_date_text,
      releaseDateRaw: effectiveYear ? `${effectiveYear}-07-01` : null,
      releaseYear: effectiveYear,
    });

    let creditCreativeNote: string | null = null;
    if (isAdditionalVoices) {
      creditCreativeNote = 'Talvez eu tenha ouvido um grito dele no meio da cena! 🎙️👀';
    } else if (hasActorOrDirector) {
      creditCreativeNote = `🎙️ E você também ouviu a voz de ${star.name} neste filme!`;
    }

    const userRanking = computeUserPersonalStarRanking({
      starId: star.id,
      starName: star.name,
      credits: [],
      fandomWorks: works,
      currentFilmMatched: matchedCatalog,
      ctx,
    });

    const isDuo = Array.isArray(star.groupMembers) && star.groupMembers.length > 1;

    dossier.push({
      starId: star.id,
      targetStarId: star.id,
      name: star.name,
      kind: 'dublador',
      roleLabel: 'Dublador(a) BR',
      icon: alb.icon || '🎙️',
      photoUrl: alb.photoUrl || fandomRow?.fandom_image_url || null,
      scopeTarget: 'dubladores',
      rpgRank: alb.rpgRank,
      watchedCount: alb.watchedCount,
      ceiling: alb.ceiling,
      percentage: alb.percentage,
      isStickerUnlocked: Boolean(alb.isStickerUnlocked),
      isStuck: Boolean(alb.isStuck),
      ageAtRelease: ageMeta.ageAtRelease,
      ageNote: ageMeta.ageNote,
      placeOfBirth: null,
      characterName: cleanChar,
      creditOrder: null,
      billingLabel: isAdditionalVoices ? 'Participação Vocal' : 'Personagem Dublado',
      creditCreativeNote,
      isAdditionalVoices,
      careerOrder: null,
      careerTotalWorks: works.length > 0 ? works.length : null,
      careerNote: null,
      oscarInFilm: null,
      groupMembership: isDuo
        ? {
            groupStarId: star.id,
            groupName: star.name,
            alameda: 'grupos',
            scopeTarget: 'actors',
          }
        : null,
      userRanking,
    });
  }

  return dossier;
}

function buildRecommendationsForFilm(params: {
  seed: PhysicalShelfFilmSeed;
  albumDossier: PhysicalAlbumStarDossier[];
  ctx: ShelfSynergyContext;
}): PhysicalWatchRecommendation[] {
  const { seed, albumDossier, ctx } = params;
  const currentNormTitle = normalizeCompareText(seed.title);

  // Recomendacoes baseadas EXCLUSIVAMENTE em estrelas que pertencem ao Album da Fama deste filme!
  const starMatchLookup = albumDossier.map((s) => {
    const cacheRow = ctx.walkAlbumIndexes.personCacheByKey.get(s.starId);
    const credits: any[] = Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : [];
    const tmdbIds = new Set<number>(credits.map((c) => Number(c?.id || 0)).filter(Boolean));
    const titleKeys = new Set<string>();

    for (const c of credits) {
      for (const k of buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null)) {
        titleKeys.add(k);
      }
    }
    for (const req of WALK_OF_FAME_CURATED_MOVIES[s.targetStarId] || []) {
      const clean = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      for (const term of [clean, ...(req.patterns || [])]) {
        const cleanTerm = String(term).replace(/\s*\(\d{4}\)\s*$/, '').trim();
        for (const k of buildTitleYearKeys(cleanTerm, null, req.year ?? null)) titleKeys.add(k);
      }
    }
    const fandomRow = ctx.walkAlbumIndexes.fandomByStarId.get(s.targetStarId);
    for (const fw of fandomRow?.works_json || []) {
      const clean = String(fw?.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      for (const k of buildTitleYearKeys(clean, null, fw?.year ?? null)) titleKeys.add(k);
    }

    return {
      name: s.name,
      kind: s.kind,
      normName: normalizeCompareText(s.name),
      tmdbIds,
      titleKeys,
    };
  });

  const actorDirLookup = starMatchLookup.filter((s) => s.kind !== 'dublador');
  const dubladorLookup = starMatchLookup.filter((s) => s.kind === 'dublador');

  const scoredBySource: Record<
    PhysicalWatchRecommendation['source'],
    Array<PhysicalWatchRecommendation & { score: number }>
  > = {
    physical_shelf: [],
    secret_draw: [],
    chimera_pinned: [],
    observatory: [],
  };

  for (const cand of ctx.recommendationCandidates) {
    if (cand.tmdbId && Number(cand.tmdbId) === Number(seed.tmdbId)) continue;
    if (normalizeCompareText(cand.title) === currentNormTitle && cand.year === seed.releaseYear) continue;

    const candKeys = buildTitleYearKeys(cand.title, cand.originalTitle, cand.year);
    const candPeopleNorm = new Set(
      [...cand.directors, ...cand.cast, ...cand.albumNames].map((n) => normalizeCompareText(n)).filter(Boolean)
    );

    let matchedStarName: string | null = null;
    let score = 0;
    let reason = '';

    // 1. Ator / Atriz / Diretor(a) do Álbum
    for (const st of actorDirLookup) {
      const hitById = cand.tmdbId ? st.tmdbIds.has(Number(cand.tmdbId)) : false;
      const hitByKey = candKeys.some((k) => st.titleKeys.has(k));
      const hitByPerson = candPeopleNorm.has(st.normName);
      if (hitById || hitByKey || hitByPerson) {
        matchedStarName = st.name;
        score = st.kind === 'director' ? 230 : 220;
        reason = st.kind === 'director' ? `Direção de ${st.name}` : `Com ${st.name}`;
        break;
      }
    }

    // 2. Dublador do Álbum em comum
    if (score === 0) {
      for (const st of dubladorLookup) {
        const hitById = cand.tmdbId ? st.tmdbIds.has(Number(cand.tmdbId)) : false;
        const hitByKey = candKeys.some((k) => st.titleKeys.has(k));
        const hitByPerson = candPeopleNorm.has(st.normName);
        if (hitById || hitByKey || hitByPerson) {
          matchedStarName = st.name;
          score = 85;
          reason = `Dublagem de ${st.name}`;
          break;
        }
      }
    }

    if (score <= 0) continue;

    scoredBySource[cand.source].push({
      uid: cand.uid,
      source: cand.source,
      sourceLabel: cand.sourceLabel,
      title: cand.title,
      originalTitle: cand.originalTitle,
      year: cand.year,
      tmdbId: cand.tmdbId,
      posterUrl: cand.posterUrl,
      reason,
      matchedStarName,
      shelfItemId: cand.shelfItemId,
      tabTarget: cand.tabTarget,
      scopeTarget: cand.scopeTarget,
      extraBadge: cand.extraBadge || null,
      score,
    });
  }

  for (const key of Object.keys(scoredBySource) as Array<keyof typeof scoredBySource>) {
    scoredBySource[key].sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }

  const picked: Array<PhysicalWatchRecommendation & { score: number }> = [];
  const seenKeys = new Set<string>();
  const tryPush = (rec: (PhysicalWatchRecommendation & { score: number }) | undefined) => {
    if (!rec) return;
    const dedupeKey = rec.tmdbId ? `tmdb_${rec.tmdbId}` : `title_${normalizeCompareText(rec.title)}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    picked.push(rec);
  };

  // Rodada 1: garante o melhor de cada uma das 4 fontes (com atores/diretores ordenados antes)
  const firstRound = [
    scoredBySource.chimera_pinned[0],
    scoredBySource.physical_shelf[0],
    scoredBySource.secret_draw[0],
    scoredBySource.observatory[0],
  ]
    .filter(Boolean)
    .sort((a, b) => b!.score - a!.score);

  for (const r of firstRound) tryPush(r);

  const poolRemaining = [
    ...scoredBySource.physical_shelf.slice(1, 5),
    ...scoredBySource.chimera_pinned.slice(1, 4),
    ...scoredBySource.secret_draw.slice(1, 4),
    ...scoredBySource.observatory.slice(1, 4),
  ].sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

  for (const r of poolRemaining) {
    if (picked.length >= 6) break;
    tryPush(r);
  }

  return picked
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ score: _score, ...clean }) => clean);
}

function enrichFilmWithSiteConnections(
  seed: PhysicalShelfFilmSeed,
  ctx: ShelfSynergyContext
): PhysicalShelfFilmStatus {
  const matched = matchCatalogFilm(seed, ctx);
  const effectiveTitle = matched?.title || seed.title;
  const effectiveOrig = matched?.originalTitle || seed.originalTitle;
  const effectiveYear = matched?.releaseYear ?? seed.releaseYear;
  const effectivePoster = matched?.posterUrl || seed.posterUrl;

  const lockedCapsule = findMatchingLockedCapsule(
    {
      tmdbId: seed.tmdbId,
      title: effectiveTitle,
      originalTitle: effectiveOrig,
      releaseYear: effectiveYear,
    },
    ctx.lockedIndex
  );

  // Regra estrita anti-spoiler: filmes selados no Cofre NÃO vazam nada!
  if (lockedCapsule) {
    return {
      tmdbId: seed.tmdbId,
      title: effectiveTitle,
      originalTitle: effectiveOrig,
      releaseYear: effectiveYear,
      runtime: null,
      genres: [],
      countries: [],
      directors: [],
      cast: [],
      writers: [],
      composers: [],
      cinematographers: [],
      producers: [],
      studios: [],
      tagline: '',
      certificationBr: null,
      sceneStills: [],
      posterUrl: effectivePoster || lockedCapsule.posterUrl || null,
      backdropUrl: null,
      overview: '',
      voteAverage: null,
      watched: false,
      movieId: null,
      catalogTitle: null,
      userRating: null,
      oscarWins: 0,
      oscarNominations: 0,
      platformsWatched: [],
      tags: [],
      capsuleLocked: true,
      trailerLocked: true,
      capsuleMeta: {
        id: lockedCapsule.id,
        status: lockedCapsule.status,
        vaultEra: lockedCapsule.vaultEra,
        releaseDate: lockedCapsule.releaseDate,
        digitalReleaseDate: lockedCapsule.digitalReleaseDate,
        releaseChannel: lockedCapsule.releaseChannel,
        releaseProvider: lockedCapsule.releaseProvider,
        channelBadge: lockedCapsule.channelBadge,
        availabilityAlertLabel: lockedCapsule.availabilityAlertLabel,
        hasActiveReleaseAlert: lockedCapsule.hasActiveReleaseAlert,
        activeAlertKind: lockedCapsule.activeAlertKind,
        daysInVault: lockedCapsule.daysInVault,
      },
      connections: [],
      albumMatches: [],
      universeDetails: [],
      unconqueredCountries: [],
      albumDossier: [],
      watchNowRecommendations: [],
    };
  }

  const watched = Boolean(matched);
  const countries = matched?.countries?.length ? matched.countries : seed.countries;
  const directors = matched?.directors?.length ? matched.directors : seed.directors;
  const connections: StreamingConnectionBadge[] = [];
  const addedKinds = new Set<string>();
  const addConnection = (badge: StreamingConnectionBadge) => {
    const dedupeKey = `${badge.kind}::${badge.label}`;
    if (!addedKinds.has(dedupeKey)) {
      addedKinds.add(dedupeKey);
      connections.push(badge);
    }
  };

  const keys = buildTitleYearKeys(effectiveTitle, effectiveOrig, effectiveYear);

  // 1. Códice dos Universos (badge compacto na grade)
  const seenSagaIds = new Set<string>();
  const universeDetails: PhysicalUniverseDetail[] = [];
  for (const k of keys) {
    for (const hit of ctx.universeAllByNorm.get(k) || []) {
      if (seenSagaIds.has(hit.saga.id)) continue;
      seenSagaIds.add(hit.saga.id);
      const rem = Math.max(0, (hit.saga.totalCount || 0) - (hit.saga.watchedCount || 0));
      addConnection({
        kind: 'universe',
        label: `${hit.saga.icon || '🌌'} ${hit.saga.title}`,
        detail: hit.movie?.watched
          ? `Conquistado na saga (${hit.saga.watchedCount}/${hit.saga.totalCount})`
          : rem === 1
            ? 'Falta só ESTE filme para 100% da saga!'
            : `${hit.saga.watchedCount}/${hit.saga.totalCount} vistos na saga`,
        tabTarget: 'catalog',
        scopeTarget: 'universes',
        accent: 'indigo',
      });

      const rawNodes = Array.isArray(hit.saga.movies) ? hit.saga.movies : [];
      universeDetails.push({
        id: String(hit.saga.id),
        title: String(hit.saga.title || ''),
        icon: String(hit.saga.icon || '🌌'),
        tier: String(hit.saga.tier || 'silver'),
        watchedCount: Number(hit.saga.watchedCount || 0),
        totalCount: Number(hit.saga.totalCount || rawNodes.length),
        progressPct: Number(hit.saga.progressPct || 0),
        nodes: rawNodes.map((mv: any, idx: number) => ({
          order: Number(mv.order || idx + 1),
          title: String(mv.matchedTitle || mv.title || ''),
          year: mv.year ? Number(mv.year) : null,
          watched: Boolean(mv.watched),
          isCurrent:
            Number(mv.order) === Number(hit.movie?.order) ||
            normalizeCompareText(mv.title) === normalizeCompareText(hit.movie?.title),
        })),
      });
    }
  }

  // 2. Álbum da Fama
  const { albumMatches } = matchWalkAlbumStarsForFilm(
    {
      tmdbId: seed.tmdbId,
      title: effectiveTitle,
      originalTitle: effectiveOrig,
      releaseYear: effectiveYear,
    },
    ctx.walkAlbumIndexes
  );

  if (albumMatches.length > 0) {
    const best = albumMatches[0];
    const extras = albumMatches.length - 1;
    addConnection({
      kind: 'walk_of_fame',
      label: `⭐ Álbum: ${best.name}`,
      detail: `Rank ${best.rpgRank} • ${best.watchedCount}/${best.ceiling}${
        extras > 0 ? ` (+${extras} ${extras === 1 ? 'estrela' : 'estrelas'})` : ''
      }`,
      tabTarget: 'walk_of_fame',
      scopeTarget: best.scopeTarget,
      accent: 'amber',
    });
  }

  // 3. Oportunidades exclusivas para discos ainda NÃO assistidos
  const unconqueredCountries: string[] = [];
  if (!watched) {
    const obsHit = keys.map((k) => ctx.obsByNorm.get(k)).find(Boolean);
    if (obsHit) {
      addConnection({
        kind: 'observatory',
        label: `${obsHit.constellationSymbol || '🔭'} Constelação ${obsHit.constellationName}`,
        detail: 'Estrela ativa no Observatório Astral',
        tabTarget: 'guilda',
        scopeTarget: 'observatory',
        accent: 'cyan',
      });
    }

    for (const ch of ctx.activeChimeras) {
      const r = ch.recipe;
      if (!r) continue;
      const isListedSuggestion =
        seed.tmdbId &&
        Array.isArray(r.tmdbSuggestions) &&
        r.tmdbSuggestions.some((s: any) => Number(s.tmdbId) === Number(seed.tmdbId));
      const yrOk =
        effectiveYear &&
        effectiveYear >= Number(r.minYear || 0) &&
        effectiveYear <= Number(r.maxYear || 9999);
      const genreOk =
        Array.isArray(r.genres) &&
        seed.genres.some((g) => r.genres.some((rg: string) => normalizeCompareText(rg) === normalizeCompareText(g)));
      const blockCountries: string[] = Array.isArray(r.blockCountries) ? r.blockCountries : [];
      const countryOk =
        blockCountries.length > 0 &&
        countries.length > 0 &&
        countries.some((c) => blockCountries.some((bc) => normalizeCompareText(bc) === normalizeCompareText(c)));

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

    const matchedUnconquered = countries.filter((cn) =>
      ctx.unconqueredCountryNames.has(normalizeCompareText(cn))
    );
    for (const nc of matchedUnconquered) {
      if (!unconqueredCountries.includes(nc)) unconqueredCountries.push(nc);
    }
    const newCountry = matchedUnconquered[0];
    if (newCountry) {
      addConnection({
        kind: 'world_195',
        label: `🌍 Destrava ${newCountry}`,
        detail: 'País inédito no Desafio 195',
        tabTarget: 'home',
        scopeTarget: 'challenge',
        accent: 'emerald',
      });
    }

    if (effectiveYear && ctx.unconqueredYears.has(Number(effectiveYear))) {
      addConnection({
        kind: 'time_machine',
        label: `⏳ Preenche ${effectiveYear}`,
        detail: 'Ano inédito na Máquina do Tempo',
        tabTarget: 'retrospective',
        scopeTarget: 'time_machine',
        accent: 'cyan',
      });
    }
  }

  // 4. Dossiê automático sem curiosidades & Recomendações em 4 fontes
  const albumDossier = buildAlbumDossierForFilm({
    seed,
    matchedCatalog: matched,
    albumMatches,
    effectiveTitle,
    effectiveOrig,
    effectiveYear,
    ctx,
  });

  const watchNowRecommendations = buildRecommendationsForFilm({
    seed,
    albumDossier,
    ctx,
  });

  return {
    ...seed,
    countries,
    directors,
    posterUrl: effectivePoster,
    watched,
    movieId: matched?.movieId ?? null,
    catalogTitle: matched?.title ?? null,
    userRating: matched?.userRating ?? null,
    oscarWins: matched?.oscarWins ?? 0,
    oscarNominations: matched?.oscarNominations ?? 0,
    platformsWatched: matched?.platforms ?? [],
    tags: matched?.tags ?? [],
    capsuleLocked: false,
    trailerLocked: false,
    capsuleMeta: null,
    connections,
    albumMatches,
    universeDetails,
    unconqueredCountries,
    albumDossier,
    watchNowRecommendations,
  };
}

function enrichItem(
  seed: PhysicalShelfItemSeed,
  ctx: ShelfSynergyContext,
  pendingRitualsByItem: Map<string, PhysicalShelfRitualRecord[]>
): PhysicalShelfItemView {
  const films = seed.films.map((f) => enrichFilmWithSiteConnections(f, ctx));
  const watchedCount = films.filter((f) => f.watched).length;
  const anyCapsuleLocked = films.some((f) => f.capsuleLocked);
  const ratings = films
    .map((f) => f.userRating)
    .filter((r): r is number => typeof r === 'number' && Number.isFinite(r) && r > 0);
  const bestUserRating = ratings.length > 0 ? Math.max(...ratings) : null;
  const primaryFilm = films[0];
  const pendingRituals = pendingRitualsByItem.get(seed.id) || [];

  return {
    id: seed.id,
    category: seed.category,
    displayTitle: seed.displayTitle,
    editionLabel: seed.editionLabel ?? null,
    isBoxSet: Boolean(seed.isBoxSet),
    spineStyle: seed.spineStyle,
    primaryPosterUrl: primaryFilm?.posterUrl ?? null,
    primaryBackdropUrl: primaryFilm?.capsuleLocked ? null : (primaryFilm?.backdropUrl ?? null),
    releaseYear: primaryFilm?.releaseYear ?? null,
    watchedCount,
    totalFilms: films.length,
    allWatched: films.length > 0 && watchedCount === films.length,
    anyWatched: watchedCount > 0,
    anyCapsuleLocked,
    hasPendingReturn: pendingRituals.length > 0,
    pendingRituals,
    bestUserRating,
    films,
  };
}

const jpeg = require('jpeg-js') as {
  decode: (buffer: Buffer | Uint8Array, opts?: { useTArray?: boolean; maxResolutionInMP?: number }) => {
    width: number;
    height: number;
    data: Uint8Array;
  };
};

let physicalShelfTableEnsured = false;

const VALID_MEDIA_CATEGORIES: Set<PhysicalMediaCategory> = new Set([
  'bluray_original',
  'bluray_alternativo',
  'dvd_original',
]);

function normalizeMediaCategory(raw: unknown): PhysicalMediaCategory {
  const clean = String(raw || '').trim() as PhysicalMediaCategory;
  return VALID_MEDIA_CATEGORIES.has(clean) ? clean : 'bluray_original';
}

const DEFAULT_SPINE_PALETTES: Array<{ bg: string; accent: string }> = [
  { bg: '#0f172a', accent: '#38bdf8' },
  { bg: '#1e1b4b', accent: '#a78bfa' },
  { bg: '#1f1215', accent: '#f43f5e' },
  { bg: '#14231b', accent: '#34d399' },
  { bg: '#1c1917', accent: '#f59e0b' },
  { bg: '#18181b', accent: '#22d3ee' },
  { bg: '#27131d', accent: '#fb7185' },
  { bg: '#172030', accent: '#60a5fa' },
];

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(hDeg: number, s: number, l: number): string {
  const h = ((hDeg % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (h < 60) [rn, gn, bn] = [c, x, 0];
  else if (h < 120) [rn, gn, bn] = [x, c, 0];
  else if (h < 180) [rn, gn, bn] = [0, c, x];
  else if (h < 240) [rn, gn, bn] = [0, x, c];
  else if (h < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];

  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round((v + m) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`;
}

/**
 * Baixa a miniatura da capa do filme (w92 no TMDB, ~4KB) e extrai a cor vibrante predominante
 * com brilho calibrado para leitura nítida no letreiro da lombada escura/P&B.
 */
export async function extractPosterPalette(
  posterUrl?: string | null
): Promise<{ bg: string; accent: string; colorSource: 'poster' } | null> {
  const cleanUrl = String(posterUrl || '').trim();
  if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) return null;

  const smallUrl = cleanUrl.replace(/\/t\/p\/(?:original|w\d+)\//i, '/t/p/w92/');

  try {
    const res = await axios.get<ArrayBuffer>(smallUrl, {
      responseType: 'arraybuffer',
      timeout: 8000,
    });
    const decoded = jpeg.decode(Buffer.from(res.data), {
      useTArray: true,
      maxResolutionInMP: 8,
    });
    const { width, height, data } = decoded;
    if (!width || !height || !data?.length) return null;

    const minX = Math.floor(width * 0.06);
    const maxX = Math.ceil(width * 0.94);
    const minY = Math.floor(height * 0.06);
    const maxY = Math.ceil(height * 0.94);

    // 18 setores de matiz (20° cada) x 2 bandas de luminosidade
    const NUM_BINS = 36;
    const bins = Array.from({ length: NUM_BINS }, () => ({
      weight: 0,
      rSum: 0,
      gSum: 0,
      bSum: 0,
    }));
    let fallbackMaxSat = { sat: 0, r: 228, g: 228, b: 231 };

    for (let y = minY; y < maxY; y += 1) {
      for (let x = minX; x < maxX; x += 1) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const [h, s, l] = rgbToHsl(r, g, b);

        if (l < 0.08 || l > 0.94) continue;
        if (s > fallbackMaxSat.sat && l > 0.14 && l < 0.88) {
          fallbackMaxSat = { sat: s, r, g, b };
        }
        if (s < 0.16) continue;

        const hueSector = Math.min(17, Math.floor(h / 20));
        const lightBand = l >= 0.48 ? 1 : 0;
        const bin = bins[hueSector * 2 + lightBand];
        const weight = 0.35 + s * 1.65;
        bin.weight += weight;
        bin.rSum += r * weight;
        bin.gSum += g * weight;
        bin.bSum += b * weight;
      }
    }

    let bestBin = bins[0];
    for (const bin of bins) {
      if (bin.weight > bestBin.weight) bestBin = bin;
    }

    if (bestBin.weight <= 0) {
      if (fallbackMaxSat.sat >= 0.1) {
        const [fh, fs, fl] = rgbToHsl(fallbackMaxSat.r, fallbackMaxSat.g, fallbackMaxSat.b);
        return {
          bg: hslToHex(fh, Math.min(fs, 0.55), 0.1),
          accent: hslToHex(fh, Math.max(fs, 0.55), Math.min(0.72, Math.max(0.58, fl))),
          colorSource: 'poster',
        };
      }
      // Pôster genuinamente monocromático (ex: preto & branco): prata claro legível
      return { bg: '#18181b', accent: '#e4e4e7', colorSource: 'poster' };
    }

    const avgR = bestBin.rSum / bestBin.weight;
    const avgG = bestBin.gSum / bestBin.weight;
    const avgB = bestBin.bSum / bestBin.weight;
    const [bh, bs, bl] = rgbToHsl(avgR, avgG, avgB);

    const accentSat = Math.min(0.95, Math.max(bs, 0.62));
    const accentLight = Math.min(0.72, Math.max(0.58, bl));
    const bgSat = Math.min(0.65, Math.max(bs * 0.6, 0.25));

    return {
      bg: hslToHex(bh, bgSat, 0.09),
      accent: hslToHex(bh, accentSat, accentLight),
      colorSource: 'poster',
    };
  } catch {
    return null;
  }
}

async function resolveSpineStyleWithPosterColor(
  category: PhysicalMediaCategory,
  title: string,
  posterUrl?: string | null,
  customSpine?: { bg?: string; accent?: string; text?: string } | null
): Promise<{ bg: string; accent: string; text?: string; colorSource?: string }> {
  if (customSpine && customSpine.bg && customSpine.accent) {
    return {
      ...resolveSpineStyleInput(category, title, customSpine),
      colorSource: 'manual',
    };
  }
  const extracted = await extractPosterPalette(posterUrl);
  if (extracted) return extracted;
  return {
    ...resolveSpineStyleInput(category, title, null),
    colorSource: 'fallback',
  };
}

function resolveSpineStyleInput(
  category: PhysicalMediaCategory,
  title: string,
  customSpine?: { bg?: string; accent?: string; text?: string } | null
): { bg: string; accent: string; text?: string } {
  if (customSpine && customSpine.bg && customSpine.accent) {
    return {
      bg: String(customSpine.bg).slice(0, 32),
      accent: String(customSpine.accent).slice(0, 32),
      ...(customSpine.text ? { text: String(customSpine.text).slice(0, 32) } : {}),
    };
  }
  if (category === 'dvd_original') {
    let hash = 0;
    for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
    const dvdPalettes = [
      { bg: '#18181b', accent: '#f59e0b' },
      { bg: '#1c1917', accent: '#fb923c' },
      { bg: '#1f1612', accent: '#facc15' },
    ];
    return dvdPalettes[hash % dvdPalettes.length];
  }
  if (category === 'bluray_alternativo') {
    let hash = 0;
    for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
    const altPalettes = [
      { bg: '#171226', accent: '#c084fc' },
      { bg: '#111827', accent: '#f472b6' },
      { bg: '#0f172a', accent: '#22d3ee' },
    ];
    return altPalettes[hash % altPalettes.length];
  }
  let hash = 0;
  for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  return DEFAULT_SPINE_PALETTES[hash % DEFAULT_SPINE_PALETTES.length];
}

function buildPhysicalItemSlug(
  category: PhysicalMediaCategory,
  title: string,
  releaseYear: number | null,
  existingIds: Set<string>
): string {
  const prefix =
    category === 'bluray_original' ? 'br' : category === 'bluray_alternativo' ? 'bra' : 'dvd';
  const baseSlug = normalizeCompareText(title)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'filme';
  const yearSuffix = releaseYear ? `-${releaseYear}` : '';
  let candidate = `${prefix}-${baseSlug}`;
  if (!existingIds.has(candidate)) return candidate;
  if (yearSuffix && !existingIds.has(`${prefix}-${baseSlug}${yearSuffix}`)) {
    return `${prefix}-${baseSlug}${yearSuffix}`;
  }
  let n = 2;
  while (existingIds.has(`${prefix}-${baseSlug}${yearSuffix}-${n}`)) n += 1;
  return `${prefix}-${baseSlug}${yearSuffix}-${n}`;
}

/**
 * Garante a tabela PostgreSQL `physical_shelf_items` e faz seed idempotente dos itens iniciais.
 */
export async function ensurePhysicalShelfTableAndSeed(): Promise<void> {
  if (physicalShelfTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS physical_shelf_items (
      id VARCHAR(128) PRIMARY KEY,
      category VARCHAR(40) NOT NULL,
      display_title VARCHAR(255) NOT NULL,
      edition_label VARCHAR(160) NULL,
      is_box_set BOOLEAN NOT NULL DEFAULT FALSE,
      spine_style_json JSONB NOT NULL,
      films_json JSONB NOT NULL,
      sort_order INTEGER NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS physical_shelf_rituals (
      id SERIAL PRIMARY KEY,
      item_id VARCHAR(128) NOT NULL REFERENCES physical_shelf_items(id) ON DELETE CASCADE,
      tmdb_id INTEGER NULL,
      movie_id INTEGER NULL REFERENCES movies(id) ON DELETE SET NULL,
      film_title VARCHAR(255) NOT NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'pending_return',
      matched_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP WITH TIME ZONE NULL
    )
  `);
  await query(`
    CREATE INDEX IF NOT EXISTS idx_physical_shelf_rituals_status
      ON physical_shelf_rituals (status, item_id)
  `);

  const existingRes = await query(`SELECT id FROM physical_shelf_items`);
  const existingIds = new Set<string>((existingRes.rows || []).map((r: any) => String(r.id)));

  // Seed idempotente: preserva itens já existentes e só insere itens ausentes do catálogo base
  for (let idx = 0; idx < PHYSICAL_SHELF_ITEMS.length; idx += 1) {
    const seed = PHYSICAL_SHELF_ITEMS[idx];
    if (existingIds.has(seed.id)) continue;
    await query(
      `INSERT INTO physical_shelf_items (
         id, category, display_title, edition_label, is_box_set, spine_style_json, films_json, sort_order
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8)
       ON CONFLICT (id) DO NOTHING`,
      [
        seed.id,
        seed.category,
        seed.displayTitle,
        seed.editionLabel ?? null,
        Boolean(seed.isBoxSet),
        JSON.stringify(seed.spineStyle),
        JSON.stringify(seed.films),
        idx + 1,
      ]
    );
    existingIds.add(seed.id);
  }

  // Preenche uma vez no banco a cor vibrante extraída da capa para itens que ainda não têm colorSource
  const missingColorRes = await query(
    `SELECT id, spine_style_json, films_json
     FROM physical_shelf_items
     WHERE COALESCE(spine_style_json->>'colorSource', '') NOT IN ('poster', 'manual')`
  );
  const missingRows = missingColorRes.rows || [];
  if (missingRows.length > 0) {
    let cur = 0;
    const workers = Math.min(6, missingRows.length);
    await Promise.all(
      Array.from({ length: workers }, async () => {
        while (cur < missingRows.length) {
          const row = missingRows[cur++];
          const filmsArr: any[] =
            typeof row.films_json === 'string' ? JSON.parse(row.films_json) : row.films_json || [];
          const primaryPoster = filmsArr[0]?.posterUrl || null;
          const currentSpine =
            typeof row.spine_style_json === 'string'
              ? JSON.parse(row.spine_style_json)
              : row.spine_style_json || {};
          const extracted = await extractPosterPalette(primaryPoster);
          if (!extracted) continue;
          const nextSpine = {
            ...currentSpine,
            bg: extracted.bg,
            accent: extracted.accent,
            colorSource: 'poster',
          };
          await query(`UPDATE physical_shelf_items SET spine_style_json = $1::jsonb WHERE id = $2`, [
            JSON.stringify(nextSpine),
            String(row.id),
          ]);
        }
      })
    );
  }

  physicalShelfTableEnsured = true;
}

function rowToPhysicalShelfSeed(row: any): PhysicalShelfItemSeed {
  const spineRaw =
    typeof row.spine_style_json === 'string'
      ? JSON.parse(row.spine_style_json)
      : row.spine_style_json || { bg: '#0f172a', accent: '#38bdf8' };
  const filmsRaw =
    typeof row.films_json === 'string' ? JSON.parse(row.films_json) : row.films_json || [];
  return {
    id: String(row.id),
    category: normalizeMediaCategory(row.category),
    displayTitle: String(row.display_title || ''),
    editionLabel: row.edition_label ? String(row.edition_label) : undefined,
    isBoxSet: Boolean(row.is_box_set),
    spineStyle: spineRaw,
    films: Array.isArray(filmsRaw) ? filmsRaw : [],
  };
}

export async function loadAllPhysicalShelfItems(): Promise<PhysicalShelfItemSeed[]> {
  await ensurePhysicalShelfTableAndSeed();
  const res = await query(`
    SELECT id, category, display_title, edition_label, is_box_set, spine_style_json, films_json, sort_order
    FROM physical_shelf_items
    ORDER BY COALESCE(sort_order, 100000) ASC, created_at ASC, display_title ASC
  `);
  return (res.rows || []).map(rowToPhysicalShelfSeed);
}

/**
 * Busca ficha completa no TMDB no formato exato `PhysicalShelfFilmSeed` para gravação na estante.
 * Quando o filme está no Cofre, `enrichFilmWithSiteConnections` filtra qualquer spoiler na leitura.
 */
async function fetchPhysicalShelfFilmSeedFromTmdb(input: {
  tmdbId?: number | null;
  title: string;
  originalTitle?: string | null;
  releaseYear?: number | null;
  posterUrl?: string | null;
}): Promise<PhysicalShelfFilmSeed> {
  const token = process.env.TMDB_BEARER_TOKEN;
  let resolvedTmdbId = input.tmdbId && Number(input.tmdbId) > 0 ? Number(input.tmdbId) : null;

  if (!resolvedTmdbId && token && input.title.trim()) {
    const searchRes = await axios.get('https://api.themoviedb.org/3/search/movie', {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        query: input.title.trim(),
        language: 'pt-BR',
        ...(input.releaseYear ? { year: Number(input.releaseYear) } : {}),
      },
      timeout: 12000,
    });
    const firstHit = searchRes.data?.results?.[0];
    if (firstHit?.id) resolvedTmdbId = Number(firstHit.id);
  }

  if (!resolvedTmdbId || !token) {
    return {
      tmdbId: resolvedTmdbId || Math.floor(Date.now() % 1_000_000_000),
      title: input.title.trim(),
      originalTitle: (input.originalTitle || input.title).trim(),
      releaseYear: input.releaseYear ?? null,
      runtime: null,
      genres: [],
      countries: [],
      directors: [],
      cast: [],
      writers: [],
      composers: [],
      cinematographers: [],
      producers: [],
      studios: [],
      tagline: '',
      certificationBr: null,
      sceneStills: [],
      posterUrl: input.posterUrl || null,
      backdropUrl: null,
      overview: '',
      voteAverage: null,
    };
  }

  const detRes = await axios.get(`https://api.themoviedb.org/3/movie/${resolvedTmdbId}`, {
    headers: { Authorization: `Bearer ${token}` },
    params: {
      append_to_response: 'credits,images,release_dates',
      include_image_language: 'pt,en,null',
      language: 'pt-BR',
    },
    timeout: 15000,
  });
  const d = detRes.data || {};
  const releaseYear =
    d.release_date && /^\d{4}/.test(String(d.release_date))
      ? Number(String(d.release_date).slice(0, 4))
      : input.releaseYear ?? null;
  const runtime = d.runtime && Number(d.runtime) > 0 ? Number(d.runtime) : null;
  const genres: string[] = Array.isArray(d.genres)
    ? Array.from(new Set(d.genres.map((g: any) => normalizeGenre(String(g?.name || ''))).filter(Boolean)))
    : [];
  if (runtime && runtime < 50 && !genres.includes('Curta')) genres.push('Curta');

  const countries: string[] = Array.isArray(d.production_countries)
    ? Array.from(
        new Set(
          d.production_countries
            .map((c: any) => translateIsoCountryToPt(c?.iso_3166_1, c?.name))
            .filter(Boolean)
        )
      )
    : [];

  const crew: any[] = Array.isArray(d.credits?.crew) ? d.credits.crew : [];
  const castRaw: any[] = Array.isArray(d.credits?.cast) ? d.credits.cast : [];
  const uniqueCrewByJobs = (jobs: string[], limit: number) =>
    Array.from(
      new Set(
        crew
          .filter((m) => m?.name && jobs.includes(String(m.job || '').toLowerCase()))
          .map((m) => String(m.name))
      )
    ).slice(0, limit);

  const directors = uniqueCrewByJobs(['director'], 4);
  const writers = uniqueCrewByJobs(['screenplay', 'writer', 'writing', 'story'], 4);
  const composers = uniqueCrewByJobs(['original music composer', 'music', 'composer'], 3);
  const cinematographers = uniqueCrewByJobs(['director of photography', 'cinematography'], 3);
  const producers = uniqueCrewByJobs(['producer'], 4);
  const cast = Array.from(new Set(castRaw.filter((c) => c?.name).map((c) => String(c.name)))).slice(0, 8);
  const studios = Array.isArray(d.production_companies)
    ? Array.from(new Set<string>(d.production_companies.map((c: any) => String(c?.name || '')).filter(Boolean))).slice(
        0,
        6
      )
    : [];

  let certificationBr: string | null = null;
  const relResults: any[] = Array.isArray(d.release_dates?.results) ? d.release_dates.results : [];
  const brBlock = relResults.find((r) => String(r?.iso_3166_1 || '').toUpperCase() === 'BR');
  if (brBlock && Array.isArray(brBlock.release_dates)) {
    const validCert = brBlock.release_dates.find((x: any) => String(x?.certification || '').trim());
    if (validCert) certificationBr = String(validCert.certification).trim();
  }

  const rawBackdrops: any[] = Array.isArray(d.images?.backdrops) ? d.images.backdrops : [];
  const sceneStills = rawBackdrops
    .filter((b) => b?.file_path)
    .slice(0, 4)
    .map((b) => `https://image.tmdb.org/t/p/w780${b.file_path}`);

  const posterUrl = d.poster_path
    ? `https://image.tmdb.org/t/p/w500${d.poster_path}`
    : input.posterUrl || null;
  const backdropUrl = d.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}`
    : rawBackdrops[0]?.file_path
      ? `https://image.tmdb.org/t/p/w1280${rawBackdrops[0].file_path}`
      : null;

  return {
    tmdbId: Number(d.id || resolvedTmdbId),
    title: String(d.title || input.title).trim(),
    originalTitle: String(d.original_title || input.originalTitle || d.title || input.title).trim(),
    releaseYear,
    runtime,
    genres,
    countries,
    directors,
    cast,
    writers,
    composers,
    cinematographers,
    producers,
    studios,
    tagline: String(d.tagline || ''),
    certificationBr,
    sceneStills,
    posterUrl,
    backdropUrl,
    overview: String(d.overview || ''),
    voteAverage: d.vote_average != null ? Number(Number(d.vote_average).toFixed(1)) : null,
  };
}

/**
 * Mapeia formatos existentes na Estante Física por tmdbId e título+ano normalizados.
 */
async function buildExistingShelfFormatMap(): Promise<{
  byTmdb: Map<number, PhysicalMediaCategory[]>;
  byTitleYear: Map<string, PhysicalMediaCategory[]>;
}> {
  const items = await loadAllPhysicalShelfItems();
  const byTmdb = new Map<number, PhysicalMediaCategory[]>();
  const byTitleYear = new Map<string, PhysicalMediaCategory[]>();

  const pushFmt = <K>(map: Map<K, PhysicalMediaCategory[]>, key: K, fmt: PhysicalMediaCategory) => {
    const arr = map.get(key) || [];
    if (!arr.includes(fmt)) arr.push(fmt);
    map.set(key, arr);
  };

  for (const it of items) {
    for (const f of it.films) {
      if (f.tmdbId) pushFmt(byTmdb, Number(f.tmdbId), it.category);
      const yr = f.releaseYear ? String(f.releaseYear) : '';
      if (f.title) pushFmt(byTitleYear, `${normalizeCompareText(f.title)}__${yr}`, it.category);
      if (f.originalTitle) pushFmt(byTitleYear, `${normalizeCompareText(f.originalTitle)}__${yr}`, it.category);
    }
  }
  return { byTmdb, byTitleYear };
}

function lookupShelfFormats(
  mapObj: { byTmdb: Map<number, PhysicalMediaCategory[]>; byTitleYear: Map<string, PhysicalMediaCategory[]> },
  cand: { tmdbId?: number | null; title?: string | null; originalTitle?: string | null; releaseYear?: number | null }
): PhysicalMediaCategory[] {
  const out = new Set<PhysicalMediaCategory>();
  if (cand.tmdbId && mapObj.byTmdb.has(Number(cand.tmdbId))) {
    for (const f of mapObj.byTmdb.get(Number(cand.tmdbId)) || []) out.add(f);
  }
  const yr = cand.releaseYear ? String(cand.releaseYear) : '';
  if (cand.title) {
    for (const f of mapObj.byTitleYear.get(`${normalizeCompareText(cand.title)}__${yr}`) || []) out.add(f);
  }
  if (cand.originalTitle) {
    for (const f of mapObj.byTitleYear.get(`${normalizeCompareText(cand.originalTitle)}__${yr}`) || []) out.add(f);
  }
  return Array.from(out);
}

/**
 * Busca TMDB anti-spoiler para Estante Física: sinaliza Cofre (tranca automática) e formatos já na estante.
 */
export async function searchPhysicalShelfTmdb(queryText: string, includeLab = false) {
  const [rawResults, lockedIndex, shelfMap] = await Promise.all([
    searchTmdbAntiSpoiler(queryText),
    loadLockedCapsulesIndex(includeLab),
    buildExistingShelfFormatMap(),
  ]);

  return rawResults.map((r: any) => {
    const locked = findMatchingLockedCapsule(
      {
        tmdbId: r.tmdbId ?? null,
        title: r.title || '',
        originalTitle: r.originalTitle || null,
        releaseYear: r.releaseYear ?? null,
      },
      lockedIndex
    );
    const existingShelfFormats = lookupShelfFormats(shelfMap, r);
    return {
      ...r,
      capsuleLocked: Boolean(locked),
      existingShelfFormats,
    };
  });
}

/**
 * Resolução TMDB em lote para Estante Física reutilizando o resolvedor anti-spoiler do Cofre.
 * Filmes selados no Cofre têm elenco/direção omitidos já na pré-visualização.
 */
export async function resolvePhysicalShelfBatchFromTmdb(items: any[], includeLab = false) {
  const [rawResults, lockedIndex, shelfMap] = await Promise.all([
    resolveFutureCapsulesBatchFromTmdb(items),
    loadLockedCapsulesIndex(includeLab),
    buildExistingShelfFormatMap(),
  ]);

  const enrichCandidate = (c: any) => {
    if (!c) return null;
    const locked = findMatchingLockedCapsule(
      {
        tmdbId: c.tmdbId ?? null,
        title: c.title || '',
        originalTitle: c.originalTitle || null,
        releaseYear: c.releaseYear ?? null,
      },
      lockedIndex
    );
    const existingShelfFormats = lookupShelfFormats(shelfMap, c);
    return {
      ...c,
      capsuleLocked: Boolean(locked),
      existingShelfFormats,
      // Garantia extra anti-spoiler caso o filme esteja selado no Cofre
      directors: locked ? [] : c.directors,
      cast: locked ? [] : c.cast,
      channelBadge: locked ? null : c.channelBadge,
    };
  };

  return rawResults.map((res: any) => ({
    ...res,
    selectedCandidate: enrichCandidate(res.selectedCandidate),
    candidates: Array.isArray(res.candidates) ? res.candidates.map(enrichCandidate) : [],
  }));
}

export interface AddPhysicalShelfItemInput {
  tmdbId?: number | null;
  title: string;
  originalTitle?: string | null;
  releaseYear?: number | null;
  posterUrl?: string | null;
  category: PhysicalMediaCategory;
  editionLabel?: string | null;
  spineStyle?: { bg?: string; accent?: string; text?: string } | null;
}

export async function createPhysicalShelfItem(
  input: AddPhysicalShelfItemInput,
  options: { includeLab?: boolean } = {}
): Promise<{
  item: PhysicalShelfItemSeed;
  capsuleLocked: boolean;
  alreadyExistsInFormat: boolean;
}> {
  const cleanTitle = String(input.title || '').trim();
  if (!cleanTitle) {
    throw new Error('Informe o título do filme para adicionar à Estante Física.');
  }
  const category = normalizeMediaCategory(input.category);

  await ensurePhysicalShelfTableAndSeed();
  const [existingItems, lockedIndex] = await Promise.all([
    loadAllPhysicalShelfItems(),
    loadLockedCapsulesIndex(Boolean(options.includeLab)),
  ]);

  const filmSeed = await fetchPhysicalShelfFilmSeedFromTmdb({
    tmdbId: input.tmdbId,
    title: cleanTitle,
    originalTitle: input.originalTitle,
    releaseYear: input.releaseYear,
    posterUrl: input.posterUrl,
  });

  const duplicateInSameFormat = existingItems.find(
    (it) =>
      it.category === category &&
      it.films.some(
        (f) =>
          (filmSeed.tmdbId && f.tmdbId === filmSeed.tmdbId) ||
          (normalizeCompareText(f.title) === normalizeCompareText(filmSeed.title) &&
            (f.releaseYear ?? null) === (filmSeed.releaseYear ?? null))
      )
  );
  if (duplicateInSameFormat) {
    return {
      item: duplicateInSameFormat,
      capsuleLocked: Boolean(
        findMatchingLockedCapsule(
          {
            tmdbId: filmSeed.tmdbId,
            title: filmSeed.title,
            originalTitle: filmSeed.originalTitle,
            releaseYear: filmSeed.releaseYear,
          },
          lockedIndex
        )
      ),
      alreadyExistsInFormat: true,
    };
  }

  const existingIds = new Set(existingItems.map((it) => it.id));
  const id = buildPhysicalItemSlug(category, filmSeed.title, filmSeed.releaseYear, existingIds);
  const spineStyle = await resolveSpineStyleWithPosterColor(
    category,
    filmSeed.title,
    filmSeed.posterUrl,
    input.spineStyle
  );
  const editionLabel = input.editionLabel ? String(input.editionLabel).trim().slice(0, 120) : undefined;

  const newSeed: PhysicalShelfItemSeed = {
    id,
    category,
    displayTitle: filmSeed.title,
    ...(editionLabel ? { editionLabel } : {}),
    spineStyle,
    films: [filmSeed],
  };

  await query(
    `INSERT INTO physical_shelf_items (
       id, category, display_title, edition_label, is_box_set, spine_style_json, films_json
     ) VALUES ($1, $2, $3, $4, FALSE, $5::jsonb, $6::jsonb)`,
    [
      newSeed.id,
      newSeed.category,
      newSeed.displayTitle,
      newSeed.editionLabel ?? null,
      JSON.stringify(newSeed.spineStyle),
      JSON.stringify(newSeed.films),
    ]
  );

  const locked = findMatchingLockedCapsule(
    {
      tmdbId: filmSeed.tmdbId,
      title: filmSeed.title,
      originalTitle: filmSeed.originalTitle,
      releaseYear: filmSeed.releaseYear,
    },
    lockedIndex
  );

  return {
    item: newSeed,
    capsuleLocked: Boolean(locked),
    alreadyExistsInFormat: false,
  };
}

export async function createPhysicalShelfItemsBatch(
  inputs: AddPhysicalShelfItemInput[],
  options: { includeLab?: boolean } = {}
): Promise<{
  createdCount: number;
  skippedCount: number;
  lockedCount: number;
  created: Array<{ id: string; title: string; category: PhysicalMediaCategory; capsuleLocked: boolean }>;
  skipped: Array<{ title: string; category: PhysicalMediaCategory; reason: string }>;
}> {
  const cleanInputs = Array.isArray(inputs) ? inputs.slice(0, 60) : [];
  if (cleanInputs.length === 0) {
    throw new Error('Envie pelo menos 1 filme para adicionar em lote.');
  }

  await ensurePhysicalShelfTableAndSeed();
  const [existingItems, lockedIndex] = await Promise.all([
    loadAllPhysicalShelfItems(),
    loadLockedCapsulesIndex(Boolean(options.includeLab)),
  ]);

  const existingIds = new Set(existingItems.map((it) => it.id));
  const occupiedKeys = new Set<string>();
  for (const it of existingItems) {
    for (const f of it.films) {
      if (f.tmdbId) occupiedKeys.add(`${it.category}::tmdb::${f.tmdbId}`);
      occupiedKeys.add(`${it.category}::title::${normalizeCompareText(f.title)}::${f.releaseYear ?? ''}`);
    }
  }

  // Hidrata fichas TMDB com concorrência controlada antes de inserir no PostgreSQL
  const fetchedSeeds: Array<{ input: AddPhysicalShelfItemInput; film: PhysicalShelfFilmSeed } | null> =
    new Array(cleanInputs.length).fill(null);
  let cursor = 0;
  const workerCount = Math.min(4, cleanInputs.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < cleanInputs.length) {
        const idx = cursor++;
        const raw = cleanInputs[idx];
        const cleanTitle = String(raw?.title || '').trim();
        if (!cleanTitle) continue;
        try {
          const film = await fetchPhysicalShelfFilmSeedFromTmdb({
            tmdbId: raw.tmdbId,
            title: cleanTitle,
            originalTitle: raw.originalTitle,
            releaseYear: raw.releaseYear,
            posterUrl: raw.posterUrl,
          });
          fetchedSeeds[idx] = { input: raw, film };
        } catch {
          // fallback mínimo caso TMDB falhe pontualmente
          fetchedSeeds[idx] = {
            input: raw,
            film: await fetchPhysicalShelfFilmSeedFromTmdb({
              tmdbId: null,
              title: cleanTitle,
              originalTitle: raw.originalTitle,
              releaseYear: raw.releaseYear,
              posterUrl: raw.posterUrl,
            }),
          };
        }
      }
    })
  );

  const created: Array<{ id: string; title: string; category: PhysicalMediaCategory; capsuleLocked: boolean }> = [];
  const skipped: Array<{ title: string; category: PhysicalMediaCategory; reason: string }> = [];

  for (const entry of fetchedSeeds) {
    if (!entry) continue;
    const category = normalizeMediaCategory(entry.input.category);
    const { film } = entry;
    const tmdbKey = film.tmdbId ? `${category}::tmdb::${film.tmdbId}` : '';
    const titleKey = `${category}::title::${normalizeCompareText(film.title)}::${film.releaseYear ?? ''}`;

    if ((tmdbKey && occupiedKeys.has(tmdbKey)) || occupiedKeys.has(titleKey)) {
      skipped.push({
        title: film.title,
        category,
        reason: 'Já cadastrado neste mesmo formato na estante',
      });
      continue;
    }

    const id = buildPhysicalItemSlug(category, film.title, film.releaseYear, existingIds);
    existingIds.add(id);
    if (tmdbKey) occupiedKeys.add(tmdbKey);
    occupiedKeys.add(titleKey);

    const spineStyle = await resolveSpineStyleWithPosterColor(
      category,
      film.title,
      film.posterUrl,
      entry.input.spineStyle
    );
    const editionLabel = entry.input.editionLabel
      ? String(entry.input.editionLabel).trim().slice(0, 120)
      : null;

    await query(
      `INSERT INTO physical_shelf_items (
         id, category, display_title, edition_label, is_box_set, spine_style_json, films_json
       ) VALUES ($1, $2, $3, $4, FALSE, $5::jsonb, $6::jsonb)`,
      [
        id,
        category,
        film.title,
        editionLabel,
        JSON.stringify(spineStyle),
        JSON.stringify([film]),
      ]
    );

    const isLocked = Boolean(
      findMatchingLockedCapsule(
        {
          tmdbId: film.tmdbId,
          title: film.title,
          originalTitle: film.originalTitle,
          releaseYear: film.releaseYear,
        },
        lockedIndex
      )
    );

    created.push({
      id,
      title: film.title,
      category,
      capsuleLocked: isLocked,
    });
  }

  return {
    createdCount: created.length,
    skippedCount: skipped.length,
    lockedCount: created.filter((c) => c.capsuleLocked).length,
    created,
    skipped,
  };
}

/**
 * Índice leve dos discos da Estante Física para cruzar rapidamente com filmes do catálogo.
 */
function buildShelfMovieMatchIndex(items: PhysicalShelfItemSeed[]) {
  const byTmdb = new Map<number, Array<{ item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }>>();
  const byNormTitle = new Map<string, Array<{ item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }>>();

  const pushEntry = <K>(
    map: Map<K, Array<{ item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }>>,
    key: K,
    val: { item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }
  ) => {
    const arr = map.get(key) || [];
    if (!arr.some((e) => e.item.id === val.item.id && e.film.tmdbId === val.film.tmdbId)) {
      arr.push(val);
    }
    map.set(key, arr);
  };

  for (const item of items) {
    for (const film of item.films) {
      const entry = { item, film };
      if (film.tmdbId) pushEntry(byTmdb, Number(film.tmdbId), entry);
      const tNorm = normalizeCompareText(film.title);
      const oNorm = normalizeCompareText(film.originalTitle);
      if (tNorm) pushEntry(byNormTitle, tNorm, entry);
      if (oNorm) pushEntry(byNormTitle, oNorm, entry);
    }
  }
  return { byTmdb, byNormTitle };
}

function findMatchingShelfEntries(
  index: ReturnType<typeof buildShelfMovieMatchIndex>,
  cand: { tmdbId?: number | null; title?: string | null; originalTitle?: string | null; releaseYear?: number | null }
): Array<{ item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }> {
  const found: Array<{ item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }> = [];
  const seenKey = new Set<string>();
  const appendUnique = (list: Array<{ item: PhysicalShelfItemSeed; film: PhysicalShelfFilmSeed }>) => {
    for (const e of list) {
      const k = `${e.item.id}::${e.film.tmdbId}`;
      if (!seenKey.has(k)) {
        seenKey.add(k);
        found.push(e);
      }
    }
  };

  if (cand.tmdbId && index.byTmdb.has(Number(cand.tmdbId))) {
    appendUnique(index.byTmdb.get(Number(cand.tmdbId)) || []);
  }

  const candYear = cand.releaseYear != null ? Number(cand.releaseYear) : null;
  for (const rawName of [cand.title, cand.originalTitle]) {
    const norm = normalizeCompareText(rawName);
    if (!norm) continue;
    const candidates = index.byNormTitle.get(norm) || [];
    const matchedYear = candidates.filter((c) => {
      if (!candYear || !c.film.releaseYear) return true;
      return Math.abs(Number(c.film.releaseYear) - candYear) <= 1;
    });
    appendUnique(matchedYear);
  }

  return found;
}

/**
 * Enriquece linhas do Catálogo (`/api/movies/all`, `/latest`, `/favorites`, `/horror-suspense`)
 * sinalizando quais filmes existem na Estante Física e em quais formatos.
 */
export async function attachPhysicalShelfToMovies<T extends Record<string, any>>(rows: T[]): Promise<T[]> {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  const shelfItems = await loadAllPhysicalShelfItems();
  const index = buildShelfMovieMatchIndex(shelfItems);

  return rows.map((row) => {
    const matches = findMatchingShelfEntries(index, {
      tmdbId: row.tmdb_id ? Number(row.tmdb_id) : null,
      title: row.title,
      originalTitle: row.original_title,
      releaseYear: row.release_year ? Number(row.release_year) : null,
    });
    const formats = Array.from(new Set(matches.map((m) => m.item.category)));
    const itemIds = Array.from(new Set(matches.map((m) => m.item.id)));
    return {
      ...row,
      in_physical_shelf: matches.length > 0,
      physical_shelf_formats: formats,
      physical_shelf_item_ids: itemIds,
    };
  });
}

export interface PhysicalShelfCatalogMatchInfo {
  matched: boolean;
  suggestedAudioType: 'Dublado';
  suggestedPlatform: 'Blu Ray' | 'DVD' | null;
  availablePlatforms: Array<'Blu Ray' | 'DVD'>;
  matches: Array<{
    itemId: string;
    displayTitle: string;
    category: PhysicalMediaCategory;
    categoryLabel: string;
    platform: 'Blu Ray' | 'DVD';
  }>;
}

function mapPhysicalCategoryToCatalogPlatform(category: PhysicalMediaCategory): {
  platform: 'Blu Ray' | 'DVD';
  categoryLabel: string;
  priority: number;
} {
  if (category === 'dvd_original') {
    return { platform: 'DVD', categoryLabel: 'DVD Original', priority: 2 };
  }
  if (category === 'bluray_alternativo') {
    return { platform: 'Blu Ray', categoryLabel: 'Blu-ray Alternativo', priority: 1 };
  }
  return { platform: 'Blu Ray', categoryLabel: 'Blu-ray Original', priority: 0 };
}

/**
 * Consulta se um filme puxado via TMDB no cadastro do Catálogo já pertence à Estante Física,
 * retornando o tipo de áudio ("Dublado") e a plataforma ("Blu Ray" ou "DVD").
 */
export async function resolvePhysicalShelfMatchForCatalogDraft(params: {
  tmdbId?: number | null;
  title?: string | null;
  originalTitle?: string | null;
  releaseYear?: number | null;
}): Promise<PhysicalShelfCatalogMatchInfo> {
  await ensurePhysicalShelfTableAndSeed();
  const shelfItems = await loadAllPhysicalShelfItems();
  const index = buildShelfMovieMatchIndex(shelfItems);
  const rawMatches = findMatchingShelfEntries(index, params);

  if (rawMatches.length === 0) {
    return {
      matched: false,
      suggestedAudioType: 'Dublado',
      suggestedPlatform: null,
      availablePlatforms: [],
      matches: [],
    };
  }

  const ordered = [...rawMatches].sort((a, b) => {
    const pa = mapPhysicalCategoryToCatalogPlatform(a.item.category).priority;
    const pb = mapPhysicalCategoryToCatalogPlatform(b.item.category).priority;
    return pa - pb;
  });

  const matches = ordered.map((m) => {
    const meta = mapPhysicalCategoryToCatalogPlatform(m.item.category);
    return {
      itemId: m.item.id,
      displayTitle: m.item.displayTitle,
      category: m.item.category,
      categoryLabel: meta.categoryLabel,
      platform: meta.platform,
    };
  });

  const availablePlatforms = Array.from(new Set(matches.map((m) => m.platform)));
  return {
    matched: true,
    suggestedAudioType: 'Dublado',
    suggestedPlatform: availablePlatforms[0] || null,
    availablePlatforms,
    matches,
  };
}

/**
 * Ao cadastrar um filme no Catálogo principal, verifica se ele faz parte da Estante Física
 * e registra um ritual pendente ("retirar pendência / guardar disco na caixinha").
 */
export async function matchPhysicalShelfOnMovieAdd(params: {
  movieId: number;
  tmdbId?: number | null;
  title: string;
  originalTitle?: string | null;
  releaseYear?: number | null;
  posterUrl?: string | null;
}) {
  await ensurePhysicalShelfTableAndSeed();
  const shelfItems = await loadAllPhysicalShelfItems();
  const index = buildShelfMovieMatchIndex(shelfItems);
  const matches = findMatchingShelfEntries(index, {
    tmdbId: params.tmdbId ?? null,
    title: params.title,
    originalTitle: params.originalTitle ?? null,
    releaseYear: params.releaseYear ?? null,
  });

  if (matches.length === 0) return null;

  const existingPendingRes = await query(
    `SELECT item_id, tmdb_id FROM physical_shelf_rituals WHERE status = 'pending_return'`
  );
  const existingKeys = new Set<string>(
    (existingPendingRes.rows || []).map((r: any) => `${r.item_id}::${r.tmdb_id ?? 'null'}`)
  );

  const createdRecords: Array<{
    ritualId: number;
    itemId: string;
    displayTitle: string;
    category: PhysicalMediaCategory;
    tmdbId: number | null;
    filmTitle: string;
    posterUrl: string | null;
  }> = [];

  for (const match of matches) {
    const tmdbVal = match.film.tmdbId ?? params.tmdbId ?? null;
    const dedupeKey = `${match.item.id}::${tmdbVal ?? 'null'}`;
    if (existingKeys.has(dedupeKey)) {
      const existingRow = await query(
        `SELECT id FROM physical_shelf_rituals WHERE item_id = $1 AND status = 'pending_return' ORDER BY id DESC LIMIT 1`,
        [match.item.id]
      );
      if (existingRow.rows?.[0]?.id) {
        createdRecords.push({
          ritualId: Number(existingRow.rows[0].id),
          itemId: match.item.id,
          displayTitle: match.item.displayTitle,
          category: match.item.category,
          tmdbId: tmdbVal,
          filmTitle: match.film.title,
          posterUrl: params.posterUrl || match.film.posterUrl || null,
        });
      }
      continue;
    }

    const ins = await query(
      `INSERT INTO physical_shelf_rituals (
         item_id, tmdb_id, movie_id, film_title, status
       ) VALUES ($1, $2, $3, $4, 'pending_return')
       RETURNING id`,
      [match.item.id, tmdbVal, params.movieId, match.film.title]
    );
    existingKeys.add(dedupeKey);
    createdRecords.push({
      ritualId: Number(ins.rows[0].id),
      itemId: match.item.id,
      displayTitle: match.item.displayTitle,
      category: match.item.category,
      tmdbId: tmdbVal,
      filmTitle: match.film.title,
      posterUrl: params.posterUrl || match.film.posterUrl || null,
    });
  }

  const summary = await getPhysicalShelfPendingSummary();
  return {
    count: createdRecords.length,
    pendingCount: summary.pendingCount,
    primary: createdRecords[0] || null,
    matches: createdRecords,
  };
}

export async function getPhysicalShelfPendingSummary(options: { includeLab?: boolean } = {}): Promise<{
  pendingCount: number;
  pendingItems: PhysicalShelfRitualRecord[];
}> {
  await ensurePhysicalShelfTableAndSeed();
  const [res, lockedIndex] = await Promise.all([
    query(`
      SELECT r.id AS ritual_id, r.item_id, r.tmdb_id, r.film_title, r.matched_at,
             i.display_title, i.category, i.is_box_set, i.films_json
      FROM physical_shelf_rituals r
      JOIN physical_shelf_items i ON i.id = r.item_id
      WHERE r.status = 'pending_return'
      ORDER BY r.matched_at DESC, r.id DESC
    `),
    loadLockedCapsulesIndex(Boolean(options.includeLab)).catch(() => null),
  ]);

  const pendingItems: PhysicalShelfRitualRecord[] = (res.rows || []).map((row: any) => {
    const filmsArr: any[] =
      typeof row.films_json === 'string' ? JSON.parse(row.films_json) : row.films_json || [];
    const matchedFilm =
      filmsArr.find((f) => row.tmdb_id && Number(f.tmdbId) === Number(row.tmdb_id)) || filmsArr[0] || null;
    const locked = lockedIndex
      ? Boolean(
          findMatchingLockedCapsule(
            {
              tmdbId: row.tmdb_id ? Number(row.tmdb_id) : matchedFilm?.tmdbId ?? null,
              title: String(row.film_title || matchedFilm?.title || row.display_title || ''),
              originalTitle: matchedFilm?.originalTitle || null,
              releaseYear: matchedFilm?.releaseYear ?? null,
            },
            lockedIndex
          )
        )
      : false;
    return {
      ritualId: Number(row.ritual_id),
      itemId: String(row.item_id),
      displayTitle: String(row.display_title || ''),
      category: normalizeMediaCategory(row.category),
      tmdbId: row.tmdb_id != null ? Number(row.tmdb_id) : null,
      filmTitle: String(row.film_title || ''),
      posterUrl: matchedFilm?.posterUrl ? String(matchedFilm.posterUrl) : null,
      matchedAt: row.matched_at ? new Date(row.matched_at).toISOString() : new Date().toISOString(),
      isBoxSet: Boolean(row.is_box_set),
      capsuleLocked: locked,
    };
  });

  return {
    pendingCount: pendingItems.length,
    pendingItems,
  };
}

export async function completePhysicalShelfRitual(input: {
  ritualId?: number | null;
  itemId?: string | null;
  tmdbId?: number | null;
  includeLab?: boolean;
}) {
  await ensurePhysicalShelfTableAndSeed();
  if (input.ritualId) {
    await query(
      `UPDATE physical_shelf_rituals
       SET status = 'completed', completed_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'pending_return'`,
      [Number(input.ritualId)]
    );
  } else if (input.itemId) {
    if (input.tmdbId) {
      await query(
        `UPDATE physical_shelf_rituals
         SET status = 'completed', completed_at = CURRENT_TIMESTAMP
         WHERE item_id = $1 AND (tmdb_id = $2 OR tmdb_id IS NULL) AND status = 'pending_return'`,
        [String(input.itemId), Number(input.tmdbId)]
      );
    } else {
      await query(
        `UPDATE physical_shelf_rituals
         SET status = 'completed', completed_at = CURRENT_TIMESTAMP
         WHERE item_id = $1 AND status = 'pending_return'`,
        [String(input.itemId)]
      );
    }
  }
  return getPhysicalShelfPendingSummary({ includeLab: Boolean(input.includeLab) });
}

export async function buildPhysicalShelfPayload(options: { includeLab?: boolean } = {}): Promise<PhysicalShelfPayload> {
  const [allItems, pendingSummary] = await Promise.all([
    loadAllPhysicalShelfItems(),
    getPhysicalShelfPendingSummary({ includeLab: Boolean(options.includeLab) }),
  ]);
  const ctx = await loadShelfSynergyContext(Boolean(options.includeLab), allItems);

  const pendingByItem = new Map<string, PhysicalShelfRitualRecord[]>();
  for (const r of pendingSummary.pendingItems) {
    const arr = pendingByItem.get(r.itemId) || [];
    arr.push(r);
    pendingByItem.set(r.itemId, arr);
  }

  const shelves: PhysicalShelfSection[] = PHYSICAL_SHELF_CATEGORIES.map((cat) => {
    const items = allItems
      .filter((item) => item.category === cat.id)
      .map((item) => enrichItem(item, ctx, pendingByItem));
    const filmCount = items.reduce((sum, item) => sum + item.totalFilms, 0);
    const watchedFilmCount = items.reduce((sum, item) => sum + item.watchedCount, 0);

    return {
      id: cat.id,
      title: cat.title,
      shortLabel: cat.shortLabel,
      subtitle: cat.subtitle,
      badgeLabel: cat.badgeLabel,
      caseCount: items.length,
      filmCount,
      watchedFilmCount,
      items,
    };
  });

  const uniqueTmdbIds = new Set<number>();
  let totalCases = 0;
  let totalFilms = 0;
  let watchedFilms = 0;
  let lockedFilms = 0;

  for (const shelf of shelves) {
    totalCases += shelf.caseCount;
    totalFilms += shelf.filmCount;
    watchedFilms += shelf.watchedFilmCount;
    for (const item of shelf.items) {
      for (const film of item.films) {
        uniqueTmdbIds.add(film.tmdbId);
        if (film.capsuleLocked) lockedFilms += 1;
      }
    }
  }

  return {
    shelves,
    summary: {
      totalCases,
      totalFilms,
      uniqueFilms: uniqueTmdbIds.size,
      watchedFilms,
      lockedFilms,
      pendingReturnCount: pendingSummary.pendingCount,
    },
  };
}
