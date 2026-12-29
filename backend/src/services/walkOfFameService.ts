import { query } from '../config/database';
import { matchCuratedCandidate } from './trophyService';
import { cleanMovieTitleStr } from './trophies/catalogIndex';
import {
  getCachedTmdbMetaMap,
  isLikelySpecialOrVideoRaw,
  TmdbMovieMetaEntry,
} from './tmdbMetaCacheService';
import {
  FandomWorkCandidate,
  fetchFandomDubladorPage,
  matchesFandomWorkStrictly,
  normalizeFandomTitleKey,
  upsertFandomDubladorCacheRow,
} from './fandomDublagemService';
import {
  COLLECTIVE_UNIT_MILESTONES,
  COLLECTIVE_UNIT_SHOWCASE_IDS,
  COMPOSER_WALK_MILESTONES,
  COUPLE_WALK_MILESTONES,
  DIRECTOR_WALK_MILESTONES,
  RISING_STAR_MILESTONES,
  WALK_ALAMEDAS,
  WALK_FILMS_PER_EXTRA_STAR,
  WALK_MILESTONES,
  WALK_OF_FAME_STARS,
  WalkCuratedMovieReq,
  WalkMilestoneTier,
  WalkStarDefinition,
  WalkStarKind,
  computeWalkXpForStar,
  getCuratedMoviesForStar,
  resolveRpgClassLabel,
  resolveRpgRank,
} from '../data/walkOfFameData';

const TMDB_BASE = 'https://api.themoviedb.org/3';

function isCollectiveUnitPrototypeStar(star: { id: string; alameda?: string; groupMembers?: any[] } | null | undefined) {
  if (!star) return false;
  if (COLLECTIVE_UNIT_SHOWCASE_IDS.has(star.id)) return true;
  return (
    star.alameda === 'grupos' &&
    Array.isArray(star.groupMembers) &&
    star.groupMembers.length >= 2
  );
}
const TMDB_IMG_W500 = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_W342 = 'https://image.tmdb.org/t/p/w342';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface CachedPersonCredit {
  id: number;
  title: string;
  original_title: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date: string;
  release_year: number | null;
  character: string;
  popularity: number;
  vote_average: number;
  vote_count: number;
  order: number;
  genre_ids: number[];
  roleType?: 'both' | 'director' | 'writer' | 'composer';
  _normTitles?: string[];
}

export interface WalkSkinOption {
  id: string;
  label: string;
  sublabel: string;
  imageUrl: string;
  kind: 'portrait' | 'scene' | 'movie_poster' | 'member' | 'custom';
}

interface CachedExtraImage {
  url: string;
  label: string;
  sublabel: string;
  kind: 'portrait' | 'scene';
}

interface CachedPersonProfile {
  tmdbId: number | null;
  name: string;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
  biography: string | null;
  profilePath: string | null;
  popularity: number | null;
  imdbId: string | null;
  tmdbTotalFeatureCount: number;
  hasCrewCredits?: boolean;
  extraImages?: CachedExtraImage[];
  extraImagesChecked?: boolean;
}

interface PersonLookupResult {
  cacheKey: string;
  profile: CachedPersonProfile;
  credits: CachedPersonCredit[];
  wikiExtract: string | null;
  wikiThumbnail: string | null;
}

export interface WalkParticipatingMember {
  name: string;
  roleLabel: string | null;
  photoUrl: string | null;
  character: string | null;
  roleType: 'both' | 'director' | 'writer' | 'composer' | null;
}

export interface WalkRecentMovieMeta {
  orderIndex: number;
  movieId: number;
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  userRating: number | null;
  imdbRating: number | null;
  watchedAt: string | null;
  createdAt: string | null;
}

export const WALK_TIER_RANK: Record<string, number> = {
  cement: 0,
  carving: 0,
  bronze: 1,
  silver: 2,
  epic: 3,
  gold: 4,
  mythic: 5,
  diamond: 6,
};

let walkTablesEnsured = false;

export async function ensureWalkOfFameTables(): Promise<void> {
  if (walkTablesEnsured) return;

  const colCheck = await query(`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'walk_of_fame_album_state'
        AND column_name = 'claimed_xp_pct'
    ) AS has_claimed_col
  `).catch(() => ({ rows: [{ has_claimed_col: false }] }));
  const hadClaimedCol = Boolean(colCheck.rows?.[0]?.has_claimed_col);

  await query(`
    CREATE TABLE IF NOT EXISTS walk_of_fame_person_cache (
      cache_key VARCHAR(120) PRIMARY KEY,
      tmdb_person_id INTEGER NULL,
      profile_json JSONB DEFAULT '{}'::jsonb,
      credits_json JSONB DEFAULT '[]'::jsonb,
      wiki_extract TEXT NULL,
      wiki_thumbnail TEXT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS walk_of_fame_album_state (
      star_id VARCHAR(80) PRIMARY KEY,
      stuck_tier VARCHAR(32) NULL,
      previous_stuck_tier VARCHAR(32) NULL,
      stuck_extra_stars INTEGER NOT NULL DEFAULT 0,
      last_notified_tier VARCHAR(32) NULL,
      last_notified_extra_stars INTEGER NOT NULL DEFAULT 0,
      stuck_at TIMESTAMP NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS previous_stuck_tier VARCHAR(32) NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS selected_skin_url TEXT NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS selected_skin_label VARCHAR(120) NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS is_full_art BOOLEAN NOT NULL DEFAULT FALSE;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS is_favorite_guardian BOOLEAN NOT NULL DEFAULT FALSE;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS custom_skin_url TEXT NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS custom_skin_label VARCHAR(120) NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS immortal_aura VARCHAR(32) NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS signature_movie_id INTEGER NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS featured_member_name VARCHAR(120) NULL;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS claimed_xp_pct INTEGER NOT NULL DEFAULT 0;

    ALTER TABLE walk_of_fame_album_state
      ADD COLUMN IF NOT EXISTS claimed_xp_extra_stars INTEGER NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS walk_of_fame_packs (
      id SERIAL PRIMARY KEY,
      star_id VARCHAR(80) NOT NULL,
      pack_type VARCHAR(32) NOT NULL,
      from_tier VARCHAR(32) NULL,
      to_tier VARCHAR(32) NOT NULL,
      from_pct INTEGER NOT NULL DEFAULT 0,
      to_pct INTEGER NOT NULL DEFAULT 0,
      extra_stars_unlocked INTEGER NOT NULL DEFAULT 0,
      trigger_movie_id INTEGER NULL,
      trigger_movie_title VARCHAR(255) NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      opened_at TIMESTAMP NULL
    );

    CREATE TABLE IF NOT EXISTS walk_of_fame_fandom_credits (
      star_id VARCHAR(80) PRIMARY KEY,
      fandom_page VARCHAR(200) NOT NULL,
      fandom_image_url TEXT NULL,
      birth_date_text VARCHAR(120) NULL,
      death_date_text VARCHAR(120) NULL,
      works_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migração única: estrelas já coladas sem pacote pendente herdam seu XP já desbloqueado no álbum
  if (!hadClaimedCol) {
    await query(`
      UPDATE walk_of_fame_album_state s
      SET
        claimed_xp_pct = CASE s.stuck_tier
          WHEN 'bronze' THEN 15
          WHEN 'silver' THEN 30
          WHEN 'epic' THEN 45
          WHEN 'gold' THEN 60
          WHEN 'mythic' THEN 75
          WHEN 'diamond' THEN 90
          ELSE 0
        END,
        claimed_xp_extra_stars = CASE
          WHEN s.stuck_tier = 'diamond' THEN COALESCE(s.stuck_extra_stars, 0)
          ELSE 0
        END
      WHERE s.stuck_tier IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM walk_of_fame_packs p
          WHERE p.star_id = s.star_id AND p.status = 'pending'
        )
    `).catch(() => {});
  }

  // Limpa figurinhas removidas do catálogo oficial (casal Trollagem de Ouro, Clã Skarsgård, duplas promovidas e critérios de curadoria)
  const retiredStarIds = [
    'cf_ryan_reynolds',
    'cf_blake_lively',
    'cf_tom_cruise',
    'cf_johnny_depp',
    'cf_morgan_freeman',
    'cf_lee_byung_hun',
    'cf_joss_whedon',
    'cf_bryan_singer',
    'cf_bill_skarsgard',
    'cf_stellan_renate',
    'cf_kirsten_dunst',
    'cf_lazaro_ramos',
    'cf_alice_braga',
    'cf_haley_joel_osment',
    'cf_ray_milland',
    'cf_farley_granger',
    'cf_alfred_hitchcock',
    'cf_alexandre_desplat',
    'cf_jim_cummings',
    'cf_mason_thames',
    'cf_owen_cooper',
    'cf_woody_norman',
    'cf_ethan_hawke',
    'cf_andy_serkis',
    'cf_jodie_foster',
  ];
  await query(`DELETE FROM walk_of_fame_packs WHERE star_id = ANY($1)`, [retiredStarIds]).catch(() => {});
  await query(`DELETE FROM walk_of_fame_album_state WHERE star_id = ANY($1)`, [retiredStarIds]).catch(() => {});
  await query(`DELETE FROM walk_of_fame_fandom_credits WHERE star_id = ANY($1)`, [retiredStarIds]).catch(() => {});
  await query(
    `DELETE FROM walk_of_fame_person_cache WHERE cache_key = ANY($1) OR cache_key LIKE 'cf_stellan_renate::%' OR cache_key IN ('cf_futuro_fora_eua::levi_miller', 'cf_lendas_mansao_x_2000::james_marsden', 'cf_futuro_fora_eua::noah_jupe', 'cf_futuro_fora_eua::julian_dennison', 'cf_futuro_fora_eua::dafne_keen', 'cf_infancia_ouro_br::bruna_marquezine', 'cf_infancia_ouro_br::maisa_silva', 'cf_infancia_ouro_br::larissa_manoela')`,
    [retiredStarIds]
  ).catch(() => {});
  await query(
    `UPDATE walk_of_fame_album_state SET featured_member_name = NULL WHERE star_id = 'cf_lendas_mansao_x_2000' AND featured_member_name = 'James Marsden'`
  ).catch(() => {});
  await query(
    `UPDATE walk_of_fame_album_state SET featured_member_name = NULL WHERE star_id = 'cf_futuro_fora_eua' AND featured_member_name IN ('Noah Jupe', 'Julian Dennison', 'Dafne Keen')`
  ).catch(() => {});
  await query(
    `UPDATE walk_of_fame_album_state SET featured_member_name = NULL WHERE star_id = 'cf_infancia_ouro_br' AND featured_member_name IN ('Bruna Marquezine', 'Maisa Silva', 'Larissa Manoela')`
  ).catch(() => {});

  walkTablesEnsured = true;
}

function getTmdbHeaders(): Record<string, string> {
  const token = process.env.TMDB_BEARER_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const NORM_LOOKUP_CACHE = new Map<string, string>();

function normalizeLookupText(str: string | null | undefined): string {
  if (!str) return '';
  const raw = String(str);
  const cached = NORM_LOOKUP_CACHE.get(raw);
  if (cached !== undefined) return cached;
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (NORM_LOOKUP_CACHE.size < 12000) {
    NORM_LOOKUP_CACHE.set(raw, normalized);
  }
  return normalized;
}

function filterEligibleFeatureCredits(rawCast: any[]): { eligible: CachedPersonCredit[]; totalCount: number } {
  if (!Array.isArray(rawCast)) return { eligible: [], totalCount: 0 };
  const currentMaxYear = new Date().getFullYear() + 1;
  const seenIds = new Set<number>();
  const eligible: CachedPersonCredit[] = [];

  for (const c of rawCast) {
    const id = Number(c?.id || 0);
    if (!id || seenIds.has(id)) continue;
    if (c.adult || c.video) continue;

    const releaseDate = String(c.release_date || '').trim();
    const year = releaseDate.length >= 4 ? Number(releaseDate.slice(0, 4)) : null;
    if (!year || year < 1920 || year > currentMaxYear) continue;

    const charText = String(c.character || '').trim();
    const genres: number[] = Array.isArray(c.genre_ids) ? c.genre_ids.map(Number) : [];
    const isSelfOrArchive =
      /^(self|himself|herself|themself|archive footage|ele mesmo|ela mesma)/i.test(charText) ||
      /\(\s*(archive footage|imagens de arquivo)\s*\)/i.test(charText);
    const isDocumentary = genres.includes(99);
    if (isSelfOrArchive) continue;
    if (isDocumentary && (!charText || Number(c.order ?? 99) > 3)) continue;

    seenIds.add(id);
    eligible.push({
      id,
      title: String(c.title || c.original_title || ''),
      original_title: String(c.original_title || c.title || ''),
      poster_path: c.poster_path ? String(c.poster_path) : null,
      backdrop_path: c.backdrop_path ? String(c.backdrop_path) : null,
      release_date: releaseDate,
      release_year: year,
      character: charText,
      popularity: Number(c.popularity || 0),
      vote_average: Number(c.vote_average || 0),
      vote_count: Number(c.vote_count || 0),
      order: Number(c.order ?? 99),
      genre_ids: genres,
    });
  }

  eligible.sort((a, b) => {
    const scoreA = a.popularity * 2 + Math.min(2000, a.vote_count) * 0.03;
    const scoreB = b.popularity * 2 + Math.min(2000, b.vote_count) * 0.03;
    return scoreB - scoreA;
  });

  return {
    eligible: eligible.slice(0, 400),
    totalCount: eligible.length,
  };
}

function isCrewDirectorJob(job: string): boolean {
  return String(job || '').trim().toLowerCase() === 'director';
}

function isCrewWriterJob(job: string, department?: string): boolean {
  const cleanDept = String(department || '').trim().toLowerCase();
  const cleanJob = String(job || '').trim().toLowerCase();
  if (cleanDept === 'writing') return true;
  return ['writer', 'screenplay', 'story', 'original story', 'characters', 'adaptation'].includes(cleanJob);
}

function formatDirectorRoleLabel(roleType: 'both' | 'director' | 'writer'): string {
  if (roleType === 'both') return '🎬✍️ Dirigiu & Roteirizou';
  if (roleType === 'director') return '🎬 Dirigiu';
  return '✍️ Roteirizou';
}

function filterEligibleDirectorCrewCredits(rawCrew: any[]): { eligible: CachedPersonCredit[]; totalCount: number } {
  if (!Array.isArray(rawCrew)) return { eligible: [], totalCount: 0 };
  const currentMaxYear = new Date().getFullYear() + 1;
  const byMovieId = new Map<
    number,
    {
      raw: any;
      directed: boolean;
      wrote: boolean;
      releaseDate: string;
      year: number;
    }
  >();

  for (const c of rawCrew) {
    const id = Number(c?.id || 0);
    if (!id || c.adult || c.video) continue;
    const isDir = isCrewDirectorJob(String(c.job || ''));
    const isWrt = isCrewWriterJob(String(c.job || ''), String(c.department || ''));
    if (!isDir && !isWrt) continue;

    const releaseDate = String(c.release_date || '').trim();
    const year = releaseDate.length >= 4 ? Number(releaseDate.slice(0, 4)) : null;
    if (!year || year < 1920 || year > currentMaxYear) continue;

    const genres: number[] = Array.isArray(c.genre_ids) ? c.genre_ids.map(Number) : [];
    const titleLower = String(c.title || c.original_title || '').toLowerCase();
    if (genres.includes(99) && (titleLower.includes('making') || titleLower.includes('behind the scenes'))) {
      continue;
    }

    const existing = byMovieId.get(id);
    if (existing) {
      if (isDir) existing.directed = true;
      if (isWrt) existing.wrote = true;
    } else {
      byMovieId.set(id, {
        raw: c,
        directed: isDir,
        wrote: isWrt,
        releaseDate,
        year,
      });
    }
  }

  const eligible: CachedPersonCredit[] = [];
  for (const [id, entry] of byMovieId.entries()) {
    const c = entry.raw;
    const roleType: 'both' | 'director' | 'writer' =
      entry.directed && entry.wrote ? 'both' : entry.directed ? 'director' : 'writer';
    const genres: number[] = Array.isArray(c.genre_ids) ? c.genre_ids.map(Number) : [];
    eligible.push({
      id,
      title: String(c.title || c.original_title || ''),
      original_title: String(c.original_title || c.title || ''),
      poster_path: c.poster_path ? String(c.poster_path) : null,
      backdrop_path: c.backdrop_path ? String(c.backdrop_path) : null,
      release_date: entry.releaseDate,
      release_year: entry.year,
      character: formatDirectorRoleLabel(roleType),
      popularity: Number(c.popularity || 0),
      vote_average: Number(c.vote_average || 0),
      vote_count: Number(c.vote_count || 0),
      order: roleType === 'both' ? 0 : roleType === 'director' ? 1 : 2,
      genre_ids: genres,
      roleType,
    });
  }

  eligible.sort((a, b) => {
    const scoreA = a.popularity * 2 + Math.min(2000, a.vote_count) * 0.03;
    const scoreB = b.popularity * 2 + Math.min(2000, b.vote_count) * 0.03;
    return scoreB - scoreA;
  });

  return {
    eligible: eligible.slice(0, 400),
    totalCount: eligible.length,
  };
}

function isCrewComposerJob(job: string, department?: string): boolean {
  const cleanJob = String(job || '').trim().toLowerCase();
  const cleanDept = String(department || '').trim().toLowerCase();
  if (!cleanJob) return false;
  if (
    cleanJob.includes('sound designer') ||
    cleanJob.includes('sound mixer') ||
    cleanJob.includes('sound editor') ||
    cleanJob.includes('music supervisor') ||
    cleanJob.includes('music editor')
  ) {
    return false;
  }
  return (
    cleanJob === 'original music composer' ||
    cleanJob === 'composer' ||
    cleanJob === 'music' ||
    cleanJob === 'theme music' ||
    cleanJob === 'songs' ||
    (cleanDept === 'sound' && cleanJob.includes('composer'))
  );
}

function filterEligibleComposerCrewCredits(rawCrew: any[]): { eligible: CachedPersonCredit[]; totalCount: number } {
  if (!Array.isArray(rawCrew)) return { eligible: [], totalCount: 0 };
  const currentMaxYear = new Date().getFullYear() + 1;
  const byMovieId = new Map<number, { raw: any; jobLabel: string; releaseDate: string; year: number }>();

  for (const c of rawCrew) {
    const id = Number(c?.id || 0);
    if (!id || c.adult || c.video) continue;
    const job = String(c.job || '').trim();
    if (!isCrewComposerJob(job, String(c.department || ''))) continue;

    const releaseDate = String(c.release_date || '').trim();
    const year = releaseDate.length >= 4 ? Number(releaseDate.slice(0, 4)) : null;
    if (!year || year < 1920 || year > currentMaxYear) continue;

    const genres: number[] = Array.isArray(c.genre_ids) ? c.genre_ids.map(Number) : [];
    const titleLower = String(c.title || c.original_title || '').toLowerCase();
    if (genres.includes(99) && (titleLower.includes('making') || titleLower.includes('behind the scenes'))) {
      continue;
    }

    if (!byMovieId.has(id)) {
      byMovieId.set(id, {
        raw: c,
        jobLabel:
          job.toLowerCase() === 'songs' || job.toLowerCase() === 'theme music'
            ? `🎼 ${job}`
            : '🎼 Trilha Sonora Original',
        releaseDate,
        year,
      });
    }
  }

  const eligible: CachedPersonCredit[] = [];
  for (const [id, entry] of byMovieId.entries()) {
    const c = entry.raw;
    const genres: number[] = Array.isArray(c.genre_ids) ? c.genre_ids.map(Number) : [];
    eligible.push({
      id,
      title: String(c.title || c.original_title || ''),
      original_title: String(c.original_title || c.title || ''),
      poster_path: c.poster_path ? String(c.poster_path) : null,
      backdrop_path: c.backdrop_path ? String(c.backdrop_path) : null,
      release_date: entry.releaseDate,
      release_year: entry.year,
      character: entry.jobLabel,
      popularity: Number(c.popularity || 0),
      vote_average: Number(c.vote_average || 0),
      vote_count: Number(c.vote_count || 0),
      order: 0,
      genre_ids: genres,
      roleType: 'composer',
    });
  }

  eligible.sort((a, b) => {
    const scoreA = a.popularity * 2 + Math.min(2000, a.vote_count) * 0.03;
    const scoreB = b.popularity * 2 + Math.min(2000, b.vote_count) * 0.03;
    return scoreB - scoreA;
  });

  return {
    eligible: eligible.slice(0, 400),
    totalCount: eligible.length,
  };
}

async function fetchJsonSafe(url: string, headers: Record<string, string>): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchWikipediaSummaryPt(wikiTitle: string): Promise<{ extract: string | null; thumbnail: string | null }> {
  if (!wikiTitle) return { extract: null, thumbnail: null };
  const url = `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`;
  const data = await fetchJsonSafe(url, {
    'User-Agent': 'CineCatalogWalkOfFame/1.0 (personal-movie-catalog)',
    Accept: 'application/json',
  });
  if (!data || data.type === 'disambiguation') {
    return { extract: null, thumbnail: null };
  }
  const extract = typeof data.extract === 'string' && data.extract.trim().length > 20 ? data.extract.trim() : null;
  const thumb =
    (data.originalimage?.source && String(data.originalimage.source)) ||
    (data.thumbnail?.source && String(data.thumbnail.source)) ||
    null;
  return { extract, thumbnail: thumb };
}

async function fetchPersonFromApis(
  cacheKey: string,
  searchQuery: string,
  wikiTitle: string,
  starKind: WalkStarKind | string = 'actor',
  tmdbIdOverride?: number
): Promise<PersonLookupResult> {
  const headers = { ...getTmdbHeaders(), Accept: 'application/json' };
  let tmdbId: number | null = null;
  let profile: CachedPersonProfile = {
    tmdbId: null,
    name: searchQuery,
    birthday: null,
    deathday: null,
    placeOfBirth: null,
    biography: null,
    profilePath: null,
    popularity: null,
    imdbId: null,
    tmdbTotalFeatureCount: 0,
    hasCrewCredits: starKind === 'director' || starKind === 'composer',
  };
  let credits: CachedPersonCredit[] = [];

  if (process.env.TMDB_BEARER_TOKEN) {
    let best: any = tmdbIdOverride ? { id: tmdbIdOverride, profile_path: null } : null;
    if (!best) {
      const searchUrl = `${TMDB_BASE}/search/person?query=${encodeURIComponent(searchQuery)}&language=pt-BR&include_adult=false`;
      const searchData = await fetchJsonSafe(searchUrl, headers);
      const results: any[] = searchData?.results || [];
      const targetDepartments =
        starKind === 'director'
          ? ['Directing', 'Writing']
          : starKind === 'composer'
          ? ['Sound']
          : ['Acting'];
      best =
        results.find(
          (r) =>
            (normalizeLookupText(r.name) === normalizeLookupText(searchQuery) ||
              normalizeLookupText(r.original_name) === normalizeLookupText(searchQuery)) &&
            targetDepartments.includes(String(r.known_for_department || ''))
        ) ||
        results.find((r) => targetDepartments.includes(String(r.known_for_department || ''))) ||
        results.find(
          (r) =>
            normalizeLookupText(r.name) === normalizeLookupText(searchQuery) ||
            normalizeLookupText(r.original_name) === normalizeLookupText(searchQuery)
        ) ||
        results[0];
    }

    if (best?.id) {
      tmdbId = Number(best.id);
      const detailUrl = `${TMDB_BASE}/person/${tmdbId}?language=pt-BR&append_to_response=movie_credits,images`;
      const taggedUrl = `${TMDB_BASE}/person/${tmdbId}/tagged_images?page=1`;
      const [d, taggedData] = await Promise.all([
        fetchJsonSafe(detailUrl, headers),
        fetchJsonSafe(taggedUrl, headers),
      ]);
      if (d) {
        const filtered =
          starKind === 'director'
            ? filterEligibleDirectorCrewCredits(d.movie_credits?.crew || [])
            : starKind === 'composer'
            ? filterEligibleComposerCrewCredits(d.movie_credits?.crew || [])
            : filterEligibleFeatureCredits(d.movie_credits?.cast || []);
        credits = filtered.eligible;

        const extraImages: CachedExtraImage[] = [];
        const seenPaths = new Set<string>();
        if (d.profile_path) seenPaths.add(String(d.profile_path));

        // 1. Retratos / Ensaios Oficiais da pessoa (sempre fotos reais do artista)
        const profilesList: any[] = Array.isArray(d.images?.profiles) ? d.images.profiles : [];
        let portraitIndex = 2;
        let portraitCount = 0;
        for (const img of profilesList) {
          if (portraitCount >= 4) break;
          const fp = img?.file_path ? String(img.file_path) : null;
          if (!fp || seenPaths.has(fp)) continue;
          seenPaths.add(fp);
          extraImages.push({
            url: `${TMDB_IMG_W500}${fp}`,
            label: `Retrato Oficial #${portraitIndex}`,
            sublabel: 'Ensaio / Foto do Artista',
            kind: 'portrait',
          });
          portraitIndex++;
          portraitCount++;
        }

        // 2. Fotos em Cena / Bastidores marcados no TMDB (priorizando enquadramento vertical)
        const taggedResults: any[] = Array.isArray(taggedData?.results) ? [...taggedData.results] : [];
        taggedResults.sort((a, b) => {
          const aVert = Number(a?.height || 0) >= Number(a?.width || 0) ? 1 : 0;
          const bVert = Number(b?.height || 0) >= Number(b?.width || 0) ? 1 : 0;
          return bVert - aVert;
        });
        let sceneCount = 0;
        for (const item of taggedResults) {
          if (sceneCount >= 4) break;
          const fp = item?.file_path ? String(item.file_path) : null;
          if (!fp || seenPaths.has(fp)) continue;
          seenPaths.add(fp);
          const mediaTitle = item?.media?.title || item?.media?.name || null;
          extraImages.push({
            url: `${TMDB_IMG_W500}${fp}`,
            label: mediaTitle ? String(mediaTitle) : 'Caracterizado em Cena',
            sublabel: item?.media_type === 'tv' ? 'Em Cena / Bastidor (Série)' : 'Em Cena (TMDB)',
            kind: 'scene',
          });
          sceneCount++;
        }

        profile = {
          tmdbId,
          name: String(d.name || searchQuery),
          birthday: d.birthday || null,
          deathday: d.deathday || null,
          placeOfBirth: d.place_of_birth || null,
          biography: typeof d.biography === 'string' && d.biography.trim() ? d.biography.trim() : null,
          profilePath: d.profile_path || best.profile_path || null,
          popularity: d.popularity != null ? Number(d.popularity) : null,
          imdbId: d.imdb_id || null,
          tmdbTotalFeatureCount: filtered.totalCount,
          hasCrewCredits: starKind === 'director' || starKind === 'composer',
          extraImages,
          extraImagesChecked: true,
        };
      }
    }
  }

  const wiki = await fetchWikipediaSummaryPt(wikiTitle);

  return {
    cacheKey,
    profile,
    credits,
    wikiExtract: wiki.extract,
    wikiThumbnail: wiki.thumbnail,
  };
}

async function resolvePersonMetadata(
  cacheKey: string,
  searchQuery: string,
  wikiTitle: string,
  existingMap: Map<string, any>,
  forceRefresh: boolean,
  starKind: WalkStarKind | string = 'actor',
  tmdbIdOverride?: number,
  skipExternalFetch = false
): Promise<{ result: PersonLookupResult; skippedExternal: boolean }> {
  const existing = existingMap.get(cacheKey);
  const existingHasTmdb = Boolean(existing?.tmdb_person_id);
  const matchesTmdbOverride = !tmdbIdOverride || Number(existing?.tmdb_person_id) === Number(tmdbIdOverride);
  const hasCrewMatch =
    (starKind !== 'director' && starKind !== 'composer') ||
    Boolean(existing?.profile_json?.hasCrewCredits);
  const existingHasValidTmdb = Boolean(existingHasTmdb && matchesTmdbOverride && hasCrewMatch);

  if (existing && !forceRefresh) {
    const updatedMs = existing.updated_at ? new Date(existing.updated_at).getTime() : 0;
    const isFresh = updatedMs > 0 && Date.now() - updatedMs < CACHE_TTL_MS;
    const hasTmdbOrNotNeeded = Boolean(!process.env.TMDB_BEARER_TOKEN || existing.tmdb_person_id);
    const hasExtraChecked = Boolean(!process.env.TMDB_BEARER_TOKEN || existing.profile_json?.extraImagesChecked);
    const hasUsefulData = Boolean(
      matchesTmdbOverride &&
        hasTmdbOrNotNeeded &&
        hasExtraChecked &&
        hasCrewMatch
    );
    if ((isFresh && hasUsefulData) || (!process.env.TMDB_BEARER_TOKEN && existingHasValidTmdb)) {
      return {
        result: {
          cacheKey,
          profile: existing.profile_json || {},
          credits: Array.isArray(existing.credits_json) ? existing.credits_json : [],
          wikiExtract: existing.wiki_extract || null,
          wikiThumbnail: existing.wiki_thumbnail || null,
        },
        skippedExternal: false,
      };
    }
  }

  if (skipExternalFetch && !forceRefresh) {
    if (existing) {
      return {
        result: {
          cacheKey,
          profile: existing.profile_json || {},
          credits: Array.isArray(existing.credits_json) ? existing.credits_json : [],
          wikiExtract: existing.wiki_extract || null,
          wikiThumbnail: existing.wiki_thumbnail || null,
        },
        skippedExternal: true,
      };
    }
    return {
      result: {
        cacheKey,
        profile: {
          tmdbId: tmdbIdOverride || null,
          name: searchQuery,
          birthday: null,
          deathday: null,
          placeOfBirth: null,
          biography: null,
          profilePath: null,
          popularity: null,
          imdbId: null,
          tmdbTotalFeatureCount: 0,
        },
        credits: [],
        wikiExtract: null,
        wikiThumbnail: null,
      },
      skippedExternal: true,
    };
  }

  const fresh = await fetchPersonFromApis(cacheKey, searchQuery, wikiTitle, starKind, tmdbIdOverride);
  // Nunca sobrescrever tmdb_person_id / credits_json válidos com vazio se o TMDB falhar ou não houver token
  const preserveExistingTmdb = Boolean(!fresh.profile.tmdbId && existingHasValidTmdb);

  const mergedProfile = preserveExistingTmdb
    ? existing.profile_json || fresh.profile
    : fresh.profile;
  const mergedCredits = preserveExistingTmdb
    ? (Array.isArray(existing.credits_json) ? existing.credits_json : [])
    : fresh.credits;
  const mergedWikiExtract = fresh.wikiExtract ?? existing?.wiki_extract ?? null;
  const mergedWikiThumbnail = fresh.wikiThumbnail ?? existing?.wiki_thumbnail ?? null;

  const result: PersonLookupResult = {
    cacheKey,
    profile: mergedProfile,
    credits: mergedCredits,
    wikiExtract: mergedWikiExtract,
    wikiThumbnail: mergedWikiThumbnail,
  };

  const hasAnyData = Boolean(
    mergedProfile.tmdbId || mergedProfile.profilePath || mergedWikiThumbnail || mergedWikiExtract
  );
  if (hasAnyData) {
    if (preserveExistingTmdb) {
      if (
        mergedWikiExtract !== (existing?.wiki_extract ?? null) ||
        mergedWikiThumbnail !== (existing?.wiki_thumbnail ?? null)
      ) {
        await query(
          `
            UPDATE walk_of_fame_person_cache
            SET wiki_extract = COALESCE($2, wiki_extract),
                wiki_thumbnail = COALESCE($3, wiki_thumbnail)
            WHERE cache_key = $1
          `,
          [cacheKey, mergedWikiExtract, mergedWikiThumbnail]
        );
        existingMap.set(cacheKey, {
          ...existing,
          wiki_extract: mergedWikiExtract,
          wiki_thumbnail: mergedWikiThumbnail,
        });
      }
    } else {
      await query(
        `
          INSERT INTO walk_of_fame_person_cache
            (cache_key, tmdb_person_id, profile_json, credits_json, wiki_extract, wiki_thumbnail, updated_at)
          VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, CURRENT_TIMESTAMP)
          ON CONFLICT (cache_key) DO UPDATE SET
            tmdb_person_id = COALESCE(EXCLUDED.tmdb_person_id, walk_of_fame_person_cache.tmdb_person_id),
            profile_json = CASE
              WHEN EXCLUDED.tmdb_person_id IS NULL AND walk_of_fame_person_cache.tmdb_person_id IS NOT NULL
                THEN walk_of_fame_person_cache.profile_json
              ELSE EXCLUDED.profile_json
            END,
            credits_json = CASE
              WHEN EXCLUDED.tmdb_person_id IS NULL AND walk_of_fame_person_cache.tmdb_person_id IS NOT NULL
                THEN walk_of_fame_person_cache.credits_json
              ELSE EXCLUDED.credits_json
            END,
            wiki_extract = COALESCE(EXCLUDED.wiki_extract, walk_of_fame_person_cache.wiki_extract),
            wiki_thumbnail = COALESCE(EXCLUDED.wiki_thumbnail, walk_of_fame_person_cache.wiki_thumbnail),
            updated_at = CASE
              WHEN EXCLUDED.tmdb_person_id IS NULL AND walk_of_fame_person_cache.tmdb_person_id IS NOT NULL
                THEN walk_of_fame_person_cache.updated_at
              ELSE CURRENT_TIMESTAMP
            END
        `,
        [
          cacheKey,
          mergedProfile.tmdbId,
          JSON.stringify(mergedProfile),
          JSON.stringify(mergedCredits),
          mergedWikiExtract,
          mergedWikiThumbnail,
        ]
      );
      existingMap.set(cacheKey, {
        cache_key: cacheKey,
        tmdb_person_id: mergedProfile.tmdbId,
        profile_json: mergedProfile,
        credits_json: mergedCredits,
        wiki_extract: mergedWikiExtract,
        wiki_thumbnail: mergedWikiThumbnail,
        updated_at: new Date().toISOString(),
      });
    }
  }

  return { result, skippedExternal: false };
}

const PT_MONTH_TO_NUM: Record<string, string> = {
  janeiro: '01',
  fevereiro: '02',
  marco: '03',
  abril: '04',
  maio: '05',
  junho: '06',
  julho: '07',
  agosto: '08',
  setembro: '09',
  outubro: '10',
  novembro: '11',
  dezembro: '12',
};

function parseBrazilianDateTextToIso(raw?: string | null): string | null {
  const txt = String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!txt) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(txt)) return txt;
  const brSlash = txt.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (brSlash) {
    return `${brSlash[3]}-${brSlash[2].padStart(2, '0')}-${brSlash[1].padStart(2, '0')}`;
  }
  const ext = txt.match(/\b(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})\b/);
  if (ext) {
    const mNum = PT_MONTH_TO_NUM[ext[2]];
    if (mNum) return `${ext[3]}-${mNum}-${ext[1].padStart(2, '0')}`;
  }
  return null;
}

function formatDateBr(isoDate: string | null | undefined): string | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function calculateAgeMetadata(
  birthday: string | null | undefined,
  deathday: string | null | undefined,
  fallbackDeceased = false
): {
  age: number | null;
  birthdayBr: string | null;
  deathdayBr: string | null;
  isDeceased: boolean;
  lifespanLabel: string | null;
} {
  const bStr = birthday && /^\d{4}-\d{2}-\d{2}$/.test(birthday) ? birthday : null;
  const dStr = deathday && /^\d{4}-\d{2}-\d{2}$/.test(deathday) ? deathday : null;
  const isDeceased = Boolean(dStr || fallbackDeceased);

  if (!bStr) {
    return {
      age: null,
      birthdayBr: null,
      deathdayBr: formatDateBr(dStr),
      isDeceased,
      lifespanLabel: isDeceased ? 'Em Memória' : null,
    };
  }

  const [by, bm, bd] = bStr.split('-').map(Number);
  let refY: number;
  let refM: number;
  let refD: number;

  if (dStr) {
    [refY, refM, refD] = dStr.split('-').map(Number);
  } else {
    const now = new Date();
    refY = now.getFullYear();
    refM = now.getMonth() + 1;
    refD = now.getDate();
  }

  let age = refY - by;
  if (refM < bm || (refM === bm && refD < bd)) {
    age -= 1;
  }
  const safeAge = age >= 0 && age < 130 ? age : null;
  const birthdayBr = formatDateBr(bStr);
  const deathdayBr = formatDateBr(dStr);

  let lifespanLabel: string | null = null;
  if (isDeceased && dStr) {
    lifespanLabel = `${by} — ✝ ${dStr.slice(0, 4)}${safeAge !== null ? ` (${safeAge} anos)` : ''}`;
  } else if (safeAge !== null) {
    lifespanLabel = `${safeAge} anos`;
  }

  return { age: safeAge, birthdayBr, deathdayBr, isDeceased, lifespanLabel };
}

/**
 * Returns the minimum watched film count whose rounded completion percentage
 * reaches or exceeds `targetPct`.
 */
export function minFilmsForWalkPct(ceiling: number, targetPct: number): number {
  const safeCeiling = Math.max(1, ceiling);
  if (targetPct <= 0) return 0;
  for (let k = 1; k <= safeCeiling + 1; k++) {
    if (Math.min(100, Math.round((k / safeCeiling) * 100)) >= targetPct) {
      return k;
    }
  }
  return safeCeiling;
}

function mapMilestonesWithProgress(
  milestoneDefs: WalkMilestoneTier[],
  watchedCount: number,
  ceiling: number,
  percentage: number
) {
  return milestoneDefs.map((m) => {
    const unlocked = percentage >= m.thresholdPct;
    const targetCount = minFilmsForWalkPct(ceiling, m.thresholdPct);
    const remainingFilms = unlocked ? 0 : Math.max(1, targetCount - watchedCount);
    return {
      ...m,
      targetCount,
      unlocked,
      remainingFilms,
    };
  });
}

export function resolveWalkMilestones(
  watchedCount: number,
  ceiling: number,
  isDirector = false,
  isNewEraVisionary = false,
  isComposer = false,
  isCouple = false,
  isCollectivePrototype = false
) {
  const safeCeiling = Math.max(1, ceiling);
  const percentage = Math.min(100, Math.round((watchedCount / safeCeiling) * 100));

  if (isDirector && isNewEraVisionary) {
    const milestones = mapMilestonesWithProgress(
      RISING_STAR_MILESTONES,
      watchedCount,
      safeCeiling,
      percentage
    );

    const unlockedList = milestones.filter((m) => m.unlocked);
    const currentMilestone: (WalkMilestoneTier & { targetCount?: number }) | null =
      unlockedList.length > 0 ? unlockedList[unlockedList.length - 1] : null;
    const nextMilestone = milestones.find((m) => !m.unlocked) || null;
    const isDiamond = percentage >= 100;

    const extraFilms = Math.max(0, watchedCount - safeCeiling);
    const extraStars = Math.floor(extraFilms / WALK_FILMS_PER_EXTRA_STAR);
    const filmsToNextExtraStar = WALK_FILMS_PER_EXTRA_STAR - (extraFilms % WALK_FILMS_PER_EXTRA_STAR);

    let statusLabel = 'Bloqueada';
    let statusIcon = '🔒';
    let statusTierKey = 'cement';
    let accentHex = '#71717a';

    if (currentMilestone) {
      statusLabel = currentMilestone.label;
      statusIcon = currentMilestone.icon;
      statusTierKey = currentMilestone.tierKey;
      accentHex = currentMilestone.accentHex;
    } else if (watchedCount > 0) {
      statusLabel = 'Bloqueada (libera aos 40%)';
      statusIcon = '🔒';
      statusTierKey = 'carving';
      accentHex = '#a1a1aa';
    }

    return {
      percentage,
      watchedCount,
      ceiling: safeCeiling,
      extraFilms,
      extraStars,
      filmsToNextExtraStar,
      isStickerUnlocked: percentage >= 40,
      isInaugurated: percentage >= 40,
      isDiamond,
      statusLabel,
      statusIcon,
      statusTierKey,
      accentHex,
      currentMilestone,
      nextMilestone,
      milestones,
    };
  }

  const milestoneList = isDirector
    ? DIRECTOR_WALK_MILESTONES
    : isComposer
    ? COMPOSER_WALK_MILESTONES
    : isCouple
    ? COUPLE_WALK_MILESTONES
    : isCollectivePrototype
    ? COLLECTIVE_UNIT_MILESTONES
    : WALK_MILESTONES;
  const unlockThreshold = isDirector ? 20 : 15;

  const milestones = mapMilestonesWithProgress(
    milestoneList,
    watchedCount,
    safeCeiling,
    percentage
  );

  const unlockedList = milestones.filter((m) => m.unlocked);
  const currentMilestone: (WalkMilestoneTier & { targetCount?: number }) | null =
    unlockedList.length > 0 ? unlockedList[unlockedList.length - 1] : null;
  const nextMilestone = milestones.find((m) => !m.unlocked) || null;
  const isDiamond = percentage >= 90;

  const extraFilms = Math.max(0, watchedCount - safeCeiling);
  const extraStars = Math.floor(extraFilms / WALK_FILMS_PER_EXTRA_STAR);
  const filmsToNextExtraStar = WALK_FILMS_PER_EXTRA_STAR - (extraFilms % WALK_FILMS_PER_EXTRA_STAR);

  let statusLabel = 'Bloqueada';
  let statusIcon = '🔒';
  let statusTierKey = 'cement';
  let accentHex = '#71717a';

  if (currentMilestone) {
    statusLabel = currentMilestone.label;
    statusIcon = currentMilestone.icon;
    statusTierKey = currentMilestone.tierKey;
    accentHex = currentMilestone.accentHex;
  } else if (watchedCount > 0) {
    statusLabel = 'Bloqueada (em progresso)';
    statusIcon = '🔒';
    statusTierKey = 'carving';
    accentHex = '#a1a1aa';
  }

  return {
    percentage,
    watchedCount,
    ceiling: safeCeiling,
    extraFilms,
    extraStars,
    filmsToNextExtraStar,
    isStickerUnlocked: percentage >= unlockThreshold,
    isInaugurated: percentage >= unlockThreshold,
    isDiamond,
    statusLabel,
    statusIcon,
    statusTierKey,
    accentHex,
    currentMilestone,
    nextMilestone,
    milestones,
  };
}

interface CatalogMovieJoined {
  movie_id: number;
  title: string;
  original_title: string | null;
  release_year: number | null;
  poster_url: string | null;
  backdrop_path: string | null;
  imdb_rating: number | null;
  user_rating: number | null;
  view_id: number | null;
  watched_at: string | null;
  month_seen: number | null;
  year_seen: number | null;
  tmdb_id: number | null;
  cast_json: any[] | null;
  crew_json: any[] | null;
  db_directors: string[];
  db_writers: string[];
  db_countries: string[];
  runtime: number | null;
  created_at: string | null;
  tmdb_genres?: any[] | null;
  _normTitles?: string[];
  cleanTitles?: string[];
  _fandomTitleKeys?: string[];
  _castIdSet?: Set<number>;
  _normDirectors?: Set<string>;
  _normWriters?: Set<string>;
  _crewRoleByPid?: Map<number, { directed: boolean; wrote: boolean }>;
  _crewRoleByName?: Map<string, { directed: boolean; wrote: boolean }>;
}

function resolveDirectorRoleForCatalogMovie(
  movie: CatalogMovieJoined,
  personIds: Set<number>,
  starNames: string[],
  credits: CachedPersonCredit[],
  creditByTmdbId?: Map<number, CachedPersonCredit>,
  preNormNames?: Set<string>
): { matched: boolean; roleType: 'both' | 'director' | 'writer' | null } {
  const normNames = preNormNames || new Set(starNames.map(normalizeLookupText).filter(Boolean));
  let directed = false;
  let wrote = false;

  if (movie._normDirectors) {
    for (const nm of normNames) {
      if (movie._normDirectors.has(nm)) {
        directed = true;
        break;
      }
    }
  } else {
    for (const dName of movie.db_directors || []) {
      if (normNames.has(normalizeLookupText(dName))) directed = true;
    }
  }

  if (movie._normWriters) {
    for (const nm of normNames) {
      if (movie._normWriters.has(nm)) {
        wrote = true;
        break;
      }
    }
  } else {
    for (const wName of movie.db_writers || []) {
      if (normNames.has(normalizeLookupText(wName))) wrote = true;
    }
  }

  if (movie._crewRoleByPid && movie._crewRoleByName) {
    for (const pid of personIds) {
      const r = movie._crewRoleByPid.get(pid);
      if (r) {
        if (r.directed) directed = true;
        if (r.wrote) wrote = true;
      }
    }
    for (const nm of normNames) {
      const r = movie._crewRoleByName.get(nm);
      if (r) {
        if (r.directed) directed = true;
        if (r.wrote) wrote = true;
      }
    }
  } else if (Array.isArray(movie.crew_json)) {
    for (const c of movie.crew_json) {
      const pid = Number(c?.id || 0);
      const cname = normalizeLookupText(c?.name);
      if ((pid && personIds.has(pid)) || (cname && normNames.has(cname))) {
        if (isCrewDirectorJob(String(c?.job || ''))) directed = true;
        if (isCrewWriterJob(String(c?.job || ''), String(c?.department || ''))) wrote = true;
      }
    }
  }

  if (movie.tmdb_id) {
    const cMatch = creditByTmdbId
      ? creditByTmdbId.get(Number(movie.tmdb_id))
      : credits.find((c) => Number(c.id) === Number(movie.tmdb_id));
    if (cMatch?.roleType === 'both') {
      directed = true;
      wrote = true;
    } else if (cMatch?.roleType === 'director') {
      directed = true;
    } else if (cMatch?.roleType === 'writer') {
      wrote = true;
    }
  }

  if (!directed && !wrote) {
    return { matched: false, roleType: null };
  }
  return {
    matched: true,
    roleType: directed && wrote ? 'both' : directed ? 'director' : 'writer',
  };
}

function findCharacterForCatalogMovie(
  movie: CatalogMovieJoined,
  credits: CachedPersonCredit[],
  personIds: Set<number>,
  creditByTmdbId?: Map<number, CachedPersonCredit>
): string | null {
  if (movie.tmdb_id) {
    const hit = creditByTmdbId
      ? creditByTmdbId.get(Number(movie.tmdb_id))
      : credits.find((c) => Number(c.id) === Number(movie.tmdb_id) && c.character);
    if (hit?.character) return hit.character;
  }
  if (Array.isArray(movie.cast_json) && personIds.size > 0) {
    const memberHit = movie.cast_json.find((c) => personIds.has(Number(c?.id)) && c?.character);
    if (memberHit) return String(memberHit.character);
  }
  const mNormTitles =
    movie._normTitles || [normalizeLookupText(movie.title), normalizeLookupText(movie.original_title)].filter(Boolean);
  const titleHit = credits.find((c) => {
    const cNorm = c._normTitles || [normalizeLookupText(c.title), normalizeLookupText(c.original_title)];
    return c.character && cNorm.some((t) => t && mNormTitles.includes(t));
  });
  return titleHit?.character || null;
}

function findPosterForCuratedReq(
  req: WalkCuratedMovieReq,
  credits: CachedPersonCredit[]
): {
  tmdbId: number | null;
  posterUrl: string | null;
  tmdbYear: number | null;
  character: string | null;
  imdbRating: number | null;
  roleType: 'both' | 'director' | 'writer' | 'composer' | null;
} {
  const cleanPatterns = (req.patterns || []).map(normalizeLookupText).filter(Boolean);
  const cleanExcludes = (req.exclude || []).map(normalizeLookupText).filter(Boolean);
  const match = credits.find((c) => {
    if (req.year && c.release_year && Math.abs(c.release_year - req.year) > 1) return false;
    const cTitles = c._normTitles || [normalizeLookupText(c.title), normalizeLookupText(c.original_title)].filter(Boolean);
    if (cleanExcludes.some((ex) => cTitles.some((t) => t.includes(ex)))) return false;
    return cleanPatterns.some((p) => cTitles.some((t) => t === p || t.includes(p)));
  });
  return {
    tmdbId: match?.id ? Number(match.id) : null,
    posterUrl: match?.poster_path ? `${TMDB_IMG_W342}${match.poster_path}` : null,
    tmdbYear: match?.release_year || req.year || null,
    character: match?.character || null,
    imdbRating: match?.vote_average ? Number(Number(match.vote_average).toFixed(1)) : null,
    roleType: req.roleType || match?.roleType || null,
  };
}

async function runInChunks<T, R>(items: T[], chunkSize: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const out = await Promise.all(chunk.map(fn));
    results.push(...out);
  }
  return results;
}

function extractMovieGenres(movie: CatalogMovieJoined): string[] {
  if (!Array.isArray(movie.tmdb_genres)) return [];
  const names: string[] = [];
  for (const g of movie.tmdb_genres) {
    if (typeof g === 'string' && g.trim()) {
      names.push(g.trim());
    } else if (g && typeof g === 'object') {
      if (g.id != null && TMDB_GENRE_NAMES[Number(g.id)]) {
        names.push(TMDB_GENRE_NAMES[Number(g.id)]);
      } else if (typeof g.name === 'string' && g.name.trim()) {
        names.push(g.name.trim());
      }
    }
  }
  return names;
}

function computeDominantGenre(
  moviesList: CatalogMovieJoined[],
  creditsFallback: CachedPersonCredit[]
): string | null {
  const counts = new Map<string, number>();
  for (const m of moviesList) {
    for (const gName of extractMovieGenres(m)) {
      counts.set(gName, (counts.get(gName) || 0) + 1);
    }
  }
  if (counts.size === 0) {
    for (const c of creditsFallback || []) {
      for (const gid of c.genre_ids || []) {
        const mapped = TMDB_GENRE_NAMES[Number(gid)];
        if (mapped) counts.set(mapped, (counts.get(mapped) || 0) + 1);
      }
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [name, cnt] of counts.entries()) {
    if (cnt > bestCount) {
      best = name;
      bestCount = cnt;
    }
  }
  return best;
}

function toCompactFilmRef(film: any) {
  if (!film) return null;
  return {
    movieId: Number(film.movieId),
    title: String(film.title || ''),
    releaseYear: film.releaseYear || null,
    posterUrl: film.posterUrl || null,
    userRating: typeof film.userRating === 'number' ? Number(film.userRating) : null,
    character: film.character || null,
  };
}

function parseMemberBrDateNumeric(dateStr?: string | null): number | null {
  const match = String(dateStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  return Number(`${match[3]}${match[2]}${match[1]}`);
}

function resolveMemberBirthYear(member: {
  birthdayBr?: string | null;
  lifespanLabel?: string | null;
  age?: number | null;
  isDeceased?: boolean;
}): number | null {
  const dob = parseMemberBrDateNumeric(member?.birthdayBr);
  if (dob !== null) return Math.floor(dob / 10000);
  const yearMatch = String(member?.lifespanLabel || '').match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch) return Number(yearMatch[1]);
  if (!member?.isDeceased && typeof member?.age === 'number') {
    return new Date().getFullYear() - member.age;
  }
  return null;
}

function compareCollectiveMembersOldestFirst(
  a: {
    name?: string;
    birthdayBr?: string | null;
    lifespanLabel?: string | null;
    age?: number | null;
    isDeceased?: boolean;
  },
  b: {
    name?: string;
    birthdayBr?: string | null;
    lifespanLabel?: string | null;
    age?: number | null;
    isDeceased?: boolean;
  }
): number {
  const dobA = parseMemberBrDateNumeric(a?.birthdayBr);
  const dobB = parseMemberBrDateNumeric(b?.birthdayBr);
  if (dobA !== null && dobB !== null && dobA !== dobB) {
    return dobA - dobB;
  }
  const birthYearA = resolveMemberBirthYear(a);
  const birthYearB = resolveMemberBirthYear(b);
  if (birthYearA !== null && birthYearB !== null && birthYearA !== birthYearB) {
    return birthYearA - birthYearB;
  }
  const ageA = typeof a?.age === 'number' ? a.age : null;
  const ageB = typeof b?.age === 'number' ? b.age : null;
  if (ageA !== null && ageB !== null && ageA !== ageB) {
    return ageB - ageA;
  }
  if (birthYearA !== null && birthYearB === null) return -1;
  if (birthYearA === null && birthYearB !== null) return 1;
  if (ageA !== null && ageB === null) return -1;
  if (ageA === null && ageB !== null) return 1;
  return String(a?.name || '').localeCompare(String(b?.name || ''), 'pt-BR');
}

function buildGroupMemberSummary(
  def: {
    name: string;
    roleLabel: string;
    photoFallback?: string;
    bioFallback?: string;
    birthdayOverride?: string;
    ageOverride?: number;
    lifespanFallback?: string;
    placeOfBirthFallback?: string;
    oscarWins?: number;
    oscarNominations?: number;
    nationalityCode?: string;
    nationalityCodes?: string[];
    nationalityLabel?: string;
    isPosthumous?: boolean;
  },
  resolved: PersonLookupResult,
  memberWatchedFilms: any[] = [],
  memberMovies: CatalogMovieJoined[] = []
) {
  const effectiveBirthday = resolved.profile.birthday || def.birthdayOverride || null;
  const ageMeta = calculateAgeMetadata(effectiveBirthday, resolved.profile.deathday, Boolean(def.isPosthumous));
  const resolvedAge =
    ageMeta.age !== null
      ? ageMeta.age
      : typeof def.ageOverride === 'number'
      ? def.ageOverride
      : null;
  const resolvedLifespanLabel =
    ageMeta.lifespanLabel ||
    def.lifespanFallback ||
    (resolvedAge !== null ? `${resolvedAge} anos` : null);
  const resolvedPlaceOfBirth =
    resolved.profile.placeOfBirth || def.placeOfBirthFallback || null;
  const photoUrl =
    def.photoFallback ||
    (resolved.profile.profilePath
      ? `${TMDB_IMG_W500}${resolved.profile.profilePath}`
      : resolved.wikiThumbnail || null);

  const ratedFilms = [...memberWatchedFilms]
    .filter((f) => typeof f.userRating === 'number')
    .sort((a, b) => {
      const diff = Number(b.userRating) - Number(a.userRating);
      if (diff !== 0) return diff;
      return (b.releaseYear || 0) - (a.releaseYear || 0);
    });

  const avgUserRating =
    ratedFilms.length > 0
      ? Number((ratedFilms.reduce((sum, f) => sum + Number(f.userRating), 0) / ratedFilms.length).toFixed(1))
      : null;
  const topUserFilm = ratedFilms.length > 0 ? ratedFilms[0] : memberWatchedFilms[0] || null;
  const worstUserFilm = ratedFilms.length > 0 ? ratedFilms[ratedFilms.length - 1] : null;
  const topTmdbCredit =
    Array.isArray(resolved.credits) ? resolved.credits.find((c) => Boolean(c?.title)) || null : null;
  const principalFeatureFilm = topTmdbCredit
    ? {
        tmdbId: Number(topTmdbCredit.id),
        title: String(topTmdbCredit.title),
        releaseYear: topTmdbCredit.release_year || null,
      }
    : null;
  const dominantGenre = computeDominantGenre(memberMovies, resolved.credits || []);
  const biography =
    (resolved.profile.biography && resolved.profile.biography.length >= 40
      ? resolved.profile.biography
      : null) ||
    (resolved.wikiExtract && resolved.wikiExtract.length >= 90 ? resolved.wikiExtract : null) ||
    def.bioFallback ||
    resolved.wikiExtract ||
    resolved.profile.biography ||
    `${def.name} (${def.roleLabel}) compõe esta estrela em conjunto no catálogo.`;
  const bioSource =
    resolved.profile.biography && resolved.profile.biography.length >= 40
      ? 'TMDB PT-BR'
      : resolved.wikiExtract && resolved.wikiExtract.length >= 90
      ? 'Wikipedia PT-BR'
      : def.bioFallback
      ? 'Curadoria'
      : resolved.wikiExtract
      ? 'Wikipedia PT-BR'
      : 'Curadoria';

  const memberNatCodes =
    Array.isArray(def.nationalityCodes) && def.nationalityCodes.length > 0
      ? def.nationalityCodes
      : def.nationalityCode
      ? [def.nationalityCode]
      : [];

  return {
    name: def.name,
    roleLabel: def.roleLabel,
    tmdbId: resolved.profile.tmdbId,
    photoUrl,
    age: resolvedAge,
    birthdayBr: ageMeta.birthdayBr,
    deathdayBr: ageMeta.deathdayBr,
    isDeceased: ageMeta.isDeceased,
    lifespanLabel: resolvedLifespanLabel,
    placeOfBirth: resolvedPlaceOfBirth,
    biography,
    bioSource,
    dominantGenre,
    rpgClassLabel: resolveRpgClassLabel({
      kind: 'actor',
      isDeceased: ageMeta.isDeceased,
      dominantGenre,
      fallbackTitle: def.roleLabel,
    }),
    oscarWins: Number(def.oscarWins || 0),
    oscarNominations: Number(def.oscarNominations || 0),
    nationalityCode: def.nationalityCode || memberNatCodes[0] || null,
    nationalityCodes: memberNatCodes,
    nationalityLabel: def.nationalityLabel || null,
    tmdbTotalFeatureCount: Number(
      resolved.profile.tmdbTotalFeatureCount ??
        (Array.isArray(resolved.credits) ? resolved.credits.length : 0)
    ),
    watchedCount: memberWatchedFilms.length,
    avgUserRating,
    topUserFilm: toCompactFilmRef(topUserFilm),
    worstUserFilm: toCompactFilmRef(worstUserFilm),
    principalFeatureFilm,
  };
}

const TMDB_GENRE_NAMES: Record<number, string> = {
  28: 'Ação',
  12: 'Aventura',
  16: 'Animação',
  35: 'Comédia',
  80: 'Crime',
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
  53: 'Suspense',
  10752: 'Guerra',
  37: 'Faroeste',
};

export const WALK_IMMORTAL_AURA_ORDER = [
  'prism',
  'gold',
  'ruby',
  'cyan',
  'emerald',
  'amethyst',
  'magma',
  'rose_neon',
  'celestial',
  'void',
] as const;

export type WalkImmortalAuraId = (typeof WALK_IMMORTAL_AURA_ORDER)[number];

function resolveRpgLevelMeta(totalXp: number) {
  const safeXp = Math.max(0, totalXp);
  const xpPerLevel = 250;
  const rpgLevel = Math.floor(safeXp / xpPerLevel) + 1;
  const xpInLevel = safeXp % xpPerLevel;
  const rpgProgressPct = Math.round((xpInLevel / xpPerLevel) * 100);

  let rpgLevelTitle = 'Colecionador Iniciante';
  if (rpgLevel >= 20) rpgLevelTitle = 'Entidade Imortal do Cinema';
  else if (rpgLevel >= 15) rpgLevelTitle = 'Arquivista Lendário da Calçada';
  else if (rpgLevel >= 11) rpgLevelTitle = 'Curador Supremo das Estrelas';
  else if (rpgLevel >= 7) rpgLevelTitle = 'Diretor de Acervo VIP';
  else if (rpgLevel >= 4) rpgLevelTitle = 'Caçador de Autógrafos';
  else if (rpgLevel >= 2) rpgLevelTitle = 'Olheiro da Sétima Arte';

  return {
    rpgXpTotal: safeXp,
    rpgLevel,
    rpgLevelTitle,
    rpgXpInLevel: xpInLevel,
    rpgXpPerLevel: xpPerLevel,
    rpgProgressPct,
  };
}

function buildSkinOptions(options: {
  starKind: WalkStarDefinition['kind'];
  photoUrl: string | null;
  customSkinUrl: string | null;
  customSkinLabel: string | null;
  primary: PersonLookupResult;
  groupResolved: Array<{ def: { name: string; roleLabel: string; photoFallback?: string }; resolved?: PersonLookupResult }>;
  watchedFilms: any[];
  pendingFilms: any[];
  combinedCredits: CachedPersonCredit[];
}): WalkSkinOption[] {
  const {
    starKind,
    photoUrl,
    customSkinUrl,
    customSkinLabel,
    primary,
    groupResolved,
    watchedFilms,
    pendingFilms,
    combinedCredits,
  } = options;
  const skins: WalkSkinOption[] = [];
  const seenUrls = new Set<string>();

  const pushSkin = (skin: WalkSkinOption, maxCap = 5) => {
    if (!skin.imageUrl || seenUrls.has(skin.imageUrl) || skins.length >= maxCap) return;
    seenUrls.add(skin.imageUrl);
    skins.push(skin);
  };

  if (photoUrl) {
    pushSkin({
      id: 'default_portrait',
      label: 'Retrato Oficial',
      sublabel: 'Visual Clássico da Estrela',
      imageUrl: photoUrl,
      kind: 'portrait',
    });
  }

  // Diretores mantêm apenas a foto oficial (+ upload/link próprio), sem skins extras de cenas/pôsteres
  if (starKind === 'director') {
    if (customSkinUrl) {
      pushSkin(
        {
          id: 'custom_user_skin',
          label: customSkinLabel || 'Minha Foto Customizada',
          sublabel: 'Personalizada por Você',
          imageUrl: customSkinUrl,
          kind: 'custom',
        },
        6
      );
    }
    return skins;
  }

  // Para grupos/elencos, prioriza os rostos dos integrantes reais
  const memberSkinCap = Math.max(4, groupResolved.length);
  const memberMaxCap = Math.max(5, groupResolved.length + 1);
  for (const gm of groupResolved) {
    if (skins.length >= memberSkinCap) break;
    const gUrl =
      gm.def.photoFallback ||
      (gm.resolved?.profile?.profilePath
        ? `${TMDB_IMG_W500}${gm.resolved.profile.profilePath}`
        : gm.resolved?.wikiThumbnail || null);
    if (gUrl) {
      pushSkin(
        {
          id: `member_${normalizeLookupText(gm.def.name).replace(/\s+/g, '_')}`,
          label: gm.def.name,
          sublabel: gm.def.roleLabel || 'Integrante do Grupo',
          imageUrl: gUrl,
          kind: 'member',
        },
        memberMaxCap
      );
    }
  }

  // OPÇÃO 1: Fotos reais da pessoa / em cena (sem capas de filme na frente!)
  const extraImgs = Array.isArray(primary.profile.extraImages) ? primary.profile.extraImages : [];
  const portraitsFirst = [
    ...extraImgs.filter((x) => x.kind === 'scene'),
    ...extraImgs.filter((x) => x.kind !== 'scene'),
  ];
  for (let i = 0; i < portraitsFirst.length; i++) {
    if (skins.length >= 5) break;
    const ex = portraitsFirst[i];
    pushSkin({
      id: `extra_${ex.kind}_${i + 1}`,
      label: ex.label,
      sublabel: ex.sublabel,
      imageUrl: ex.url,
      kind: ex.kind,
    });
  }

  // OPÇÃO 2 (Dubladores): frames/cenas da obra animada antes de recorrer a pôster completo
  if (starKind === 'dublador') {
    for (const wf of watchedFilms) {
      if (skins.length >= 5) break;
      if (!wf.backdropUrl) continue;
      pushSkin({
        id: `dub_scene_${wf.movieId}`,
        label: wf.title,
        sublabel: wf.character ? `Cena: ${wf.character}` : 'Cena da Animação / Dublagem',
        imageUrl: wf.backdropUrl,
        kind: 'scene',
      });
    }
  }

  // Completa os slots restantes com fotos de álbum / cartazes se faltarem fotos da pessoa
  for (const wf of watchedFilms) {
    if (skins.length >= 5) break;
    if (!wf.posterUrl) continue;
    pushSkin({
      id: `watched_poster_${wf.movieId}`,
      label: wf.title,
      sublabel: wf.character ? `Papel: ${wf.character}` : `Catálogo (${wf.releaseYear || 'Clássico'})`,
      imageUrl: wf.posterUrl,
      kind: 'movie_poster',
    });
  }

  for (const pf of pendingFilms) {
    if (skins.length >= 5) break;
    if (!pf.posterUrl) continue;
    pushSkin({
      id: `pending_poster_${normalizeLookupText(pf.title).slice(0, 28)}`,
      label: pf.title,
      sublabel: pf.character ? `Papel: ${pf.character}` : `Obra Icônica (${pf.releaseYear || 'Clássico'})`,
      imageUrl: pf.posterUrl,
      kind: 'movie_poster',
    });
  }

  for (const c of combinedCredits) {
    if (skins.length >= 5) break;
    if (!c.poster_path) continue;
    pushSkin({
      id: `credit_poster_${c.id}`,
      label: c.title,
      sublabel: c.character ? `Papel: ${c.character}` : `Filmografia (${c.release_year || 'TMDB'})`,
      imageUrl: `${TMDB_IMG_W500}${c.poster_path}`,
      kind: 'movie_poster',
    });
  }

  // Foto enviada pelo usuário (Upload do PC ou Link URL) entra junto como skin extra exclusiva
  if (customSkinUrl) {
    pushSkin(
      {
        id: 'custom_user_skin',
        label: customSkinLabel || 'Minha Foto Customizada',
        sublabel: 'Personalizada por Você',
        imageUrl: customSkinUrl,
        kind: 'custom',
      },
      6
    );
  }

  return skins;
}

function buildDecadeBreakdown(watchedFilms: any[]) {
  type DecadeAcc = {
    count: number;
    ratings: number[];
    topTitle: string | null;
    topPosterUrl: string | null;
    topRating: number;
  };
  const byDecade = new Map<number, DecadeAcc>();
  for (const f of watchedFilms) {
    const year = Number(f.releaseYear);
    if (!Number.isFinite(year) || year < 1900) continue;
    const dec = Math.floor(year / 10) * 10;
    const entry: DecadeAcc = byDecade.get(dec) || {
      count: 0,
      ratings: [],
      topTitle: f.title ? String(f.title) : null,
      topPosterUrl: f.posterUrl ? String(f.posterUrl) : null,
      topRating: -1,
    };
    entry.count++;
    if (typeof f.userRating === 'number') {
      entry.ratings.push(f.userRating);
      if (f.userRating > entry.topRating) {
        entry.topRating = f.userRating;
        entry.topTitle = f.title;
        entry.topPosterUrl = f.posterUrl ? String(f.posterUrl) : null;
      }
    } else if (!entry.topTitle) {
      entry.topTitle = f.title;
      entry.topPosterUrl = f.posterUrl ? String(f.posterUrl) : null;
    }
    byDecade.set(dec, entry);
  }

  const decades = [...byDecade.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([decade, info]) => ({
      decade,
      label: decade < 2000 ? `Anos ${String(decade).slice(2)}` : `Anos ${decade}`,
      count: info.count,
      avgRating:
        info.ratings.length > 0
          ? Number((info.ratings.reduce((acc, r) => acc + r, 0) / info.ratings.length).toFixed(1))
          : null,
      topTitle: info.topTitle,
      topPosterUrl: info.topPosterUrl,
      topRating: info.topRating >= 0 ? Number(info.topRating.toFixed(1)) : null,
    }));

  const favoriteDecade =
    decades.length > 0
      ? [...decades].sort(
          (a, b) => b.count - a.count || (b.avgRating ?? -1) - (a.avgRating ?? -1)
        )[0]
      : null;

  return { decades, favoriteDecade };
}

interface WalkStarInternalMeta {
  id: string;
  basePhotoUrl: string | null;
  watchedFilmById: Map<number, any>;
  topUserFilm: any;
  potentialXp: number;
  groupMembers: any[];
  recentMemberDetailsByMovie: Record<number, WalkParticipatingMember[]>;
  baseSkinOptions: WalkSkinOption[];
  skinInputs: {
    starKind: WalkStarDefinition['kind'];
    primary: PersonLookupResult;
    groupResolved: Array<{ def: { name: string; roleLabel: string; photoFallback?: string }; resolved?: PersonLookupResult }>;
    watchedFilms: any[];
    pendingFilms: any[];
    combinedCredits: CachedPersonCredit[];
  };
}

interface WalkOfFameBaseCache {
  baseStars: any[];
  internalById: Map<string, WalkStarInternalMeta>;
  recentMovies: WalkRecentMovieMeta[];
  totalWatchedAppearances: number;
  builtAt: number;
}

let cachedWalkBase: WalkOfFameBaseCache | null = null;
let cachedPersonCacheRows: Map<string, any> | null = null;
let walkCacheGeneration = 0;
let inFlightWalkBase: Promise<{
  base: WalkOfFameBaseCache;
  albumRows: any[];
  packRows: any[];
  hasSkippedExternal?: boolean;
}> | null = null;

export function invalidateWalkOfFameCache(): void {
  walkCacheGeneration += 1;
  cachedWalkBase = null;
  inFlightWalkBase = null;
}

function hydrateStarWithState(
  baseStar: any,
  internal: WalkStarInternalMeta,
  albumRow: any | null,
  pendingPackRow: any | null,
  earliestPendingPackRow: any | null = null
) {
  const isDirector = baseStar.kind === 'director';
  const isRisingDir = isDirector && Boolean(baseStar.isNewEraVisionary);
  const stuckTier = albumRow?.stuck_tier ? String(albumRow.stuck_tier) : null;
  const stuckRank = stuckTier ? WALK_TIER_RANK[stuckTier] || 0 : 0;
  const currRank = WALK_TIER_RANK[baseStar.statusTierKey] || 0;
  const isStuck = Boolean(stuckTier && baseStar.isStickerUnlocked);
  const hasPendingPack = Boolean(pendingPackRow);
  const hasRarityUpgradeToStick = Boolean(
    !hasPendingPack && isStuck && currRank > stuckRank
  );

  const rawFeaturedMemberName = albumRow?.featured_member_name
    ? String(albumRow.featured_member_name)
    : null;
  const matchedFeaturedMember =
    internal.groupMembers.length > 0
      ? internal.groupMembers.find((m) => m.name === rawFeaturedMemberName) || internal.groupMembers[0]
      : null;
  const featuredMemberName = matchedFeaturedMember?.name || null;
  const photoUrl = matchedFeaturedMember?.photoUrl || internal.basePhotoUrl;

  const customSkinUrl = albumRow?.custom_skin_url ? String(albumRow.custom_skin_url) : null;
  const customSkinLabel = albumRow?.custom_skin_label ? String(albumRow.custom_skin_label) : null;

  const skinOptions =
    !customSkinUrl && !matchedFeaturedMember
      ? internal.baseSkinOptions
      : buildSkinOptions({
          starKind: internal.skinInputs.starKind,
          photoUrl,
          customSkinUrl,
          customSkinLabel,
          primary: internal.skinInputs.primary,
          groupResolved: internal.skinInputs.groupResolved,
          watchedFilms: internal.skinInputs.watchedFilms,
          pendingFilms: internal.skinInputs.pendingFilms,
          combinedCredits: internal.skinInputs.combinedCredits,
        });

  const selectedSkinUrl = albumRow?.selected_skin_url ? String(albumRow.selected_skin_url) : null;
  const selectedSkinLabel = albumRow?.selected_skin_label ? String(albumRow.selected_skin_label) : null;
  const activePhotoUrl = selectedSkinUrl || photoUrl;

  const canCustomizeImmortal = isRisingDir
    ? baseStar.percentage >= 100
    : baseStar.percentage >= 90;
  const isFullArt = Boolean(canCustomizeImmortal && albumRow?.is_full_art);
  const isFavoriteGuardian = Boolean(canCustomizeImmortal && albumRow?.is_favorite_guardian);
  const rawAura = albumRow?.immortal_aura ? String(albumRow.immortal_aura) : 'prism';
  const auraIdx = WALK_IMMORTAL_AURA_ORDER.indexOf(rawAura as WalkImmortalAuraId);
  const immortalAura = (
    auraIdx >= 0 && baseStar.extraStars >= auraIdx ? WALK_IMMORTAL_AURA_ORDER[auraIdx] : 'prism'
  ) as WalkImmortalAuraId;

  const rawSigMovieId = albumRow?.signature_movie_id ? Number(albumRow.signature_movie_id) : null;
  const signatureFilm =
    (rawSigMovieId ? internal.watchedFilmById.get(rawSigMovieId) : null) ||
    internal.topUserFilm ||
    null;
  const signatureMovieId = signatureFilm ? Number(signatureFilm.movieId) : null;

  const claimedXpPct = Math.max(0, Number(albumRow?.claimed_xp_pct || 0));
  const claimedXpExtraStars = Math.max(0, Number(albumRow?.claimed_xp_extra_stars || 0));
  const claimedXp = computeWalkXpForStar(claimedXpPct, claimedXpExtraStars, isDirector, isRisingDir);
  const unclaimedXp = Math.max(0, internal.potentialXp - claimedXp);

  return {
    ...baseStar,
    photoUrl,
    activePhotoUrl,
    featuredMemberName,
    skinOptions,
    selectedSkinUrl,
    selectedSkinLabel,
    customSkinUrl,
    customSkinLabel,
    isFullArt,
    isFavoriteGuardian,
    immortalAura,
    signatureMovieId,
    signatureFilm: signatureFilm
      ? {
          movieId: Number(signatureFilm.movieId),
          title: String(signatureFilm.title),
          releaseYear: signatureFilm.releaseYear || null,
          userRating: signatureFilm.userRating ?? null,
          character: signatureFilm.character || null,
        }
      : null,
    rpgXp: claimedXp,
    claimedXp,
    unclaimedXp,
    claimedXpPct,
    claimedXpExtraStars,
    isStuck,
    stuckTier,
    previousStuckTier: albumRow?.previous_stuck_tier ? String(albumRow.previous_stuck_tier) : null,
    stuckExtraStars: Number(albumRow?.stuck_extra_stars || 0),
    hasRarityUpgradeToStick,
    pendingPackId: pendingPackRow ? Number(pendingPackRow.id) : null,
    pendingPackType: pendingPackRow ? String(pendingPackRow.pack_type) : null,
    pendingPackFromTier: earliestPendingPackRow?.from_tier
      ? String(earliestPendingPackRow.from_tier)
      : null,
    pendingPackFromPct: earliestPendingPackRow
      ? Number(earliestPendingPackRow.from_pct || 0)
      : null,
  };
}

function buildRecentMoviesActivity(
  base: WalkOfFameBaseCache,
  starsPayload: any[],
  packRows: any[]
) {
  const recentMovies = Array.isArray(base.recentMovies) ? base.recentMovies : [];
  if (recentMovies.length === 0) return [];

  const chronoMovies = [...recentMovies].reverse();
  const bucketsByMovieId = new Map<number, any[]>();
  for (const rm of recentMovies) {
    bucketsByMovieId.set(rm.movieId, []);
  }

  for (const star of starsPayload) {
    const internal = base.internalById.get(star.id);
    if (!internal) continue;

    const matchedInWindow = chronoMovies.filter((rm) => internal.watchedFilmById.has(rm.movieId));
    if (matchedInWindow.length === 0) continue;

    const isDirector = star.kind === 'director';
    const isDublador = star.kind === 'dublador';
    const isComposer = star.kind === 'composer';
    const isNewEraVisionary = Boolean(star.isNewEraVisionary);
    const isCouple = star.alameda === 'casais';
    const isCollectivePrototype = isCollectiveUnitPrototypeStar(star);

    const albumScope = isDirector
      ? 'directors'
      : isComposer
      ? 'composers'
      : isDublador
      ? 'dubladores'
      : 'actors';

    const subCategory = isDirector
      ? 'diretores'
      : isComposer
      ? 'compositores'
      : isDublador
      ? 'dubladores'
      : isCouple
      ? 'casais'
      : isCollectivePrototype
      ? star.groupMembers?.length === 2
        ? 'duplas'
        : star.groupMembers?.length === 3
        ? 'trios'
        : 'elencos'
      : 'solo';

    let runningCount = Math.max(0, Number(star.watchedCount || 0) - matchedInWindow.length);

    for (const rm of chronoMovies) {
      const wf = internal.watchedFilmById.get(rm.movieId);
      if (!wf) continue;

      const beforeCount = runningCount;
      const afterCount = runningCount + 1;
      runningCount = afterCount;

      const beforeProg = resolveWalkMilestones(
        beforeCount,
        star.ceiling,
        isDirector,
        isNewEraVisionary,
        isComposer,
        isCouple,
        isCollectivePrototype
      );
      const afterProg = resolveWalkMilestones(
        afterCount,
        star.ceiling,
        isDirector,
        isNewEraVisionary,
        isComposer,
        isCouple,
        isCollectivePrototype
      );

      const beforePct = Number(beforeProg.percentage || 0);
      const afterPct = Number(afterProg.percentage || 0);
      const pctDelta = Math.max(0, afterPct - beforePct);
      const beforeTier = String(beforeProg.statusTierKey || 'cement');
      const afterTier = String(afterProg.statusTierKey || 'cement');
      const beforeExtraStars = Number(beforeProg.extraStars || 0);
      const afterExtraStars = Number(afterProg.extraStars || 0);
      const extraStarDelta = Math.max(0, afterExtraStars - beforeExtraStars);

      const unlockedStickerNow = !beforeProg.isStickerUnlocked && Boolean(afterProg.isStickerUnlocked);
      const upgradedTierNow =
        Boolean(beforeProg.isStickerUnlocked) &&
        (WALK_TIER_RANK[afterTier] || 0) > (WALK_TIER_RANK[beforeTier] || 0);

      const xpBefore = computeWalkXpForStar(
        beforePct,
        beforeExtraStars,
        isDirector,
        isNewEraVisionary
      );
      const xpAfter = computeWalkXpForStar(
        afterPct,
        afterExtraStars,
        isDirector,
        isNewEraVisionary
      );
      const xpDelta = Math.max(0, xpAfter - xpBefore);

      const unlockedMilestones = (afterProg.milestones || [])
        .filter(
          (am: any) =>
            am.unlocked &&
            !(beforeProg.milestones || []).some(
              (bm: any) => bm.thresholdPct === am.thresholdPct && bm.unlocked
            )
        )
        .map((m: any) => ({
          thresholdPct: m.thresholdPct,
          icon: m.icon,
          label: m.label,
          tierKey: m.tierKey,
        }));

      const nextTarget = afterProg.nextMilestone
        ? {
            kind: 'milestone',
            nextPct: afterProg.nextMilestone.thresholdPct,
            nextLabel: afterProg.nextMilestone.label,
            nextIcon: afterProg.nextMilestone.icon,
            nextTierKey: afterProg.nextMilestone.tierKey,
            remainingFilms: afterProg.nextMilestone.remainingFilms,
            unlocksSticker:
              !afterProg.isStickerUnlocked &&
              afterProg.nextMilestone.thresholdPct <= (isDirector ? (isNewEraVisionary ? 40 : 20) : 15),
          }
        : afterProg.isDiamond
        ? {
            kind: 'extra_star',
            filmsToNextExtraStar: afterProg.filmsToNextExtraStar,
            nextExtraStarNumber: afterExtraStars + 1,
          }
        : null;

      const impactType = unlockedStickerNow
        ? 'unlocked_sticker'
        : upgradedTierNow
        ? 'upgraded_rarity'
        : extraStarDelta > 0
        ? 'extra_star'
        : 'progressed';

      const participatingMembers = internal.recentMemberDetailsByMovie[rm.movieId] || [];
      const matchingMoviePack = packRows.find(
        (p: any) => String(p.star_id) === star.id && Number(p.trigger_movie_id) === Number(rm.movieId)
      );

      bucketsByMovieId.get(rm.movieId)?.push({
        movieId: rm.movieId,
        starId: star.id,
        albumNumber: star.albumNumber,
        name: star.name,
        icon: star.icon,
        alameda: star.alameda,
        kind: star.kind,
        isNewEraVisionary,
        albumScope,
        subCategory,
        photoUrl: star.activePhotoUrl || star.photoUrl || null,
        groupMembers: Array.isArray(star.groupMembers)
          ? star.groupMembers.map((gm: any) => ({
              name: gm.name,
              roleLabel: gm.roleLabel || null,
              photoUrl: gm.photoUrl || null,
            }))
          : [],
        participatingMembers,
        totalGroupMembers: Array.isArray(star.groupMembers) ? star.groupMembers.length : 0,
        character: wf.character || null,
        roleType: wf.roleType || null,
        impactType,
        unlockedStickerNow,
        upgradedTierNow,
        extraStarDelta,
        beforeCount,
        afterCount,
        ceiling: star.ceiling,
        beforePct,
        afterPct,
        pctDelta,
        beforeTier,
        afterTier,
        beforeExtraStars,
        afterExtraStars,
        xpDelta,
        unlockedMilestones,
        nextTarget,
        currentWatchedCount: star.watchedCount,
        currentPercentage: star.percentage,
        currentTierKey: star.statusTierKey,
        isStickerUnlocked: Boolean(star.isStickerUnlocked),
        isStuck: Boolean(star.isStuck),
        hasRarityUpgradeToStick: Boolean(star.hasRarityUpgradeToStick),
        pendingPackId: star.pendingPackId || null,
        pendingPackForThisMovieId: matchingMoviePack ? Number(matchingMoviePack.id) : null,
      });
    }
  }

  const IMPACT_PRIORITY: Record<string, number> = {
    unlocked_sticker: 0,
    upgraded_rarity: 1,
    extra_star: 2,
    progressed: 3,
  };

  return recentMovies.map((rm) => {
    const items = [...(bucketsByMovieId.get(rm.movieId) || [])];
    items.sort((a, b) => {
      const pDiff = (IMPACT_PRIORITY[a.impactType] ?? 9) - (IMPACT_PRIORITY[b.impactType] ?? 9);
      if (pDiff !== 0) return pDiff;
      if (b.xpDelta !== a.xpDelta) return b.xpDelta - a.xpDelta;
      if (b.pctDelta !== a.pctDelta) return b.pctDelta - a.pctDelta;
      if (b.afterPct !== a.afterPct) return b.afterPct - a.afterPct;
      return a.albumNumber - b.albumNumber;
    });

    const scopeCounts = {
      actors: 0,
      directors: 0,
      composers: 0,
      dubladores: 0,
    };
    let unlockedStickersCount = 0;
    let upgradedRarityCount = 0;
    let extraStarsGainedCount = 0;
    let progressedOnlyCount = 0;
    let collectiveAffectedCount = 0;
    let totalPotentialXpGained = 0;
    let sealedPendingPacksCount = 0;

    for (const it of items) {
      if (it.albumScope in scopeCounts) {
        (scopeCounts as any)[it.albumScope] += 1;
      }
      if (it.unlockedStickerNow) unlockedStickersCount += 1;
      else if (it.upgradedTierNow) upgradedRarityCount += 1;
      else if (it.extraStarDelta > 0) extraStarsGainedCount += it.extraStarDelta;
      else progressedOnlyCount += 1;

      if (
        it.subCategory === 'casais' ||
        it.subCategory === 'duplas' ||
        it.subCategory === 'trios' ||
        it.subCategory === 'elencos'
      ) {
        collectiveAffectedCount += 1;
      }
      totalPotentialXpGained += Number(it.xpDelta || 0);
      if (it.pendingPackId) sealedPendingPacksCount += 1;
    }

    return {
      ...rm,
      summary: {
        totalAffectedStars: items.length,
        unlockedStickersCount,
        upgradedRarityCount,
        extraStarsGainedCount,
        progressedOnlyCount,
        collectiveAffectedCount,
        totalPotentialXpGained,
        sealedPendingPacksCount,
        scopeCounts,
      },
      items,
    };
  });
}

function hydrateWalkOfFamePayload(
  base: WalkOfFameBaseCache,
  albumRows: any[],
  packRows: any[]
) {
  const albumStateMap = new Map<string, any>();
  for (const row of albumRows) {
    albumStateMap.set(String(row.star_id), row);
  }
  const pendingPackByStar = new Map<string, any>();
  const earliestPendingPackByStar = new Map<string, any>();
  for (const row of packRows) {
    const sid = String(row.star_id);
    if (!pendingPackByStar.has(sid)) {
      pendingPackByStar.set(sid, row);
    }
    earliestPendingPackByStar.set(sid, row);
  }

  const starsPayload = base.baseStars.map((baseStar) => {
    const internal = base.internalById.get(baseStar.id)!;
    return hydrateStarWithState(
      baseStar,
      internal,
      albumStateMap.get(baseStar.id) || null,
      pendingPackByStar.get(baseStar.id) || null,
      earliestPendingPackByStar.get(baseStar.id) || null
    );
  });

  const starsById = new Map(starsPayload.map((s) => [s.id, s]));
  const pendingPacks = packRows
    .map((p: any) => {
      const star = starsById.get(String(p.star_id));
      if (!star) return null;
      const packTargetPct = Math.max(Number(p.to_pct || 0), Number(star.percentage || 0));
      const packTargetStars = Math.max(Number(p.extra_stars_unlocked || 0), Number(star.extraStars || 0));
      const packXp = Math.max(
        0,
        computeWalkXpForStar(
          packTargetPct,
          packTargetStars,
          star.kind === 'director',
          Boolean(star.isNewEraVisionary)
        ) - Number(star.claimedXp || 0)
      );
      return {
        packId: Number(p.id),
        starId: String(p.star_id),
        packType: String(p.pack_type),
        fromTier: p.from_tier ? String(p.from_tier) : null,
        toTier: String(p.to_tier),
        fromPct: Number(p.from_pct || 0),
        toPct: Number(p.to_pct || 0),
        extraStarsUnlocked: Number(p.extra_stars_unlocked || 0),
        packXp,
        triggerMovieId: p.trigger_movie_id ? Number(p.trigger_movie_id) : null,
        triggerMovieTitle: p.trigger_movie_title ? String(p.trigger_movie_title) : null,
        createdAt: p.created_at,
        star,
      };
    })
    .filter(Boolean);

  let inauguratedCount = 0;
  let diamondCount = 0;
  let stuckCount = 0;
  let totalWalkXp = 0;
  let totalExtraStars = 0;
  const guardians: any[] = [];
  const podiumCandidates: any[] = [];

  for (const s of starsPayload) {
    if (s.isInaugurated) inauguratedCount += 1;
    if (s.isDiamond) diamondCount += 1;
    if (s.isStuck) stuckCount += 1;
    totalWalkXp += Number(s.rpgXp || 0);
    totalExtraStars += Number(s.extraStars || 0);
    if (s.isFavoriteGuardian && guardians.length < 3) {
      guardians.push({
        id: s.id,
        albumNumber: s.albumNumber,
        name: s.name,
        icon: s.icon,
        tagline: s.tagline,
        photoUrl: s.activePhotoUrl || s.photoUrl,
        percentage: s.percentage,
        extraStars: s.extraStars,
      });
    }
    if (s.watchedCount > 0) podiumCandidates.push(s);
  }

  podiumCandidates.sort(
    (a, b) =>
      b.watchedCount - a.watchedCount ||
      (b.avgUserRating ?? -1) - (a.avgUserRating ?? -1) ||
      b.percentage - a.percentage ||
      a.albumNumber - b.albumNumber
  );

  const topWatchedPodium = podiumCandidates.slice(0, 3).map((s, idx) => ({
    rankPosition: idx + 1,
    id: s.id,
    albumNumber: s.albumNumber,
    name: s.name,
    icon: s.icon,
    tagline: s.tagline,
    photoUrl: s.activePhotoUrl || s.photoUrl,
    watchedCount: s.watchedCount,
    ceiling: s.ceiling,
    avgUserRating: s.avgUserRating,
    percentage: s.percentage,
    extraStars: s.extraStars,
    isDeceased: s.isDeceased,
  }));

  const rpgMeta = resolveRpgLevelMeta(totalWalkXp);
  const recentMoviesActivity = buildRecentMoviesActivity(base, starsPayload, packRows);

  return {
    alamedas: WALK_ALAMEDAS,
    milestones: WALK_MILESTONES,
    directorMilestones: DIRECTOR_WALK_MILESTONES,
    composerMilestones: COMPOSER_WALK_MILESTONES,
    summary: {
      totalStars: starsPayload.length,
      inauguratedCount,
      diamondCount,
      stuckCount,
      pendingPackCount: pendingPacks.length,
      totalWatchedAppearances: base.totalWatchedAppearances,
      totalExtraStars,
      ...rpgMeta,
      topWatchedPodium,
      guardians,
    },
    pendingPacks,
    recentMoviesActivity,
    stars: starsPayload,
  };
}

function toCompactMutationResponse(hydrated: ReturnType<typeof hydrateWalkOfFamePayload>, updatedStarIds: string[]) {
  const idSet = new Set(updatedStarIds);
  return {
    compact: true,
    alamedas: hydrated.alamedas,
    milestones: hydrated.milestones,
    directorMilestones: hydrated.directorMilestones,
    summary: hydrated.summary,
    pendingPacks: hydrated.pendingPacks,
    recentMoviesActivity: hydrated.recentMoviesActivity,
    updatedStars: hydrated.stars.filter((s: any) => idSet.has(s.id)),
  };
}

const ALBUM_STATE_SELECT_SQL = `SELECT star_id, stuck_tier, previous_stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, stuck_at, selected_skin_url, selected_skin_label, custom_skin_url, custom_skin_label, is_full_art, is_favorite_guardian, immortal_aura, signature_movie_id, featured_member_name, claimed_xp_pct, claimed_xp_extra_stars FROM walk_of_fame_album_state`;
const PENDING_PACKS_SELECT_SQL = `SELECT id, star_id, pack_type, from_tier, to_tier, from_pct, to_pct, extra_stars_unlocked, trigger_movie_id, trigger_movie_title, status, created_at FROM walk_of_fame_packs WHERE status = 'pending' ORDER BY created_at DESC, id DESC`;

async function computeWalkOfFameBase(
  forceRefresh: boolean,
  skipExternalFetch = false
): Promise<{
  base: WalkOfFameBaseCache;
  albumRows: any[];
  packRows: any[];
  hasSkippedExternal: boolean;
}> {
  await ensureWalkOfFameTables();

  const shouldFetchPersonCache = forceRefresh || !cachedPersonCacheRows;
  const moviesRes = await query(`
      SELECT
        m.id AS movie_id,
        m.title,
        m.original_title,
        m.release_year,
        m.poster_url,
        m.imdb_rating,
        m.tmdb_id,
        CASE
          WHEN jsonb_typeof(m.raw_api_data->'tmdb'->'credits'->'cast') = 'array' THEN
            COALESCE((
              SELECT jsonb_agg(jsonb_build_object('id', elem->'id', 'character', elem->'character'))
              FROM jsonb_array_elements(m.raw_api_data->'tmdb'->'credits'->'cast') elem
            ), '[]'::jsonb)
          ELSE NULL
        END AS cast_json,
        CASE
          WHEN jsonb_typeof(m.raw_api_data->'tmdb'->'credits'->'crew') = 'array' THEN
            COALESCE((
              SELECT jsonb_agg(jsonb_build_object('id', elem->'id', 'name', elem->'name', 'job', elem->'job', 'department', elem->'department'))
              FROM jsonb_array_elements(m.raw_api_data->'tmdb'->'credits'->'crew') elem
              WHERE lower(COALESCE(elem->>'job', '')) IN ('director', 'writer', 'screenplay', 'story', 'original story', 'characters', 'adaptation')
                 OR lower(COALESCE(elem->>'department', '')) = 'writing'
            ), '[]'::jsonb)
          ELSE NULL
        END AS crew_json,
        COALESCE(
          (SELECT json_agg(DISTINCT d.name) FROM movie_directors md JOIN directors d ON d.id = md.director_id WHERE md.movie_id = m.id),
          '[]'::json
        ) AS db_directors,
        COALESCE(
          (SELECT json_agg(DISTINCT w.name) FROM movie_writers mw JOIN writers w ON w.id = mw.writer_id WHERE mw.movie_id = m.id),
          '[]'::json
        ) AS db_writers,
        COALESCE(
          (SELECT json_agg(DISTINCT c.name) FROM movie_countries mc JOIN countries c ON c.id = mc.country_id WHERE mc.movie_id = m.id),
          '[]'::json
        ) AS db_countries,
        m.runtime,
        m.created_at,
        m.raw_api_data->'tmdb'->'genres' AS genres_json,
        m.raw_api_data->'tmdb'->>'backdrop_path' AS backdrop_path,
        mv.view_id,
        mv.user_rating,
        mv.watched_at,
        mv.month_seen,
        mv.year_seen
      FROM movies m
      LEFT JOIN LATERAL (
        SELECT id AS view_id, user_rating, watched_at, month_seen, year_seen
        FROM movie_views
        WHERE movie_id = m.id
        ORDER BY watched_at DESC NULLS LAST, id DESC
        LIMIT 1
      ) mv ON TRUE
      ORDER BY m.id ASC
    `);
  const cacheRes = shouldFetchPersonCache
    ? await query(
        `SELECT cache_key, tmdb_person_id, profile_json, credits_json, wiki_extract, wiki_thumbnail, updated_at FROM walk_of_fame_person_cache`
      )
    : null;
  const [albumStateRes, packsRes, fandomRes] = await Promise.all([
    query(ALBUM_STATE_SELECT_SQL),
    query(PENDING_PACKS_SELECT_SQL),
    query(`SELECT star_id, fandom_page, fandom_image_url, birth_date_text, death_date_text, works_json, updated_at FROM walk_of_fame_fandom_credits`),
  ]);

  const albumStateSet = new Set<string>(albumStateRes.rows.map((r: any) => String(r.star_id)));
  const fandomByStarId = new Map<string, any>();
  for (const row of fandomRes?.rows || []) {
    fandomByStarId.set(String(row.star_id), row);
  }

  const catalogMovies: CatalogMovieJoined[] = moviesRes.rows.map((r: any) => {
    const title = String(r.title || '');
    const originalTitle = r.original_title ? String(r.original_title) : null;
    const castJson = Array.isArray(r.cast_json) ? r.cast_json : null;
    const crewJson = Array.isArray(r.crew_json) ? r.crew_json : null;
    const dbDirectors = Array.isArray(r.db_directors) ? r.db_directors.map(String) : [];
    const dbWriters = Array.isArray(r.db_writers) ? r.db_writers.map(String) : [];
    const dbCountries = Array.isArray(r.db_countries) ? r.db_countries.map(String) : [];
    const dbRuntime = r.runtime != null && Number.isFinite(Number(r.runtime)) && Number(r.runtime) > 0 ? Number(r.runtime) : null;

    const castIdSet = new Set<number>();
    if (castJson) {
      for (const c of castJson) {
        const cid = Number(c?.id || 0);
        if (cid) castIdSet.add(cid);
      }
    }

    const normDirectors = new Set<string>();
    for (const d of dbDirectors) {
      const n = normalizeLookupText(d);
      if (n) normDirectors.add(n);
    }
    const normWriters = new Set<string>();
    for (const w of dbWriters) {
      const n = normalizeLookupText(w);
      if (n) normWriters.add(n);
    }

    const crewRoleByPid = new Map<number, { directed: boolean; wrote: boolean }>();
    const crewRoleByName = new Map<string, { directed: boolean; wrote: boolean }>();
    if (crewJson) {
      for (const c of crewJson) {
        const pid = Number(c?.id || 0);
        const cname = normalizeLookupText(c?.name);
        const isD = isCrewDirectorJob(String(c?.job || ''));
        const isW = isCrewWriterJob(String(c?.job || ''), String(c?.department || ''));
        if (!isD && !isW) continue;
        if (pid) {
          const prev = crewRoleByPid.get(pid) || { directed: false, wrote: false };
          if (isD) prev.directed = true;
          if (isW) prev.wrote = true;
          crewRoleByPid.set(pid, prev);
        }
        if (cname) {
          const prev = crewRoleByName.get(cname) || { directed: false, wrote: false };
          if (isD) prev.directed = true;
          if (isW) prev.wrote = true;
          crewRoleByName.set(cname, prev);
        }
      }
    }

    return {
      movie_id: Number(r.movie_id),
      title,
      original_title: originalTitle,
      release_year: r.release_year != null ? Number(r.release_year) : null,
      poster_url: r.poster_url ? String(r.poster_url) : null,
      backdrop_path: r.backdrop_path ? String(r.backdrop_path) : null,
      imdb_rating: r.imdb_rating != null && Number.isFinite(Number(r.imdb_rating)) ? Number(r.imdb_rating) : null,
      user_rating: r.user_rating != null && Number.isFinite(Number(r.user_rating)) ? Number(r.user_rating) : null,
      view_id: r.view_id != null ? Number(r.view_id) : null,
      watched_at: r.watched_at ? new Date(r.watched_at).toISOString() : null,
      month_seen: r.month_seen != null ? Number(r.month_seen) : null,
      year_seen: r.year_seen != null ? Number(r.year_seen) : null,
      tmdb_id: r.tmdb_id != null && Number.isFinite(Number(r.tmdb_id)) ? Number(r.tmdb_id) : null,
      cast_json: castJson,
      crew_json: crewJson,
      db_directors: dbDirectors,
      db_writers: dbWriters,
      db_countries: dbCountries,
      runtime: dbRuntime,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
      tmdb_genres: Array.isArray(r.genres_json) ? r.genres_json : null,
      _normTitles: [normalizeLookupText(title), normalizeLookupText(originalTitle)].filter(Boolean),
      cleanTitles: [cleanMovieTitleStr(title), cleanMovieTitleStr(originalTitle)].filter(Boolean),
      _fandomTitleKeys: [normalizeFandomTitleKey(title), normalizeFandomTitleKey(originalTitle)].filter(Boolean),
      _castIdSet: castIdSet,
      _normDirectors: normDirectors,
      _normWriters: normWriters,
      _crewRoleByPid: crewRoleByPid,
      _crewRoleByName: crewRoleByName,
    };
  });

  let cacheMap: Map<string, any>;
  if (cacheRes) {
    cacheMap = new Map<string, any>();
    for (const row of cacheRes.rows) {
      cacheMap.set(String(row.cache_key), row);
    }
    cachedPersonCacheRows = cacheMap;
  } else {
    cacheMap = cachedPersonCacheRows!;
  }

  // Enrich all lead stars + group members with bounded concurrency
  const lookupJobs: Array<{ cacheKey: string; searchQuery: string; wikiTitle: string; starKind: WalkStarKind; tmdbId?: number }> = [];
  for (const star of WALK_OF_FAME_STARS) {
    lookupJobs.push({
      cacheKey: star.id,
      searchQuery: star.searchQuery,
      wikiTitle: star.wikiTitle,
      starKind: star.kind,
      tmdbId: star.tmdbId,
    });
    if (Array.isArray(star.groupMembers)) {
      for (const gm of star.groupMembers) {
        lookupJobs.push({
          cacheKey: `${star.id}::${normalizeLookupText(gm.name).replace(/\s+/g, '_')}`,
          searchQuery: gm.searchQuery,
          wikiTitle: gm.wikiTitle,
          starKind:
            star.kind === 'director'
              ? 'director'
              : star.kind === 'composer'
              ? 'composer'
              : 'actor',
          tmdbId: gm.tmdbId,
        });
      }
    }
  }

  const resolvedWrapped = await runInChunks(lookupJobs, 3, (job) =>
    resolvePersonMetadata(
      job.cacheKey,
      job.searchQuery,
      job.wikiTitle,
      cacheMap,
      forceRefresh,
      job.starKind,
      job.tmdbId,
      skipExternalFetch
    )
  );
  const hasSkippedExternal = resolvedWrapped.some((w) => w.skippedExternal);
  const resolvedList = resolvedWrapped.map((w) => w.result);
  const skippedByKey = new Map<string, boolean>();
  for (const w of resolvedWrapped) {
    skippedByKey.set(w.result.cacheKey, Boolean(w.skippedExternal));
  }
  const verifiedCreditsSet = new Set<string>();

  const resolvedByKey = new Map<string, PersonLookupResult>();
  const allCreditTmdbIds: number[] = [];
  for (const item of resolvedList) {
    for (const c of item.credits) {
      if (!c._normTitles) {
        c._normTitles = [normalizeLookupText(c.title), normalizeLookupText(c.original_title)].filter(Boolean);
      }
      if (c.id) allCreditTmdbIds.push(Number(c.id));
    }
    resolvedByKey.set(item.cacheKey, item);
  }
  const catalogTmdbIds = catalogMovies.map((m) => m.tmdb_id).filter(Boolean) as number[];
  const recentMovies: WalkRecentMovieMeta[] = [...catalogMovies]
    .sort((a, b) => {
      const timeA = new Date(a.created_at || a.watched_at || 0).getTime() || 0;
      const timeB = new Date(b.created_at || b.watched_at || 0).getTime() || 0;
      if (timeB !== timeA) return timeB - timeA;
      return b.movie_id - a.movie_id;
    })
    .slice(0, 3)
    .map((m, idx) => ({
      orderIndex: idx + 1,
      movieId: m.movie_id,
      tmdbId: m.tmdb_id ?? null,
      title: m.title,
      originalTitle: m.original_title,
      releaseYear: m.release_year,
      posterUrl: m.poster_url,
      backdropUrl: m.backdrop_path ? `${TMDB_IMG_W500}${m.backdrop_path}` : null,
      userRating: m.user_rating,
      imdbRating: m.imdb_rating,
      watchedAt: m.watched_at,
      createdAt: m.created_at,
    }));
  const recentMovieIdSet = new Set<number>(recentMovies.map((m) => m.movieId));
  const walkTmdbMetaMap = await getCachedTmdbMetaMap([...allCreditTmdbIds, ...catalogTmdbIds]).catch(
    () => new Map<number, TmdbMovieMetaEntry>()
  );

  const internalById = new Map<string, WalkStarInternalMeta>();
  const baseStars = WALK_OF_FAME_STARS.map((star: WalkStarDefinition) => {
    const primary = resolvedByKey.get(star.id)!;
    const curatedReqs = getCuratedMoviesForStar(star.id);

    const groupResolved = (star.groupMembers || []).map((gm) => ({
      def: gm,
      resolved: resolvedByKey.get(`${star.id}::${normalizeLookupText(gm.name).replace(/\s+/g, '_')}`),
    }));

    const seenCreditIds = new Set<number>();
    const combinedCredits: CachedPersonCredit[] = [];
    const creditByTmdbId = new Map<number, CachedPersonCredit>();
    const pushCredit = (c: CachedPersonCredit) => {
      const cid = Number(c?.id || 0);
      if (!cid || seenCreditIds.has(cid)) return;
      seenCreditIds.add(cid);
      combinedCredits.push(c);
      creditByTmdbId.set(cid, c);
    };
    for (const c of primary.credits) pushCredit(c);
    const personIds = new Set<number>();
    if (primary.profile.tmdbId) personIds.add(primary.profile.tmdbId);
    for (const g of groupResolved) {
      if (g.resolved?.profile?.tmdbId) personIds.add(g.resolved.profile.tmdbId);
      if (Array.isArray(g.resolved?.credits)) {
        for (const c of g.resolved!.credits) pushCredit(c);
      }
    }
    if (star.kind === 'group' || groupResolved.length > 0) {
      combinedCredits.sort((a, b) => {
        const scoreA = a.popularity * 2 + Math.min(2000, a.vote_count) * 0.03;
        const scoreB = b.popularity * 2 + Math.min(2000, b.vote_count) * 0.03;
        return scoreB - scoreA;
      });
    }

    const creditMovieIds = seenCreditIds;
    const groupCreditIdSets = groupResolved.map((g) => {
      const mCredits = Array.isArray(g.resolved?.credits) ? g.resolved!.credits : [];
      const mCreditById = new Map<number, CachedPersonCredit>();
      for (const c of mCredits) {
        const cid = Number(c?.id || 0);
        if (cid && !mCreditById.has(cid)) mCreditById.set(cid, c);
      }
      return {
        g,
        mPid: g.resolved?.profile?.tmdbId ? Number(g.resolved.profile.tmdbId) : null,
        mCredits,
        mCreditIds: new Set(mCredits.map((c) => Number(c.id))),
        mCreditById,
      };
    });

    const resolveMemberNamesForMovie = (movie: CatalogMovieJoined, fromCurated: boolean): string[] => {
      if (groupResolved.length === 0) return [];
      const names: string[] = [];
      const normMovieTitles =
        movie._normTitles || [normalizeLookupText(movie.title), normalizeLookupText(movie.original_title)].filter(Boolean);
      for (const entry of groupCreditIdSets) {
        if (!entry.g.resolved) continue;
        const hitByTmdb = Boolean(movie.tmdb_id && entry.mCreditIds.has(Number(movie.tmdb_id)));
        const hitByCast = Boolean(
          entry.mPid &&
            (movie._castIdSet
              ? movie._castIdSet.has(entry.mPid)
              : Array.isArray(movie.cast_json) && movie.cast_json.some((c: any) => Number(c?.id) === entry.mPid))
        );
        const hitByTitle =
          !hitByTmdb &&
          !hitByCast &&
          normMovieTitles.length > 0 &&
          entry.mCredits.some((c) => {
            if (movie.release_year && c.release_year && Math.abs(c.release_year - movie.release_year) > 1) {
              return false;
            }
            const cTitles =
              c._normTitles || [normalizeLookupText(c.title), normalizeLookupText(c.original_title)].filter(Boolean);
            return cTitles.some((t) => normMovieTitles.includes(t));
          });
        if (hitByTmdb || hitByCast || hitByTitle) {
          names.push(entry.g.def.name);
        }
      }
      if (names.length === 0 && fromCurated) {
        return groupResolved.map((g) => g.def.name);
      }
      return names;
    };

    const resolveGroupMetaForCredit = (
      creditId: number | null | undefined,
      titleOrPatterns: string[],
      year?: number | null,
      excludePatterns: string[] = []
    ): { memberNames: string[]; combinedCharacter: string | null } => {
      if (groupCreditIdSets.length === 0) return { memberNames: [], combinedCharacter: null };
      const names: string[] = [];
      const chars: string[] = [];
      const normTargets = titleOrPatterns.map(normalizeLookupText).filter(Boolean);
      const normExcludes = excludePatterns.map(normalizeLookupText).filter(Boolean);
      for (const entry of groupCreditIdSets) {
        if (!entry.g.resolved) continue;
        let matchedCredit: CachedPersonCredit | undefined;
        if (creditId && entry.mCreditIds.has(Number(creditId))) {
          matchedCredit = entry.mCredits.find((c) => Number(c.id) === Number(creditId));
        } else if (normTargets.length > 0) {
          matchedCredit = entry.mCredits.find((c) => {
            if (year && c.release_year && Math.abs(c.release_year - year) > 1) return false;
            const cTitles =
              c._normTitles || [normalizeLookupText(c.title), normalizeLookupText(c.original_title)].filter(Boolean);
            if (normExcludes.some((ex) => cTitles.some((t) => t.includes(ex)))) return false;
            return normTargets.some((p) => cTitles.some((t) => t === p || t.includes(p)));
          });
        }
        if (matchedCredit) {
          names.push(entry.g.def.name);
          if (matchedCredit.character && !chars.includes(matchedCredit.character)) {
            chars.push(matchedCredit.character);
          }
        }
      }
      return {
        memberNames: names,
        combinedCharacter: chars.length > 0 ? chars.join(' & ') : null,
      };
    };

    const resolveGroupWatchedCharacter = (movie: CatalogMovieJoined, fallbackChar: string | null): string | null => {
      if (groupCreditIdSets.length === 0) return fallbackChar;
      const chars: string[] = [];
      const mNormTitles =
        movie._normTitles || [normalizeLookupText(movie.title), normalizeLookupText(movie.original_title)].filter(Boolean);
      for (const entry of groupCreditIdSets) {
        if (!entry.g.resolved) continue;
        let ch: string | null = null;
        if (movie.tmdb_id && entry.mCreditIds.has(Number(movie.tmdb_id))) {
          ch = entry.mCredits.find((c) => Number(c.id) === Number(movie.tmdb_id))?.character || null;
        }
        if (!ch && entry.mPid && Array.isArray(movie.cast_json)) {
          ch = movie.cast_json.find((c: any) => Number(c?.id) === entry.mPid)?.character || null;
        }
        if (!ch && mNormTitles.length > 0) {
          ch =
            entry.mCredits.find((c) => {
              if (movie.release_year && c.release_year && Math.abs(c.release_year - movie.release_year) > 1) {
                return false;
              }
              const cTitles =
                c._normTitles || [normalizeLookupText(c.title), normalizeLookupText(c.original_title)].filter(Boolean);
              return cTitles.some((t) => mNormTitles.includes(t));
            })?.character || null;
        }
        if (ch && !chars.includes(ch)) chars.push(ch);
      }
      return chars.length > 0 ? chars.join(' & ') : fallbackChar;
    };

    // 1. Curated list matching (guarantees compatibility with catalog entries, dubladores & directors)
    const isBrazilianDublador =
      star.kind === 'dublador' && String(star.nationalityCode || '').toLowerCase() === 'br';
    const fandomRow = isBrazilianDublador ? fandomByStarId.get(star.id) || null : null;
    const fandomWorks: FandomWorkCandidate[] = Array.isArray(fandomRow?.works_json)
      ? fandomRow.works_json
      : [];
    const matchedCatalogIds = new Set<number>();
    const matchedCatalogMovies: CatalogMovieJoined[] = [];
    const watchedFilms: any[] = [];
    const pendingFilms: any[] = [];
    const starNameCandidates = [
      star.name,
      star.searchQuery,
      primary.profile.name,
      ...(star.groupMembers || []).flatMap((gm) => [gm.name, gm.searchQuery]),
    ].filter(Boolean);
    const starNormNames = new Set(starNameCandidates.map(normalizeLookupText).filter(Boolean));

    for (const req of curatedReqs) {
      const hit = catalogMovies.find((m) => {
        if (matchedCatalogIds.has(m.movie_id) || !matchCuratedCandidate(m, req)) return false;
        if (star.kind === 'director') {
          const checkRole = resolveDirectorRoleForCatalogMovie(
            m,
            personIds,
            starNameCandidates,
            combinedCredits,
            creditByTmdbId,
            starNormNames
          );
          const hasCrewMetadata = Boolean(
            (m.db_directors && m.db_directors.length > 0) ||
              (m.db_writers && m.db_writers.length > 0) ||
              (Array.isArray(m.crew_json) && m.crew_json.length > 0)
          );
          if (!checkRole.matched && hasCrewMetadata) return false;
        }
        return true;
      });
      if (hit) {
        matchedCatalogIds.add(hit.movie_id);
        matchedCatalogMovies.push(hit);
        const creditMatch = hit.tmdb_id ? creditByTmdbId.get(Number(hit.tmdb_id)) || null : null;
        let roleType: 'both' | 'director' | 'writer' | 'composer' | null = null;
        let dirRoleType: 'both' | 'director' | 'writer' = 'director';
        if (star.kind === 'director') {
          const dirInfo = resolveDirectorRoleForCatalogMovie(
            hit,
            personIds,
            starNameCandidates,
            combinedCredits,
            creditByTmdbId,
            starNormNames
          );
          const candidateRole = req.roleType || dirInfo.roleType || creditMatch?.roleType || 'director';
          dirRoleType =
            candidateRole === 'both' || candidateRole === 'director' || candidateRole === 'writer'
              ? candidateRole
              : 'director';
          roleType = dirRoleType;
        } else if (star.kind === 'composer') {
          roleType = creditMatch?.roleType || 'composer';
        }
        const char =
          star.kind === 'director'
            ? req.character || formatDirectorRoleLabel(dirRoleType)
            : star.kind === 'composer'
            ? req.character || creditMatch?.character || '🎼 Trilha Sonora Original'
            : req.character ||
              resolveGroupWatchedCharacter(
                hit,
                findCharacterForCatalogMovie(hit, combinedCredits, personIds, creditByTmdbId)
              );
        const rawBd = hit.backdrop_path || creditMatch?.backdrop_path || null;
        const hitMeta = hit.tmdb_id ? walkTmdbMetaMap.get(Number(hit.tmdb_id)) : undefined;
        const hitRuntime = hit.runtime ?? hitMeta?.runtime ?? null;
        const hitCountries = hit.db_countries?.length ? hit.db_countries : hitMeta?.countries || [];
        watchedFilms.push({
          movieId: hit.movie_id,
          tmdbId: hit.tmdb_id ?? null,
          title: hit.title,
          originalTitle: hit.original_title,
          releaseYear: hit.release_year,
          runtime: hitRuntime,
          isShort: Boolean((hitRuntime != null && hitRuntime > 0 && hitRuntime <= 40) || hitMeta?.isShort),
          countries: hitCountries,
          posterUrl: hit.poster_url,
          backdropUrl: rawBd ? `${TMDB_IMG_W500}${rawBd}` : null,
          userRating: hit.user_rating,
          imdbRating: hit.imdb_rating,
          viewId: hit.view_id,
          watchedAt: hit.watched_at,
          monthSeen: hit.month_seen,
          yearSeen: hit.year_seen,
          character: char,
          roleType,
          memberNames:
            Array.isArray(req.memberNames) && req.memberNames.length > 0
              ? req.memberNames
              : resolveMemberNamesForMovie(hit, true),
          source: 'curated',
        });
      } else {
        const enriched = findPosterForCuratedReq(req, combinedCredits);
        const pendingGroupMeta = resolveGroupMetaForCredit(
          enriched.tmdbId,
          req.patterns || [req.name],
          req.year,
          req.exclude || []
        );
        const pendingMembers =
          Array.isArray(req.memberNames) && req.memberNames.length > 0
            ? req.memberNames
            : pendingGroupMeta.memberNames;
        const safePendingDirRole: 'both' | 'director' | 'writer' =
          enriched.roleType === 'both' || enriched.roleType === 'director' || enriched.roleType === 'writer'
            ? enriched.roleType
            : 'director';
        const pendMeta = enriched.tmdbId ? walkTmdbMetaMap.get(Number(enriched.tmdbId)) : undefined;
        pendingFilms.push({
          tmdbId: enriched.tmdbId ?? null,
          title: req.name,
          releaseYear: enriched.tmdbYear,
          runtime: pendMeta?.runtime ?? null,
          isShort: Boolean(pendMeta?.isShort),
          countries: pendMeta?.countries || [],
          posterUrl: enriched.posterUrl,
          imdbRating: enriched.imdbRating,
          character:
            star.kind === 'director'
              ? req.character || formatDirectorRoleLabel(safePendingDirRole)
              : req.character || pendingGroupMeta.combinedCharacter || enriched.character,
          roleType:
            star.kind === 'director'
              ? safePendingDirRole
              : star.kind === 'composer'
                ? 'composer'
                : null,
          memberNames: pendingMembers,
          source: 'curated',
        });
      }
    }

    // 2. Dynamic TMDB matching (actors/groups via cast, directors via director/writer crew)
    if (star.kind === 'director') {
      for (const m of catalogMovies) {
        if (matchedCatalogIds.has(m.movie_id)) continue;
        const dirInfo = resolveDirectorRoleForCatalogMovie(
          m,
          personIds,
          starNameCandidates,
          combinedCredits,
          creditByTmdbId,
          starNormNames
        );
        if (!dirInfo.matched || !dirInfo.roleType) continue;

        matchedCatalogIds.add(m.movie_id);
        matchedCatalogMovies.push(m);
        const creditMatch = m.tmdb_id ? creditByTmdbId.get(Number(m.tmdb_id)) || null : null;
        const rawBd = m.backdrop_path || creditMatch?.backdrop_path || null;
        const mMeta = m.tmdb_id ? walkTmdbMetaMap.get(Number(m.tmdb_id)) : undefined;
        const mRuntime = m.runtime ?? mMeta?.runtime ?? null;
        const mCountries = m.db_countries?.length ? m.db_countries : mMeta?.countries || [];
        const dirMemberNames: string[] = [];
        for (const entry of groupCreditIdSets) {
          if (!entry.g.resolved) continue;
          const mPids = new Set<number>(entry.mPid ? [entry.mPid] : []);
          const mCheck = resolveDirectorRoleForCatalogMovie(
            m,
            mPids,
            [entry.g.def.name],
            entry.mCredits,
            entry.mCreditById
          );
          if (mCheck.matched) dirMemberNames.push(entry.g.def.name);
        }
        watchedFilms.push({
          movieId: m.movie_id,
          tmdbId: m.tmdb_id ?? null,
          title: m.title,
          originalTitle: m.original_title,
          releaseYear: m.release_year,
          runtime: mRuntime,
          isShort: Boolean((mRuntime != null && mRuntime > 0 && mRuntime <= 40) || mMeta?.isShort),
          countries: mCountries,
          posterUrl: m.poster_url,
          backdropUrl: rawBd ? `${TMDB_IMG_W500}${rawBd}` : null,
          userRating: m.user_rating,
          imdbRating: m.imdb_rating,
          viewId: m.view_id,
          watchedAt: m.watched_at,
          monthSeen: m.month_seen,
          yearSeen: m.year_seen,
          character: formatDirectorRoleLabel(dirInfo.roleType),
          roleType: dirInfo.roleType,
          memberNames: dirMemberNames,
          source: 'tmdb_crew',
        });
      }
    } else if (!isBrazilianDublador) {
      for (const m of catalogMovies) {
        if (matchedCatalogIds.has(m.movie_id)) continue;
        const matchViaTmdbId = Boolean(m.tmdb_id && creditMovieIds.has(m.tmdb_id));
        let matchViaRawCast = false;
        if (star.kind !== 'composer') {
          if (personIds.size > 0 && m._castIdSet) {
            for (const pid of personIds) {
              if (m._castIdSet.has(pid)) {
                matchViaRawCast = true;
                break;
              }
            }
          } else if (Array.isArray(m.cast_json) && personIds.size > 0) {
            matchViaRawCast = m.cast_json.some((c: any) => personIds.has(Number(c?.id)));
          }
        }

        if (matchViaTmdbId || matchViaRawCast) {
          matchedCatalogIds.add(m.movie_id);
          matchedCatalogMovies.push(m);
          const creditMatch = m.tmdb_id ? creditByTmdbId.get(Number(m.tmdb_id)) || null : null;
          const char =
            star.kind === 'composer'
              ? creditMatch?.character || '🎼 Trilha Sonora Original'
              : resolveGroupWatchedCharacter(
                  m,
                  findCharacterForCatalogMovie(m, combinedCredits, personIds, creditByTmdbId)
                );
          const rawBd = m.backdrop_path || creditMatch?.backdrop_path || null;
          const mMeta = m.tmdb_id ? walkTmdbMetaMap.get(Number(m.tmdb_id)) : undefined;
          const mRuntime = m.runtime ?? mMeta?.runtime ?? null;
          const mCountries = m.db_countries?.length ? m.db_countries : mMeta?.countries || [];
          watchedFilms.push({
            movieId: m.movie_id,
            tmdbId: m.tmdb_id ?? null,
            title: m.title,
            originalTitle: m.original_title,
            releaseYear: m.release_year,
            runtime: mRuntime,
            isShort: Boolean((mRuntime != null && mRuntime > 0 && mRuntime <= 40) || mMeta?.isShort),
            countries: mCountries,
            posterUrl: m.poster_url,
            backdropUrl: rawBd ? `${TMDB_IMG_W500}${rawBd}` : null,
            userRating: m.user_rating,
            imdbRating: m.imdb_rating,
            viewId: m.view_id,
            watchedAt: m.watched_at,
            monthSeen: m.month_seen,
            yearSeen: m.year_seen,
            character: char,
            roleType: star.kind === 'composer' ? creditMatch?.roleType || 'composer' : null,
            memberNames: resolveMemberNamesForMovie(m, false),
            source: star.kind === 'composer' ? 'tmdb_crew' : 'tmdb_cast',
          });
        }
      }
    } else if (isBrazilianDublador && fandomWorks.length > 0) {
      const fandomWorksByKey = new Map<string, Array<{ work: FandomWorkCandidate; idx: number }>>();
      for (let idx = 0; idx < fandomWorks.length; idx++) {
        const w = fandomWorks[idx];
        for (const p of w.patterns || []) {
          if (!p) continue;
          const bucket = fandomWorksByKey.get(p);
          if (bucket) bucket.push({ work: w, idx });
          else fandomWorksByKey.set(p, [{ work: w, idx }]);
        }
      }

      const isCuratedExcluded = (m: CatalogMovieJoined) =>
        curatedReqs.some(
          (req) =>
            Array.isArray(req.exclude) &&
            req.exclude.length > 0 &&
            (req.patterns || []).some((p) =>
              (m._normTitles || []).some((t) => t.includes(normalizeLookupText(p)))
            ) &&
            !matchCuratedCandidate(m, req)
        );

      for (const m of catalogMovies) {
        if (matchedCatalogIds.has(m.movie_id) || isCuratedExcluded(m)) continue;
        let bestHit: { work: FandomWorkCandidate; idx: number } | null = null;
        for (const k of m._fandomTitleKeys || []) {
          const candidates = fandomWorksByKey.get(k);
          if (!candidates) continue;
          for (const cand of candidates) {
            if (bestHit && cand.idx >= bestHit.idx) continue;
            if (matchesFandomWorkStrictly(m, cand.work)) {
              bestHit = cand;
            }
          }
        }
        const fHit = bestHit?.work;
        if (!fHit) continue;

        matchedCatalogIds.add(m.movie_id);
        matchedCatalogMovies.push(m);
        const fMeta = m.tmdb_id ? walkTmdbMetaMap.get(Number(m.tmdb_id)) : undefined;
        const fRuntime = m.runtime ?? fMeta?.runtime ?? null;
        const fCountries = m.db_countries?.length ? m.db_countries : fMeta?.countries || [];
        watchedFilms.push({
          movieId: m.movie_id,
          tmdbId: m.tmdb_id ?? null,
          title: m.title,
          originalTitle: m.original_title,
          releaseYear: m.release_year,
          runtime: fRuntime,
          isShort: Boolean((fRuntime != null && fRuntime > 0 && fRuntime <= 40) || fMeta?.isShort),
          countries: fCountries,
          posterUrl: m.poster_url,
          backdropUrl: m.backdrop_path ? `${TMDB_IMG_W500}${m.backdrop_path}` : null,
          userRating: m.user_rating,
          imdbRating: m.imdb_rating,
          viewId: m.view_id,
          watchedAt: m.watched_at,
          monthSeen: m.month_seen,
          yearSeen: m.year_seen,
          character: fHit.character || '🎙️ Dublagem BR (API Fandom)',
          roleType: null,
          memberNames:
            Array.isArray((fHit as any).memberNames) && (fHit as any).memberNames.length > 0
              ? (fHit as any).memberNames
              : resolveMemberNamesForMovie(m, true),
          source: 'fandom_api',
        });
      }
    }

    // Preenche filmes pendentes notáveis do TMDB quando a curadoria estiver vazia ou curta
    // (mantém apenas lista curada para dubladores brasileiros, pois o TMDB traz apenas o elenco original)
    if (!isBrazilianDublador && (star.kind !== 'director' || curatedReqs.length === 0) && pendingFilms.length < 10) {
      const seenPendingNorm = new Set([
        ...pendingFilms.map((p) => normalizeLookupText(p.title)),
        ...watchedFilms.map((w) => normalizeLookupText(w.title)),
        ...watchedFilms.map((w) => normalizeLookupText(w.originalTitle)),
      ]);
      for (const minVotes of [80, 15, 0]) {
        if (minVotes === 0 && pendingFilms.length >= 6) break;
        for (const c of combinedCredits) {
          if (pendingFilms.length >= (minVotes === 0 ? 6 : 12)) break;
          const norm = normalizeLookupText(c.title);
          if (!norm || seenPendingNorm.has(norm)) continue;
          if (!c.poster_path || c.vote_count < minVotes) continue;
          const cMeta = c.id ? walkTmdbMetaMap.get(Number(c.id)) : undefined;
          if (
            cMeta?.isSpecialOrVideo ||
            isLikelySpecialOrVideoRaw({
              title: c.title,
              original_title: c.original_title,
              genre_ids: c.genre_ids,
            })
          ) {
            continue;
          }
          seenPendingNorm.add(norm);
          const creditGroupMeta = resolveGroupMetaForCredit(
            c.id,
            [c.title, c.original_title].filter(Boolean),
            c.release_year
          );
          pendingFilms.push({
            tmdbId: c.id ? Number(c.id) : null,
            title: c.title,
            releaseYear: c.release_year,
            runtime: cMeta?.runtime ?? null,
            isShort: Boolean(cMeta?.isShort),
            countries: cMeta?.countries || [],
            posterUrl: `${TMDB_IMG_W342}${c.poster_path}`,
            imdbRating: c.vote_average ? Number(Number(c.vote_average).toFixed(1)) : null,
            character:
              star.kind === 'director'
                ? c.character || null
                : creditGroupMeta.combinedCharacter || c.character || null,
            roleType: star.kind === 'director' ? c.roleType || 'director' : null,
            memberNames: creditGroupMeta.memberNames,
            source: 'tmdb_credit',
          });
        }
        if (pendingFilms.length >= 10) break;
      }
    } else if (isBrazilianDublador && fandomWorks.length > 0 && pendingFilms.length < 10) {
      const seenPendingNorm = new Set([
        ...pendingFilms.map((p) => normalizeLookupText(p.title)),
        ...watchedFilms.map((w) => normalizeLookupText(w.title)),
        ...watchedFilms.map((w) => normalizeLookupText(w.originalTitle)),
      ]);
      const prioritizedFandomWorks = [
        ...fandomWorks.filter(
          (w) => !/(s[eé]rie|anime|desenho|dorama|novela|game|jogo|youtub|alcateia|bdn|vera cruz)/i.test(w.section || '')
        ),
        ...fandomWorks,
      ];
      for (const w of prioritizedFandomWorks) {
        if (pendingFilms.length >= 12) break;
        const rawTitle = String(w.name || '').replace(/\s*\(\d{4}\)\s*$/, '').trim();
        const norm = normalizeLookupText(rawTitle);
        if (!norm || seenPendingNorm.has(norm)) continue;
        seenPendingNorm.add(norm);
        pendingFilms.push({
          title: rawTitle,
          releaseYear: w.year ?? null,
          posterUrl: null,
          imdbRating: null,
          character: w.character || null,
          roleType: null,
          memberNames: Array.isArray((w as any).memberNames) ? (w as any).memberNames : [],
          source: 'fandom_api',
        });
      }
    }

    watchedFilms.sort((a, b) => {
      const rA = a.userRating ?? -1;
      const rB = b.userRating ?? -1;
      if (rB !== rA) return rB - rA;
      return (b.releaseYear || 0) - (a.releaseYear || 0);
    });

    const curatedCount = curatedReqs.length;
    const tmdbFeatureTotal = primary.profile.tmdbTotalFeatureCount || curatedCount || 20;
    const uniqueCombinedCount = seenCreditIds.size;

    let ceiling = 20;
    let isNewEraVisionary = false;
    let directorTier: 'visionario_7' | 'autor_8' | 'mestre_12' | null = null;
    let directorStats: {
      bothCount: number;
      directedOnlyCount: number;
      writtenOnlyCount: number;
      totalDirectedWatched: number;
      totalWrittenWatched: number;
      careerBothCount: number;
      careerDirectedOnlyCount: number;
      careerWrittenOnlyCount: number;
      careerTotalFilms: number;
      ceilingTierLabel: string;
    } | null = null;

    if (star.kind === 'director') {
      const bothCount = watchedFilms.filter((f) => f.roleType === 'both').length;
      const directedOnlyCount = watchedFilms.filter((f) => f.roleType === 'director').length;
      const writtenOnlyCount = watchedFilms.filter((f) => f.roleType === 'writer').length;
      const seenCareerNorm = new Set<string>();
      const careerPool: any[] = [];
      for (const f of [...watchedFilms, ...pendingFilms]) {
        const key = normalizeLookupText(f.title);
        if (!key || seenCareerNorm.has(key)) continue;
        seenCareerNorm.add(key);
        careerPool.push(f);
      }
      const careerBothCount = careerPool.filter((f) => f.roleType === 'both').length;
      const careerDirectedOnlyCount = careerPool.filter((f) => f.roleType === 'director').length;
      const careerWrittenOnlyCount = careerPool.filter((f) => f.roleType === 'writer').length;
      const effectiveDirectorPool = Math.max(
        watchedFilms.length,
        curatedCount > 0 ? curatedCount : Math.max(careerPool.length, tmdbFeatureTotal)
      );

      if (
        star.isNewEraVisionary ||
        (!star.ceilingOverride && effectiveDirectorPool <= 7) ||
        (typeof star.ceilingOverride === 'number' && star.ceilingOverride <= 7)
      ) {
        isNewEraVisionary = true;
        ceiling = star.ceilingOverride || Math.max(4, Math.min(7, effectiveDirectorPool || 6));
        directorTier = 'visionario_7';
      } else if (
        (typeof star.ceilingOverride === 'number' && star.ceilingOverride <= 9) ||
        (!star.ceilingOverride && effectiveDirectorPool <= 10)
      ) {
        isNewEraVisionary = false;
        ceiling = star.ceilingOverride || 8;
        directorTier = 'autor_8';
      } else {
        isNewEraVisionary = false;
        ceiling = star.ceilingOverride || 12;
        directorTier = 'mestre_12';
      }

      directorStats = {
        bothCount,
        directedOnlyCount,
        writtenOnlyCount,
        totalDirectedWatched: bothCount + directedOnlyCount,
        totalWrittenWatched: bothCount + writtenOnlyCount,
        careerBothCount,
        careerDirectedOnlyCount,
        careerWrittenOnlyCount,
        careerTotalFilms: effectiveDirectorPool,
        ceilingTierLabel: isNewEraVisionary
          ? 'Estrela em Ascensão (Rank X → X++)'
          : ceiling <= 8
          ? 'Autor Consolidado (Teto 8)'
          : `Mestre Consagrado (Teto ${ceiling})`,
      };
    } else {
      // Regra geral retroativa: respeita teto calibrado explícito (ex.: 6..25); caso contrário, dubladores BR -> 25 | JP/US -> 15 | atores -> por pool
      const isForeignDublador = star.kind === 'dublador' && !isBrazilianDublador;
      const effectiveFilmPool = isBrazilianDublador
        ? curatedCount || 15
        : star.kind === 'dublador'
        ? Math.max(curatedCount || 15, tmdbFeatureTotal)
        : star.kind === 'group'
        ? Math.max(curatedCount, uniqueCombinedCount)
        : tmdbFeatureTotal;
      const hasExplicitCeiling =
        typeof star.ceilingOverride === 'number' &&
        Number.isFinite(star.ceilingOverride) &&
        star.ceilingOverride >= 4 &&
        star.ceilingOverride <= 40;
      ceiling = hasExplicitCeiling
        ? Number(star.ceilingOverride)
        : isBrazilianDublador
        ? 25
        : isForeignDublador
        ? 15
        : effectiveFilmPool <= 20
        ? 10
        : effectiveFilmPool <= 28
        ? 15
        : 20;
    }

    const isDirector = star.kind === 'director';
    const isDublador = star.kind === 'dublador';
    const isComposer = star.kind === 'composer';
    const isCouple = star.alameda === 'casais';
    const isCollectivePrototype = isCollectiveUnitPrototypeStar(star);
    const progress = resolveWalkMilestones(
      watchedFilms.length,
      ceiling,
      isDirector,
      isNewEraVisionary,
      isComposer,
      isCouple,
      isCollectivePrototype
    );
    const effectiveBirthday =
      primary.profile.birthday || parseBrazilianDateTextToIso(fandomRow?.birth_date_text);
    const effectiveDeathday =
      primary.profile.deathday || parseBrazilianDateTextToIso(fandomRow?.death_date_text);
    const ageMeta = calculateAgeMetadata(
      effectiveBirthday,
      effectiveDeathday,
      Boolean(star.isPosthumous || fandomRow?.death_date_text)
    );

    const ratedFilms = watchedFilms.filter((f) => typeof f.userRating === 'number');
    const avgUserRating =
      ratedFilms.length > 0
        ? Number((ratedFilms.reduce((sum, f) => sum + f.userRating, 0) / ratedFilms.length).toFixed(1))
        : null;
    const imdbRatedFilms = watchedFilms.filter((f) => typeof f.imdbRating === 'number' && Number(f.imdbRating) > 0);
    const avgImdbRating =
      imdbRatedFilms.length > 0
        ? Number(
            (imdbRatedFilms.reduce((sum, f) => sum + Number(f.imdbRating), 0) / imdbRatedFilms.length).toFixed(1)
          )
        : null;
    const topUserFilm = ratedFilms.length > 0 ? ratedFilms[0] : watchedFilms[0] || null;
    const worstUserFilm = ratedFilms.length > 0 ? ratedFilms[ratedFilms.length - 1] : null;
    const watchedFilmById = new Map<number, any>(watchedFilms.map((f) => [Number(f.movieId), f]));

    let composerStats: {
      catalogAvg: number | null;
      composerAvg: number | null;
      ratingDelta: number | null;
      collaborations: Array<{ director: string; count: number; avgRating: number | null; titles: string[] }>;
      genreChannels: Array<{
        genre: string;
        watchedCount: number;
        careerCount: number;
        avgRating: number | null;
        topTitle: string | null;
        topRating: number | null;
        sharePct: number;
      }>;
      careerStartYear: number | null;
      careerEndYear: number | null;
      topWatchedScore: { title: string; releaseYear: number | null; userRating: number | null } | null;
    } | null = null;
    if (star.kind === 'composer') {
      const ratedAllCatalog = catalogMovies.filter((cm) => typeof cm.user_rating === 'number');
      const catalogAvg =
        ratedAllCatalog.length > 0
          ? Number(
              (
                ratedAllCatalog.reduce((acc, cm) => acc + Number(cm.user_rating || 0), 0) /
                ratedAllCatalog.length
              ).toFixed(1)
            )
          : null;
      const ratingDelta =
        avgUserRating !== null && catalogAvg !== null
          ? Number((avgUserRating - catalogAvg).toFixed(1))
          : null;

      const collabMap = new Map<string, { director: string; count: number; ratings: number[]; titles: string[] }>();
      const careerGenreCountMap = new Map<string, number>();
      for (const cc of combinedCredits) {
        for (const gid of cc.genre_ids || []) {
          const gLabel = TMDB_GENRE_NAMES[Number(gid)];
          if (gLabel) {
            careerGenreCountMap.set(gLabel, (careerGenreCountMap.get(gLabel) || 0) + 1);
          }
        }
      }

      const genreMap = new Map<
        string,
        { genre: string; watchedCount: number; ratings: number[]; topTitle: string | null; topRating: number }
      >();
      for (const m of matchedCatalogMovies) {
        const dirSet = new Set<string>();
        for (const d of m.db_directors || []) {
          if (d && String(d).trim()) dirSet.add(String(d).trim());
        }
        if (dirSet.size === 0 && Array.isArray(m.crew_json)) {
          for (const c of m.crew_json) {
            if (isCrewDirectorJob(String(c?.job || '')) && c?.name) {
              dirSet.add(String(c.name).trim());
            }
          }
        }
        for (const dirName of dirSet) {
          const entry = collabMap.get(dirName) || { director: dirName, count: 0, ratings: [], titles: [] };
          entry.count += 1;
          if (m.title && !entry.titles.includes(m.title)) entry.titles.push(m.title);
          if (typeof m.user_rating === 'number') entry.ratings.push(Number(m.user_rating));
          collabMap.set(dirName, entry);
        }

        const uniqueGenres = new Set<string>(extractMovieGenres(m));
        if (uniqueGenres.size === 0 && m.tmdb_id) {
          const cr = creditByTmdbId.get(Number(m.tmdb_id));
          for (const gid of cr?.genre_ids || []) {
            const gLabel = TMDB_GENRE_NAMES[Number(gid)];
            if (gLabel) uniqueGenres.add(gLabel);
          }
        }
        for (const gName of uniqueGenres) {
          const gEntry = genreMap.get(gName) || {
            genre: gName,
            watchedCount: 0,
            ratings: [],
            topTitle: m.title ? String(m.title) : null,
            topRating: -1,
          };
          gEntry.watchedCount += 1;
          if (typeof m.user_rating === 'number') {
            const r = Number(m.user_rating);
            gEntry.ratings.push(r);
            if (r > gEntry.topRating) {
              gEntry.topRating = r;
              gEntry.topTitle = String(m.title || '');
            }
          } else if (!gEntry.topTitle && m.title) {
            gEntry.topTitle = String(m.title);
          }
          genreMap.set(gName, gEntry);
        }
      }

      const rawGenres = Array.from(genreMap.values())
        .sort((a, b) => b.watchedCount - a.watchedCount || b.topRating - a.topRating)
        .slice(0, 6);
      const maxGenreWatched = Math.max(1, ...rawGenres.map((g) => g.watchedCount));
      const genreChannels = rawGenres.map((g) => ({
        genre: g.genre,
        watchedCount: g.watchedCount,
        careerCount: careerGenreCountMap.get(g.genre) || g.watchedCount,
        avgRating:
          g.ratings.length > 0
            ? Number((g.ratings.reduce((acc, r) => acc + r, 0) / g.ratings.length).toFixed(1))
            : null,
        topTitle: g.topTitle,
        topRating: g.topRating >= 0 ? Number(g.topRating.toFixed(1)) : null,
        sharePct: Math.max(18, Math.round((g.watchedCount / maxGenreWatched) * 100)),
      }));

      const allYears = [
        ...combinedCredits.map((c) => Number(c.release_year || 0)),
        ...watchedFilms.map((w) => Number(w.releaseYear || 0)),
      ].filter((y) => y >= 1950 && y <= 2035);
      const careerStartYear = allYears.length > 0 ? Math.min(...allYears) : null;
      const careerEndYear = allYears.length > 0 ? Math.max(...allYears) : null;

      const collaborations = Array.from(collabMap.values())
        .map((c) => ({
          director: c.director,
          count: c.count,
          avgRating:
            c.ratings.length > 0
              ? Number((c.ratings.reduce((a, b) => a + b, 0) / c.ratings.length).toFixed(1))
              : null,
          titles: c.titles.slice(0, 4),
        }))
        .sort(
          (a, b) =>
            b.count - a.count ||
            (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
            a.director.localeCompare(b.director, 'pt-BR')
        )
        .slice(0, 5);

      composerStats = {
        catalogAvg,
        composerAvg: avgUserRating,
        ratingDelta,
        collaborations,
        genreChannels,
        careerStartYear,
        careerEndYear,
        topWatchedScore: topUserFilm
          ? {
              title: String(topUserFilm.title || ''),
              releaseYear: topUserFilm.releaseYear || null,
              userRating: typeof topUserFilm.userRating === 'number' ? Number(topUserFilm.userRating) : null,
            }
          : null,
      };
    }

    const catalogMovieById = new Map(matchedCatalogMovies.map((m) => [Number(m.movie_id), m]));
    const groupMembersSummary = groupResolved
      .filter((g) => g.resolved)
      .map((g) => {
        const memberFilms = watchedFilms.filter(
          (f) => Array.isArray(f.memberNames) && f.memberNames.includes(g.def.name)
        );
        const memberMovies = memberFilms
          .map((f) => catalogMovieById.get(Number(f.movieId)))
          .filter(Boolean) as CatalogMovieJoined[];
        return buildGroupMemberSummary(g.def, g.resolved!, memberFilms, memberMovies);
      });

    if (star.alameda === 'grupos' && groupMembersSummary.length >= 2) {
      groupMembersSummary.sort(compareCollectiveMembersOldestFirst);
    }

    const groupMemberSummaryByName = new Map<string, any>(
      groupMembersSummary.map((gm: any) => [gm.name, gm])
    );
    const recentMemberDetailsByMovie: Record<number, WalkParticipatingMember[]> = {};
    if (groupCreditIdSets.length > 0 && recentMovieIdSet.size > 0) {
      for (const wf of watchedFilms) {
        const mId = Number(wf.movieId || 0);
        if (!recentMovieIdSet.has(mId)) continue;
        const m = catalogMovieById.get(mId);
        if (!m) continue;
        const mNormTitles =
          m._normTitles ||
          [normalizeLookupText(m.title), normalizeLookupText(m.original_title)].filter(Boolean);
        const details: WalkParticipatingMember[] = [];
        for (const entry of groupCreditIdSets) {
          if (!entry.g.resolved) continue;
          const memberSummary = groupMemberSummaryByName.get(entry.g.def.name);
          const photoUrl = memberSummary?.photoUrl || null;
          if (star.kind === 'director') {
            const mPids = new Set<number>(entry.mPid ? [entry.mPid] : []);
            const mCheck = resolveDirectorRoleForCatalogMovie(
              m,
              mPids,
              [entry.g.def.name],
              entry.mCredits,
              entry.mCreditById
            );
            if (mCheck.matched) {
              details.push({
                name: entry.g.def.name,
                roleLabel: entry.g.def.roleLabel || null,
                photoUrl,
                character: mCheck.roleType
                  ? formatDirectorRoleLabel(mCheck.roleType)
                  : wf.character || null,
                roleType: mCheck.roleType || null,
              });
            }
            continue;
          }

          let matchedCredit: CachedPersonCredit | undefined;
          if (m.tmdb_id && entry.mCreditIds.has(Number(m.tmdb_id))) {
            matchedCredit = entry.mCreditById.get(Number(m.tmdb_id));
          }
          const hitByTmdb = Boolean(matchedCredit);
          const hitByCast = Boolean(
            entry.mPid &&
              (m._castIdSet
                ? m._castIdSet.has(entry.mPid)
                : Array.isArray(m.cast_json) && m.cast_json.some((c: any) => Number(c?.id) === entry.mPid))
          );
          if (!matchedCredit && mNormTitles.length > 0) {
            matchedCredit = entry.mCredits.find((c) => {
              if (m.release_year && c.release_year && Math.abs(c.release_year - m.release_year) > 1) {
                return false;
              }
              const cTitles =
                c._normTitles ||
                [normalizeLookupText(c.title), normalizeLookupText(c.original_title)].filter(Boolean);
              return cTitles.some((t) => mNormTitles.includes(t));
            });
          }
          const hitByTitle = Boolean(matchedCredit);

          if (hitByTmdb || hitByCast || hitByTitle) {
            const castChar =
              entry.mPid && Array.isArray(m.cast_json)
                ? m.cast_json.find((c: any) => Number(c?.id) === entry.mPid && c?.character)?.character || null
                : null;
            const memberChar =
              matchedCredit?.character ||
              (castChar ? String(castChar) : null) ||
              (star.kind === 'composer' ? '🎼 Trilha Sonora Original' : null);
            details.push({
              name: entry.g.def.name,
              roleLabel: entry.g.def.roleLabel || null,
              photoUrl,
              character: memberChar,
              roleType: star.kind === 'composer' ? 'composer' : null,
            });
          }
        }

        if (details.length === 0 && Array.isArray(wf.memberNames) && wf.memberNames.length > 0) {
          for (const mName of wf.memberNames) {
            const memberDef = groupResolved.find((g) => g.def.name === mName)?.def;
            const memberSummary = groupMemberSummaryByName.get(mName);
            details.push({
              name: mName,
              roleLabel: memberDef?.roleLabel || null,
              photoUrl: memberSummary?.photoUrl || null,
              character: wf.memberNames.length === 1 ? wf.character || null : null,
              roleType: wf.roleType || null,
            });
          }
        } else if (details.length === 1 && !details[0].character && wf.character) {
          details[0].character = String(wf.character);
        }

        if (details.length > 0) {
          recentMemberDetailsByMovie[mId] = details;
        }
      }
    }

    const basePhotoUrl =
      (groupMembersSummary.length > 0 ? groupMembersSummary[0].photoUrl : null) ||
      (primary.profile.profilePath
        ? `${TMDB_IMG_W500}${primary.profile.profilePath}`
        : primary.wikiThumbnail || star.photoFallback || fandomRow?.fandom_image_url || null);

    const baseSkinOptions = buildSkinOptions({
      starKind: star.kind,
      photoUrl: basePhotoUrl,
      customSkinUrl: null,
      customSkinLabel: null,
      primary,
      groupResolved,
      watchedFilms,
      pendingFilms,
      combinedCredits,
    });

    const unlocks =
      isDirector && isNewEraVisionary
        ? {
            quoteUnlocked: progress.percentage >= 40,
            curiosity1Unlocked: progress.percentage >= 40,
            skinsUnlocked: progress.percentage >= 40,
            timelineUnlocked: progress.percentage >= 80,
            curiosities23Unlocked: progress.percentage >= 80,
            galaUnlocked: progress.percentage >= 80,
            immortalUnlocked: progress.percentage >= 100,
            verdictUnlocked: progress.percentage >= 100,
            voiceClipsUnlocked: false,
          }
        : isDirector
        ? {
            quoteUnlocked: progress.percentage >= 20,
            curiosity1Unlocked: progress.percentage >= 40,
            skinsUnlocked: progress.percentage >= 40,
            timelineUnlocked: progress.percentage >= 60,
            curiosities23Unlocked: progress.percentage >= 80,
            galaUnlocked: progress.percentage >= 80,
            immortalUnlocked: progress.percentage >= 90,
            verdictUnlocked: progress.percentage >= 90,
            voiceClipsUnlocked: false,
          }
        : isDublador
        ? {
            quoteUnlocked: progress.percentage >= 15,
            curiosity1Unlocked: progress.percentage >= 30,
            skinsUnlocked: progress.percentage >= 45,
            curiosities23Unlocked: false,
            timelineUnlocked: progress.percentage >= 75,
            immortalUnlocked: progress.percentage >= 90,
            verdictUnlocked: false,
            voiceClipsUnlocked: progress.percentage >= 60,
          }
        : isCollectivePrototype
        ? {
            quoteUnlocked: progress.percentage >= 15,
            skinsUnlocked: progress.percentage >= 30,
            curiosity1Unlocked: progress.percentage >= 45,
            curiosities23Unlocked: progress.percentage >= 60,
            timelineUnlocked: progress.percentage >= 75,
            immortalUnlocked: progress.percentage >= 90,
            verdictUnlocked: false,
            voiceClipsUnlocked: false,
          }
        : {
            quoteUnlocked: progress.percentage >= 15,
            curiosity1Unlocked: progress.percentage >= 30,
            skinsUnlocked: progress.percentage >= 45,
            curiosities23Unlocked: progress.percentage >= 60,
            timelineUnlocked: progress.percentage >= 75,
            immortalUnlocked: progress.percentage >= 90,
            verdictUnlocked: false,
            voiceClipsUnlocked: false,
          };

    const decadeBreakdown = buildDecadeBreakdown(watchedFilms);
    const dominantGenre = computeDominantGenre(matchedCatalogMovies, combinedCredits);
    const rpgRank = resolveRpgRank(
      progress.percentage,
      progress.extraStars,
      isDirector,
      isNewEraVisionary
    );
    const rpgClassLabel =
      star.alameda === 'casais'
        ? null
        : resolveRpgClassLabel({
            kind: star.kind,
            alameda: star.alameda,
            isDeceased: ageMeta.isDeceased,
            isNewEraVisionary,
            dominantGenre,
            fallbackTitle: star.rpgTitle,
          });

    const potentialXp = computeWalkXpForStar(
      progress.percentage,
      progress.extraStars,
      isDirector,
      isNewEraVisionary
    );

    const hasRichPtWiki =
      typeof primary.wikiExtract === 'string' && primary.wikiExtract.trim().length >= 90;
    const biography =
      (primary.profile.biography && primary.profile.biography.length >= 40
        ? primary.profile.biography
        : null) ||
      (hasRichPtWiki ? primary.wikiExtract : null) ||
      star.bioFallback ||
      primary.wikiExtract ||
      primary.profile.biography ||
      star.quote;

    const groupMembersLoaded =
      groupResolved.length > 0
        ? groupResolved.every(
            (g) =>
              Boolean(g.resolved) &&
              !skippedByKey.get(g.resolved!.cacheKey) &&
              g.resolved!.credits.length > 0
          )
        : true;
    const primaryLoaded =
      !skippedByKey.get(star.id) && (isDublador || primary.credits.length > 0);
    if (!hasSkippedExternal && primaryLoaded && groupMembersLoaded) {
      verifiedCreditsSet.add(star.id);
    }

    internalById.set(star.id, {
      id: star.id,
      basePhotoUrl,
      watchedFilmById,
      topUserFilm,
      potentialXp,
      groupMembers: groupMembersSummary,
      recentMemberDetailsByMovie,
      baseSkinOptions,
      skinInputs: {
        starKind: star.kind,
        primary,
        groupResolved,
        watchedFilms,
        pendingFilms,
        combinedCredits,
      },
    });

    return {
      id: star.id,
      albumNumber: star.albumNumber,
      name: star.name,
      alameda: star.alameda,
      kind: star.kind,
      isNewEraVisionary,
      directorTier,
      directorStats,
      directorObsessions: Array.isArray(star.directorObsessions) ? star.directorObsessions : [],
      composerSignatures: Array.isArray(star.composerSignatures) ? star.composerSignatures : [],
      composerStats,
      spotifyArtistId: star.spotifyArtistId || null,
      spotifyTracks: Array.isArray(star.spotifyTracks) ? star.spotifyTracks : [],
      voiceClips: Array.isArray(star.voiceClips) ? star.voiceClips : [],
      voiceClipsUnlocked: Boolean(unlocks.voiceClipsUnlocked),
      icon: star.icon,
      tagline: star.tagline,
      knownFor: star.knownFor,
      quote: star.quote,
      curiosities: isDublador
        ? Array.isArray(star.curiosities)
          ? star.curiosities.slice(0, 1)
          : []
        : star.curiosities,
      secretFact: star.secretFact || null,
      oscarWins: Number(star.oscarWins || 0),
      oscarNominations: Number(star.oscarNominations || 0),
      nationalityCode:
        star.nationalityCode || (Array.isArray(star.nationalityCodes) ? star.nationalityCodes[0] : 'us'),
      nationalityCodes:
        Array.isArray(star.nationalityCodes) && star.nationalityCodes.length > 0
          ? star.nationalityCodes
          : [star.nationalityCode || 'us'],
      nationalityLabel: star.nationalityLabel || 'Estados Unidos',
      rpgTitle: star.alameda === 'casais' ? null : star.rpgTitle || star.tagline,
      rpgRank,
      rpgClassLabel,
      dominantGenre,
      decadeBreakdown,
      unlocks,
      potentialXp,
      tmdbPersonId: primary.profile.tmdbId,
      tmdbTotalFeatureCount:
        groupMembersSummary.length > 0
          ? Math.max(uniqueCombinedCount, watchedFilms.length + pendingFilms.length)
          : tmdbFeatureTotal,
      biography,
      bioSource:
        primary.profile.biography && primary.profile.biography.length >= 40
          ? 'TMDB PT-BR'
          : hasRichPtWiki
          ? 'Wikipedia PT-BR'
          : star.bioFallback
          ? 'Curadoria'
          : primary.wikiExtract
          ? 'Wikipedia PT-BR'
          : 'Curadoria',
      placeOfBirth: primary.profile.placeOfBirth,
      ...ageMeta,
      groupMembers: groupMembersSummary,
      ...progress,
      avgUserRating,
      avgImdbRating,
      topUserFilm: toCompactFilmRef(topUserFilm),
      worstUserFilm: toCompactFilmRef(worstUserFilm),
      topUserFilmTitle: topUserFilm?.title || null,
      watchedFilms,
      pendingFilms: isDublador ? [] : pendingFilms.slice(0, 14),
    };
  });

  // Inicializa baseline silencioso para qualquer estrela recém-adicionada sem registro em walk_of_fame_album_state
  const missingStateStars = baseStars.filter((s) => !albumStateSet.has(s.id));
  if (missingStateStars.length > 0) {
    await query(
      `
        INSERT INTO walk_of_fame_album_state
          (star_id, stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars)
        SELECT sid, NULL, 0, tier_key, extra_stars
        FROM UNNEST($1::text[], $2::text[], $3::int[]) AS t(sid, tier_key, extra_stars)
        ON CONFLICT (star_id) DO NOTHING
      `,
      [
        missingStateStars.map((s) => s.id),
        missingStateStars.map((s) => s.statusTierKey),
        missingStateStars.map((s) => s.extraStars),
      ]
    );
  }

  // Rebaixamentos automáticos por falta de cache ou erro de rede permanecem bloqueados,
  // porém ajustes legítimos de curadoria/teto (quando todos os créditos foram carregados sem falha)
  // sincronizam stuck_tier, last_notified_tier e claimed_xp_pct para evitar divergência visual/rank.
  if (!hasSkippedExternal && verifiedCreditsSet.size > 0) {
    const baseStarById = new Map(baseStars.map((s) => [s.id, s]));
    for (const row of albumStateRes.rows) {
      const sid = String(row.star_id);
      const baseStar = baseStarById.get(sid);
      if (!baseStar || !verifiedCreditsSet.has(sid)) continue;
      const dbStuckTier = row.stuck_tier ? String(row.stuck_tier) : null;
      if (!dbStuckTier) continue;

      const dbStuckRank = WALK_TIER_RANK[dbStuckTier] || 0;
      const dbStuckExtra = Math.max(0, Number(row.stuck_extra_stars || 0));
      const currRank = WALK_TIER_RANK[baseStar.statusTierKey] || 0;
      const currExtra = Math.max(0, Number(baseStar.extraStars || 0));
      const isDowngradedTier = currRank < dbStuckRank;
      const isDowngradedExtra =
        dbStuckTier === 'diamond' &&
        baseStar.statusTierKey === 'diamond' &&
        currExtra < dbStuckExtra;

      if (!isDowngradedTier && !isDowngradedExtra) continue;

      const nextStuckTier = baseStar.isStickerUnlocked ? baseStar.statusTierKey : null;
      const nextExtraStars = baseStar.statusTierKey === 'diamond' ? currExtra : 0;
      const nextClaimedPct = baseStar.isStickerUnlocked
        ? Math.min(Number(row.claimed_xp_pct || 0), baseStar.percentage)
        : 0;
      const nextClaimedExtra = baseStar.isStickerUnlocked
        ? Math.min(Number(row.claimed_xp_extra_stars || 0), nextExtraStars)
        : 0;
      const prevRank = row.previous_stuck_tier
        ? WALK_TIER_RANK[String(row.previous_stuck_tier)] || 0
        : 0;
      const nextPrevTier =
        nextStuckTier && prevRank > 0 && prevRank < currRank
          ? String(row.previous_stuck_tier)
          : null;

      await query(
        `
          UPDATE walk_of_fame_album_state
          SET
            stuck_tier = $2,
            previous_stuck_tier = $3,
            stuck_extra_stars = $4,
            last_notified_tier = $5,
            last_notified_extra_stars = $4,
            claimed_xp_pct = $6,
            claimed_xp_extra_stars = $7,
            stuck_at = CASE WHEN $8 THEN stuck_at ELSE NULL END,
            updated_at = CURRENT_TIMESTAMP
          WHERE star_id = $1
        `,
        [
          sid,
          nextStuckTier,
          nextPrevTier,
          nextExtraStars,
          baseStar.statusTierKey,
          nextClaimedPct,
          nextClaimedExtra,
          Boolean(nextStuckTier),
        ]
      );

      row.stuck_tier = nextStuckTier;
      row.previous_stuck_tier = nextPrevTier;
      row.stuck_extra_stars = nextExtraStars;
      row.last_notified_tier = baseStar.statusTierKey;
      row.last_notified_extra_stars = nextExtraStars;
      row.claimed_xp_pct = nextClaimedPct;
      row.claimed_xp_extra_stars = nextClaimedExtra;
      if (!nextStuckTier) {
        row.stuck_at = null;
      }
    }
  }

  const totalWatchedAppearances = baseStars.reduce((acc, s) => acc + s.watchedCount, 0);
  const base: WalkOfFameBaseCache = {
    baseStars,
    internalById,
    recentMovies,
    totalWatchedAppearances,
    builtAt: Date.now(),
  };

  return {
    base,
    albumRows: albumStateRes.rows,
    packRows: packsRes.rows,
    hasSkippedExternal,
  };
}

async function resolveWalkOfFameBaseAndRows(options?: {
  forceRefresh?: boolean;
  bypassCache?: boolean;
  skipExternalFetch?: boolean;
}): Promise<{
  base: WalkOfFameBaseCache;
  albumRows: any[];
  packRows: any[];
}> {
  const forceRefresh = Boolean(options?.forceRefresh);
  const bypassCache = Boolean(options?.bypassCache);
  const skipExternalFetch = Boolean(options?.skipExternalFetch);

  if (!forceRefresh && !bypassCache && cachedWalkBase) {
    const [albumStateRes, packsRes] = await Promise.all([
      query(ALBUM_STATE_SELECT_SQL),
      query(PENDING_PACKS_SELECT_SQL),
    ]);
    return {
      base: cachedWalkBase,
      albumRows: albumStateRes.rows,
      packRows: packsRes.rows,
    };
  }

  if (bypassCache) {
    return computeWalkOfFameBase(forceRefresh, skipExternalFetch);
  }

  if (!inFlightWalkBase) {
    const reqGen = walkCacheGeneration;
    const promise = computeWalkOfFameBase(forceRefresh, skipExternalFetch)
      .then((computed) => {
        if (reqGen === walkCacheGeneration && !computed.hasSkippedExternal) {
          cachedWalkBase = computed.base;
        }
        return computed;
      })
      .finally(() => {
        if (inFlightWalkBase === promise) {
          inFlightWalkBase = null;
        }
      });
    inFlightWalkBase = promise;
  }

  return inFlightWalkBase;
}

export async function buildWalkOfFamePayload(options?: {
  forceRefresh?: boolean;
  bypassCache?: boolean;
  skipExternalFetch?: boolean;
}) {
  const resolved = await resolveWalkOfFameBaseAndRows(options);
  return hydrateWalkOfFamePayload(resolved.base, resolved.albumRows, resolved.packRows);
}

function summarizeWalkStar(s: any) {
  return {
    id: s.id,
    albumNumber: s.albumNumber,
    name: s.name,
    alameda: s.alameda,
    kind: s.kind,
    icon: s.icon,
    isNewEraVisionary: Boolean(s.isNewEraVisionary),
    directorTier: s.directorTier || null,
    oscarWins: s.oscarWins || 0,
    oscarNominations: s.oscarNominations || 0,
    nationalityCode: s.nationalityCode || null,
    nationalityCodes: s.nationalityCodes || null,
    rpgTitle: s.rpgTitle || null,
    rpgRank: s.rpgRank,
    rpgClassLabel: s.rpgClassLabel || null,
    percentage: s.percentage,
    watchedCount: s.watchedCount,
    ceiling: s.ceiling,
    extraStars: s.extraStars || 0,
    isStickerUnlocked: Boolean(s.isStickerUnlocked),
    isInaugurated: Boolean(s.isInaugurated),
    isDiamond: Boolean(s.isDiamond),
    statusTierKey: s.statusTierKey,
    avgUserRating: s.avgUserRating ?? null,
    avgImdbRating: s.avgImdbRating ?? null,
    tmdbTotalFeatureCount: s.tmdbTotalFeatureCount ?? null,
    isDeceased: Boolean(s.isDeceased),
    photoUrl: s.photoUrl || null,
    activePhotoUrl: s.activePhotoUrl || s.photoUrl || null,
    rpgXp: s.rpgXp || 0,
    claimedXp: s.claimedXp || 0,
    isStuck: Boolean(s.isStuck),
    stuckTier: s.stuckTier || null,
    previousStuckTier: s.previousStuckTier || null,
    stuckExtraStars: s.stuckExtraStars || 0,
  };
}

export async function buildWalkOfFameSummaryPayload(options?: {
  forceRefresh?: boolean;
  bypassCache?: boolean;
  skipExternalFetch?: boolean;
}) {
  const full = await buildWalkOfFamePayload(options);
  return {
    ...full,
    stars: Array.isArray(full.stars) ? full.stars.map(summarizeWalkStar) : [],
  };
}

export async function getWalkOfFamePendingPacksSummary() {
  const data = await buildWalkOfFamePayload({ forceRefresh: false });
  const isDirectorPack = (p: any) =>
    p?.star?.kind === 'director' || p?.star?.alameda === 'diretores';
  return {
    pendingPackCount: data.pendingPacks.length,
    actorsPendingPackCount: data.pendingPacks.filter((p: any) => !isDirectorPack(p)).length,
    directorsPendingPackCount: data.pendingPacks.filter((p: any) => isDirectorPack(p)).length,
    pendingPacks: data.pendingPacks,
  };
}

export async function checkWalkOfFameMovieTrigger(options: {
  movieId?: number | null;
  movieTitle?: string | null;
}) {
  const { movieId = null, movieTitle = null } = options;
  const resolved = await resolveWalkOfFameBaseAndRows({
    forceRefresh: false,
    skipExternalFetch: true,
  });
  const payload = hydrateWalkOfFamePayload(resolved.base, resolved.albumRows, resolved.packRows);
  const stateRes = await query(
    `SELECT star_id, stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, claimed_xp_pct FROM walk_of_fame_album_state`
  );
  const stateById = new Map<string, any>();
  for (const r of stateRes.rows) stateById.set(String(r.star_id), r);

  const packsToInsert: Array<{
    starId: string;
    packType: string;
    prevTier: string;
    toTier: string;
    fromPct: number;
    toPct: number;
    extraStars: number;
  }> = [];
  const statesToUpsert: Array<{
    starId: string;
    stuckTier: string | null;
    stuckExtraStars: number;
    lastNotifiedTier: string;
    lastNotifiedExtraStars: number;
  }> = [];

  for (const star of payload.stars) {
    if (movieId) {
      const matchedThisMovie = star.watchedFilms.some((f: any) => Number(f.movieId) === Number(movieId));
      if (!matchedThisMovie) continue;
    }

    const row = stateById.get(star.id);
    const prevTier = row?.last_notified_tier ? String(row.last_notified_tier) : 'cement';
    const prevRank = WALK_TIER_RANK[prevTier] || 0;
    const currRank = WALK_TIER_RANK[star.statusTierKey] || 0;
    const prevExtra = Number(row?.last_notified_extra_stars || 0);

    let packType: string | null = null;
    if (currRank >= 1 && currRank > prevRank) {
      packType = prevRank === 0 ? 'new_sticker' : 'rarity_up';
    } else if (star.extraStars > prevExtra) {
      packType = 'extra_star';
    }

    if (packType) {
      packsToInsert.push({
        starId: star.id,
        packType,
        prevTier,
        toTier: star.statusTierKey,
        fromPct: Number(row?.claimed_xp_pct || 0),
        toPct: star.percentage,
        extraStars: star.extraStars,
      });
    }

    statesToUpsert.push({
      starId: star.id,
      stuckTier: row?.stuck_tier ? String(row.stuck_tier) : null,
      stuckExtraStars: Number(row?.stuck_extra_stars || 0),
      lastNotifiedTier: star.statusTierKey,
      lastNotifiedExtraStars: star.extraStars,
    });
  }

  let newlyCreatedPackIds: number[] = [];
  if (packsToInsert.length > 0) {
    const insRes = await query(
      `
        INSERT INTO walk_of_fame_packs
          (star_id, pack_type, from_tier, to_tier, from_pct, to_pct, extra_stars_unlocked, trigger_movie_id, trigger_movie_title, status)
        SELECT sid, p_type, f_tier, t_tier, f_pct, t_pct, e_stars, $8, $9, 'pending'
        FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::int[], $6::int[], $7::int[])
          AS u(sid, p_type, f_tier, t_tier, f_pct, t_pct, e_stars)
        RETURNING id
      `,
      [
        packsToInsert.map((p) => p.starId),
        packsToInsert.map((p) => p.packType),
        packsToInsert.map((p) => p.prevTier),
        packsToInsert.map((p) => p.toTier),
        packsToInsert.map((p) => p.fromPct),
        packsToInsert.map((p) => p.toPct),
        packsToInsert.map((p) => p.extraStars),
        movieId,
        movieTitle,
      ]
    );
    newlyCreatedPackIds = insRes.rows.map((r: any) => Number(r.id)).filter(Boolean);
  }

  if (statesToUpsert.length > 0) {
    await query(
      `
        INSERT INTO walk_of_fame_album_state
          (star_id, stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, updated_at)
        SELECT sid, s_tier, s_extra, n_tier, n_extra, CURRENT_TIMESTAMP
        FROM UNNEST($1::text[], $2::text[], $3::int[], $4::text[], $5::int[])
          AS u(sid, s_tier, s_extra, n_tier, n_extra)
        ON CONFLICT (star_id) DO UPDATE SET
          last_notified_tier = EXCLUDED.last_notified_tier,
          last_notified_extra_stars = EXCLUDED.last_notified_extra_stars,
          updated_at = CURRENT_TIMESTAMP
      `,
      [
        statesToUpsert.map((s) => s.starId),
        statesToUpsert.map((s) => s.stuckTier),
        statesToUpsert.map((s) => s.stuckExtraStars),
        statesToUpsert.map((s) => s.lastNotifiedTier),
        statesToUpsert.map((s) => s.lastNotifiedExtraStars),
      ]
    );
  }

  if (packsToInsert.length === 0) {
    return {
      createdPacks: [],
      pendingPackCount: payload.pendingPacks.length,
      pendingPacks: payload.pendingPacks,
    };
  }

  const [freshAlbumRes, freshPacksRes] = await Promise.all([
    query(ALBUM_STATE_SELECT_SQL),
    query(PENDING_PACKS_SELECT_SQL),
  ]);
  const refreshed = hydrateWalkOfFamePayload(resolved.base, freshAlbumRes.rows, freshPacksRes.rows);
  const createdPackIdSet = new Set(newlyCreatedPackIds);
  const createdPacks = refreshed.pendingPacks.filter((p: any) => createdPackIdSet.has(p.packId));

  return {
    createdPacks,
    pendingPackCount: refreshed.pendingPacks.length,
    pendingPacks: refreshed.pendingPacks,
  };
}

export async function stickWalkOfFameStar(starId: string, options: { compact?: boolean } = {}) {
  const payload = await buildWalkOfFamePayload({ forceRefresh: false });
  const star = payload.stars.find((s) => s.id === starId);
  if (!star) throw new Error('Estrela não encontrada.');
  if (!star.isStickerUnlocked) {
    const reqPct = star.kind === 'director' ? (star.isNewEraVisionary ? 40 : 20) : 15;
    throw new Error(`Alcance pelo menos ${reqPct}% para liberar e colar esta figurinha.`);
  }
  if (star.pendingPackId) {
    throw new Error('Abra o pacotinho misterioso desta figurinha antes de colar no álbum!');
  }

  const currRank = WALK_TIER_RANK[star.statusTierKey] || 0;
  const stuckRank = star.stuckTier ? (WALK_TIER_RANK[star.stuckTier] || 0) : 0;
  const nextPreviousTier =
    star.stuckTier && currRank > stuckRank ? star.stuckTier : star.previousStuckTier || null;

  await query(
    `
      INSERT INTO walk_of_fame_album_state
        (star_id, stuck_tier, previous_stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, claimed_xp_pct, claimed_xp_extra_stars, stuck_at, updated_at)
      VALUES ($1, $2, $3, $4, $2, $4, $5, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT (star_id) DO UPDATE SET
        stuck_tier = EXCLUDED.stuck_tier,
        previous_stuck_tier = EXCLUDED.previous_stuck_tier,
        stuck_extra_stars = EXCLUDED.stuck_extra_stars,
        last_notified_tier = EXCLUDED.last_notified_tier,
        last_notified_extra_stars = EXCLUDED.last_notified_extra_stars,
        claimed_xp_pct = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_pct, 0), EXCLUDED.claimed_xp_pct),
        claimed_xp_extra_stars = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_extra_stars, 0), EXCLUDED.claimed_xp_extra_stars),
        stuck_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    `,
    [star.id, star.statusTierKey, nextPreviousTier, star.extraStars, star.percentage]
  );

  await query(
    `
      UPDATE walk_of_fame_packs
      SET status = 'stuck', opened_at = COALESCE(opened_at, CURRENT_TIMESTAMP)
      WHERE star_id = $1 AND status IN ('pending', 'opened')
    `,
    [star.id]
  );

  const refreshed = await buildWalkOfFamePayload({ forceRefresh: false });
  return options.compact ? toCompactMutationResponse(refreshed, [star.id]) : refreshed;
}

export async function stickWalkOfFameStarsBatch(starIds: string[], options: { compact?: boolean } = {}) {
  const uniqueIds = Array.from(new Set((Array.isArray(starIds) ? starIds : []).map(String).filter(Boolean)));
  const payload = await buildWalkOfFamePayload({ forceRefresh: false });
  if (uniqueIds.length === 0) {
    return options.compact ? toCompactMutationResponse(payload, []) : payload;
  }

  const targetSet = new Set(uniqueIds);
  const toStick = payload.stars.filter(
    (s: any) => targetSet.has(s.id) && s.isStickerUnlocked && !s.pendingPackId
  );

  if (toStick.length === 0) {
    return options.compact ? toCompactMutationResponse(payload, []) : payload;
  }

  const nextPrevTiers = toStick.map((star: any) => {
    const currRank = WALK_TIER_RANK[star.statusTierKey] || 0;
    const stuckRank = star.stuckTier ? (WALK_TIER_RANK[star.stuckTier] || 0) : 0;
    return star.stuckTier && currRank > stuckRank ? star.stuckTier : star.previousStuckTier || null;
  });

  await query(
    `
      INSERT INTO walk_of_fame_album_state
        (star_id, stuck_tier, previous_stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, claimed_xp_pct, claimed_xp_extra_stars, stuck_at, updated_at)
      SELECT sid, s_tier, prev_tier, extra_s, s_tier, extra_s, pct, extra_s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      FROM UNNEST($1::text[], $2::text[], $3::text[], $4::int[], $5::int[])
        AS u(sid, s_tier, prev_tier, extra_s, pct)
      ON CONFLICT (star_id) DO UPDATE SET
        stuck_tier = EXCLUDED.stuck_tier,
        previous_stuck_tier = EXCLUDED.previous_stuck_tier,
        stuck_extra_stars = EXCLUDED.stuck_extra_stars,
        last_notified_tier = EXCLUDED.last_notified_tier,
        last_notified_extra_stars = EXCLUDED.last_notified_extra_stars,
        claimed_xp_pct = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_pct, 0), EXCLUDED.claimed_xp_pct),
        claimed_xp_extra_stars = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_extra_stars, 0), EXCLUDED.claimed_xp_extra_stars),
        stuck_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    `,
    [
      toStick.map((s: any) => s.id),
      toStick.map((s: any) => s.statusTierKey),
      nextPrevTiers,
      toStick.map((s: any) => s.extraStars),
      toStick.map((s: any) => s.percentage),
    ]
  );

  const stuckIds = toStick.map((s: any) => s.id);
  await query(
    `
      UPDATE walk_of_fame_packs
      SET status = 'stuck', opened_at = COALESCE(opened_at, CURRENT_TIMESTAMP)
      WHERE star_id = ANY($1::text[]) AND status IN ('pending', 'opened')
    `,
    [stuckIds]
  );

  const refreshed = await buildWalkOfFamePayload({ forceRefresh: false });
  return options.compact ? toCompactMutationResponse(refreshed, stuckIds) : refreshed;
}

export async function unstickWalkOfFameStar(starId: string, options: { compact?: boolean } = {}) {
  await ensureWalkOfFameTables();
  await query(
    `
      UPDATE walk_of_fame_album_state
      SET stuck_tier = NULL, previous_stuck_tier = NULL, stuck_extra_stars = 0, stuck_at = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE star_id = $1
    `,
    [starId]
  );
  const refreshed = await buildWalkOfFamePayload({ forceRefresh: false });
  return options.compact ? toCompactMutationResponse(refreshed, [starId]) : refreshed;
}

export async function openWalkOfFamePack(
  packId: number,
  stickImmediately = true,
  options: { compact?: boolean } = {}
) {
  await ensureWalkOfFameTables();
  const res = await query(
    `SELECT id, star_id, to_pct, extra_stars_unlocked, status FROM walk_of_fame_packs WHERE id = $1`,
    [packId]
  );
  const row = res.rows[0];
  if (!row) throw new Error('Pacotinho não encontrado.');

  const starId = String(row.star_id);
  const payloadBefore = await buildWalkOfFamePayload({ forceRefresh: false });
  const star = payloadBefore.stars.find((s) => s.id === starId);
  const claimPct = Math.max(Number(row.to_pct || 0), Number(star?.percentage || 0));
  const claimExtra = Math.max(Number(row.extra_stars_unlocked || 0), Number(star?.extraStars || 0));

  if (stickImmediately) {
    if (!star) throw new Error('Estrela não encontrada.');
    if (!star.isStickerUnlocked) {
      const reqPct = star.kind === 'director' ? (star.isNewEraVisionary ? 40 : 20) : 15;
      throw new Error(`Alcance pelo menos ${reqPct}% para liberar e colar esta figurinha.`);
    }

    const currRank = WALK_TIER_RANK[star.statusTierKey] || 0;
    const stuckRank = star.stuckTier ? (WALK_TIER_RANK[star.stuckTier] || 0) : 0;
    const nextPreviousTier =
      star.stuckTier && currRank > stuckRank ? star.stuckTier : star.previousStuckTier || null;

    await query(
      `
        INSERT INTO walk_of_fame_album_state
          (star_id, stuck_tier, previous_stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, claimed_xp_pct, claimed_xp_extra_stars, stuck_at, updated_at)
        VALUES ($1, $2, $3, $4, $2, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT (star_id) DO UPDATE SET
          stuck_tier = EXCLUDED.stuck_tier,
          previous_stuck_tier = EXCLUDED.previous_stuck_tier,
          stuck_extra_stars = EXCLUDED.stuck_extra_stars,
          last_notified_tier = EXCLUDED.last_notified_tier,
          last_notified_extra_stars = EXCLUDED.last_notified_extra_stars,
          claimed_xp_pct = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_pct, 0), EXCLUDED.claimed_xp_pct),
          claimed_xp_extra_stars = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_extra_stars, 0), EXCLUDED.claimed_xp_extra_stars),
          stuck_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      `,
      [star.id, star.statusTierKey, nextPreviousTier, star.extraStars, claimPct, claimExtra]
    );

    await query(
      `
        UPDATE walk_of_fame_packs
        SET status = 'stuck', opened_at = COALESCE(opened_at, CURRENT_TIMESTAMP)
        WHERE id = $1 OR (star_id = $2 AND status IN ('pending', 'opened'))
      `,
      [packId, star.id]
    );
  } else {
    await query(
      `
        INSERT INTO walk_of_fame_album_state
          (star_id, last_notified_tier, last_notified_extra_stars, claimed_xp_pct, claimed_xp_extra_stars, updated_at)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (star_id) DO UPDATE SET
          claimed_xp_pct = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_pct, 0), EXCLUDED.claimed_xp_pct),
          claimed_xp_extra_stars = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_extra_stars, 0), EXCLUDED.claimed_xp_extra_stars),
          updated_at = CURRENT_TIMESTAMP
      `,
      [starId, star?.statusTierKey || 'bronze', claimExtra, claimPct, claimExtra]
    );

    await query(
      `
        UPDATE walk_of_fame_packs
        SET status = 'opened', opened_at = COALESCE(opened_at, CURRENT_TIMESTAMP)
        WHERE id = $1
      `,
      [packId]
    );
  }

  const refreshed = await buildWalkOfFamePayload({ forceRefresh: false });
  return options.compact ? toCompactMutationResponse(refreshed, [starId]) : refreshed;
}

export async function openAllWalkOfFamePacks(options: { compact?: boolean } = {}) {
  await ensureWalkOfFameTables();
  const res = await query(
    `SELECT id, star_id, to_pct, extra_stars_unlocked FROM walk_of_fame_packs WHERE status = 'pending' ORDER BY id ASC`
  );
  const pendingRows = res.rows || [];
  const payloadBefore = await buildWalkOfFamePayload({ forceRefresh: false });

  if (pendingRows.length === 0) {
    return {
      ...(options.compact ? toCompactMutationResponse(payloadBefore, []) : payloadBefore),
      openedCount: 0,
      stuckStarIds: [] as string[],
      unopenedCount: 0,
    };
  }

  const starById = new Map(payloadBefore.stars.map((s) => [s.id, s]));
  const aggregatedByStarId = new Map<
    string,
    {
      packIds: number[];
      star: any;
      claimPct: number;
      claimExtra: number;
    }
  >();

  for (const row of pendingRows) {
    const packId = Number(row.id);
    const starId = String(row.star_id || '');
    const star = starById.get(starId);
    if (!star || !star.isStickerUnlocked) continue;
    const prev = aggregatedByStarId.get(starId);
    const rowPct = Math.max(Number(row.to_pct || 0), Number(star.percentage || 0));
    const rowExtra = Math.max(Number(row.extra_stars_unlocked || 0), Number(star.extraStars || 0));
    if (prev) {
      prev.packIds.push(packId);
      prev.claimPct = Math.max(prev.claimPct, rowPct);
      prev.claimExtra = Math.max(prev.claimExtra, rowExtra);
    } else {
      aggregatedByStarId.set(starId, {
        packIds: [packId],
        star,
        claimPct: rowPct,
        claimExtra: rowExtra,
      });
    }
  }

  const entries = Array.from(aggregatedByStarId.entries());
  const stuckStarIds = entries.map(([sid]) => sid);
  const processedPackIds = entries.flatMap(([, item]) => item.packIds);

  if (entries.length > 0) {
    const nextPrevTiers = entries.map(([, { star }]) => {
      const currRank = WALK_TIER_RANK[star.statusTierKey] || 0;
      const stuckRank = star.stuckTier ? WALK_TIER_RANK[star.stuckTier] || 0 : 0;
      return star.stuckTier && currRank > stuckRank ? star.stuckTier : star.previousStuckTier || null;
    });

    await query(
      `
        INSERT INTO walk_of_fame_album_state
          (star_id, stuck_tier, previous_stuck_tier, stuck_extra_stars, last_notified_tier, last_notified_extra_stars, claimed_xp_pct, claimed_xp_extra_stars, stuck_at, updated_at)
        SELECT sid, s_tier, prev_tier, extra_s, s_tier, extra_s, c_pct, c_extra, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        FROM UNNEST($1::text[], $2::text[], $3::text[], $4::int[], $5::int[], $6::int[])
          AS u(sid, s_tier, prev_tier, extra_s, c_pct, c_extra)
        ON CONFLICT (star_id) DO UPDATE SET
          stuck_tier = EXCLUDED.stuck_tier,
          previous_stuck_tier = EXCLUDED.previous_stuck_tier,
          stuck_extra_stars = EXCLUDED.stuck_extra_stars,
          last_notified_tier = EXCLUDED.last_notified_tier,
          last_notified_extra_stars = EXCLUDED.last_notified_extra_stars,
          claimed_xp_pct = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_pct, 0), EXCLUDED.claimed_xp_pct),
          claimed_xp_extra_stars = GREATEST(COALESCE(walk_of_fame_album_state.claimed_xp_extra_stars, 0), EXCLUDED.claimed_xp_extra_stars),
          stuck_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      `,
      [
        entries.map(([sid]) => sid),
        entries.map(([, { star }]) => star.statusTierKey),
        nextPrevTiers,
        entries.map(([, { star }]) => Number(star.extraStars || 0)),
        entries.map(([, item]) => item.claimPct),
        entries.map(([, item]) => item.claimExtra),
      ]
    );

    await query(
      `
        UPDATE walk_of_fame_packs
        SET status = 'stuck', opened_at = COALESCE(opened_at, CURRENT_TIMESTAMP)
        WHERE (id = ANY($1::int[]) OR star_id = ANY($2::text[]))
          AND status IN ('pending', 'opened')
      `,
      [processedPackIds, stuckStarIds]
    );
  }

  const refreshed = await buildWalkOfFamePayload({ forceRefresh: false });
  const compactResult = options.compact
    ? toCompactMutationResponse(refreshed, stuckStarIds)
    : refreshed;

  return {
    ...compactResult,
    openedCount: processedPackIds.length,
    stuckStarIds,
    unopenedCount: Math.max(0, pendingRows.length - processedPackIds.length),
  };
}

export async function updateWalkOfFamePreferences(
  starId: string,
  prefs: {
    selectedSkinUrl?: string | null;
    selectedSkinLabel?: string | null;
    customSkinUrl?: string | null;
    customSkinLabel?: string | null;
    featuredMemberName?: string | null;
    isFullArt?: boolean;
    isFavoriteGuardian?: boolean;
    immortalAura?: WalkImmortalAuraId;
    signatureMovieId?: number | null;
  },
  options: { compact?: boolean } = {}
) {
  const payload = await buildWalkOfFamePayload({ forceRefresh: false });
  const star = payload.stars.find((s) => s.id === starId);
  if (!star) throw new Error('Estrela não encontrada.');

  const isDir = star.kind === 'director';
  const isCollectivePrototype = isCollectiveUnitPrototypeStar(star);

  if (prefs.selectedSkinUrl !== undefined && prefs.selectedSkinUrl !== null && !star.unlocks.skinsUnlocked) {
    throw new Error(
      isDir
        ? 'Alcance 40% (Take 2 • Corte do Diretor) para equipar visuais alternativos.'
        : isCollectivePrototype
        ? 'Alcance 30% (Rank C • Rouba-Cena) para personalizar a Capa Principal do Elenco.'
        : 'Alcance 45% (Queridinho dos Holofotes) para equipar skins alternativas.'
    );
  }
  if (prefs.customSkinUrl !== undefined && prefs.customSkinUrl !== null && !star.unlocks.skinsUnlocked) {
    throw new Error(
      isDir
        ? 'Alcance 40% (Take 2 • Corte do Diretor) para personalizar a foto do cineasta.'
        : isCollectivePrototype
        ? 'Alcance 30% (Rank C • Rouba-Cena) para personalizar a foto da Capa Principal do Elenco.'
        : 'Alcance 45% (Queridinho dos Holofotes) para personalizar sua foto da estrela.'
    );
  }
  if (prefs.featuredMemberName !== undefined) {
    if (!(Array.isArray(star.groupMembers) && star.groupMembers.length > 0)) {
      throw new Error('Escolha de protagonista disponível apenas para estrelas de grupo/elenco.');
    }
    if (!star.isStickerUnlocked) {
      throw new Error(`Alcance ${isDir ? 20 : 15}% para escolher o protagonista na carta deste conjunto.`);
    }
    if (
      prefs.featuredMemberName !== null &&
      !(star.groupMembers || []).some((m: any) => m.name === prefs.featuredMemberName)
    ) {
      throw new Error('Integrante selecionado não encontrado nesta estrela.');
    }
  }
  if (prefs.immortalAura !== undefined) {
    if (!star.unlocks.immortalUnlocked) {
      throw new Error('Alcance 90% (Imortal da Sétima Arte) para personalizar a Aura da Edição Assinada.');
    }
    const reqStars = WALK_IMMORTAL_AURA_ORDER.indexOf(prefs.immortalAura);
    if (reqStars < 0) {
      throw new Error('Aura selecionada inválida.');
    }
    if ((star.extraStars || 0) < reqStars) {
      throw new Error(
        `Esta cor de Aura exige ${reqStars}★ extra(s) (alcance +${reqStars * WALK_FILMS_PER_EXTRA_STAR} filmes após o teto).`
      );
    }
  }
  if (prefs.signatureMovieId !== undefined && prefs.signatureMovieId !== null && !star.unlocks.immortalUnlocked) {
    throw new Error('Alcance 90% (Imortal da Sétima Arte) para fixar o Selo de Obra-Prima Favorita na carta.');
  }
  if (prefs.isFullArt === true && !star.unlocks.immortalUnlocked) {
    throw new Error('Alcance 90% (Imortal da Sétima Arte) para ativar o Modo Full-Art.');
  }
  if (prefs.isFavoriteGuardian === true) {
    if (!star.unlocks.immortalUnlocked) {
      throw new Error('Alcance 90% para equipar esta estrela como Guardiã Imortal.');
    }
    const existingGuardians = payload.stars.filter((s) => s.isFavoriteGuardian && s.id !== starId);
    if (existingGuardians.length >= 3) {
      throw new Error('Você já equipou o máximo de 3 Guardiões Imortais! Remova um antes de equipar outro.');
    }
  }

  const nextFeaturedMemberName =
    prefs.featuredMemberName !== undefined
      ? prefs.featuredMemberName
      : star.featuredMemberName || null;

  const switchingProtagonistOnly =
    prefs.featuredMemberName !== undefined &&
    prefs.selectedSkinUrl === undefined &&
    prefs.customSkinUrl === undefined;

  const nextCustomSkinUrl =
    prefs.customSkinUrl !== undefined ? prefs.customSkinUrl : star.customSkinUrl || null;
  const nextCustomSkinLabel =
    prefs.customSkinLabel !== undefined
      ? prefs.customSkinLabel
      : prefs.customSkinUrl === null
      ? null
      : star.customSkinLabel || null;

  const nextSkinUrl = switchingProtagonistOnly
    ? null
    : prefs.selectedSkinUrl !== undefined
    ? prefs.selectedSkinUrl
    : star.selectedSkinUrl || null;
  const nextSkinLabel = switchingProtagonistOnly
    ? null
    : prefs.selectedSkinLabel !== undefined
    ? prefs.selectedSkinLabel
    : prefs.selectedSkinUrl === null
    ? null
    : star.selectedSkinLabel || null;
  const nextFullArt = prefs.isFullArt !== undefined ? Boolean(prefs.isFullArt) : Boolean(star.isFullArt);
  const nextGuardian =
    prefs.isFavoriteGuardian !== undefined ? Boolean(prefs.isFavoriteGuardian) : Boolean(star.isFavoriteGuardian);
  const nextAura: WalkImmortalAuraId =
    prefs.immortalAura && WALK_IMMORTAL_AURA_ORDER.includes(prefs.immortalAura)
      ? prefs.immortalAura
      : (star.immortalAura as WalkImmortalAuraId) || 'prism';
  const nextSigMovieId =
    prefs.signatureMovieId !== undefined
      ? prefs.signatureMovieId
      : star.signatureMovieId ?? null;

  await query(
    `
      INSERT INTO walk_of_fame_album_state
        (star_id, last_notified_tier, last_notified_extra_stars, selected_skin_url, selected_skin_label, custom_skin_url, custom_skin_label, featured_member_name, is_full_art, is_favorite_guardian, immortal_aura, signature_movie_id, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
      ON CONFLICT (star_id) DO UPDATE SET
        selected_skin_url = EXCLUDED.selected_skin_url,
        selected_skin_label = EXCLUDED.selected_skin_label,
        custom_skin_url = EXCLUDED.custom_skin_url,
        custom_skin_label = EXCLUDED.custom_skin_label,
        featured_member_name = EXCLUDED.featured_member_name,
        is_full_art = EXCLUDED.is_full_art,
        is_favorite_guardian = EXCLUDED.is_favorite_guardian,
        immortal_aura = EXCLUDED.immortal_aura,
        signature_movie_id = EXCLUDED.signature_movie_id,
        updated_at = CURRENT_TIMESTAMP
    `,
    [
      star.id,
      star.statusTierKey,
      star.extraStars,
      nextSkinUrl,
      nextSkinLabel,
      nextCustomSkinUrl,
      nextCustomSkinLabel,
      nextFeaturedMemberName,
      nextFullArt,
      nextGuardian,
      nextAura,
      nextSigMovieId,
    ]
  );

  const refreshed = await buildWalkOfFamePayload({ forceRefresh: false });
  return options.compact ? toCompactMutationResponse(refreshed, [star.id]) : refreshed;
}

export async function saveWalkOfFameCustomSkin(
  starId: string,
  skinUrl: string,
  skinLabel = 'Foto Personalizada',
  options: { compact?: boolean } = {}
) {
  const trimmedUrl = String(skinUrl || '').trim();
  if (!trimmedUrl) {
    throw new Error('Informe um link válido ou selecione uma imagem do computador.');
  }
  const cleanLabel = String(skinLabel || 'Foto Personalizada').trim().slice(0, 120) || 'Foto Personalizada';
  return updateWalkOfFamePreferences(
    starId,
    {
      customSkinUrl: trimmedUrl,
      customSkinLabel: cleanLabel,
      selectedSkinUrl: trimmedUrl,
      selectedSkinLabel: cleanLabel,
    },
    options
  );
}

export interface DublagemSyncItemChange {
  starId: string;
  name: string;
  beforeCount: number;
  afterCount: number;
  ceiling: number;
  beforePct: number;
  afterPct: number;
  photoAdded: boolean;
  fandomPage: string | null;
  worksIndexed: number;
  addedFilms: Array<{
    title: string;
    releaseYear: number | null;
    character: string | null;
  }>;
}

export async function syncBrazilianDubladoresFromFandom() {
  await ensureWalkOfFameTables();
  const brStars = WALK_OF_FAME_STARS.filter(
    (s) => s.kind === 'dublador' && String(s.nationalityCode || '').toLowerCase() === 'br'
  );

  // Snapshot BEFORE sync to produce an exact before -> after changelog report
  const beforePayload = await buildWalkOfFamePayload({ forceRefresh: false });
  const beforeById = new Map<string, any>();
  for (const s of beforePayload.stars) {
    if (s.kind === 'dublador' && String(s.nationalityCode || '').toLowerCase() === 'br') {
      beforeById.set(s.id, {
        watchedCount: Number(s.watchedCount || 0),
        ceiling: Number(s.ceiling || 20),
        percentage: Number(s.percentage || 0),
        photoUrl: s.photoUrl || null,
        movieIds: new Set<number>((s.watchedFilms || []).map((f: any) => Number(f.movieId))),
      });
    }
  }

  const fetchOutcomes = await runInChunks(brStars, 2, async (star) => {
    if (Array.isArray(star.groupMembers) && star.groupMembers.length > 0) {
      const mergedWorks: Array<FandomWorkCandidate & { memberNames?: string[] }> = [];
      const seenKeys = new Set<string>();
      let firstPage: string | null = null;
      let firstImage: string | null = null;
      let firstBirth: string | null = null;
      let firstDeath: string | null = null;

      for (const gm of star.groupMembers) {
        const res = await fetchFandomDubladorPage(gm.searchQuery);
        if (!res) continue;
        if (!firstPage) firstPage = res.fandomPage;
        if (!firstImage && res.fandomImageUrl) firstImage = res.fandomImageUrl;
        if (!firstBirth && res.birthDateText) firstBirth = res.birthDateText;
        if (!firstDeath && res.deathDateText) firstDeath = res.deathDateText;
        for (const w of res.works || []) {
          const k = `${w.patterns[0] || w.name}::${w.year || ''}`;
          const existing = seenKeys.has(k)
            ? mergedWorks.find((mw) => `${mw.patterns[0] || mw.name}::${mw.year || ''}` === k)
            : null;
          if (existing) {
            if (!existing.memberNames?.includes(gm.name)) {
              existing.memberNames = [...(existing.memberNames || []), gm.name];
            }
            if (w.character && !existing.character.includes(w.character)) {
              existing.character = `${existing.character} / ${w.character}`;
            }
          } else {
            seenKeys.add(k);
            mergedWorks.push({ ...w, memberNames: [gm.name] });
          }
        }
      }

      if (firstPage) {
        await upsertFandomDubladorCacheRow(star.id, {
          fandomPage: firstPage,
          fandomImageUrl: firstImage,
          birthDateText: firstBirth,
          deathDateText: firstDeath,
          introSummary: null,
          recurringActors: [],
          works: mergedWorks,
        });
        return { starId: star.id, name: star.name, ok: true, fandomPage: firstPage, worksIndexed: mergedWorks.length, error: null };
      }
      return { starId: star.id, name: star.name, ok: false, fandomPage: null, worksIndexed: 0, error: 'Nenhuma página Fandom encontrada para a dupla' };
    }

    const parsed = await fetchFandomDubladorPage(star.searchQuery);
    if (!parsed) {
      return {
        starId: star.id,
        name: star.name,
        ok: false,
        fandomPage: null,
        worksIndexed: 0,
        error: 'Página não encontrada ou indisponível na Dublagens Wikia',
      };
    }

    await upsertFandomDubladorCacheRow(star.id, parsed);
    return {
      starId: star.id,
      name: star.name,
      ok: true,
      fandomPage: parsed.fandomPage,
      worksIndexed: parsed.works.length,
      error: null,
    };
  });

  const outcomeByStarId = new Map(fetchOutcomes.map((o) => [o.starId, o]));

  invalidateWalkOfFameCache();
  let afterPayload = await buildWalkOfFamePayload({ forceRefresh: false });

  // Mint pending figurine packs if newly matched Fandom works crossed album milestones
  const anyNewOrIncreased = afterPayload.stars.some((s: any) => {
    const prev = beforeById.get(s.id);
    return prev && Number(s.watchedCount || 0) > prev.watchedCount;
  });

  let createdPacksCount = 0;
  if (anyNewOrIncreased) {
    const trig = await checkWalkOfFameMovieTrigger({
      movieId: null,
      movieTitle: 'Atualização API Dublagens Fandom',
    });
    createdPacksCount = Array.isArray(trig.createdPacks) ? trig.createdPacks.length : 0;
    afterPayload = await buildWalkOfFamePayload({ forceRefresh: false });
  }

  const updatedDubladores: DublagemSyncItemChange[] = [];
  let totalNewFilmsLinked = 0;

  for (const s of afterPayload.stars) {
    if (s.kind !== 'dublador' || String(s.nationalityCode || '').toLowerCase() !== 'br') continue;
    const prev = beforeById.get(s.id);
    const out = outcomeByStarId.get(s.id);
    const prevMovieIds: Set<number> = prev?.movieIds || new Set<number>();

    const addedFilms = (s.watchedFilms || [])
      .filter((wf: any) => !prevMovieIds.has(Number(wf.movieId)))
      .map((wf: any) => ({
        title: String(wf.title || ''),
        releaseYear: wf.releaseYear ?? null,
        character: wf.character || null,
      }));

    const beforeCount = Number(prev?.watchedCount || 0);
    const afterCount = Number(s.watchedCount || 0);
    const beforePct = Number(prev?.percentage || 0);
    const afterPct = Number(s.percentage || 0);
    const photoAdded = !prev?.photoUrl && Boolean(s.photoUrl);

    if (addedFilms.length > 0 || afterCount !== beforeCount || beforePct !== afterPct || photoAdded) {
      totalNewFilmsLinked += addedFilms.length;
      updatedDubladores.push({
        starId: s.id,
        name: s.name,
        beforeCount,
        afterCount,
        ceiling: Number(s.ceiling || 20),
        beforePct,
        afterPct,
        photoAdded,
        fandomPage: out?.fandomPage || null,
        worksIndexed: out?.worksIndexed || 0,
        addedFilms,
      });
    }
  }

  updatedDubladores.sort(
    (a, b) =>
      b.addedFilms.length - a.addedFilms.length ||
      b.afterCount - b.beforeCount - (a.afterCount - a.beforeCount) ||
      a.name.localeCompare(b.name, 'pt-BR')
  );

  const errors = fetchOutcomes.filter((o) => !o.ok).map((o) => ({ name: o.name, error: o.error }));
  const totalWorksIndexed = fetchOutcomes.reduce((acc, o) => acc + (o.worksIndexed || 0), 0);

  return {
    report: {
      processed: brStars.length,
      succeededCount: fetchOutcomes.filter((o) => o.ok).length,
      updatedCount: updatedDubladores.length,
      unchangedCount: Math.max(0, brStars.length - updatedDubladores.length - errors.length),
      errorCount: errors.length,
      totalNewFilmsLinked,
      totalWorksIndexed,
      createdPacksCount,
      updatedDubladores,
      errors,
      syncedAt: new Date().toISOString(),
    },
    payload: afterPayload,
  };
}
