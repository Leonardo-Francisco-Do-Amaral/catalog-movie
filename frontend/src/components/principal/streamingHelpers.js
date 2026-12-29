import axios from 'axios';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';

export const ACCENT_STYLES = {
  purple: {
    badge: 'bg-purple-500/20 border-purple-400/50 text-purple-200',
    pill: 'bg-purple-500/15 hover:bg-purple-500/25 border-purple-400/45 text-purple-200',
    glow: 'from-purple-950/60 via-zinc-950 to-zinc-950 border-purple-400/40',
    title: 'text-purple-200',
  },
  fuchsia: {
    badge: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200',
    pill: 'bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border-fuchsia-400/45 text-fuchsia-200',
    glow: 'from-fuchsia-950/50 via-zinc-950 to-zinc-950 border-fuchsia-400/40',
    title: 'text-fuchsia-200',
  },
  emerald: {
    badge: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200',
    pill: 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/45 text-emerald-200',
    glow: 'from-emerald-950/45 via-zinc-950 to-zinc-950 border-emerald-400/40',
    title: 'text-emerald-200',
  },
  cyan: {
    badge: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',
    pill: 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/45 text-cyan-200',
    glow: 'from-cyan-950/45 via-zinc-950 to-zinc-950 border-cyan-400/40',
    title: 'text-cyan-200',
  },
  indigo: {
    badge: 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200',
    pill: 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-400/45 text-indigo-200',
    glow: 'from-indigo-950/45 via-zinc-950 to-zinc-950 border-indigo-400/40',
    title: 'text-indigo-200',
  },
  amber: {
    badge: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    pill: 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/45 text-amber-200',
    glow: 'from-amber-950/45 via-zinc-950 to-zinc-950 border-amber-400/40',
    title: 'text-amber-200',
  },
  rose: {
    badge: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    pill: 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/45 text-rose-200',
    glow: 'from-rose-950/45 via-zinc-950 to-zinc-950 border-rose-400/40',
    title: 'text-rose-200',
  },
  sky: {
    badge: 'bg-sky-500/20 border-sky-400/50 text-sky-200',
    pill: 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/45 text-sky-200',
    glow: 'from-sky-950/45 via-zinc-950 to-zinc-950 border-sky-400/40',
    title: 'text-sky-200',
  },
};

export function getAccentStyle(accent) {
  return ACCENT_STYLES[accent] || ACCENT_STYLES.amber;
}

export function resolveItemPosterUrl(item) {
  if (!item?.posterUrl) return null;
  return resolveBackendAssetUrl(item.posterUrl);
}

export function resolveItemBackdropUrl(item) {
  if (!item || item.capsuleLocked) return null;
  if (item.backdropUrl) return resolveBackendAssetUrl(item.backdropUrl);
  return null;
}

export function buildYoutubeEmbedUrl(youtubeKey, { muted = true, autoplay = true, controls = false } = {}) {
  if (!youtubeKey) return null;
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    mute: muted ? '1' : '0',
    controls: controls ? '1' : '0',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    loop: '1',
    playlist: youtubeKey,
  });
  return `https://www.youtube.com/embed/${encodeURIComponent(youtubeKey)}?${params.toString()}`;
}

const trailerSessionCache = new Map();
const trailerInFlightMap = new Map();

export function getCachedTrailerData(item) {
  if (!item) return null;
  if (item.capsuleLocked) {
    return { lockedByCapsule: true, youtubeKey: null, overview: null, backdropUrl: null };
  }
  const key = item.tmdbId
    ? `tmdb:${item.tmdbId}`
    : `title:${String(item.title || '').toLowerCase()}:${item.releaseYear || 'any'}`;
  return trailerSessionCache.get(key) || null;
}

export async function fetchTrailerCached(item, includeLab = false) {
  if (!item) return null;
  // Proteção estrita no cliente antes mesmo de chamar o backend
  if (item.capsuleLocked || item.trailerLocked) {
    return { lockedByCapsule: true, youtubeKey: null, overview: null, backdropUrl: null };
  }

  const key = item.tmdbId
    ? `tmdb:${item.tmdbId}`
    : `title:${String(item.title || '').toLowerCase()}:${item.releaseYear || 'any'}`;

  if (trailerSessionCache.has(key)) {
    return trailerSessionCache.get(key);
  }
  if (trailerInFlightMap.has(key)) {
    return trailerInFlightMap.get(key);
  }

  const reqPromise = axios
    .get(`${API_BASE_URL}/streaming/trailer`, {
      params: {
        ...(item.tmdbId ? { tmdbId: item.tmdbId } : {}),
        ...(item.title ? { title: item.title } : {}),
        ...(item.releaseYear ? { year: item.releaseYear } : {}),
        includeLab: includeLab ? '1' : '0',
      },
      timeout: 12000,
    })
    .then((res) => {
      const payload = res.data?.data || { lockedByCapsule: false, youtubeKey: null };
      trailerSessionCache.set(key, payload);
      return payload;
    })
    .catch(() => ({ lockedByCapsule: false, youtubeKey: null, overview: null, backdropUrl: null }))
    .finally(() => {
      trailerInFlightMap.delete(key);
    });

  trailerInFlightMap.set(key, reqPromise);
  return reqPromise;
}

export function getStreamingPinKey(item) {
  if (!item) return '';
  if (item.pinKey) return String(item.pinKey);
  const tid = item.tmdbId != null && Number.isFinite(Number(item.tmdbId)) && Number(item.tmdbId) > 0
    ? Number(item.tmdbId)
    : null;
  if (tid) return `tmdb:${tid}`;
  const norm = String(item.title || item.originalTitle || '')
    .replace(/\u00A0/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`´"]/g, '')
    .replace(/&/g, ' e ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const yr =
    item.releaseYear != null && Number.isFinite(Number(item.releaseYear))
      ? Number(item.releaseYear)
      : 'any';
  return `title:${norm || 'untitled'}:${yr}`;
}

export function clearTrailerSessionCache() {
  trailerSessionCache.clear();
}
