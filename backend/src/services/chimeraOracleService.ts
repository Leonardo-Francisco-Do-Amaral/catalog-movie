import axios from 'axios';
import { query } from '../config/database';
import { getCachedWorldChallengePayload, resolveTerritoryDescriptor } from './worldChallengeService';
import { buildTimeMachinePayload } from './timeMachineService';
import { evaluateAndBuildUniverseCodex } from './universeCodexService';
import { buildWalkOfFamePayload } from './walkOfFameService';
import { WALK_OF_FAME_STARS, WalkStarDefinition, WalkStarKind } from '../data/walkOfFameData';
import { WALK_OF_FAME_CURATED_MOVIES } from '../data/walkOfFameCuratedMovies';
import type {
  ChimeraContract,
  ChimeraPillarKey,
  ChimeraRecipe,
  ChimeraSuggestionMovie,
} from './chimeraService';

export type ChimeraOracleMode = 'balanced' | 'taste' | 'synergy' | 'hidden_gem';

export interface ChimeraSuggestionCompatibility {
  compatible: boolean;
  yearOk: boolean;
  countryOk: boolean;
  genreOk: boolean;
  runtimeOk: boolean;
  matchedGenres?: string[];
  jackpotPreview: string[];
  warnings: string[];
}

export interface ChimeraAlbumBadgeInfo {
  starId: string;
  name: string;
  kind: WalkStarKind;
  roleLabel: string;
  icon: string;
  rpgRank: string;
  watchedCount: number;
  ceiling: number;
  percentage: number;
}

export interface ChimeraPinnedTarget {
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  posterUrl: string | null;
  backdropUrl?: string | null;
  runtime?: number | null;
  countries: string[];
  genres: string[];
  directors?: string[];
  source: 'suggestion' | 'custom_search' | 'manual_title';
  note?: string | null;
  pinnedAt: string;
  tasteMatchPct?: number;
  oracleReasons?: string[];
  oraclePitch?: string | null;
  albumCount?: number;
  albumNames?: string[];
  albumMatches?: ChimeraAlbumBadgeInfo[];
  synergyBadges?: string[];
  compatibility?: ChimeraSuggestionCompatibility;
}

export interface ChimeraSearchResultItem {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  runtime: number | null;
  voteCount: number;
  countries: string[];
  genres: string[];
  directors: string[];
  alreadyWatched: boolean;
  inFutureVault: boolean;
  tasteMatchPct: number;
  oracleReasons: string[];
  oraclePitch: string;
  albumCount: number;
  albumNames: string[];
  albumMatches: ChimeraAlbumBadgeInfo[];
  synergyBadges: string[];
  compatibility: ChimeraSuggestionCompatibility;
}

export interface ChimeraOracleUserContext {
  watchedTmdbIds: Set<number>;
  watchedTitles: Set<string>;
  lockedCapsuleTmdbIds: Set<number>;
  lockedCapsuleTitleKeys: Set<string>;
  genreAffinity: Map<string, number>;
  directorAffinity: Map<string, { score: number; count: number; avgRating: number }>;
  countryAffinity: Map<string, number>;
  decadeAffinity: Map<number, number>;
  unconqueredCountryNames: Set<string>;
  unconqueredYears: Set<number>;
  secretTmdbIds: Set<number>;
  universeMissingByNorm: Map<string, string>;
  albumStarsByTmdb: Map<number, WalkStarDefinition[]>;
  albumStarsByNorm: Map<string, WalkStarDefinition[]>;
  albumStarsByTitleOnly: Map<string, WalkStarDefinition[]>;
  walkSummaryById: Map<string, any>;
}

const TMDB_IMG_W342 = 'https://image.tmdb.org/t/p/w342';
const TMDB_IMG_W500 = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_W1280 = 'https://image.tmdb.org/t/p/w1280';

const TMDB_GENRE_ID_TO_PT: Record<number, string> = {
  18: 'Drama',
  27: 'Terror',
  53: 'Suspense',
  28: 'Ação',
  878: 'Ficção Científica',
  12: 'Aventura',
  14: 'Fantasia',
  9648: 'Mistério',
  35: 'Comédia',
  16: 'Animação',
  80: 'Policial',
  10749: 'Romance',
  10751: 'Família',
  10752: 'Guerra',
  37: 'Faroeste',
  99: 'Documentário',
  36: 'História',
  10402: 'Música',
};

const KIND_ROLE_LABEL: Record<string, string> = {
  actor: 'Ator / Atriz',
  director: 'Diretor(a)',
  dublador: 'Dublador(a)',
  composer: 'Compositor(a)',
};

interface CachedRichTmdbMovie {
  at: number;
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  runtime: number | null;
  voteCount: number;
  voteAverage: number;
  countries: string[];
  countryIsos: string[];
  genres: string[];
  directors: string[];
  castNames: string[];
}

const RICH_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const richMovieCache = new Map<number, CachedRichTmdbMovie>();

function normalizeOracleText(value: string | null | undefined): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase();
}

function expandGenreNorms(normGenre: string): string[] {
  if (normGenre === 'policial' || normGenre === 'crime') return ['policial', 'crime'];
  if (normGenre === 'acao' || normGenre === 'action') return ['acao', 'action'];
  if (normGenre === 'misterio' || normGenre === 'mystery') return ['misterio', 'mystery'];
  if (normGenre === 'suspense' || normGenre === 'thriller') return ['suspense', 'thriller'];
  if (normGenre === 'terror' || normGenre === 'horror' || normGenre === 'horor') return ['terror', 'horror'];
  if (normGenre === 'musica' || normGenre === 'musical') return ['musica', 'musical'];
  if (normGenre === 'aventura' || normGenre === 'adventure') return ['aventura', 'adventure'];
  if (normGenre === 'fantasia' || normGenre === 'fantasy') return ['fantasia', 'fantasy'];
  if (normGenre === 'comedia' || normGenre === 'comedy') return ['comedia', 'comedy'];
  if (normGenre === 'animacao' || normGenre === 'animation') return ['animacao', 'animation'];
  if (normGenre === 'familia' || normGenre === 'family') return ['familia', 'family'];
  if (normGenre === 'guerra' || normGenre === 'war') return ['guerra', 'war'];
  if (normGenre === 'faroeste' || normGenre === 'western') return ['faroeste', 'western'];
  if (normGenre === 'ficcao cientifica' || normGenre === 'sci fi' || normGenre === 'science fiction') {
    return ['ficcao cientifica', 'sci fi', 'science fiction'];
  }
  return [normGenre];
}

function resolveCountryMeta(rawCountry: string): { normName: string; iso: string | null; label: string } {
  const terr = resolveTerritoryDescriptor(rawCountry);
  if (terr) {
    return {
      normName: normalizeOracleText(terr.name),
      iso: terr.code.toUpperCase(),
      label: terr.name,
    };
  }
  const n = normalizeOracleText(rawCountry);
  if (n === 'eua' || n === 'usa' || n === 'united states' || n === 'united states of america') {
    return { normName: 'estados unidos', iso: 'US', label: 'Estados Unidos' };
  }
  if (n === 'uk' || n === 'reino unido' || n === 'united kingdom' || n === 'inglaterra') {
    return { normName: 'reino unido', iso: 'GB', label: 'Reino Unido' };
  }
  return { normName: n, iso: null, label: rawCountry };
}

function buildTitleYearKeys(
  title?: string | null,
  originalTitle?: string | null,
  year?: number | null
): string[] {
  const keys: string[] = [];
  const y = year && Number.isFinite(Number(year)) ? Number(year) : -1;
  for (const t of [title, originalTitle]) {
    const norm = normalizeOracleText(t);
    if (!norm) continue;
    keys.push(`${norm}::${y}`);
    if (y === -1) keys.push(`${norm}::any`);
  }
  return keys;
}

function getTmdbClient() {
  const token = process.env.TMDB_BEARER_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!token && !apiKey) return null;
  return axios.create({
    baseURL: 'https://api.themoviedb.org/3',
    headers: token
      ? { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      : { Accept: 'application/json' },
    params: token ? undefined : { api_key: apiKey },
    timeout: 8000,
  });
}

async function fetchRichTmdbDetails(tmdbId: number): Promise<CachedRichTmdbMovie | null> {
  if (!tmdbId || !Number.isFinite(tmdbId)) return null;
  const cached = richMovieCache.get(tmdbId);
  if (cached && Date.now() - cached.at < RICH_CACHE_TTL_MS) return cached;

  const client = getTmdbClient();
  if (!client) return null;

  try {
    const resp = await client.get(`/movie/${tmdbId}`, {
      params: {
        language: 'pt-BR',
        append_to_response: 'credits',
      },
    });
    const d = resp.data || {};
    if (!d?.id) return null;
    const relYMatch = String(d.release_date || '').match(/^(\d{4})/);
    const releaseYear = relYMatch ? Number(relYMatch[1]) : null;
    const rawCountries: any[] = Array.isArray(d.production_countries) ? d.production_countries : [];
    const countries = rawCountries
      .map((c) => {
        const terr = c?.iso_3166_1 ? resolveTerritoryDescriptor(String(c.iso_3166_1)) : null;
        return terr?.name || String(c?.name || '').trim();
      })
      .filter(Boolean);
    const countryIsos = rawCountries
      .map((c) => String(c?.iso_3166_1 || '').toUpperCase())
      .filter(Boolean);

    const genres = Array.isArray(d.genres)
      ? d.genres.map((g: any) => TMDB_GENRE_ID_TO_PT[Number(g.id)] || String(g.name || '')).filter(Boolean)
      : [];

    const crew: any[] = Array.isArray(d.credits?.crew) ? d.credits.crew : [];
    const directors = crew
      .filter((c) => String(c?.job || '').toLowerCase() === 'director' && c?.name)
      .map((c) => String(c.name).trim())
      .slice(0, 3);

    const cast: any[] = Array.isArray(d.credits?.cast) ? d.credits.cast : [];
    const castNames = cast.slice(0, 8).map((c) => String(c?.name || '').trim()).filter(Boolean);

    const record: CachedRichTmdbMovie = {
      at: Date.now(),
      tmdbId: Number(d.id),
      title: String(d.title || d.original_title || 'Sem título'),
      originalTitle: d.original_title ? String(d.original_title) : null,
      releaseYear,
      posterUrl: d.poster_path ? `${TMDB_IMG_W342}${d.poster_path}` : null,
      backdropUrl: d.backdrop_path ? `${TMDB_IMG_W1280}${d.backdrop_path}` : null,
      runtime: d.runtime ? Number(d.runtime) : null,
      voteCount: Number(d.vote_count || 0),
      voteAverage: Number(d.vote_average || 0),
      countries: Array.from(new Set(countries)),
      countryIsos: Array.from(new Set(countryIsos)),
      genres: Array.from(new Set(genres)),
      directors,
      castNames,
    };
    richMovieCache.set(tmdbId, record);
    return record;
  } catch {
    return null;
  }
}

const ORACLE_CTX_TTL_MS = 60 * 1000;
let oracleCtxCache: { at: number; data: ChimeraOracleUserContext } | null = null;
let inFlightOracleCtx: Promise<ChimeraOracleUserContext> | null = null;

const withSoftTimeout = <T,>(promise: Promise<T>, ms: number, fallback: T): Promise<T> =>
  Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);

export async function loadChimeraOracleUserContext(forceFresh = false): Promise<ChimeraOracleUserContext> {
  if (!forceFresh && oracleCtxCache && Date.now() - oracleCtxCache.at < ORACLE_CTX_TTL_MS) {
    return oracleCtxCache.data;
  }
  if (!forceFresh && inFlightOracleCtx) {
    return inFlightOracleCtx;
  }

  const work = (async () => {
    const [
      catalogRes,
      capsulesRes,
      secretPicksRes,
      walkCacheRes,
      fandomCacheRes,
      worldChallengeRes,
      universeCodexRes,
      walkSummaryRes,
    ] = await Promise.all([
      query(`
        SELECT m.id, m.tmdb_id, m.title, m.original_title, m.release_year,
               mv.user_rating,
               COALESCE(array_agg(DISTINCT ag.name) FILTER (WHERE ag.name IS NOT NULL), '{}') AS genres,
               COALESCE(array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), '{}') AS countries,
               COALESCE(array_agg(DISTINCT d.name) FILTER (WHERE d.name IS NOT NULL), '{}') AS directors
        FROM movies m
        JOIN movie_views mv ON mv.movie_id = m.id
        LEFT JOIN movie_api_genres mag ON m.id = mag.movie_id
        LEFT JOIN api_genres ag ON mag.genre_id = ag.id
        LEFT JOIN movie_countries mc ON m.id = mc.movie_id
        LEFT JOIN countries c ON mc.country_id = c.id
        LEFT JOIN movie_directors md ON m.id = md.movie_id
        LEFT JOIN directors d ON md.director_id = d.id
        GROUP BY m.id, mv.user_rating
      `),
      query(`
        SELECT tmdb_id, title, original_title, release_year
        FROM future_capsules
        WHERE status IN ('sealed', 'ready_to_reveal')
      `).catch(() => ({ rows: [] as any[] })),
      query(`
        SELECT p.tmdb_id
        FROM secret_draw_picks pk
        JOIN secret_draw_pool p ON pk.pool_id = p.id
        WHERE pk.status IN ('active', 'ready_to_claim') AND p.tmdb_id IS NOT NULL
      `).catch(() => ({ rows: [] as any[] })),
      query(`
        SELECT cache_key, credits_json
        FROM walk_of_fame_person_cache
      `).catch(() => ({ rows: [] as any[] })),
      query(`
        SELECT star_id, works_json
        FROM fandom_dubladores_cache
      `).catch(() => ({ rows: [] as any[] })),
      withSoftTimeout(getCachedWorldChallengePayload().catch(() => null), 1800, null),
      withSoftTimeout(evaluateAndBuildUniverseCodex({ persist: false }).catch(() => null), 1800, null),
      withSoftTimeout(
        buildWalkOfFamePayload({ forceRefresh: false, skipExternalFetch: true }).catch(() => null),
        1500,
        null
      ),
    ]);

    const timeMachineData = await withSoftTimeout(
      buildTimeMachinePayload(worldChallengeRes || undefined).catch(() => null),
      1500,
      null
    );

  const watchedTmdbIds = new Set<number>();
  const watchedTitles = new Set<string>();
  const genreAffinity = new Map<string, number>();
  const directorAffinity = new Map<string, { score: number; count: number; avgRating: number }>();
  const countryAffinity = new Map<string, number>();
  const decadeAffinity = new Map<number, number>();

  for (const r of catalogRes.rows || []) {
    if (r.tmdb_id) watchedTmdbIds.add(Number(r.tmdb_id));
    for (const t of [r.title, r.original_title]) {
      const nt = normalizeOracleText(t);
      if (nt) watchedTitles.add(nt);
    }

    const rating = Number(r.user_rating || 0);
    const weight = rating >= 9 ? 3.0 : rating >= 8 ? 1.8 : rating >= 7 ? 0.8 : rating > 0 && rating < 6 ? -1.2 : 0.3;

    for (const g of r.genres || []) {
      const gn = normalizeOracleText(g);
      if (!gn) continue;
      genreAffinity.set(gn, (genreAffinity.get(gn) || 0) + weight);
    }
    for (const d of r.directors || []) {
      const dn = normalizeOracleText(d);
      if (!dn) continue;
      const cur = directorAffinity.get(dn) || { score: 0, count: 0, avgRating: 0 };
      const totalBefore = cur.avgRating * cur.count;
      cur.count += 1;
      cur.avgRating = (totalBefore + rating) / cur.count;
      cur.score += weight;
      directorAffinity.set(dn, cur);
    }
    for (const c of r.countries || []) {
      const cn = resolveCountryMeta(c).normName;
      if (!cn) continue;
      countryAffinity.set(cn, (countryAffinity.get(cn) || 0) + weight);
    }
    if (r.release_year && Number.isFinite(Number(r.release_year))) {
      const dec = Math.floor(Number(r.release_year) / 10) * 10;
      decadeAffinity.set(dec, (decadeAffinity.get(dec) || 0) + weight);
    }
  }

  const lockedCapsuleTmdbIds = new Set<number>();
  const lockedCapsuleTitleKeys = new Set<string>();
  for (const row of capsulesRes.rows || []) {
    if (row.tmdb_id) lockedCapsuleTmdbIds.add(Number(row.tmdb_id));
    for (const k of buildTitleYearKeys(row.title, row.original_title, row.release_year)) {
      lockedCapsuleTitleKeys.add(k);
    }
  }

  const secretTmdbIds = new Set<number>(
    (secretPicksRes.rows || []).map((r: any) => Number(r.tmdb_id)).filter(Boolean)
  );

  const unconqueredCountryNames = new Set<string>();
  for (const c of [
    ...(worldChallengeRes?.countries || []),
    ...(worldChallengeRes?.historicalCountries || []),
  ]) {
    if (c.status !== 'conquered') {
      unconqueredCountryNames.add(normalizeOracleText(c.name));
    }
  }

  const unconqueredYears = new Set<number>();
  for (const dec of timeMachineData?.decades || []) {
    for (const yr of dec.years || []) {
      if (yr.status !== 'conquered') {
        unconqueredYears.add(Number(yr.year));
      }
    }
  }

  const universeMissingByNorm = new Map<string, string>();
  for (const saga of universeCodexRes?.sagas || []) {
    if (saga.isCompleted) continue;
    for (const mv of saga.movies || []) {
      if (mv.watched) continue;
      for (const k of buildTitleYearKeys(mv.title, mv.originalTitle, mv.year)) {
        if (!universeMissingByNorm.has(k)) {
          universeMissingByNorm.set(k, String(saga.title || 'Saga do Códice'));
        }
      }
    }
  }

  const walkSummaryById = new Map<string, any>();
  for (const ws of walkSummaryRes?.stars || []) {
    if (ws?.id) walkSummaryById.set(String(ws.id), ws);
  }

  const personCacheByKey = new Map<string, any>();
  for (const row of walkCacheRes.rows || []) {
    personCacheByKey.set(String(row.cache_key), row);
  }
  const fandomByStarId = new Map<string, any>();
  for (const row of fandomCacheRes.rows || []) {
    fandomByStarId.set(String(row.star_id), row);
  }

  const individualStars = WALK_OF_FAME_STARS.filter(
    (s) => s.kind !== 'group' && s.alameda !== 'casais' && s.alameda !== 'grupos'
  );
  const albumStarsByTmdb = new Map<number, WalkStarDefinition[]>();
  const albumStarsByNorm = new Map<string, WalkStarDefinition[]>();
  const albumStarsByTitleOnly = new Map<string, WalkStarDefinition[]>();

  const pushStar = <K,>(map: Map<K, WalkStarDefinition[]>, key: K, star: WalkStarDefinition) => {
    const arr = map.get(key);
    if (!arr) {
      map.set(key, [star]);
      return;
    }
    if (!arr.some((s) => s.id === star.id)) arr.push(star);
  };

  for (const star of individualStars) {
    for (const req of WALK_OF_FAME_CURATED_MOVIES[star.id] || []) {
      const cleanName = String(req.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      const rawTerms = [cleanName, ...(Array.isArray(req.patterns) ? req.patterns : [])].filter(Boolean);
      for (const term of rawTerms) {
        const cleanTerm = String(term).replace(/\s*\(\d{4}\)\s*$/, '').trim();
        for (const k of buildTitleYearKeys(cleanTerm, null, req.year ?? null)) {
          pushStar(albumStarsByNorm, k, star);
        }
        if (req.year == null) {
          const nt = normalizeOracleText(cleanTerm);
          if (nt.length >= 4) pushStar(albumStarsByTitleOnly, nt, star);
        }
      }
    }

    const cacheRow = personCacheByKey.get(star.id);
    for (const c of Array.isArray(cacheRow?.credits_json) ? cacheRow.credits_json : []) {
      if (c?.id) pushStar(albumStarsByTmdb, Number(c.id), star);
      for (const k of buildTitleYearKeys(c?.title, c?.original_title, c?.release_year ?? null)) {
        pushStar(albumStarsByNorm, k, star);
      }
    }

    const fandomRow = fandomByStarId.get(star.id);
    for (const w of Array.isArray(fandomRow?.works_json) ? fandomRow.works_json : []) {
      const cleanTitle = String(w?.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
      if (!cleanTitle) continue;
      for (const k of buildTitleYearKeys(cleanTitle, null, w?.year ?? null)) {
        pushStar(albumStarsByNorm, k, star);
      }
      if (w?.year == null) {
        const nt = normalizeOracleText(cleanTitle);
        if (nt.length >= 4) pushStar(albumStarsByTitleOnly, nt, star);
      }
    }
  }

  const built: ChimeraOracleUserContext = {
    watchedTmdbIds,
    watchedTitles,
    lockedCapsuleTmdbIds,
    lockedCapsuleTitleKeys,
    genreAffinity,
    directorAffinity,
    countryAffinity,
    decadeAffinity,
    unconqueredCountryNames,
    unconqueredYears,
    secretTmdbIds,
    universeMissingByNorm,
    albumStarsByTmdb,
    albumStarsByNorm,
    albumStarsByTitleOnly,
    walkSummaryById,
  };
  if (walkSummaryById.size > 0 && timeMachineData && worldChallengeRes) {
    oracleCtxCache = { at: Date.now(), data: built };
  } else {
    // Garante que o cache do Álbum aqueça em background caso o soft-timeout tenha disparado
    void buildWalkOfFamePayload({ forceRefresh: false, skipExternalFetch: true }).catch(() => {});
  }
  return built;
  })();

  inFlightOracleCtx = work;
  try {
    return await work;
  } finally {
    if (inFlightOracleCtx === work) {
      inFlightOracleCtx = null;
    }
  }
}

function isLockedInVault(
  tmdbId: number | null,
  title: string | null,
  originalTitle: string | null,
  year: number | null,
  ctx: ChimeraOracleUserContext
): boolean {
  if (tmdbId && ctx.lockedCapsuleTmdbIds.has(Number(tmdbId))) return true;
  for (const k of buildTitleYearKeys(title, originalTitle, year)) {
    if (ctx.lockedCapsuleTitleKeys.has(k)) return true;
  }
  return false;
}

function isWatchedInCatalog(
  tmdbId: number | null,
  title: string | null,
  originalTitle: string | null,
  ctx: ChimeraOracleUserContext
): boolean {
  if (tmdbId && ctx.watchedTmdbIds.has(Number(tmdbId))) return true;
  for (const t of [title, originalTitle]) {
    const nt = normalizeOracleText(t);
    if (nt && ctx.watchedTitles.has(nt)) return true;
  }
  return false;
}

export function evaluateChimeraCandidateXRay(
  recipe: ChimeraRecipe,
  cand: {
    tmdbId: number | null;
    title: string;
    originalTitle?: string | null;
    releaseYear: number | null;
    runtime?: number | null;
    voteCount?: number;
    voteAverage?: number;
    countries?: string[];
    countryIsos?: string[];
    genres?: string[];
    directors?: string[];
  },
  ctx: ChimeraOracleUserContext
): {
  tasteMatchPct: number;
  tasteScore: number;
  synergyScore: number;
  oracleReasons: string[];
  oraclePitch: string;
  albumMatches: ChimeraAlbumBadgeInfo[];
  albumCount: number;
  albumNames: string[];
  synergyBadges: string[];
  compatibility: ChimeraSuggestionCompatibility;
} {
  const sac = new Set<ChimeraPillarKey>(recipe.sacrificedPillars || []);
  const opt = new Set<ChimeraPillarKey>(recipe.optionalPillars || []);
  const legPillars = new Set<ChimeraPillarKey>(recipe.legendaryJackpotPillars || []);
  const cursedPillars = new Set<ChimeraPillarKey>(recipe.cursedJackpotPillars || []);

  const warnings: string[] = [];
  const jackpotPreview: string[] = [];

  // 1. Duração
  const rt = Number(cand.runtime || 0);
  const runtimeOk = Boolean(recipe.specialRule?.allowShort || rt === 0 || rt >= 45);
  if (!runtimeOk) {
    warnings.push(`Curta (${rt} min) — receita exige ≥ 45 min`);
  } else if (recipe.specialRule?.id === 'short_allowed' && rt > 0 && rt < 50) {
    jackpotPreview.push('🎞️ Especial Curta');
  }

  // 2. Ano
  const yr = Number(cand.releaseYear || 0);
  let yearOk = sac.has('year');
  if (!sac.has('year')) {
    const inEraWindow = yr >= recipe.minYear && yr <= recipe.maxYear;
    const inPost2000 = Boolean(recipe.allowPost2000) && yr >= 2000;
    const inExtra = (recipe.extraYearRanges || []).some(
      (rng) => yr >= Number(rng.minYear) && yr <= Number(rng.maxYear)
    );
    const matched = Boolean(yr && (inEraWindow || inPost2000 || inExtra));
    yearOk = matched || opt.has('year');
    if (!matched && !opt.has('year')) {
      warnings.push(
        yr
          ? `Ano ${yr} fora de ${recipe.minYear}–${recipe.maxYear}`
          : 'Ano de lançamento ausente'
      );
    } else if (
      matched &&
      !cursedPillars.has('year') &&
      (yr === recipe.targetYear ||
        (recipe.extraTargetYears || []).includes(yr) ||
        legPillars.has('year'))
    ) {
      jackpotPreview.push(`👑 Ano Ouro (${yr})`);
    }
  }

  // 3. País
  const blockIsoSet = new Set(
    [...(recipe.blockIsoCodes || []), ...(recipe.extraBlockIsoCodes || [])]
      .filter(Boolean)
      .map((c) => String(c).toUpperCase())
  );
  const blockNameSet = new Set(
    [...(recipe.blockCountries || []), ...(recipe.extraBlockCountries || [])]
      .filter(Boolean)
      .map((c) => normalizeOracleText(c))
  );
  const candCountries = Array.isArray(cand.countries) ? cand.countries : [];
  const candIsos = Array.isArray(cand.countryIsos) ? cand.countryIsos.map((i) => i.toUpperCase()) : [];

  let countryOk = sac.has('country');
  const matchedCountryLabels: string[] = [];
  if (!sac.has('country')) {
    const isUnknownCountries = candCountries.length === 0 && candIsos.length === 0;
    let inBlock = false;
    for (const c of candCountries) {
      const meta = resolveCountryMeta(c);
      if ((meta.iso && blockIsoSet.has(meta.iso)) || blockNameSet.has(meta.normName)) {
        inBlock = true;
        matchedCountryLabels.push(meta.label);
      }
    }
    for (const iso of candIsos) {
      if (blockIsoSet.has(iso)) inBlock = true;
    }

    if (isUnknownCountries) {
      // Sem países detalhados ainda: assume compatível quando veio de busca restrita ao bloco
      countryOk = true;
    } else if (!inBlock && !opt.has('country')) {
      countryOk = false;
      warnings.push(
        `País (${candCountries.join(', ') || '?'}) fora de ${recipe.blockLabel}`
      );
    } else {
      countryOk = true;
    }

    if (inBlock && !cursedPillars.has('country')) {
      const jpIsos = new Set(
        [recipe.jackpotCountryIso, ...(recipe.extraJackpotCountries || []).map((e) => e.iso)]
          .filter(Boolean)
          .map((s) => String(s).toUpperCase())
      );
      const jpNames = new Set(
        [recipe.jackpotCountry, ...(recipe.extraJackpotCountries || []).map((e) => e.name)]
          .filter(Boolean)
          .map((s) => normalizeOracleText(s))
      );
      const hitJpCountry =
        candIsos.some((iso) => jpIsos.has(iso)) ||
        candCountries.some((c) => {
          const m = resolveCountryMeta(c);
          return (m.iso && jpIsos.has(m.iso)) || jpNames.has(m.normName);
        }) ||
        legPillars.has('country');
      if (hitJpCountry) {
        jackpotPreview.push(`👑 País Ouro (${recipe.jackpotCountry})`);
      }
    }
  }

  // 4. Gêneros (basta pelo menos 1 dos gêneros da Quimera — não precisa dos dois)
  const candGenres = Array.isArray(cand.genres) ? cand.genres : [];
  let genreOk = sac.has('genre');
  let matchedGenresList: string[] = [];
  if (!sac.has('genre')) {
    const movieGenreNorms = new Set<string>();
    for (const g of candGenres) {
      for (const eq of expandGenreNorms(normalizeOracleText(g))) {
        if (eq) movieGenreNorms.add(eq);
      }
    }
    const extraGold = Array.isArray(recipe.extraJackpotGenres) ? recipe.extraJackpotGenres : [];
    const targetGenres = Array.from(new Set([...(recipe.genres || []), ...extraGold].filter(Boolean)));
    matchedGenresList = targetGenres.filter((rg) =>
      expandGenreNorms(normalizeOracleText(rg)).some((eq) => movieGenreNorms.has(eq))
    );
    if (matchedGenresList.length === 0 && !opt.has('genre')) {
      genreOk = false;
    } else {
      genreOk = true;
      if (
        !cursedPillars.has('genre') &&
        (matchedGenresList.length >= 2 || legPillars.has('genre'))
      ) {
        jackpotPreview.push(`👑 2+ Gêneros (${matchedGenresList.slice(0, 2).join(' + ')})`);
      }
    }
  }

  if (
    recipe.specialRule?.id === 'underdog' &&
    Number(cand.voteCount || 0) > 0 &&
    Number(cand.voteCount || 0) < 5000
  ) {
    jackpotPreview.push('💎 Garimpo (<5k votos)');
  }

  const compatible = yearOk && countryOk && genreOk && runtimeOk;

  // Álbum da Fama
  const albumMap = new Map<string, WalkStarDefinition>();
  if (cand.tmdbId) {
    for (const st of ctx.albumStarsByTmdb.get(Number(cand.tmdbId)) || []) albumMap.set(st.id, st);
  }
  for (const k of buildTitleYearKeys(cand.title, cand.originalTitle, cand.releaseYear)) {
    for (const st of ctx.albumStarsByNorm.get(k) || []) albumMap.set(st.id, st);
  }
  for (const t of [cand.title, cand.originalTitle]) {
    const nt = normalizeOracleText(t);
    if (nt) {
      for (const st of ctx.albumStarsByTitleOnly.get(nt) || []) albumMap.set(st.id, st);
    }
  }
  const albumStars = Array.from(albumMap.values()).sort((a, b) => {
    const wa = ctx.walkSummaryById.get(a.id);
    const wb = ctx.walkSummaryById.get(b.id);
    const aOpen = wa && wa.watchedCount > 0 && wa.watchedCount < wa.ceiling ? 1 : 0;
    const bOpen = wb && wb.watchedCount > 0 && wb.watchedCount < wb.ceiling ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;
    return Number(wb?.percentage || 0) - Number(wa?.percentage || 0);
  });
  const albumMatches: ChimeraAlbumBadgeInfo[] = albumStars.map((st) => {
    const ws = ctx.walkSummaryById.get(st.id);
    return {
      starId: st.id,
      name: st.name,
      kind: st.kind,
      roleLabel: KIND_ROLE_LABEL[st.kind] || 'Estrela',
      icon: st.icon || '⭐',
      rpgRank: String(ws?.rpgRank || 'E'),
      watchedCount: Number(ws?.watchedCount || 0),
      ceiling: Number(ws?.ceiling || 0),
      percentage: Number(ws?.percentage || 0),
    };
  });

  // DNA de Gosto (sem expor notas!)
  let rawTaste = 52;
  const tasteReasons: string[] = [];
  const favoredGenres: string[] = [];
  for (const g of candGenres) {
    const score = ctx.genreAffinity.get(normalizeOracleText(g)) || 0;
    if (score > 0) {
      rawTaste += Math.min(12, score * 0.9);
      if (score >= 4) favoredGenres.push(g);
    } else if (score < 0) {
      rawTaste -= 8;
    }
  }
  if (favoredGenres.length > 0) {
    tasteReasons.push(`Seu DNA: ${favoredGenres.slice(0, 2).join(' + ')}`);
  }

  const dirs = Array.isArray(cand.directors) ? cand.directors : [];
  for (const d of dirs) {
    const dStat = ctx.directorAffinity.get(normalizeOracleText(d));
    if (dStat && dStat.avgRating >= 8.0) {
      rawTaste += 20;
      tasteReasons.push(`Dir. favorito: ${d}`);
      break;
    } else if (dStat && dStat.count >= 2) {
      rawTaste += 8;
      tasteReasons.push(`Você já curtiu ${d}`);
      break;
    }
  }

  for (const c of candCountries) {
    const cs = ctx.countryAffinity.get(resolveCountryMeta(c).normName) || 0;
    if (cs > 6) {
      rawTaste += 6;
      break;
    }
  }
  if (yr > 1880) {
    const dec = Math.floor(yr / 10) * 10;
    const ds = ctx.decadeAffinity.get(dec) || 0;
    if (ds > 8) {
      rawTaste += 6;
      tasteReasons.push(`Década de ${dec} em alta no seu catálogo`);
    }
  }
  if ((cand.voteAverage || 0) >= 7.5 && Number(cand.voteCount || 0) >= 120) {
    rawTaste += 8;
  } else if ((cand.voteAverage || 0) >= 6.8) {
    rawTaste += 4;
  }
  const tasteMatchPct = Math.max(42, Math.min(98, Math.round(rawTaste)));

  // Sinergia com o resto do site
  let synergyScore = jackpotPreview.length * 18 + albumMatches.length * 12;
  const synergyBadges: string[] = [];

  if (albumMatches.length > 0) {
    synergyBadges.push(
      `⭐ ${albumMatches.length} ${albumMatches.length === 1 ? 'Álbum' : 'Álbuns'}`
    );
  }
  for (const jp of jackpotPreview) {
    synergyBadges.push(jp);
  }
  if (yr && ctx.unconqueredYears.has(yr)) {
    synergyScore += 22;
    synergyBadges.push(`⏳ Preenche ${yr}`);
  }
  const newCountry = candCountries.find((c) =>
    ctx.unconqueredCountryNames.has(resolveCountryMeta(c).normName)
  );
  if (newCountry) {
    synergyScore += 24;
    synergyBadges.push(`🌍 Destrava ${newCountry}`);
  }
  if (cand.tmdbId && ctx.secretTmdbIds.has(Number(cand.tmdbId))) {
    synergyScore += 26;
    synergyBadges.push('🃏 Fila Sessão Secreta');
  }
  for (const k of buildTitleYearKeys(cand.title, cand.originalTitle, cand.releaseYear)) {
    const sagaTitle = ctx.universeMissingByNorm.get(k);
    if (sagaTitle) {
      synergyScore += 22;
      synergyBadges.push(`🌌 ${sagaTitle}`);
      break;
    }
  }

  const oracleReasons = Array.from(new Set([...tasteReasons, ...synergyBadges])).slice(0, 5);
  const pitchParts: string[] = [];
  if (tasteReasons.length > 0) {
    pitchParts.push(tasteReasons[0]);
  } else {
    pitchParts.push('Combinado com os pilares da Quimera e seu catálogo');
  }
  if (albumMatches.length > 0) {
    const names = albumMatches.slice(0, 2).map((a) => a.name).join(' & ');
    pitchParts.push(
      albumMatches.length > 2
        ? `abre ${albumMatches.length} álbuns (${names} +${albumMatches.length - 2})`
        : `avança ${names} no Álbum`
    );
  }
  if (jackpotPreview.length > 0) {
    pitchParts.push(`potencial de ${jackpotPreview.length} bônus/Jackpot`);
  } else if (synergyBadges.some((b) => b.startsWith('🌍') || b.startsWith('⏳'))) {
    const extra = synergyBadges.find((b) => b.startsWith('🌍') || b.startsWith('⏳'));
    if (extra) pitchParts.push(extra.replace(/^[^\s]+\s*/, '').toLowerCase());
  }

  return {
    tasteMatchPct,
    tasteScore: rawTaste,
    synergyScore,
    oracleReasons,
    oraclePitch: pitchParts.join(' • '),
    albumMatches,
    albumCount: albumMatches.length,
    albumNames: albumMatches.map((a) => a.name),
    synergyBadges: synergyBadges.slice(0, 4),
    compatibility: {
      compatible,
      yearOk,
      countryOk,
      genreOk,
      runtimeOk,
      matchedGenres: matchedGenresList,
      jackpotPreview,
      warnings,
    },
  };
}

export async function discoverSmartSuggestionsForRecipe(params: {
  recipe: ChimeraRecipe;
  mode?: ChimeraOracleMode;
  ctx?: ChimeraOracleUserContext;
  excludeTmdbIds?: number[];
  fallbackMinVotes?: number;
}): Promise<{
  totalResults: number;
  suggestions: ChimeraSuggestionMovie[];
}> {
  const client = getTmdbClient();
  if (!client) {
    return { totalResults: 10, suggestions: [] };
  }

  const mode: ChimeraOracleMode = params.mode || 'balanced';
  const recipe = params.recipe;
  const ctx = params.ctx || (await loadChimeraOracleUserContext());
  const excludedSet = new Set<number>((params.excludeTmdbIds || []).map(Number).filter(Boolean));

  const sac = new Set<ChimeraPillarKey>(recipe.sacrificedPillars || []);
  const allowShort = Boolean(recipe.specialRule?.allowShort);
  const exiledNorms = new Set((recipe.exiledCountries || []).map((c) => normalizeOracleText(c)));
  const blockIsoCodes = Array.from(
    new Set([...(recipe.blockIsoCodes || []), ...(recipe.extraBlockIsoCodes || [])].filter(Boolean))
  ).filter((iso) => !exiledNorms.has(normalizeOracleText(iso)));

  const genreIds = Array.isArray(recipe.genreIds) && recipe.genreIds.length > 0 ? recipe.genreIds : [18, 53];
  const minYear = sac.has('year') ? 1925 : Number(recipe.minYear || 1950);
  const maxYear = sac.has('year')
    ? new Date().getFullYear()
    : recipe.allowPost2000
      ? Math.max(Number(recipe.maxYear || 2025), new Date().getFullYear())
      : Number(recipe.maxYear || 2025);

  const defaultMinVotes =
    params.fallbackMinVotes ??
    (recipe.targetYear < 1960 || blockIsoCodes.some((c) => !['US', 'GB', 'FR', 'JP'].includes(c))
      ? 8
      : 40);

  const buildBaseQuery = (sortBy: string, page: number, minVotes: number, maxVotes?: number) => {
    const q: Record<string, any> = {
      language: 'pt-BR',
      include_adult: false,
      include_video: false,
      sort_by: sortBy,
      'primary_release_date.gte': `${minYear}-01-01`,
      'primary_release_date.lte': `${maxYear}-12-31`,
      without_genres: '99,36',
      'vote_count.gte': minVotes,
      page,
    };
    if (maxVotes && maxVotes > minVotes) q['vote_count.lte'] = maxVotes;
    if (!sac.has('country') && blockIsoCodes.length > 0) {
      q.with_origin_country = blockIsoCodes.join('|');
    }
    if (!sac.has('genre') && genreIds.length > 0) {
      q.with_genres = genreIds.slice(0, 3).join('|');
    }
    if (!allowShort) {
      q['with_runtime.gte'] = 45;
    }
    return q;
  };

  // Monta consultas paralelas adaptadas ao modo escolhido
  const reqs =
    mode === 'hidden_gem'
      ? [
          client.get('/discover/movie', { params: buildBaseQuery('vote_average.desc', 2, Math.min(15, defaultMinVotes), 4500) }),
          client.get('/discover/movie', { params: buildBaseQuery('vote_average.desc', 3, Math.min(10, defaultMinVotes), 4500) }),
          client.get('/discover/movie', { params: buildBaseQuery('popularity.desc', 2, Math.min(10, defaultMinVotes), 4500) }),
        ]
      : mode === 'taste'
        ? [
            client.get('/discover/movie', { params: buildBaseQuery('vote_average.desc', 1, Math.max(25, defaultMinVotes)) }),
            client.get('/discover/movie', { params: buildBaseQuery('vote_average.desc', 2, defaultMinVotes) }),
            client.get('/discover/movie', { params: buildBaseQuery('popularity.desc', 1, defaultMinVotes) }),
          ]
        : mode === 'synergy'
          ? [
              client.get('/discover/movie', { params: buildBaseQuery('popularity.desc', 1, defaultMinVotes) }),
              client.get('/discover/movie', { params: buildBaseQuery('vote_average.desc', 1, defaultMinVotes) }),
              client.get('/discover/movie', { params: buildBaseQuery('popularity.desc', 2, defaultMinVotes) }),
            ]
          : [
              client.get('/discover/movie', { params: buildBaseQuery('popularity.desc', 1, defaultMinVotes) }),
              client.get('/discover/movie', { params: buildBaseQuery('vote_average.desc', 1, Math.max(20, defaultMinVotes)) }),
            ];

  const settled = await Promise.allSettled(reqs);
  let totalResults = 0;
  const rawPoolMap = new Map<number, any>();
  for (const r of settled) {
    if (r.status !== 'fulfilled') continue;
    totalResults = Math.max(totalResults, Number(r.value.data?.total_results || 0));
    for (const m of r.value.data?.results || []) {
      const tid = Number(m?.id || 0);
      if (!tid || !m?.poster_path || rawPoolMap.has(tid)) continue;
      const yMatch = String(m.release_date || '').match(/^(\d{4})/);
      const relY = yMatch ? Number(yMatch[1]) : null;
      if (isWatchedInCatalog(tid, m.title, m.original_title, ctx)) continue;
      if (isLockedInVault(tid, m.title, m.original_title, relY, ctx)) continue;
      rawPoolMap.set(tid, m);
    }
  }

  // Fallback suave caso filtro inicial fique restrito demais
  if (rawPoolMap.size < 8) {
    try {
      const fb = await client.get('/discover/movie', {
        params: buildBaseQuery('popularity.desc', 1, 2),
      });
      totalResults = Math.max(totalResults, Number(fb.data?.total_results || 0));
      for (const m of fb.data?.results || []) {
        const tid = Number(m?.id || 0);
        if (!tid || !m?.poster_path || rawPoolMap.has(tid)) continue;
        const yMatch = String(m.release_date || '').match(/^(\d{4})/);
        const relY = yMatch ? Number(yMatch[1]) : null;
        if (isWatchedInCatalog(tid, m.title, m.original_title, ctx)) continue;
        if (isLockedInVault(tid, m.title, m.original_title, relY, ctx)) continue;
        rawPoolMap.set(tid, m);
      }
    } catch {
      // ignora erro de fallback
    }
  }

  // Pré-pontuação rápida para escolher os top 12 que ganharão detalhes completos (/movie/{id}?credits)
  const prelim = Array.from(rawPoolMap.values()).map((m) => {
    const tid = Number(m.id);
    const yMatch = String(m.release_date || '').match(/^(\d{4})/);
    const relY = yMatch ? Number(yMatch[1]) : null;
    const gNames = Array.isArray(m.genre_ids)
      ? m.genre_ids.map((gid: number) => TMDB_GENRE_ID_TO_PT[Number(gid)]).filter(Boolean)
      : [];
    const evalLight = evaluateChimeraCandidateXRay(
      recipe,
      {
        tmdbId: tid,
        title: String(m.title || m.original_title || ''),
        originalTitle: m.original_title || null,
        releaseYear: relY,
        voteCount: Number(m.vote_count || 0),
        voteAverage: Number(m.vote_average || 0),
        genres: gNames,
      },
      ctx
    );
    const repeatPenalty = excludedSet.has(tid) ? -40 : 0;
    const prelimScore =
      (mode === 'taste'
        ? evalLight.tasteScore * 1.45 + evalLight.synergyScore * 0.45
        : mode === 'synergy'
          ? evalLight.synergyScore * 1.5 + evalLight.tasteScore * 0.5
          : mode === 'hidden_gem'
            ? evalLight.tasteScore + evalLight.synergyScore * 0.7 + (Number(m.vote_count || 0) < 3000 ? 22 : -10)
            : evalLight.tasteScore + evalLight.synergyScore * 0.85) + repeatPenalty;
    return { m, tid, relY, gNames, prelimScore };
  });

  prelim.sort((a, b) => b.prelimScore - a.prelimScore);
  const topCandidates = prelim.slice(0, 12);

  // Enriquece top 12 em paralelo para obter runtime, diretores e países exatos
  const richList = await Promise.all(
    topCandidates.map(async ({ m, tid, relY, gNames }) => {
      const rich = await fetchRichTmdbDetails(tid);
      const countries = rich?.countries || [];
      const countryIsos = rich?.countryIsos || [];
      const directors = rich?.directors || [];
      const genres = rich?.genres?.length ? rich.genres : gNames;
      const runtime = rich?.runtime ?? null;
      const voteCount = rich?.voteCount ?? Number(m.vote_count || 0);
      const voteAverage = rich?.voteAverage ?? Number(m.vote_average || 0);

      const evalFull = evaluateChimeraCandidateXRay(
        recipe,
        {
          tmdbId: tid,
          title: rich?.title || String(m.title || m.original_title || 'Sem título'),
          originalTitle: rich?.originalTitle || (m.original_title ? String(m.original_title) : null),
          releaseYear: rich?.releaseYear ?? relY,
          runtime,
          voteCount,
          voteAverage,
          countries,
          countryIsos,
          genres,
          directors,
        },
        ctx
      );

      const repeatPenalty = excludedSet.has(tid) ? -50 : 0;
      const finalScore =
        (evalFull.compatibility.compatible ? 40 : -120) +
        repeatPenalty +
        (mode === 'taste'
          ? evalFull.tasteScore * 1.45 + evalFull.synergyScore * 0.55
          : mode === 'synergy'
            ? evalFull.synergyScore * 1.55 + evalFull.tasteScore * 0.6
            : mode === 'hidden_gem'
              ? evalFull.tasteScore + evalFull.synergyScore * 0.8 + (voteCount < 4000 ? 25 : 0)
              : evalFull.tasteScore + evalFull.synergyScore * 0.9);

      const suggestion: ChimeraSuggestionMovie = {
        tmdbId: tid,
        title: rich?.title || String(m.title || m.original_title || 'Sem título'),
        originalTitle: rich?.originalTitle || (m.original_title ? String(m.original_title) : null),
        releaseYear: rich?.releaseYear ?? relY,
        posterUrl: m.poster_path ? `${TMDB_IMG_W342}${m.poster_path}` : rich?.posterUrl || null,
        backdropUrl:
          rich?.backdropUrl || (m.backdrop_path ? `${TMDB_IMG_W1280}${m.backdrop_path}` : null),
        runtime,
        voteCount,
        genres: genres.slice(0, 3),
        countries,
        directors,
        tasteMatchPct: evalFull.tasteMatchPct,
        oracleMode: mode,
        oracleReasons: evalFull.oracleReasons,
        oraclePitch: evalFull.oraclePitch,
        albumCount: evalFull.albumCount,
        albumNames: evalFull.albumNames,
        synergyBadges: evalFull.synergyBadges,
        jackpotPreview: evalFull.compatibility.jackpotPreview,
        compatibility: evalFull.compatibility,
      };
      return { suggestion, finalScore };
    })
  );

  richList.sort((a, b) => b.finalScore - a.finalScore);
  const suggestions = richList.slice(0, 5).map((r) => r.suggestion);
  return { totalResults, suggestions };
}

export async function searchMoviesWithChimeraXRay(params: {
  recipe: ChimeraRecipe;
  queryStr: string;
  ctx?: ChimeraOracleUserContext;
}): Promise<ChimeraSearchResultItem[]> {
  const cleanQ = String(params.queryStr || '').trim();
  if (cleanQ.length < 2) return [];
  const client = getTmdbClient();
  if (!client) return [];

  const ctx = params.ctx || (await loadChimeraOracleUserContext());
  const resp = await client.get('/search/movie', {
    params: {
      query: cleanQ,
      language: 'pt-BR',
      include_adult: false,
      page: 1,
    },
  });
  const rawResults: any[] = Array.isArray(resp.data?.results) ? resp.data.results.slice(0, 6) : [];
  if (rawResults.length === 0) return [];

  const enriched = await Promise.all(
    rawResults.map(async (raw) => {
      const tid = Number(raw.id);
      const rich = await fetchRichTmdbDetails(tid);
      const yMatch = String(raw.release_date || '').match(/^(\d{4})/);
      const relY = rich?.releaseYear ?? (yMatch ? Number(yMatch[1]) : null);
      const title = rich?.title || String(raw.title || raw.original_title || 'Sem título');
      const originalTitle =
        rich?.originalTitle || (raw.original_title ? String(raw.original_title) : null);
      const inVault = isLockedInVault(tid, title, originalTitle, relY, ctx);
      const alreadyWatched = isWatchedInCatalog(tid, title, originalTitle, ctx);

      const gNames = rich?.genres?.length
        ? rich.genres
        : (Array.isArray(raw.genre_ids)
            ? raw.genre_ids.map((gid: number) => TMDB_GENRE_ID_TO_PT[Number(gid)]).filter(Boolean)
            : []);

      const xray = evaluateChimeraCandidateXRay(
        params.recipe,
        {
          tmdbId: tid,
          title,
          originalTitle,
          releaseYear: relY,
          runtime: rich?.runtime ?? null,
          voteCount: rich?.voteCount ?? Number(raw.vote_count || 0),
          voteAverage: rich?.voteAverage ?? Number(raw.vote_average || 0),
          countries: rich?.countries || [],
          countryIsos: rich?.countryIsos || [],
          genres: gNames,
          directors: rich?.directors || [],
        },
        ctx
      );

      return {
        tmdbId: tid,
        title,
        originalTitle,
        releaseYear: relY,
        posterUrl: raw.poster_path ? `${TMDB_IMG_W500}${raw.poster_path}` : rich?.posterUrl || null,
        backdropUrl: inVault
          ? null
          : rich?.backdropUrl || (raw.backdrop_path ? `${TMDB_IMG_W1280}${raw.backdrop_path}` : null),
        runtime: inVault ? null : rich?.runtime ?? null,
        voteCount: Number(raw.vote_count || 0),
        countries: inVault ? [] : rich?.countries || [],
        genres: inVault ? [] : gNames.slice(0, 3),
        directors: inVault ? [] : rich?.directors || [],
        alreadyWatched,
        inFutureVault: inVault,
        tasteMatchPct: inVault ? 0 : xray.tasteMatchPct,
        oracleReasons: inVault ? ['🔒 Travado no Cofre (Anti-Spoiler)'] : xray.oracleReasons,
        oraclePitch: inVault
          ? 'Filme selado no Cofre da Cápsula do Futuro — detalhes protegidos.'
          : xray.oraclePitch,
        albumCount: inVault ? 0 : xray.albumCount,
        albumNames: inVault ? [] : xray.albumNames,
        albumMatches: inVault ? [] : xray.albumMatches,
        synergyBadges: inVault ? [] : xray.synergyBadges,
        compatibility: xray.compatibility,
      };
    })
  );

  return enriched;
}

export function hydrateChimeraContractDisplay(
  contract: ChimeraContract,
  ctx: ChimeraOracleUserContext
): ChimeraContract {
  if (contract.status !== 'active') return contract;

  const recipe = contract.recipe;
  const enrichedSuggestions = (recipe.tmdbSuggestions || []).map((sug) => {
    const rich = sug.tmdbId ? richMovieCache.get(Number(sug.tmdbId)) : undefined;
    const countries = Array.isArray(sug.countries) && sug.countries.length > 0 ? sug.countries : rich?.countries || [];
    const directors = Array.isArray(sug.directors) && sug.directors.length > 0 ? sug.directors : rich?.directors || [];
    const genres = Array.isArray(sug.genres) && sug.genres.length > 0 ? sug.genres : rich?.genres || [];
    const runtime = sug.runtime ?? rich?.runtime ?? null;

    const xray = evaluateChimeraCandidateXRay(
      recipe,
      {
        tmdbId: sug.tmdbId || null,
        title: sug.title,
        originalTitle: sug.originalTitle || null,
        releaseYear: sug.releaseYear || null,
        runtime,
        voteCount: sug.voteCount,
        voteAverage: rich?.voteAverage ?? 0,
        countries,
        countryIsos: rich?.countryIsos || [],
        genres,
        directors,
      },
      ctx
    );

    return {
      ...sug,
      backdropUrl: sug.backdropUrl || rich?.backdropUrl || null,
      runtime,
      countries,
      directors,
      genres,
      tasteMatchPct: sug.tasteMatchPct ?? xray.tasteMatchPct,
      oracleReasons: sug.oracleReasons?.length ? sug.oracleReasons : xray.oracleReasons,
      oraclePitch: sug.oraclePitch || xray.oraclePitch,
      albumCount: xray.albumCount,
      albumNames: xray.albumNames,
      synergyBadges: xray.synergyBadges,
      jackpotPreview: xray.compatibility.jackpotPreview,
      compatibility: xray.compatibility,
    };
  });

  let nextPinned = recipe.pinnedTarget || null;
  if (nextPinned) {
    const inVault = isLockedInVault(
      nextPinned.tmdbId,
      nextPinned.title,
      nextPinned.originalTitle,
      nextPinned.releaseYear,
      ctx
    );
    const xray = evaluateChimeraCandidateXRay(
      recipe,
      {
        tmdbId: nextPinned.tmdbId,
        title: nextPinned.title,
        originalTitle: nextPinned.originalTitle,
        releaseYear: nextPinned.releaseYear,
        runtime: nextPinned.runtime ?? null,
        countries: nextPinned.countries || [],
        genres: nextPinned.genres || [],
        directors: nextPinned.directors || [],
      },
      ctx
    );
    nextPinned = {
      ...nextPinned,
      backdropUrl: inVault ? null : nextPinned.backdropUrl || null,
      tasteMatchPct: inVault ? undefined : xray.tasteMatchPct,
      oracleReasons: inVault ? ['🔒 Travado no Cofre'] : xray.oracleReasons,
      oraclePitch: inVault
        ? 'Filme protegido no Cofre (Cápsula do Futuro).'
        : xray.oraclePitch,
      albumCount: inVault ? 0 : xray.albumCount,
      albumNames: inVault ? [] : xray.albumNames,
      albumMatches: inVault ? [] : xray.albumMatches,
      synergyBadges: inVault ? [] : xray.synergyBadges,
      compatibility: xray.compatibility,
    };
  }

  return {
    ...contract,
    recipe: {
      ...recipe,
      tmdbSuggestions: enrichedSuggestions,
      pinnedTarget: nextPinned,
    },
  };
}

export async function buildPinnedTargetFromInput(params: {
  recipe: ChimeraRecipe;
  input: {
    tmdbId?: number | null;
    title: string;
    originalTitle?: string | null;
    releaseYear?: number | null;
    posterUrl?: string | null;
    backdropUrl?: string | null;
    runtime?: number | null;
    countries?: string[];
    genres?: string[];
    directors?: string[];
    source?: 'suggestion' | 'custom_search' | 'manual_title';
    note?: string | null;
  };
}): Promise<ChimeraPinnedTarget> {
  const ctx = await loadChimeraOracleUserContext();
  const { recipe, input } = params;
  const cleanTitle = String(input.title || '').trim();
  if (!cleanTitle) {
    throw new Error('Informe o título do filme para travar como alvo.');
  }

  const rich = input.tmdbId ? await fetchRichTmdbDetails(Number(input.tmdbId)) : null;
  const tmdbId = input.tmdbId ? Number(input.tmdbId) : rich?.tmdbId ?? null;
  const title = rich?.title || cleanTitle;
  const originalTitle = rich?.originalTitle ?? (input.originalTitle ? String(input.originalTitle).trim() : null);
  const releaseYear =
    rich?.releaseYear ??
    (input.releaseYear && Number.isFinite(Number(input.releaseYear))
      ? Number(input.releaseYear)
      : null);

  if (isLockedInVault(tmdbId, title, originalTitle, releaseYear, ctx)) {
    throw new Error('Este filme está selado no Cofre (Cápsula do Futuro) e não pode ser travado com spoilers na Quimera.');
  }

  const countries =
    rich?.countries?.length ? rich.countries : Array.isArray(input.countries) ? input.countries : [];
  const genres =
    rich?.genres?.length ? rich.genres : Array.isArray(input.genres) ? input.genres : [];
  const directors =
    rich?.directors?.length ? rich.directors : Array.isArray(input.directors) ? input.directors : [];
  const runtime = rich?.runtime ?? (input.runtime ? Number(input.runtime) : null);

  const xray = evaluateChimeraCandidateXRay(
    recipe,
    {
      tmdbId,
      title,
      originalTitle,
      releaseYear,
      runtime,
      voteCount: rich?.voteCount || 0,
      voteAverage: rich?.voteAverage || 0,
      countries,
      countryIsos: rich?.countryIsos || [],
      genres,
      directors,
    },
    ctx
  );

  return {
    tmdbId,
    title,
    originalTitle,
    releaseYear,
    posterUrl: rich?.posterUrl || input.posterUrl || null,
    backdropUrl: rich?.backdropUrl || input.backdropUrl || null,
    runtime,
    countries,
    genres,
    directors,
    source: input.source || (tmdbId ? 'custom_search' : 'manual_title'),
    note: input.note ? String(input.note).trim().slice(0, 220) : null,
    pinnedAt: new Date().toISOString(),
    tasteMatchPct: xray.tasteMatchPct,
    oracleReasons: xray.oracleReasons,
    oraclePitch: xray.oraclePitch,
    albumCount: xray.albumCount,
    albumNames: xray.albumNames,
    albumMatches: xray.albumMatches,
    synergyBadges: xray.synergyBadges,
    compatibility: xray.compatibility,
  };
}
