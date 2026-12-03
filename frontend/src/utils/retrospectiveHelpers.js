import { FULL_MONTH_NAMES, MONTH_NAMES, resolvePosterUrl } from './analyticsEngine';

export const GOLD_RANK_THEMES = {
  1: {
    badge: '#1 • CAMPEÃO DO ANO',
    shortBadge: '#1',
    icon: '👑',
    borderClass: 'border-amber-300',
    glowStyle: '0 0 38px rgba(251,191,36,0.75), 0 0 80px rgba(245,158,11,0.38)',
    pillClass: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border-amber-200',
    cardGlow:
      'border-amber-400/70 bg-gradient-to-br from-amber-950/55 via-zinc-950 to-zinc-950 shadow-[0_0_32px_rgba(251,191,36,0.2)]',
  },
  2: {
    badge: '#2 • VICE-CAMPEÃO',
    shortBadge: '#2',
    icon: '🥈',
    borderClass: 'border-zinc-200',
    glowStyle: '0 0 32px rgba(228,228,231,0.55), 0 0 65px rgba(56,189,248,0.28)',
    pillClass: 'bg-gradient-to-r from-zinc-200 via-white to-sky-200 text-slate-950 border-white',
    cardGlow: 'border-zinc-300/55 bg-gradient-to-br from-zinc-800/45 via-zinc-950 to-zinc-950',
  },
  3: {
    badge: '#3 • PÓDIO BRONZE',
    shortBadge: '#3',
    icon: '🥉',
    borderClass: 'border-orange-300',
    glowStyle: '0 0 30px rgba(251,146,60,0.55), 0 0 60px rgba(205,127,50,0.3)',
    pillClass: 'bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 text-slate-950 border-orange-200',
    cardGlow: 'border-orange-400/50 bg-gradient-to-br from-orange-950/40 via-zinc-950 to-zinc-950',
  },
  4: {
    badge: '#4 • TOP 5',
    shortBadge: '#4',
    icon: '💜',
    borderClass: 'border-fuchsia-400',
    glowStyle: '0 0 28px rgba(217,70,239,0.5), 0 0 55px rgba(168,85,247,0.25)',
    pillClass: 'bg-gradient-to-r from-fuchsia-500 to-purple-500 text-white border-fuchsia-300',
    cardGlow: 'border-fuchsia-500/45 bg-gradient-to-br from-fuchsia-950/35 via-zinc-950 to-zinc-950',
  },
  5: {
    badge: '#5 • TOP 5',
    shortBadge: '#5',
    icon: '💎',
    borderClass: 'border-cyan-400',
    glowStyle: '0 0 28px rgba(34,211,238,0.5), 0 0 55px rgba(14,165,233,0.25)',
    pillClass: 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 border-cyan-200',
    cardGlow: 'border-cyan-500/45 bg-gradient-to-br from-cyan-950/35 via-zinc-950 to-zinc-950',
  },
};

export const CURSE_RANK_THEMES = {
  1: {
    badge: '#1 PIOR • DADO 1 SUPREMO',
    shortBadge: '💀 #1',
    stamp: 'DADO 1 SUPREMO',
    icon: '💀',
    borderClass: 'border-rose-500',
    glowStyle: '0 0 40px rgba(244,63,94,0.8), 0 0 85px rgba(190,18,60,0.45)',
    pillClass: 'bg-gradient-to-r from-rose-600 via-red-500 to-rose-700 text-white border-rose-300',
    cardGlow:
      'border-rose-500/75 bg-gradient-to-br from-rose-950/65 via-zinc-950 to-zinc-950 shadow-[0_0_34px_rgba(244,63,94,0.26)]',
  },
  2: {
    badge: '#2 PIOR • MALDIÇÃO GRAVE',
    shortBadge: '🩸 #2',
    stamp: 'BOMBA TÓXICA',
    icon: '🩸',
    borderClass: 'border-red-400',
    glowStyle: '0 0 32px rgba(239,68,68,0.65), 0 0 65px rgba(153,27,27,0.35)',
    pillClass: 'bg-gradient-to-r from-red-600 to-rose-600 text-white border-red-300',
    cardGlow: 'border-red-500/55 bg-gradient-to-br from-red-950/45 via-zinc-950 to-zinc-950',
  },
  3: {
    badge: '#3 PIOR • ROLO QUEIMADO',
    shortBadge: '🍅 #3',
    stamp: 'REPROVADO',
    icon: '🍅',
    borderClass: 'border-purple-500',
    glowStyle: '0 0 30px rgba(168,85,247,0.6), 0 0 60px rgba(225,29,72,0.3)',
    pillClass: 'bg-gradient-to-r from-purple-700 to-rose-600 text-white border-purple-300',
    cardGlow: 'border-purple-500/50 bg-gradient-to-br from-purple-950/40 via-zinc-950 to-zinc-950',
  },
  4: {
    badge: '#4 PIOR • TROPEÇO',
    shortBadge: '🎲 #4',
    stamp: 'DECEPÇÃO',
    icon: '🎲',
    borderClass: 'border-pink-500',
    glowStyle: '0 0 28px rgba(236,72,153,0.5), 0 0 55px rgba(136,19,55,0.3)',
    pillClass: 'bg-gradient-to-r from-pink-700 to-rose-700 text-white border-pink-300',
    cardGlow: 'border-pink-500/45 bg-gradient-to-br from-pink-950/35 via-zinc-950 to-zinc-950',
  },
  5: {
    badge: '#5 PIOR • ALERTA VERMELHO',
    shortBadge: '⚠️ #5',
    stamp: 'TEMPO PERDIDO',
    icon: '⚠️',
    borderClass: 'border-orange-500',
    glowStyle: '0 0 26px rgba(249,115,22,0.5), 0 0 50px rgba(154,52,18,0.3)',
    pillClass: 'bg-gradient-to-r from-orange-700 to-red-700 text-white border-orange-300',
    cardGlow: 'border-orange-500/45 bg-gradient-to-br from-orange-950/35 via-zinc-950 to-zinc-950',
  },
};

export const GOLD_SUSPENSE_LINES = [
  'VARRENDO PELÍCULA...',
  'QUASE ESSE...',
  'ANALISANDO NOTA...',
  'AINDA NÃO...',
  'SINAL DETECTADO...',
];

export const CURSE_SUSPENSE_LINES = [
  'CHEIRINHO DE DADO 1...',
  'SERÁ ESSA BOMBA?',
  'PROCURANDO O ESTRAGO...',
  'CALMA, TEM PIOR...',
  'ALERTA DE MALDIÇÃO...',
];

export const DUEL_SUSPENSE_LINES = [
  'MEDINDO OS EXTREMOS...',
  'ENTRE O CÉU E O ABISMO...',
  'RASTREANDO CONTRASTE...',
  'QUASE LÁ...',
  'CALIBRANDO BALANÇA...',
];

export function getMovieKey(m) {
  return String(m?.movie_id ?? m?.id ?? `${m?.title || ''}_${m?.release_year || ''}`);
}

export function toWallPosterUrl(posterUrl, highRes = false) {
  const resolved = resolvePosterUrl(posterUrl);
  if (!resolved) return null;
  if (!highRes && /^https?:\/\/image\.tmdb\.org\/t\/p\/(w500|w780|original)\//i.test(resolved)) {
    return resolved.replace(/\/t\/p\/(w500|w780|original)\//i, '/t/p/w185/');
  }
  return resolved;
}

export function hashSeed(str) {
  const s = String(str || '0');
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Classifica o contraste entre a sua nota baixa e a recepção da crítica/público (IMDb / Metacritic / Rotten).
 */
export function buildCritiqueVerdict(movie) {
  const user = Number(movie?.user_rating) || 0;
  const imdb = Number(movie?.imdb_rating) || 0;
  const meta = Number(movie?.metacritic_score) || 0;
  const rotten = movie?.rotten_tomatoes_score !== null && movie?.rotten_tomatoes_score !== undefined
    ? Number(movie.rotten_tomatoes_score)
    : null;
  const runtime = Number(movie?.runtime) || 0;

  const highCritics = imdb >= 7.0 || meta >= 70 || (rotten !== null && rotten >= 75);
  const lowCritics =
    (imdb > 0 && imdb < 5.6) ||
    (meta > 0 && meta < 45) ||
    (rotten !== null && rotten < 45);

  if (highCritics && user < 6) {
    return {
      badge: 'REBELDE CONTRA A CRÍTICA',
      tone: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
      pose: 'curse',
      roast:
        'A crítica bateu palma de pé, o IMDb elogiou… e você não comprou um segundo desse circo. Personalidade forte!',
    };
  }

  if (lowCritics) {
    return {
      badge: 'TRAGÉDIA UNÂNIME',
      tone: 'border-rose-400/55 bg-rose-500/20 text-rose-200',
      pose: 'sad',
      roast:
        'Aqui ninguém tentou passar pano: você, o IMDb e a crítica concordaram em uníssono que o projetor devia ter quebrado antes.',
    };
  }

  if (runtime >= 135) {
    return {
      badge: 'SEQUESTRO DE RELÓGIO',
      tone: 'border-purple-400/55 bg-purple-500/20 text-purple-200',
      pose: 'curse',
      roast:
        `E o pior: ainda durou ${runtime} minutos! Cada ponteiro do relógio pesando uma tonelada na poltrona.`,
    };
  }

  if (user <= 4) {
    return {
      badge: 'CRÍTICO NEGATIVO • DADO 1',
      tone: 'border-rose-500/60 bg-rose-600/20 text-rose-100',
      pose: 'sad',
      roast:
        'O Arlequim até secou uma lágrima vendo essa nota. Fica registrado no cofre como aviso para gerações futuras.',
    };
  }

  return {
    badge: 'TROPEÇO DA TEMPORADA',
    tone: 'border-pink-400/50 bg-pink-500/15 text-pink-200',
    pose: 'sad',
    roast:
      'Não foi o fim do mundo, mas no meio da sua safra do ano esse aqui ficou claramente na lanterna da tabela.',
  };
}

/**
 * Monta todos os agregados de um ano selecionado (Top 5, 5 Piores, Duelo sem colisão e Abismo).
 */
export function buildYearRetrospectiveData(movies = [], selectedYear) {
  const byMovie = new Map();
  let totalViewsInYear = 0;

  (movies || []).forEach((m) => {
    if (String(m?.year_seen || '') !== String(selectedYear)) return;
    totalViewsInYear += 1;
    const key = getMovieKey(m);
    const prev = byMovie.get(key);
    const curRating = Number(m?.user_rating) || 0;
    const prevRating = Number(prev?.user_rating) || 0;
    if (!prev || curRating > prevRating) {
      byMovie.set(key, m);
    }
  });

  const uniqueMovies = Array.from(byMovie.values());
  const ratedMovies = uniqueMovies.filter((m) => Number(m?.user_rating) > 0);
  const totalRuntimeMin = uniqueMovies.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);
  const avgUserRating =
    ratedMovies.length > 0
      ? ratedMovies.reduce((acc, m) => acc + Number(m.user_rating), 0) / ratedMovies.length
      : 0;

  const sortedDesc = [...ratedMovies].sort((a, b) => {
    const rDiff = (Number(b.user_rating) || 0) - (Number(a.user_rating) || 0);
    if (Math.abs(rDiff) > 0.0001) return rDiff;
    const iDiff = (Number(b.imdb_rating) || 0) - (Number(a.imdb_rating) || 0);
    if (Math.abs(iDiff) > 0.0001) return iDiff;
    const mDiff = (Number(b.metacritic_score) || 0) - (Number(a.metacritic_score) || 0);
    if (mDiff !== 0) return mDiff;
    return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
  });

  const sortedAsc = [...ratedMovies].sort((a, b) => {
    const rDiff = (Number(a.user_rating) || 0) - (Number(b.user_rating) || 0);
    if (Math.abs(rDiff) > 0.0001) return rDiff;
    const iDiff = (Number(a.imdb_rating) || 0) - (Number(b.imdb_rating) || 0);
    if (Math.abs(iDiff) > 0.0001) return iDiff;
    const mDiff = (Number(a.metacritic_score) || 0) - (Number(b.metacritic_score) || 0);
    if (mDiff !== 0) return mDiff;
    return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
  });

  const top5 = sortedDesc.slice(0, 5);
  const bottom5 = sortedAsc.slice(0, 5);

  // Para o Duelo (Ouro vs Sangue no mesmo mural), evita colisão caso o ano tenha menos de 10 filmes
  const topKeys = new Set(top5.map((m) => getMovieKey(m)));
  const duelBottom5 = sortedAsc.filter((m) => !topKeys.has(getMovieKey(m))).slice(0, 5);

  const bestMovie = top5[0] || null;
  const worstMovie = duelBottom5[0] || bottom5[0] || null;
  const bestRating = bestMovie ? Number(bestMovie.user_rating) || 0 : 0;
  const worstRating = worstMovie ? Number(worstMovie.user_rating) || 0 : 0;
  const gapPoints = bestMovie && worstMovie ? Math.max(0, bestRating - worstRating) : 0;

  const top5Avg =
    top5.length > 0
      ? top5.reduce((acc, m) => acc + (Number(m.user_rating) || 0), 0) / top5.length
      : 0;
  const bottom5Avg =
    bottom5.length > 0
      ? bottom5.reduce((acc, m) => acc + (Number(m.user_rating) || 0), 0) / bottom5.length
      : 0;

  const top5RuntimeMin = top5.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);
  const bottom5RuntimeMin = bottom5.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);

  return {
    totalViewsInYear,
    uniqueMovies,
    ratedMovies,
    totalRuntimeMin,
    avgUserRating,
    top5,
    bottom5,
    duelBottom5,
    abyss: {
      bestMovie,
      worstMovie,
      bestRating,
      worstRating,
      gapPoints,
      top5Avg,
      bottom5Avg,
      top5RuntimeMin,
      bottom5RuntimeMin,
    },
  };
}

/**
 * Monta o mural espacial com TODOS os filmes vistos no ano (sem teto!),
 * separando destaques Ouro e/ou Sangue pelos quadrantes do mural.
 */
export function buildWallLayout(yearMovies, highlights = []) {
  const total = Math.max(1, yearMovies.length);

  const cellW = total > 160 ? 132 : total > 85 ? 150 : 172;
  const cellH = total > 160 ? 192 : total > 85 ? 218 : 248;
  const cardW = total > 160 ? 102 : total > 85 ? 116 : 132;
  const padX = total > 140 ? 120 : 145;
  const padY = total > 140 ? 115 : 135;

  const cols = Math.max(4, Math.min(20, Math.ceil(Math.sqrt(total * 1.65))));
  const rows = Math.max(2, Math.ceil(total / cols));

  const worldW = cols * cellW + padX * 2;
  const worldH = rows * cellH + padY * 2;
  const totalSlots = cols * rows;
  const usedSlots = new Set();

  const findNearestFreeSlot = (targetCol, targetRow) => {
    let bestSlot = 0;
    let bestDist = Infinity;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const idx = r * cols + c;
        if (usedSlots.has(idx)) continue;
        const dist = Math.hypot(c - targetCol, r - targetRow);
        if (dist < bestDist) {
          bestDist = dist;
          bestSlot = idx;
        }
      }
    }
    return bestSlot;
  };

  const singleAnchors = {
    5: { cx: 0.16, cy: 0.22 },
    4: { cx: 0.84, cy: 0.78 },
    3: { cx: 0.18, cy: 0.78 },
    2: { cx: 0.82, cy: 0.22 },
    1: { cx: 0.5, cy: 0.48 },
  };

  const duelGoldAnchors = {
    1: { cx: 0.26, cy: 0.48 },
    2: { cx: 0.14, cy: 0.22 },
    3: { cx: 0.36, cy: 0.2 },
    4: { cx: 0.14, cy: 0.78 },
    5: { cx: 0.36, cy: 0.8 },
  };

  const duelCurseAnchors = {
    1: { cx: 0.74, cy: 0.48 },
    2: { cx: 0.86, cy: 0.78 },
    3: { cx: 0.64, cy: 0.8 },
    4: { cx: 0.86, cy: 0.22 },
    5: { cx: 0.64, cy: 0.2 },
  };

  const isDuel = highlights.some((h) => h.alignment === 'curse') && highlights.some((h) => h.alignment === 'gold');
  const placementsByKey = new Map();

  highlights.forEach((item) => {
    const key = getMovieKey(item.movie);
    if (placementsByKey.has(key)) return;
    let anchor;
    if (isDuel) {
      anchor =
        item.alignment === 'curse'
          ? duelCurseAnchors[item.rank] || { cx: 0.75, cy: 0.5 }
          : duelGoldAnchors[item.rank] || { cx: 0.25, cy: 0.5 };
    } else {
      anchor = singleAnchors[item.rank] || { cx: 0.5, cy: 0.5 };
    }

    const tCol = Math.round(anchor.cx * (cols - 1));
    const tRow = Math.round(anchor.cy * (rows - 1));
    const slotIdx = findNearestFreeSlot(tCol, tRow);
    usedSlots.add(slotIdx);

    const col = slotIdx % cols;
    const row = Math.floor(slotIdx / cols);
    const x = padX + col * cellW + cellW / 2;
    const y = padY + row * cellH + cellH / 2;

    placementsByKey.set(key, {
      movie: item.movie,
      key,
      highlightId: item.highlightId,
      rank: item.rank,
      alignment: item.alignment,
      x,
      y,
      tilt: item.rank === 1 ? 0 : (item.rank % 2 === 0 ? 1 : -1) * 2.4,
      isHighlight: true,
    });
  });

  const highlightKeys = new Set(placementsByKey.keys());
  const freeSlotIndices = [];
  for (let i = 0; i < totalSlots; i += 1) {
    if (!usedSlots.has(i)) freeSlotIndices.push(i);
  }

  const nonHighlightShuffled = yearMovies
    .filter((m) => !highlightKeys.has(getMovieKey(m)))
    .sort((a, b) => hashSeed(getMovieKey(a)) - hashSeed(getMovieKey(b)));

  nonHighlightShuffled.forEach((movie, idx) => {
    if (idx >= freeSlotIndices.length) return;
    const slotIdx = freeSlotIndices[idx];
    const col = slotIdx % cols;
    const row = Math.floor(slotIdx / cols);
    const seed = hashSeed(getMovieKey(movie));
    const maxJitter = total > 140 ? 9 : 13;
    const jitterX = (seed % (maxJitter * 2 + 1)) - maxJitter;
    const jitterY = ((seed >> 5) % (maxJitter * 2 + 1)) - maxJitter;
    const tilt = (((seed >> 10) % 9) - 4) * 1.1;

    placementsByKey.set(getMovieKey(movie), {
      movie,
      key: getMovieKey(movie),
      highlightId: null,
      rank: null,
      alignment: null,
      x: padX + col * cellW + cellW / 2 + jitterX,
      y: padY + row * cellH + cellH / 2 + jitterY,
      tilt,
      isHighlight: false,
    });
  });

  return {
    nodes: Array.from(placementsByKey.values()),
    worldW,
    worldH,
    cardW,
    cols,
    rows,
  };
}

/**
 * Escolhe de 2 a 5 filmes aleatórios do mural para a câmera visitar em suspense antes do vencedor.
 */
export function pickRandomSuspenseStops(nonHighlightNodes, allNodes, targetKey, rank, usedGlobalKeys, maxCap = 5) {
  const pool =
    nonHighlightNodes.length >= 2
      ? nonHighlightNodes
      : allNodes.filter((n) => n.key !== targetKey);
  if (pool.length === 0) return [];

  const minStops = Math.min(maxCap, rank <= 2 ? 3 : 2);
  const maxStops = Math.min(maxCap, pool.length);
  const desiredCount =
    maxStops <= minStops
      ? maxStops
      : minStops + Math.floor(Math.random() * (maxStops - minStops + 1));

  const fresh = pool.filter((n) => !usedGlobalKeys.has(n.key));
  const candidates = fresh.length >= desiredCount ? [...fresh] : [...pool];
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const chosen = candidates.slice(0, desiredCount);
  chosen.forEach((n) => usedGlobalKeys.add(n.key));
  return chosen;
}

/**
 * Motor Web Audio para Ouro, Maldição/Dado 1, Projetor Quebrado e Carimbo.
 */
export function createRetroAudioEngine() {
  let ctx = null;
  const ensureCtx = () => {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ctx = new Ctx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (freq, startOffset, duration, type = 'sine', peak = 0.05) => {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  };

  return {
    unlock() {
      ensureCtx();
    },
    playCandidatePing(stepIdx = 0, dark = false) {
      const c = ensureCtx();
      if (!c) return;
      if (dark) {
        const base = 185 - (stepIdx % 4) * 14;
        playTone(base, 0, 0.16, 'sawtooth', 0.024);
        playTone(base * 0.94, 0.05, 0.14, 'triangle', 0.02);
      } else {
        const base = 240 + (stepIdx % 5) * 28;
        playTone(base, 0, 0.14, 'triangle', 0.032);
        playTone(base * 1.18, 0.05, 0.12, 'sine', 0.024);
      }
    },
    playGoldLock(rank) {
      if (rank === 1) {
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          playTone(f, i * 0.055, 0.78, i % 2 === 0 ? 'triangle' : 'sine', 0.065);
        });
      } else {
        const base = [392.0, 440.0, 493.88, 523.25][Math.max(0, Math.min(3, 5 - rank))] || 440;
        playTone(base, 0, 0.35, 'triangle', 0.05);
        playTone(base * 1.25, 0.06, 0.42, 'sine', 0.05);
        playTone(base * 1.5, 0.12, 0.5, 'sine', 0.045);
      }
    },
    playCurseLock(rank) {
      // Acorde menor/trítono estilo Dado 1
      if (rank === 1) {
        [233.08, 220.0, 164.81, 123.47, 98.0].forEach((f, i) => {
          playTone(f, i * 0.07, 0.68, i < 2 ? 'sawtooth' : 'triangle', 0.05);
        });
      } else {
        const base = [246.94, 220.0, 196.0, 174.61][Math.max(0, Math.min(3, 5 - rank))] || 200;
        playTone(base, 0, 0.28, 'sawtooth', 0.038);
        playTone(base * 0.707, 0.06, 0.42, 'triangle', 0.048);
        playTone(base * 0.5, 0.12, 0.5, 'sine', 0.042);
      }
    },
    playMonthPulse(avgRating = 0, hasMovies = true) {
      if (!hasMovies) {
        playTone(115, 0, 0.04, 'square', 0.014);
        return;
      }
      const norm = Math.max(0, Math.min(10, Number(avgRating) || 5)) / 10;
      const baseFreq = 220 + norm * 380;
      playTone(baseFreq, 0, 0.24, 'triangle', 0.042);
      playTone(baseFreq * 1.25, 0.045, 0.28, 'sine', 0.036);
    },
    playFinale(dark = false) {
      const freqs = dark
        ? [196.0, 185.0, 146.83, 130.81, 98.0]
        : [261.63, 392.0, 523.25, 659.25, 783.99];
      freqs.forEach((f, i) => {
        playTone(f, i * 0.06, 0.82, dark ? 'triangle' : 'sine', 0.045);
      });
    },
  };
}

function stripAccentsLower(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function resolveMonthlyVibe(topGenres = [], topTags = [], avgRating = 0, count = 0) {
  if (count === 0) {
    return {
      emoji: '🌑',
      label: 'Projetor em Repouso',
      badgeClass: 'border-zinc-800 bg-zinc-900/70 text-zinc-500',
      glowColor: 'rgba(113,113,122,0.18)',
    };
  }

  const primary = topGenres[0] || null;
  const secondary = topGenres[1] || null;
  // Se "Drama" empatar ou ficar muito perto de um gênero mais marcante, usa o gênero marcante para dar variedade
  const leadGenre =
    primary &&
    stripAccentsLower(primary.name) === 'drama' &&
    secondary &&
    secondary.count >= Math.max(1, primary.count - 1)
      ? secondary
      : primary;

  const gProbe = stripAccentsLower(leadGenre?.name || '');
  const tagProbe = stripAccentsLower(topTags[0]?.name || '');

  if (/terror|horror/.test(gProbe)) {
    return {
      emoji: '🩸',
      label: 'Mês do Terror',
      badgeClass: 'border-rose-500/45 bg-rose-500/15 text-rose-200',
      glowColor: 'rgba(244,63,94,0.34)',
    };
  }
  if (/suspense|thriller|misterio/.test(gProbe)) {
    return {
      emoji: '🕵️',
      label: 'Suspense & Mistério',
      badgeClass: 'border-purple-400/45 bg-purple-500/15 text-purple-200',
      glowColor: 'rgba(168,85,247,0.34)',
    };
  }
  if (/ficcao|sci-fi|cientifica/.test(gProbe)) {
    return {
      emoji: '🛸',
      label: 'Ficção Científica',
      badgeClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
      glowColor: 'rgba(34,211,238,0.34)',
    };
  }
  if (/acao|aventura/.test(gProbe)) {
    return {
      emoji: '⚡',
      label: 'Ação & Adrenalina',
      badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
      glowColor: 'rgba(251,191,36,0.34)',
    };
  }
  if (/comedia/.test(gProbe)) {
    return {
      emoji: '😂',
      label: 'Comédia & Leveza',
      badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
      glowColor: 'rgba(16,185,129,0.32)',
    };
  }
  if (/animacao|familia/.test(gProbe)) {
    return {
      emoji: '🎨',
      label: 'Animação & Família',
      badgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
      glowColor: 'rgba(56,189,248,0.32)',
    };
  }
  if (/fantasia/.test(gProbe)) {
    return {
      emoji: '✨',
      label: 'Fantasia & Magia',
      badgeClass: 'border-indigo-400/45 bg-indigo-500/15 text-indigo-200',
      glowColor: 'rgba(129,140,248,0.34)',
    };
  }
  if (/crime|policial/.test(gProbe)) {
    return {
      emoji: '🔫',
      label: 'Crime & Submundo',
      badgeClass: 'border-orange-400/45 bg-orange-500/15 text-orange-200',
      glowColor: 'rgba(251,146,60,0.32)',
    };
  }
  if (/romance/.test(gProbe)) {
    return {
      emoji: '💘',
      label: 'Clima de Romance',
      badgeClass: 'border-pink-400/45 bg-pink-500/15 text-pink-200',
      glowColor: 'rgba(244,114,182,0.32)',
    };
  }
  if (/guerra|historia|faroeste/.test(gProbe)) {
    return {
      emoji: '⚔️',
      label: leadGenre?.name || 'Épico & História',
      badgeClass: 'border-yellow-500/45 bg-yellow-500/15 text-yellow-200',
      glowColor: 'rgba(234,179,8,0.3)',
    };
  }
  if (/documentario/.test(gProbe)) {
    return {
      emoji: '🎥',
      label: 'Documentário',
      badgeClass: 'border-teal-400/45 bg-teal-500/15 text-teal-200',
      glowColor: 'rgba(45,212,191,0.3)',
    };
  }
  if (/musica|musical/.test(gProbe)) {
    return {
      emoji: '🎵',
      label: 'Musical & Ritmo',
      badgeClass: 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200',
      glowColor: 'rgba(232,121,249,0.3)',
    };
  }
  if (/drama/.test(gProbe)) {
    return {
      emoji: '🎭',
      label: 'Drama & Intensidade',
      badgeClass: 'border-blue-400/45 bg-blue-500/15 text-blue-200',
      glowColor: 'rgba(96,165,250,0.32)',
    };
  }
  if (/gore|terror|horror/.test(tagProbe)) {
    return {
      emoji: '🩸',
      label: 'Sessão Sombria',
      badgeClass: 'border-rose-500/45 bg-rose-500/15 text-rose-200',
      glowColor: 'rgba(244,63,94,0.32)',
    };
  }
  if (avgRating >= 8.2) {
    return {
      emoji: '👑',
      label: 'Safra Nobre',
      badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
      glowColor: 'rgba(251,191,36,0.32)',
    };
  }
  return {
    emoji: '🎞️',
    label: leadGenre?.name || topTags[0]?.name || 'Sessão Variada',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    glowColor: 'rgba(34,211,238,0.28)',
  };
}

/**
 * Monta os 12 quadros mensais (Jan..Dez) para o Ato II: "O Rolo dos 12 Meses".
 */
export function buildMonthlyReelData(movies = [], selectedYear) {
  const buckets = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    shortName: MONTH_NAMES[idx],
    fullName: FULL_MONTH_NAMES[idx],
    seenKeys: new Set(),
    movies: [],
    tagMap: new Map(),
    genreMap: new Map(),
  }));

  let unassignedMonthCount = 0;
  const yearTagMap = new Map();
  const yearGenreMap = new Map();

  (movies || []).forEach((m) => {
    if (String(m?.year_seen || '') !== String(selectedYear)) return;
    const mNum = parseInt(String(m?.month_seen || ''), 10);
    if (!Number.isFinite(mNum) || mNum < 1 || mNum > 12) {
      unassignedMonthCount += 1;
      return;
    }

    const bucket = buckets[mNum - 1];
    const key = getMovieKey(m);
    if (bucket.seenKeys.has(key)) return;
    bucket.seenKeys.add(key);
    bucket.movies.push(m);

    const tags = Array.isArray(m?.tags) ? m.tags : [];
    tags.forEach((raw) => {
      const t = String(raw || '').trim();
      if (!t) return;
      bucket.tagMap.set(t, (bucket.tagMap.get(t) || 0) + 1);
      yearTagMap.set(t, (yearTagMap.get(t) || 0) + 1);
    });

    const genres = Array.isArray(m?.genres) ? m.genres : [];
    genres.forEach((raw) => {
      const g = String(raw || '').trim();
      if (!g) return;
      bucket.genreMap.set(g, (bucket.genreMap.get(g) || 0) + 1);
      yearGenreMap.set(g, (yearGenreMap.get(g) || 0) + 1);
    });
  });

  const months = buckets.map((b) => {
    const sortedByRating = [...b.movies].sort(
      (a, c) => (Number(c.user_rating) || 0) - (Number(a.user_rating) || 0)
    );
    const rated = sortedByRating.filter((m) => Number(m?.user_rating) > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((acc, m) => acc + Number(m.user_rating), 0) / rated.length
        : 0;
    const runtimeMin = b.movies.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);

    const topTags = Array.from(b.tagMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, c) => c.count - a.count || a.name.localeCompare(c.name, 'pt-BR'))
      .slice(0, 4);

    // Em caso de empate na contagem do mês, prioriza gêneros mais característicos antes de "Drama"
    const topGenres = Array.from(b.genreMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, c) => {
        if (c.count !== a.count) return c.count - a.count;
        const aDrama = stripAccentsLower(a.name) === 'drama' ? 1 : 0;
        const cDrama = stripAccentsLower(c.name) === 'drama' ? 1 : 0;
        if (aDrama !== cDrama) return aDrama - cDrama;
        return a.name.localeCompare(c.name, 'pt-BR');
      })
      .slice(0, 4);

    const topTag = topTags[0]?.name || null;
    const topGenre = topGenres[0]?.name || null;
    const vibe = resolveMonthlyVibe(topGenres, topTags, avgRating, b.movies.length);

    const bestMovie = rated[0] || sortedByRating[0] || null;
    const worstMovie = rated.length >= 2 ? rated[rated.length - 1] : null;

    return {
      month: b.month,
      shortName: b.shortName,
      fullName: b.fullName,
      movies: sortedByRating,
      count: b.movies.length,
      ratedCount: rated.length,
      runtimeMin,
      avgRating,
      topTags,
      topGenres,
      topTag,
      topGenre,
      vibe,
      bestMovie,
      worstMovie,
    };
  });

  const activeMonths = months.filter((m) => m.count > 0);
  const ratedMonthsMulti = months.filter((m) => m.ratedCount >= 2);
  const ratedMonthsPool = ratedMonthsMulti.length > 0 ? ratedMonthsMulti : months.filter((m) => m.ratedCount >= 1);

  const marathonMonth =
    [...activeMonths].sort((a, b) => b.count - a.count || b.runtimeMin - a.runtimeMin)[0] || null;
  const goldenMonth =
    [...ratedMonthsPool].sort((a, b) => b.avgRating - a.avgRating || b.ratedCount - a.ratedCount)[0] || null;
  const strictMonth =
    [...ratedMonthsPool].sort((a, b) => a.avgRating - b.avgRating || b.ratedCount - a.ratedCount)[0] || null;

  const topYearTags = Array.from(yearTagMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));

  const topYearGenres = Array.from(yearGenreMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));

  return {
    months,
    activeMonthsCount: activeMonths.length,
    unassignedMonthCount,
    maxMonthCount: activeMonths.reduce((mx, m) => Math.max(mx, m.count), 1),
    marathonMonth,
    goldenMonth,
    strictMonth,
    topYearTag: topYearTags[0] || null,
    topYearGenre: topYearGenres[0] || null,
    topYearGenres: topYearGenres.slice(0, 3),
  };
}

/**
 * Resolve paleta, ícone e efeito climático CSS para qualquer gênero do catálogo.
 */
export function resolveGenreAtmosphere(genreName) {
  const g = stripAccentsLower(genreName || '');
  if (/terror|horror/.test(g)) {
    return {
      weather: 'terror',
      emoji: '🩸',
      tagline: 'Neblina Carmesim & Susto',
      accentHex: '#f43f5e',
      bgGradient: 'radial-gradient(ellipse at 50% 25%, rgba(225,29,72,0.32), rgba(20,4,10,0.96) 65%, #050204 100%)',
      borderClass: 'border-rose-500/45',
      pillClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    };
  }
  if (/suspense|thriller|misterio/.test(g)) {
    return {
      weather: 'rain',
      emoji: '🕵️',
      tagline: 'Chuva Noir & Tensão',
      accentHex: '#a855f7',
      bgGradient: 'radial-gradient(ellipse at 70% 20%, rgba(168,85,247,0.28), rgba(15,8,28,0.96) 65%, #05030a 100%)',
      borderClass: 'border-purple-500/45',
      pillClass: 'border-purple-400/50 bg-purple-500/20 text-purple-200',
    };
  }
  if (/ficcao|sci-fi|cientifica/.test(g)) {
    return {
      weather: 'stars',
      emoji: '🛸',
      tagline: 'Órbita Neon & Futuro',
      accentHex: '#22d3ee',
      bgGradient: 'radial-gradient(ellipse at 50% 20%, rgba(34,211,238,0.28), rgba(6,18,30,0.96) 65%, #02060b 100%)',
      borderClass: 'border-cyan-400/45',
      pillClass: 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200',
    };
  }
  if (/acao|aventura/.test(g)) {
    return {
      weather: 'embers',
      emoji: '⚡',
      tagline: 'Fagulhas & Adrenalina',
      accentHex: '#fbbf24',
      bgGradient: 'radial-gradient(ellipse at 50% 20%, rgba(245,158,11,0.3), rgba(26,14,4,0.96) 65%, #080402 100%)',
      borderClass: 'border-amber-400/45',
      pillClass: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
    };
  }
  if (/comedia|animacao|familia|musica|musical/.test(g)) {
    return {
      weather: 'bokeh',
      emoji: /animacao|familia/.test(g) ? '🎨' : /musica|musical/.test(g) ? '🎵' : '😂',
      tagline: 'Luz Quente & Leveza',
      accentHex: '#10b981',
      bgGradient: 'radial-gradient(ellipse at 50% 22%, rgba(16,185,129,0.26), rgba(6,22,18,0.96) 65%, #030907 100%)',
      borderClass: 'border-emerald-400/45',
      pillClass: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200',
    };
  }
  if (/fantasia/.test(g)) {
    return {
      weather: 'stars',
      emoji: '✨',
      tagline: 'Brilho Arcano & Magia',
      accentHex: '#818cf8',
      bgGradient: 'radial-gradient(ellipse at 50% 22%, rgba(129,140,248,0.3), rgba(14,12,34,0.96) 65%, #04040c 100%)',
      borderClass: 'border-indigo-400/45',
      pillClass: 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200',
    };
  }
  if (/crime|policial|guerra|faroeste/.test(g)) {
    return {
      weather: 'embers',
      emoji: /guerra/.test(g) ? '⚔️' : '🔫',
      tagline: 'Pólvora & Submundo',
      accentHex: '#fb923c',
      bgGradient: 'radial-gradient(ellipse at 50% 22%, rgba(249,115,22,0.28), rgba(26,10,6,0.96) 65%, #080403 100%)',
      borderClass: 'border-orange-400/45',
      pillClass: 'border-orange-400/50 bg-orange-500/20 text-orange-200',
    };
  }
  if (/romance/.test(g)) {
    return {
      weather: 'bokeh',
      emoji: '💘',
      tagline: 'Luz Dourada & Paixão',
      accentHex: '#f472b6',
      bgGradient: 'radial-gradient(ellipse at 50% 22%, rgba(244,114,182,0.28), rgba(28,8,20,0.96) 65%, #090307 100%)',
      borderClass: 'border-pink-400/45',
      pillClass: 'border-pink-400/50 bg-pink-500/20 text-pink-200',
    };
  }
  return {
    weather: 'rain',
    emoji: '🎭',
    tagline: 'Chuva Noir & Intensidade',
    accentHex: '#60a5fa',
    bgGradient: 'radial-gradient(ellipse at 65% 20%, rgba(59,130,246,0.24), rgba(10,16,30,0.96) 65%, #04060c 100%)',
    borderClass: 'border-blue-400/45',
    pillClass: 'border-blue-400/50 bg-blue-500/20 text-blue-200',
  };
}

/**
 * Agrupa os meses ativos do ano em 2 a 4 "Capítulos da Sua Mente" conforme mudança de gênero dominante (Opção 3).
 */
export function buildNarrativeChaptersData(reelData) {
  const active = (reelData?.months || []).filter((m) => m.count > 0);
  if (active.length === 0) return [];

  // Divide em 2 a 4 arcos temporais naturais (respeitando grupos de gêneros consecutivos quando possível)
  const targetChapters = active.length <= 2 ? active.length : active.length <= 5 ? 2 : active.length <= 9 ? 3 : 4;
  const groups = [];
  const chunkSize = Math.ceil(active.length / targetChapters);

  for (let i = 0; i < active.length; i += chunkSize) {
    groups.push(active.slice(i, i + chunkSize));
  }

  const chapterPrefixes = ['Prólogo', 'A Virada', 'O Clímax', 'Epílogo'];

  return groups.map((slice, idx) => {
    const movies = slice.flatMap((m) => m.movies);
    const rated = movies.filter((m) => Number(m?.user_rating) > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((acc, m) => acc + Number(m.user_rating), 0) / rated.length
        : 0;
    const runtimeMin = movies.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);

    const genreCount = new Map();
    movies.forEach((m) => {
      (Array.isArray(m?.genres) ? m.genres : []).forEach((raw) => {
        const g = String(raw || '').trim();
        if (g) genreCount.set(g, (genreCount.get(g) || 0) + 1);
      });
    });

    const topGenres = Array.from(genreCount.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        const aD = stripAccentsLower(a.name) === 'drama' ? 1 : 0;
        const bD = stripAccentsLower(b.name) === 'drama' ? 1 : 0;
        if (aD !== bD) return aD - bD;
        return a.name.localeCompare(b.name, 'pt-BR');
      })
      .slice(0, 3);

    const leadGenre =
      topGenres[0] &&
      stripAccentsLower(topGenres[0].name) === 'drama' &&
      topGenres[1] &&
      topGenres[1].count >= Math.max(1, topGenres[0].count - 1)
        ? topGenres[1].name
        : topGenres[0]?.name || 'Cinema';

    const atmo = resolveGenreAtmosphere(leadGenre);
    const sortedMovies = [...movies].sort(
      (a, b) => (Number(b.user_rating) || 0) - (Number(a.user_rating) || 0)
    );
    const heroMovie = sortedMovies[0] || null;
    const startMonth = slice[0];
    const endMonth = slice[slice.length - 1];
    const spanLabel =
      startMonth.month === endMonth.month
        ? startMonth.fullName
        : `${startMonth.shortName} – ${endMonth.shortName}`;

    const arcTitle = chapterPrefixes[idx] || `Capítulo ${idx + 1}`;

    return {
      id: `chap_${idx + 1}`,
      number: idx + 1,
      roman: ['I', 'II', 'III', 'IV'][idx] || String(idx + 1),
      arcTitle,
      chapterTitle: `${arcTitle}: Era de ${leadGenre}`,
      spanLabel,
      leadGenre,
      topGenres,
      atmo,
      movies: sortedMovies,
      collagePosters: sortedMovies.slice(0, 3),
      heroMovie,
      count: movies.length,
      avgRating,
      runtimeMin,
    };
  });
}

/**
 * Monta os dados da "Guerra dos Gêneros" do ano (Opção 4).
 */
export function buildGenreWarData(movies = [], selectedYear) {
  const byMovie = new Map();
  (movies || []).forEach((m) => {
    if (String(m?.year_seen || '') !== String(selectedYear)) return;
    const key = getMovieKey(m);
    const prev = byMovie.get(key);
    const curRating = Number(m?.user_rating) || 0;
    const prevRating = Number(prev?.user_rating) || 0;
    if (!prev || curRating > prevRating) {
      byMovie.set(key, m);
    }
  });

  const genreMap = new Map();
  Array.from(byMovie.values()).forEach((m) => {
    const genres = Array.isArray(m?.genres) ? m.genres : [];
    genres.forEach((raw) => {
      const name = String(raw || '').trim();
      if (!name) return;
      if (!genreMap.has(name)) {
        genreMap.set(name, { name, movies: [] });
      }
      genreMap.get(name).movies.push(m);
    });
  });

  const allGenres = Array.from(genreMap.values())
    .map((entry) => {
      const sorted = [...entry.movies].sort(
        (a, b) => (Number(b.user_rating) || 0) - (Number(a.user_rating) || 0)
      );
      const rated = sorted.filter((m) => Number(m?.user_rating) > 0);
      const avgRating =
        rated.length > 0
          ? rated.reduce((acc, m) => acc + Number(m.user_rating), 0) / rated.length
          : 0;
      const runtimeMin = sorted.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);
      return {
        name: entry.name,
        movies: sorted,
        count: sorted.length,
        ratedCount: rated.length,
        avgRating,
        runtimeMin,
        bestMovie: rated[0] || sorted[0] || null,
        worstMovie: rated.length >= 2 ? rated[rated.length - 1] : null,
        atmo: resolveGenreAtmosphere(entry.name),
      };
    })
    .sort((a, b) => b.count - a.count || b.avgRating - a.avgRating);

  const kingOfVolume = allGenres[0] || null;

  // Para médias (Queridinho vs Traidor), prioriza gêneros com >= 2 filmes avaliados
  const multiRated = allGenres.filter((g) => g.ratedCount >= 2);
  const ratedPool = multiRated.length >= 2 ? multiRated : allGenres.filter((g) => g.ratedCount >= 1);

  const hiddenDarling =
    [...ratedPool].sort((a, b) => b.avgRating - a.avgRating || b.count - a.count)[0] || null;
  const traitorCandidates = ratedPool.filter((g) => g.name !== hiddenDarling?.name);
  const traitorPool = traitorCandidates.length > 0 ? traitorCandidates : ratedPool;
  const traitorGenre =
    [...traitorPool].sort((a, b) => a.avgRating - b.avgRating || b.count - a.count)[0] || null;

  return {
    genres: allGenres.slice(0, 10),
    totalGenresCount: allGenres.length,
    kingOfVolume,
    hiddenDarling,
    traitorGenre,
  };
}
