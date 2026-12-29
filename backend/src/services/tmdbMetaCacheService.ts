import axios from 'axios';
import { query } from '../config/database';
import { translateIsoCountryToPt } from './movieIntegration';

export interface TmdbMovieMetaEntry {
  tmdbId: number;
  runtime: number | null;
  countries: string[];
  video: boolean;
  genreIds: number[];
  keywordNames: string[];
  isShort: boolean;
  isSpecialOrVideo: boolean;
}

const EXACT_SPECIAL_VIDEO_KEYWORDS = new Set<string>([
  'original video animation (ova)',
  'ova',
  'oav',
  'tv special',
  'television special',
  'holiday special',
  'christmas special',
  'halloween special',
  'comedy special',
  'stand-up comedy',
  'stand-up',
  'concert film',
  'live concert',
  'concert',
  'music video',
  'table read',
  'making of',
  'making-of',
  'behind the scenes',
  'featurette',
  'web series',
  'webisode',
  'blooper',
  'gag reel',
  'reunion special',
  'reunion',
  'recap',
  'clip show',
  'bonus material',
  'deleted scenes',
  'video game',
  'stage play',
]);

const SPECIAL_TITLE_REGEX =
  /\b(reunion|virtual reunion|making of|behind the scenes|table read|in concert|live at|live from|stand[- ]?up special|blooper|gag reel|featurette|tv special|holiday special|christmas special|bastidores)\b/i;

let metaTableEnsured = false;

export async function ensureTmdbMetaTable(): Promise<void> {
  if (metaTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS tmdb_movie_meta_cache (
      tmdb_id INT PRIMARY KEY,
      runtime INT,
      countries_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      video BOOLEAN NOT NULL DEFAULT FALSE,
      genre_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      keyword_names_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_short BOOLEAN NOT NULL DEFAULT FALSE,
      is_special_or_video BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  metaTableEnsured = true;
}

export function isLikelySpecialOrVideoRaw(raw: {
  title?: string | null;
  original_title?: string | null;
  video?: boolean | null;
  genre_ids?: any[] | null;
}): boolean {
  if (!raw) return false;
  if (raw.video === true) return true;
  const t1 = String(raw.title || '');
  const t2 = String(raw.original_title || '');
  if (SPECIAL_TITLE_REGEX.test(t1) || SPECIAL_TITLE_REGEX.test(t2)) return true;
  if (/:\s*(the\s+)?special$/i.test(t1) || /:\s*(the\s+)?special$/i.test(t2)) return true;
  return false;
}

export function classifyTmdbMovieMeta(tmdbId: number, data: any): TmdbMovieMetaEntry {
  const rawRuntime = Number(data?.runtime || 0);
  const runtime = Number.isFinite(rawRuntime) && rawRuntime > 0 ? Math.round(rawRuntime) : null;
  const video = Boolean(data?.video);

  const countriesSet = new Set<string>();
  const countries: string[] = [];
  const pushCountry = (iso?: string | null, fallbackName?: string | null) => {
    const label = translateIsoCountryToPt(iso, fallbackName);
    if (!label) return;
    const key = label.toLowerCase();
    if (countriesSet.has(key)) return;
    countriesSet.add(key);
    countries.push(label);
  };

  if (Array.isArray(data?.production_countries) && data.production_countries.length > 0) {
    for (const pc of data.production_countries) {
      pushCountry(pc?.iso_3166_1, pc?.name);
    }
  } else if (Array.isArray(data?.origin_country)) {
    for (const iso of data.origin_country) {
      pushCountry(String(iso || ''), null);
    }
  }

  const genreIds: number[] = Array.isArray(data?.genres)
    ? data.genres.map((g: any) => Number(g?.id || 0)).filter(Boolean)
    : Array.isArray(data?.genre_ids)
      ? data.genre_ids.map(Number).filter(Boolean)
      : [];

  const kwArr = Array.isArray(data?.keywords?.keywords)
    ? data.keywords.keywords
    : Array.isArray(data?.keywords)
      ? data.keywords
      : [];
  const keywordNames = kwArr
    .map((k: any) => String(typeof k === 'string' ? k : k?.name || '').trim().toLowerCase())
    .filter(Boolean);

  const hasSpecialKeyword = keywordNames.some((k: string) => EXACT_SPECIAL_VIDEO_KEYWORDS.has(k));
  const rawTitleSpecial = isLikelySpecialOrVideoRaw({
    title: data?.title,
    original_title: data?.original_title,
    video,
    genre_ids: genreIds,
  });

  const isSpecialOrVideo = Boolean(video || hasSpecialKeyword || rawTitleSpecial);
  const isShort = Boolean(
    !isSpecialOrVideo &&
      ((runtime != null && runtime > 0 && runtime <= 40) ||
        keywordNames.includes('short film') ||
        keywordNames.includes('animated short'))
  );

  return {
    tmdbId: Number(tmdbId),
    runtime,
    countries,
    video,
    genreIds,
    keywordNames,
    isShort,
    isSpecialOrVideo,
  };
}

function rowToMetaEntry(row: any): TmdbMovieMetaEntry {
  return {
    tmdbId: Number(row.tmdb_id),
    runtime: row.runtime != null ? Number(row.runtime) : null,
    countries: Array.isArray(row.countries_json) ? row.countries_json.map(String) : [],
    video: Boolean(row.video),
    genreIds: Array.isArray(row.genre_ids_json) ? row.genre_ids_json.map(Number) : [],
    keywordNames: Array.isArray(row.keyword_names_json) ? row.keyword_names_json.map(String) : [],
    isShort: Boolean(row.is_short),
    isSpecialOrVideo: Boolean(row.is_special_or_video),
  };
}

export async function getCachedTmdbMetaMap(tmdbIds: number[]): Promise<Map<number, TmdbMovieMetaEntry>> {
  const cleanIds = Array.from(
    new Set(tmdbIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0))
  );
  const map = new Map<number, TmdbMovieMetaEntry>();
  if (cleanIds.length === 0) return map;

  await ensureTmdbMetaTable();
  const res = await query(
    `SELECT tmdb_id, runtime, countries_json, video, genre_ids_json, keyword_names_json, is_short, is_special_or_video
     FROM tmdb_movie_meta_cache
     WHERE tmdb_id = ANY($1::int[])`,
    [cleanIds]
  );
  for (const r of res.rows) {
    map.set(Number(r.tmdb_id), rowToMetaEntry(r));
  }
  return map;
}

export async function upsertTmdbMetaFromApiData(
  tmdbId: number,
  apiData: any
): Promise<TmdbMovieMetaEntry | null> {
  const cleanId = Number(tmdbId);
  if (!Number.isFinite(cleanId) || cleanId <= 0 || !apiData) return null;
  await ensureTmdbMetaTable();
  const entry = classifyTmdbMovieMeta(cleanId, apiData);
  await query(
    `INSERT INTO tmdb_movie_meta_cache
      (tmdb_id, runtime, countries_json, video, genre_ids_json, keyword_names_json, is_short, is_special_or_video, updated_at)
     VALUES ($1, $2, $3::jsonb, $4, $5::jsonb, $6::jsonb, $7, $8, CURRENT_TIMESTAMP)
     ON CONFLICT (tmdb_id) DO UPDATE SET
       runtime = COALESCE(EXCLUDED.runtime, tmdb_movie_meta_cache.runtime),
       countries_json = CASE
         WHEN jsonb_array_length(EXCLUDED.countries_json) > 0 THEN EXCLUDED.countries_json
         ELSE tmdb_movie_meta_cache.countries_json
       END,
       video = EXCLUDED.video,
       genre_ids_json = EXCLUDED.genre_ids_json,
       keyword_names_json = CASE
         WHEN jsonb_array_length(EXCLUDED.keyword_names_json) > 0 THEN EXCLUDED.keyword_names_json
         ELSE tmdb_movie_meta_cache.keyword_names_json
       END,
       is_short = EXCLUDED.is_short,
       is_special_or_video = EXCLUDED.is_special_or_video,
       updated_at = CURRENT_TIMESTAMP`,
    [
      entry.tmdbId,
      entry.runtime,
      JSON.stringify(entry.countries),
      entry.video,
      JSON.stringify(entry.genreIds),
      JSON.stringify(entry.keywordNames),
      entry.isShort,
      entry.isSpecialOrVideo,
    ]
  );
  return entry;
}

export async function ensureTmdbMetaBatch(
  tmdbIds: number[],
  opts: {
    maxFetch?: number;
    budgetMs?: number;
    concurrency?: number;
    skipIfCoolingDown?: boolean;
  } = {}
): Promise<Map<number, TmdbMovieMetaEntry>> {
  const cleanIds = Array.from(
    new Set(tmdbIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0))
  );
  const map = await getCachedTmdbMetaMap(cleanIds);

  const token = String(process.env.TMDB_BEARER_TOKEN || '').trim();
  if (!token || opts.skipIfCoolingDown) return map;

  const maxFetch = opts.maxFetch ?? 25;
  const budgetMs = opts.budgetMs ?? 3800;
  const concurrency = Math.max(1, opts.concurrency ?? 5);
  const missing = cleanIds.filter((id) => !map.has(id)).slice(0, maxFetch);
  if (missing.length === 0) return map;

  const client = axios.create({
    baseURL: 'https://api.themoviedb.org/3',
    headers: { Authorization: `Bearer ${token}` },
    timeout: 6500,
  });

  const startedAt = Date.now();
  let cursor = 0;

  const worker = async () => {
    while (cursor < missing.length) {
      if (Date.now() - startedAt > budgetMs) break;
      const idx = cursor++;
      const tid = missing[idx];
      try {
        const res = await client.get(`/movie/${tid}`, {
          params: { language: 'pt-BR', append_to_response: 'keywords' },
        });
        if (res.data) {
          const entry = await upsertTmdbMetaFromApiData(tid, res.data);
          if (entry) map.set(tid, entry);
        }
      } catch {
        // Ignore transient single-movie fetch error and move on
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, missing.length) }, () => worker()));
  return map;
}
