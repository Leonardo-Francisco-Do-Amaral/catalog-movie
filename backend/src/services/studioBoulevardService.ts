/**
 * Boulevard dos Estúdios — Vitrines "Em Breve" de cada fachada.
 *
 * Retorna filmes de uma produtora que o usuário AINDA NÃO assistiu, priorizando:
 *   1) Itens da lista de "para assistir" (pool da Sessão Secreta / planilha de sorteio)
 *   2) Sugestões do TMDB (discover por produtora), excluindo o que já está no catálogo
 */
import axios from 'axios';
import { query } from '../config/database';
import { ensureSecretDrawTables, normalizeCompareText } from './secretDrawService';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export interface StudioShowcaseItem {
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  year: number | null;
  posterUrl: string | null;
  voteAverage: number | null;
  source: 'watchlist' | 'tmdb';
}

interface TmdbDiscoverItem {
  id: number;
  title: string;
  original_title: string;
  release_date?: string;
  poster_path?: string | null;
  vote_average?: number;
  vote_count?: number;
}

const discoverCache = new Map<string, { at: number; items: TmdbDiscoverItem[] }>();
const companySearchCache = new Map<string, { at: number; ids: number[] }>();

function tmdbHeaders() {
  return { Authorization: `Bearer ${process.env.TMDB_BEARER_TOKEN}` };
}

function yearOf(date?: string | null): number | null {
  const y = Number(String(date || '').slice(0, 4));
  return Number.isFinite(y) && y > 1800 ? y : null;
}

async function resolveCompanyIds(match: string): Promise<number[]> {
  const key = match.toLowerCase();
  const cached = companySearchCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.ids;
  const resp = await axios.get('https://api.themoviedb.org/3/search/company', {
    headers: tmdbHeaders(),
    params: { query: match },
    timeout: 12000,
  });
  const ids = (resp.data?.results || [])
    .filter((c: any) => String(c?.name || '').toLowerCase().includes(key))
    .slice(0, 4)
    .map((c: any) => Number(c.id))
    .filter((n: number) => Number.isFinite(n));
  companySearchCache.set(key, { at: Date.now(), ids });
  return ids;
}

async function discoverByCompanies(companyIds: number[]): Promise<TmdbDiscoverItem[]> {
  const key = companyIds.slice().sort((a, b) => a - b).join('|');
  const cached = discoverCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.items;

  const pages = [1, 2, 3];
  const responses = await Promise.allSettled(
    pages.map((page) =>
      axios.get('https://api.themoviedb.org/3/discover/movie', {
        headers: tmdbHeaders(),
        params: {
          with_companies: companyIds.join('|'),
          sort_by: 'popularity.desc',
          language: 'pt-BR',
          include_adult: false,
          'vote_count.gte': 40,
          page,
        },
        timeout: 12000,
      })
    )
  );
  const seen = new Set<number>();
  const items: TmdbDiscoverItem[] = [];
  for (const r of responses) {
    if (r.status !== 'fulfilled') continue;
    for (const it of r.value.data?.results || []) {
      if (!it?.id || seen.has(it.id)) continue;
      seen.add(it.id);
      items.push(it);
    }
  }
  discoverCache.set(key, { at: Date.now(), items });
  return items;
}

export async function getStudioShowcase(params: {
  companyIds: number[];
  match: string;
  limit: number;
}): Promise<{ watchlist: StudioShowcaseItem[]; suggestions: StudioShowcaseItem[]; companyIds: number[] }> {
  const match = params.match.trim();
  const limit = Math.max(2, Math.min(params.limit || 10, 30));

  // Tudo que já foi assistido (para nunca exibir na vitrine)
  const watchedRes = await query(`
    SELECT DISTINCT m.tmdb_id, m.title, m.original_title, m.release_year
    FROM movies m
    JOIN movie_views mv ON mv.movie_id = m.id
  `);
  const watchedTmdb = new Set<number>();
  const watchedNorm = new Set<string>();
  for (const row of watchedRes.rows) {
    if (row.tmdb_id) watchedTmdb.add(Number(row.tmdb_id));
    const y = row.release_year ? Number(row.release_year) : -1;
    if (row.title) watchedNorm.add(`${normalizeCompareText(row.title)}::${y}`);
    if (row.original_title) watchedNorm.add(`${normalizeCompareText(row.original_title)}::${y}`);
  }
  const isWatched = (tmdbId: number | null, title: string, original: string | null, year: number | null) => {
    if (tmdbId && watchedTmdb.has(tmdbId)) return true;
    const y = year ?? -1;
    return (
      watchedNorm.has(`${normalizeCompareText(title)}::${y}`) ||
      (!!original && watchedNorm.has(`${normalizeCompareText(original)}::${y}`))
    );
  };

  // Lista "para assistir" (pool da planilha de sorteio ainda não vista)
  await ensureSecretDrawTables();
  const poolRes = await query(`
    SELECT id, cleaned_title, clean_norm, release_year, tmdb_id, resolved_json
    FROM secret_draw_pool
    WHERE status IN ('available', 'drawn') AND matched_movie_id IS NULL
  `);
  const poolByTmdb = new Map<number, any>();
  const poolByNorm = new Map<string, any>();
  for (const row of poolRes.rows) {
    if (row.tmdb_id) poolByTmdb.set(Number(row.tmdb_id), row);
    poolByNorm.set(`${row.clean_norm}::${row.release_year ?? -1}`, row);
  }

  const watchlist: StudioShowcaseItem[] = [];
  const usedTmdb = new Set<number>();
  const matchLower = match.toLowerCase();

  // (a) itens do pool já resolvidos cujo estúdio bate com a produtora
  if (matchLower) {
    for (const row of poolRes.rows) {
      const resolved = row.resolved_json || null;
      const studios: string[] = Array.isArray(resolved?.studios) ? resolved.studios : [];
      if (!studios.some((s) => String(s).toLowerCase().includes(matchLower))) continue;
      const tmdbId = resolved?.tmdbId ? Number(resolved.tmdbId) : row.tmdb_id ? Number(row.tmdb_id) : null;
      const title = resolved?.title || row.cleaned_title;
      const year = resolved?.releaseYear ?? row.release_year ?? null;
      if (isWatched(tmdbId, title, resolved?.originalTitle || null, year)) continue;
      if (tmdbId) usedTmdb.add(tmdbId);
      watchlist.push({
        tmdbId,
        title,
        originalTitle: resolved?.originalTitle || null,
        year,
        posterUrl: resolved?.posterUrl || null,
        voteAverage: null,
        source: 'watchlist',
      });
    }
  }

  // (b) TMDB discover
  let companyIds = params.companyIds.filter((n) => Number.isFinite(n) && n > 0);
  let discovered: TmdbDiscoverItem[] = [];
  try {
    if (!companyIds.length && match) companyIds = await resolveCompanyIds(match);
    if (companyIds.length) discovered = await discoverByCompanies(companyIds);
  } catch (err: any) {
    console.warn('[StudioBoulevard] Falha ao consultar TMDB:', err.message);
  }

  const suggestions: StudioShowcaseItem[] = [];
  for (const it of discovered) {
    if (usedTmdb.has(it.id)) continue;
    const year = yearOf(it.release_date);
    if (isWatched(it.id, it.title, it.original_title, year)) continue;
    if (!it.poster_path) continue;
    const item: StudioShowcaseItem = {
      tmdbId: it.id,
      title: it.title,
      originalTitle: it.original_title || null,
      year,
      posterUrl: `${TMDB_IMG}${it.poster_path}`,
      voteAverage: typeof it.vote_average === 'number' ? Number(it.vote_average.toFixed(1)) : null,
      source: 'tmdb',
    };
    // (c) se o filme sugerido também estiver na lista "para assistir" (ainda não resolvida), promove
    const inPool =
      poolByTmdb.has(it.id) ||
      poolByNorm.has(`${normalizeCompareText(it.title)}::${year ?? -1}`) ||
      poolByNorm.has(`${normalizeCompareText(it.original_title)}::${year ?? -1}`);
    usedTmdb.add(it.id);
    if (inPool) watchlist.push({ ...item, source: 'watchlist' });
    else suggestions.push(item);
  }

  return {
    watchlist: watchlist.slice(0, limit),
    suggestions: suggestions.slice(0, limit),
    companyIds,
  };
}
