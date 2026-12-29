import { FULL_MONTH_NAMES, MONTH_NAMES, resolvePosterUrl } from './analyticsEngine';

export const PERSONAL_CAPSULE_TAGS_META = [
  { name: 'Abuso Familiar', icon: '💔' },
  { name: 'Criança Malvada', icon: '😈' },
  { name: 'Em Família', icon: '👨‍👩‍👧‍👦' },
  { name: 'Emocionante', icon: '🥹' },
  { name: 'Final Épico', icon: '🎆' },
  { name: 'Gore', icon: '🩸' },
  { name: 'Trágico', icon: '🥀' },
  { name: 'Vilão', icon: '🦹' },
];

export const CRITIC_CONSENSUS_CATEGORIES = [
  {
    id: 'tragedy',
    min: 0,
    max: 29,
    defaultScore: 18,
    icon: '💀',
    label: 'Massa Falida',
    rangeLabel: '0–29%',
    desc: 'A crítica vai massacrar sem piedade',
    pillCls: 'border-rose-500/60 bg-rose-950/60 text-rose-200',
  },
  {
    id: 'cold',
    min: 30,
    max: 49,
    defaultScore: 40,
    icon: '🍅',
    label: 'Rejeição Fria',
    rangeLabel: '30–49%',
    desc: 'Vai torcer o nariz com vontade',
    pillCls: 'border-orange-500/60 bg-orange-950/50 text-orange-200',
  },
  {
    id: 'divided',
    min: 50,
    max: 64,
    defaultScore: 57,
    icon: '⚖️',
    label: 'Dividiu a Sala',
    rangeLabel: '50–64%',
    desc: 'Metade aplaude, metade reclama',
    pillCls: 'border-yellow-500/60 bg-yellow-950/45 text-yellow-200',
  },
  {
    id: 'solid',
    min: 65,
    max: 76,
    defaultScore: 71,
    icon: '👍',
    label: 'Passou de Ano',
    rangeLabel: '65–76%',
    desc: 'Aprovação sólida, sem exagero',
    pillCls: 'border-emerald-400/60 bg-emerald-950/45 text-emerald-200',
  },
  {
    id: 'acclaimed',
    min: 77,
    max: 89,
    defaultScore: 83,
    icon: '🔥',
    label: 'Muito Aclamado',
    rangeLabel: '77–89%',
    desc: 'Os críticos vão elogiar forte',
    pillCls: 'border-cyan-400/60 bg-cyan-950/50 text-cyan-200',
  },
  {
    id: 'beloved',
    min: 90,
    max: 100,
    defaultScore: 94,
    icon: '👑',
    label: 'Os Críticos Vão Amar',
    rangeLabel: '90–100%',
    desc: 'Média acima de 90 — aclamação geral!',
    pillCls: 'border-amber-300/75 bg-amber-500/25 text-amber-100',
  },
];

export function resolveCriticCategoryClient(score100) {
  if (score100 === null || score100 === undefined || !Number.isFinite(Number(score100))) return null;
  const s = Math.max(0, Math.min(100, Math.round(Number(score100))));
  return (
    CRITIC_CONSENSUS_CATEGORIES.find((c) => s >= c.min && s <= c.max) ||
    CRITIC_CONSENSUS_CATEGORIES[CRITIC_CONSENSUS_CATEGORIES.length - 1]
  );
}

export const CAPSULE_ARCANE_SEAL_META = {
  id: 'arcane',
  name: 'Jaula Rúnica Arcana',
  badge: '🔮 Selo Arcano',
  desc: 'Círculo místico giratório + cadeado de cristal roxo e dourado',
};

export const CAPSULE_SYNC_PHASE_MAP = {
  stars_colorful_2: {
    phaseId: 'stars_colorful_2',
    starTier: 'colorful_2',
    icon: '🌟🌟',
    label: '2 Estrelas Coloridas',
    shortLabel: '2 Coloridas',
    desc: 'Acima de 90% — previsão quase cirúrgica em todos os atributos!',
    isSynced: true,
    ringStroke: '#f472b6',
    badgeCls:
      'bg-gradient-to-r from-amber-400/25 via-fuchsia-400/25 to-cyan-400/25 text-amber-100 border-amber-300/75',
    glowCls: 'shadow-[0_0_40px_rgba(232,121,249,0.45)]',
  },
  stars_yellow_1_5: {
    phaseId: 'stars_yellow_1_5',
    starTier: 'yellow_1_5',
    icon: '⭐✨',
    label: '1,5 Estrela Amarela',
    shortLabel: '1,5 Amarela',
    desc: 'Entre 80% e 89% — leitura muito forte da sua sessão real.',
    isSynced: true,
    ringStroke: '#facc15',
    badgeCls: 'bg-amber-500/25 text-amber-100 border-amber-300/75',
    glowCls: 'shadow-[0_0_32px_rgba(250,204,21,0.38)]',
  },
  stars_yellow_1: {
    phaseId: 'stars_yellow_1',
    starTier: 'yellow_1',
    icon: '⭐',
    label: '1 Estrela Amarela',
    shortLabel: '1 Amarela',
    desc: 'Entre 70% e 79% — boa sintonia na maioria das comparações.',
    isSynced: true,
    ringStroke: '#eab308',
    badgeCls: 'bg-yellow-500/20 text-yellow-100 border-yellow-400/70',
    glowCls: 'shadow-[0_0_28px_rgba(234,179,8,0.35)]',
  },
  stars_yellow_0_5: {
    phaseId: 'stars_yellow_0_5',
    starTier: 'yellow_0_5',
    icon: '🌗',
    label: 'Meia Estrela Amarela',
    shortLabel: '½ Amarela',
    desc: 'Entre 60% e 69% — você pegou o rumo certo da sessão.',
    isSynced: true,
    ringStroke: '#fde047',
    badgeCls: 'bg-yellow-500/15 text-yellow-200 border-yellow-400/55',
    glowCls: 'shadow-[0_0_24px_rgba(253,224,71,0.28)]',
  },
  stars_none: {
    phaseId: 'stars_none',
    starTier: 'none',
    icon: '➖',
    label: 'Sem Estrelas',
    shortLabel: 'Nada',
    desc: 'Entre 41% e 59% — zona neutra, metade acerto e metade surpresa.',
    isSynced: false,
    ringStroke: '#71717a',
    badgeCls: 'bg-zinc-800/80 text-zinc-200 border-zinc-600/70',
    glowCls: 'shadow-[0_0_20px_rgba(161,161,170,0.2)]',
  },
  stars_black_1: {
    phaseId: 'stars_black_1',
    starTier: 'black_1',
    icon: '🖤',
    label: '1 Estrela Preta',
    shortLabel: '1 Preta',
    desc: 'Entre 26% e 40% — o filme real fugiu bem do que você imaginou.',
    isSynced: false,
    ringStroke: '#94a3b8',
    badgeCls: 'bg-zinc-950/90 text-zinc-200 border-zinc-400/60',
    glowCls: 'shadow-[0_0_24px_rgba(148,163,184,0.25)]',
  },
  stars_black_2: {
    phaseId: 'stars_black_2',
    starTier: 'black_2',
    icon: '🖤🖤',
    label: '2 Estrelas Pretas',
    shortLabel: '2 Pretas',
    desc: '25% ou menos — reviravolta total em relação ao que você apostou!',
    isSynced: false,
    ringStroke: '#f43f5e',
    badgeCls: 'bg-black/95 text-rose-200 border-rose-400/65',
    glowCls: 'shadow-[0_0_28px_rgba(244,63,94,0.35)]',
  },
};

export function resolveSyncPhaseClient(duelResultOrAccuracy) {
  const acc =
    typeof duelResultOrAccuracy === 'number'
      ? duelResultOrAccuracy
      : Number(duelResultOrAccuracy?.accuracy || 0);
  if (acc >= 90) return CAPSULE_SYNC_PHASE_MAP.stars_colorful_2;
  if (acc >= 80) return CAPSULE_SYNC_PHASE_MAP.stars_yellow_1_5;
  if (acc >= 70) return CAPSULE_SYNC_PHASE_MAP.stars_yellow_1;
  if (acc >= 60) return CAPSULE_SYNC_PHASE_MAP.stars_yellow_0_5;
  if (acc > 40) return CAPSULE_SYNC_PHASE_MAP.stars_none;
  if (acc > 25) return CAPSULE_SYNC_PHASE_MAP.stars_black_1;
  return CAPSULE_SYNC_PHASE_MAP.stars_black_2;
}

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

  const lowRatedMovies = ratedMovies.filter((m) => Number(m.user_rating) <= 5);
  const lowRatedRuntimeMin = lowRatedMovies.reduce(
    (acc, m) => acc + Math.max(0, Number(m?.runtime) || 0),
    0
  );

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
      lowRatedCount: lowRatedMovies.length,
      lowRatedRuntimeMin,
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
  const yearUniqueMap = new Map();
  const yearTagMap = new Map();
  const yearGenreMap = new Map();

  (movies || []).forEach((m) => {
    if (String(m?.year_seen || '') !== String(selectedYear)) return;
    const key = getMovieKey(m);

    // Soma no balanço total do ano (sem duplicar o mesmo filme)
    if (!yearUniqueMap.has(key)) {
      yearUniqueMap.set(key, m);
      const tags = Array.isArray(m?.tags) ? m.tags : [];
      tags.forEach((raw) => {
        const t = String(raw || '').trim();
        if (t) yearTagMap.set(t, (yearTagMap.get(t) || 0) + 1);
      });
      const genres = Array.isArray(m?.genres) ? m.genres : [];
      genres.forEach((raw) => {
        const g = String(raw || '').trim();
        if (g) yearGenreMap.set(g, (yearGenreMap.get(g) || 0) + 1);
      });
    } else {
      const prev = yearUniqueMap.get(key);
      if ((Number(m?.user_rating) || 0) > (Number(prev?.user_rating) || 0)) {
        yearUniqueMap.set(key, m);
      }
    }

    const mNum = parseInt(String(m?.month_seen || ''), 10);
    if (!Number.isFinite(mNum) || mNum < 1 || mNum > 12) {
      unassignedMonthCount += 1;
      return;
    }

    const bucket = buckets[mNum - 1];
    if (bucket.seenKeys.has(key)) return;
    bucket.seenKeys.add(key);
    bucket.movies.push(m);

    const tags = Array.isArray(m?.tags) ? m.tags : [];
    tags.forEach((raw) => {
      const t = String(raw || '').trim();
      if (t) bucket.tagMap.set(t, (bucket.tagMap.get(t) || 0) + 1);
    });

    const genres = Array.isArray(m?.genres) ? m.genres : [];
    genres.forEach((raw) => {
      const g = String(raw || '').trim();
      if (g) bucket.genreMap.set(g, (bucket.genreMap.get(g) || 0) + 1);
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
      .slice(0, 6);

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
      .slice(0, 6);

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

  const uniqueYearMovies = Array.from(yearUniqueMap.values());
  const ratedYearMovies = uniqueYearMovies.filter((m) => Number(m?.user_rating) > 0);
  const totalRuntimeMin = uniqueYearMovies.reduce((acc, m) => acc + (Number(m?.runtime) || 0), 0);
  const avgUserRating =
    ratedYearMovies.length > 0
      ? ratedYearMovies.reduce((acc, m) => acc + Number(m.user_rating), 0) / ratedYearMovies.length
      : 0;

  const allYearTags = Array.from(yearTagMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));

  const allYearGenres = Array.from(yearGenreMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));

  return {
    months,
    activeMonthsCount: activeMonths.length,
    unassignedMonthCount,
    maxMonthCount: activeMonths.reduce((mx, m) => Math.max(mx, m.count), 1),
    totalMoviesCount: uniqueYearMovies.length,
    totalRatedCount: ratedYearMovies.length,
    totalRuntimeMin,
    avgUserRating,
    marathonMonth,
    goldenMonth,
    strictMonth,
    topYearTag: allYearTags[0] || null,
    topYearGenre: allYearGenres[0] || null,
    allYearTags,
    allYearGenres,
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

function classifyPopularityBand(voteCount) {
  const v = Number(voteCount) || 0;
  if (v <= 0) return { key: 'unknown', label: 'Sem registros TMDB', emoji: '❔' };
  if (v < 500) return { key: 'ultra_obscure', label: 'Ultra Obscuro', emoji: '🕳️' };
  if (v < 3000) return { key: 'obscure', label: 'Subterrâneo / Cult', emoji: '🕯️' };
  if (v < 15000) return { key: 'niche', label: 'Nicho Cinéfilo', emoji: '🎞️' };
  if (v < 200000) return { key: 'common_mid', label: 'Circuito Popular', emoji: '🎬' };
  if (v < 600000) return { key: 'popular', label: 'Grande Público', emoji: '🍿' };
  return { key: 'blockbuster', label: 'Colosso Blockbuster', emoji: '🌋' };
}

function parseOptionalMetric(raw, { allowZero = false } = {}) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'string' && raw.trim() === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  if (allowZero ? n < 0 : n <= 0) return null;
  return n;
}

/**
 * Ato III: Você vs. Os Críticos & Popularidade (IMDb, Metacritic, Rotten Tomatoes, Vote Count).
 */
export function buildCriticsClashData(movies, selectedYear) {
  const targetYear = Number(selectedYear);
  const yearMovies = (movies || []).filter((m) => Number(m.year_seen) === targetYear);

  // Deduplica filmes assistidos mais de uma vez no mesmo ano, mantendo a maior nota pessoal
  const dedupMap = new Map();
  for (const m of yearMovies) {
    const key = getMovieKey(m);
    const existing = dedupMap.get(key);
    const currRating = Number(m.user_rating) || 0;
    const prevRating = existing ? Number(existing.user_rating) || 0 : -1;
    if (!existing || currRating > prevRating) {
      dedupMap.set(key, m);
    }
  }

  const deduped = Array.from(dedupMap.values());
  const ratedRaw = deduped.filter((m) => Number(m.user_rating) > 0);

  const entries = ratedRaw.map((m) => {
    const key = getMovieKey(m);
    const user10 = Number(m.user_rating);
    const user100 = user10 * 10;

    const rawImdb = parseOptionalMetric(m.imdb_rating, { allowZero: false });
    const rawMeta = parseOptionalMetric(m.metacritic_score, { allowZero: false });
    const rawRotten = parseOptionalMetric(m.rotten_tomatoes_score, { allowZero: true });

    const imdb100 = rawImdb !== null ? Math.min(100, rawImdb * 10) : null;
    const meta100 = rawMeta !== null ? Math.min(100, rawMeta) : null;
    const rotten100 = rawRotten !== null ? Math.min(100, rawRotten) : null;

    const criticScores = [imdb100, meta100, rotten100].filter((v) => v !== null);
    const criticAvg100 =
      criticScores.length > 0
        ? criticScores.reduce((acc, v) => acc + v, 0) / criticScores.length
        : null;
    const criticAvg10 = criticAvg100 !== null ? criticAvg100 / 10 : null;
    const gap100 = criticAvg100 !== null ? user100 - criticAvg100 : null;
    const absGap100 = gap100 !== null ? Math.abs(gap100) : null;

    let quadrant = null;
    if (criticAvg100 !== null) {
      if (user100 >= 70 && criticAvg100 >= 70) quadrant = 'gold_consensus';
      else if (user100 >= 70 && criticAvg100 < 70) quadrant = 'diamond';
      else if (user100 < 70 && criticAvg100 >= 70) quadrant = 'rebel';
      else quadrant = 'tragedy';
    }

    const voteCount = Math.max(0, Number(m.vote_count) || 0);

    return {
      key,
      movie: m,
      title: m.title || m.original_title || 'Sem título',
      originalTitle: m.original_title || '',
      releaseYear: m.release_year || '',
      monthSeen: Number(m.month_seen) || null,
      posterUrl: toWallPosterUrl(m.poster_url, true),
      thumbUrl: toWallPosterUrl(m.poster_url, false),
      user10,
      user100,
      imdb10: rawImdb,
      imdb100,
      meta100,
      rotten100,
      criticScoresCount: criticScores.length,
      criticAvg100,
      criticAvg10,
      gap100,
      absGap100,
      voteCount,
      popularityBand: classifyPopularityBand(voteCount),
      quadrant,
    };
  });

  const withCritics = entries.filter((e) => e.criticAvg100 !== null);
  const withImdb = entries.filter((e) => e.imdb100 !== null);
  const withMeta = entries.filter((e) => e.meta100 !== null);
  const withRotten = entries.filter((e) => e.rotten100 !== null);
  const withVotes = entries.filter((e) => e.voteCount > 0);

  const avgOf = (list, getter) =>
    list.length > 0 ? list.reduce((acc, item) => acc + getter(item), 0) / list.length : null;

  const avgUser100 = avgOf(entries, (e) => e.user100);
  const avgUser10 = avgUser100 !== null ? avgUser100 / 10 : null;
  const avgCriticAll100 = avgOf(withCritics, (e) => e.criticAvg100);
  const avgUserPaired100 = avgOf(withCritics, (e) => e.user100);
  const avgGapYear =
    avgUserPaired100 !== null && avgCriticAll100 !== null ? avgUserPaired100 - avgCriticAll100 : null;

  const avgImdb100 = avgOf(withImdb, (e) => e.imdb100);
  const avgMeta100 = avgOf(withMeta, (e) => e.meta100);
  const avgRotten100 = avgOf(withRotten, (e) => e.rotten100);

  // Diferença pareada em relação a cada juiz (só nos filmes em que ambos têm nota)
  const buildExternalJudge = (id, label, shortLabel, emoji, accentHex, ringClass, list, field) => {
    const avgScore100 = avgOf(list, (e) => e[field]);
    const userOnSame100 = avgOf(list, (e) => e.user100);
    const pairedDiff =
      avgScore100 !== null && userOnSame100 !== null ? userOnSame100 - avgScore100 : null;
    const meanAbsDiff =
      list.length > 0
        ? list.reduce((acc, e) => acc + Math.abs(e.user100 - e[field]), 0) / list.length
        : null;
    return {
      id,
      label,
      shortLabel,
      emoji,
      accentHex,
      ringClass,
      count: list.length,
      avgScore100,
      userOnSame100,
      pairedDiff,
      meanAbsDiff,
    };
  };

  const judges = [
    {
      id: 'user',
      label: 'Você (Sala Escura)',
      shortLabel: 'Você',
      emoji: '🎭',
      accentHex: '#fbbf24',
      ringClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
      count: entries.length,
      avgScore100: avgUser100,
      userOnSame100: avgUser100,
      pairedDiff: 0,
      meanAbsDiff: 0,
    },
    buildExternalJudge(
      'imdb',
      'IMDb (Voto Popular)',
      'IMDb',
      '⭐',
      '#facc15',
      'border-yellow-400/45 bg-yellow-500/10 text-yellow-200',
      withImdb,
      'imdb100'
    ),
    buildExternalJudge(
      'metacritic',
      'Metacritic (Crítica Pesada)',
      'Metacritic',
      '🎯',
      '#10b981',
      'border-emerald-400/45 bg-emerald-500/10 text-emerald-200',
      withMeta,
      'meta100'
    ),
    buildExternalJudge(
      'rotten',
      'Rotten Tomatoes',
      'Rotten',
      '🍅',
      '#f43f5e',
      'border-rose-400/45 bg-rose-500/10 text-rose-200',
      withRotten,
      'rotten100'
    ),
  ];

  const activeJudges = judges.filter((j) => j.avgScore100 !== null);
  const externalJudges = judges.filter((j) => j.id !== 'user' && j.meanAbsDiff !== null);

  const soulmateJudge =
    externalJudges.length > 0
      ? [...externalJudges].sort((a, b) => a.meanAbsDiff - b.meanAbsDiff)[0]
      : null;

  const strictestJudge =
    activeJudges.length > 0
      ? [...activeJudges].sort((a, b) => a.avgScore100 - b.avgScore100)[0]
      : null;

  const mostGenerousJudge =
    activeJudges.length > 0
      ? [...activeJudges].sort((a, b) => b.avgScore100 - a.avgScore100)[0]
      : null;

  // Destaques de choque Você x Crítica
  const sortedByGapDesc = [...withCritics].sort((a, b) => b.gap100 - a.gap100);
  const diamondInRough = sortedByGapDesc[0] || null;

  const sortedByGapAsc = [...withCritics].sort((a, b) => a.gap100 - b.gap100);
  const emperorNoClothes =
    sortedByGapAsc.find((e) => e.key !== diamondInRough?.key) || sortedByGapAsc[0] || null;

  const sortedByAbsGap = [...withCritics].sort((a, b) => a.absGap100 - b.absGap100);
  const closestAgreement = sortedByAbsGap[0] || null;

  // Popularidade: Relíquia Subterrânea & Colosso Popular
  const likedWithVotes = withVotes.filter((e) => e.user10 >= 6.0);
  const obscurePool = likedWithVotes.length > 0 ? likedWithVotes : withVotes;
  const mostObscureGem =
    obscurePool.length > 0
      ? [...obscurePool].sort((a, b) => a.voteCount - b.voteCount)[0]
      : null;

  const sortedByVotesDesc = [...withVotes].sort((a, b) => b.voteCount - a.voteCount);
  const mostPopularColossus =
    sortedByVotesDesc.find((e) => e.key !== mostObscureGem?.key) || sortedByVotesDesc[0] || null;

  const sortedVotesNum = withVotes.map((e) => e.voteCount).sort((a, b) => a - b);
  const medianVoteCount =
    sortedVotesNum.length > 0 ? sortedVotesNum[Math.floor(sortedVotesNum.length / 2)] : 0;
  const obscureCount = withVotes.filter((e) => e.voteCount < 15000).length;

  // Arquétipo pessoal diante da crítica
  let archetype = {
    title: 'Observador Misterioso',
    emoji: '🎞️',
    badge: 'Sem dados críticos suficientes',
    description: 'Adicione avaliações externas (IMDb, Metacritic ou Rotten) para calcular seu choque com a crítica.',
    accentClass: 'text-zinc-200 border-zinc-600/40 bg-zinc-800/40',
  };

  if (avgGapYear !== null) {
    if (avgGapYear <= -10) {
      archetype = {
        title: 'Lâmina da Crítica',
        emoji: '🗡️',
        badge: `${avgGapYear.toFixed(1)} pts abaixo do consenso`,
        description: 'Você cobra mais caro que qualquer júri: sua régua derruba hype sem piedade.',
        accentClass: 'text-rose-200 border-rose-400/45 bg-rose-500/15',
      };
    } else if (avgGapYear < -3.5) {
      archetype = {
        title: 'Olhar Criterioso',
        emoji: '🧐',
        badge: `${avgGapYear.toFixed(1)} pts abaixo do consenso`,
        description: 'Mais rigoroso que a média dos críticos — elogio seu vale ouro pesado.',
        accentClass: 'text-orange-200 border-orange-400/45 bg-orange-500/15',
      };
    } else if (avgGapYear <= 3.5) {
      archetype = {
        title: 'Termômetro de Precisão',
        emoji: '⚖️',
        badge: `${avgGapYear >= 0 ? '+' : ''}${avgGapYear.toFixed(1)} pts do consenso`,
        description: 'Seu faro acompanha o pulso da crítica mundial, mas sem perder voz própria.',
        accentClass: 'text-emerald-200 border-emerald-400/45 bg-emerald-500/15',
      };
    } else if (avgGapYear < 10) {
      archetype = {
        title: 'Coração Cinéfilo',
        emoji: '❤️‍🔥',
        badge: `+${avgGapYear.toFixed(1)} pts acima do consenso`,
        description: 'Você enxerga alma, diversão e brilho onde os críticos foram burocráticos.',
        accentClass: 'text-amber-200 border-amber-400/45 bg-amber-500/15',
      };
    } else {
      archetype = {
        title: 'Alquimista de Diamantes',
        emoji: '💎',
        badge: `+${avgGapYear.toFixed(1)} pts acima do consenso`,
        description: 'Você resgata obras subestimadas da lama e transforma filmes esnobados em tesouros.',
        accentClass: 'text-cyan-200 border-cyan-400/45 bg-cyan-500/15',
      };
    }
  }

  let popularityTag = 'Circuito Misto';
  if (withVotes.length > 0) {
    if (medianVoteCount < 15000) popularityTag = 'Explorador Underground';
    else if (medianVoteCount > 200000) popularityTag = 'Radar de Blockbusters';
  }

  const quadrantCounts = {
    gold_consensus: withCritics.filter((e) => e.quadrant === 'gold_consensus').length,
    diamond: withCritics.filter((e) => e.quadrant === 'diamond').length,
    rebel: withCritics.filter((e) => e.quadrant === 'rebel').length,
    tragedy: withCritics.filter((e) => e.quadrant === 'tragedy').length,
  };

  // Pool curado para duelos e juízes por filme específico
  const spotlightCandidates = [
    diamondInRough && { id: 'diamond', tag: '💎 Diamante na Lama', entry: diamondInRough },
    emperorNoClothes && { id: 'emperor', tag: '👑 O Rei Está Nu', entry: emperorNoClothes },
    closestAgreement && { id: 'sync', tag: '🎯 Sintonia Máxima', entry: closestAgreement },
    mostObscureGem && { id: 'obscure', tag: '🕳️ Relíquia Subterrânea', entry: mostObscureGem },
    mostPopularColossus && { id: 'colossus', tag: '🌋 Colosso Popular', entry: mostPopularColossus },
  ].filter(Boolean);

  // Deduplica mantendo a primeira função mais marcante de cada filme no pool de duelos
  const seenSpotlight = new Set();
  const spotlightList = [];
  for (const item of spotlightCandidates) {
    if (!seenSpotlight.has(item.entry.key)) {
      seenSpotlight.add(item.entry.key);
      spotlightList.push(item);
    }
  }

  return {
    selectedYear: targetYear,
    totalYearMovies: deduped.length,
    ratedCount: entries.length,
    withCriticsCount: withCritics.length,
    withVotesCount: withVotes.length,
    entries,
    radarPoints: withCritics,
    quadrantCounts,
    averages: {
      user10: avgUser10,
      user100: avgUser100,
      criticAll100: avgCriticAll100,
      userPaired100: avgUserPaired100,
      gapYear: avgGapYear,
      imdb100: avgImdb100,
      meta100: avgMeta100,
      rotten100: avgRotten100,
      medianVoteCount,
      obscureCount,
    },
    judges,
    soulmateJudge,
    strictestJudge,
    mostGenerousJudge,
    archetype,
    popularityTag,
    highlights: {
      diamondInRough,
      emperorNoClothes,
      closestAgreement,
      mostObscureGem,
      mostPopularColossus,
    },
    spotlightList,
  };
}

function toCleanList(val) {
  if (Array.isArray(val)) {
    return val.map((x) => String(x || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

function buildFrequencyRanking(moviesList, extractor) {
  const map = new Map();
  for (const m of moviesList) {
    const items = extractor(m);
    const uniquePerMovie = new Set(items);
    for (const label of uniquePerMovie) {
      if (!label) continue;
      if (!map.has(label)) {
        map.set(label, { name: label, count: 0, ratingSum: 0, ratedCount: 0, movies: [] });
      }
      const bucket = map.get(label);
      bucket.count += 1;
      bucket.movies.push(m);
      const r = Number(m.user_rating);
      if (r > 0) {
        bucket.ratingSum += r;
        bucket.ratedCount += 1;
      }
    }
  }

  return Array.from(map.values())
    .map((b) => ({
      name: b.name,
      count: b.count,
      avgRating: b.ratedCount > 0 ? b.ratingSum / b.ratedCount : 0,
      movies: [...b.movies].sort(
        (a, b2) => Number(b2.user_rating || 0) - Number(a.user_rating || 0)
      ),
    }))
    .sort((a, b) => b.count - a.count || b.avgRating - a.avgRating || a.name.localeCompare(b.name));
}

export function isUsaCountryName(name) {
  const n = stripAccentsLower(name);
  return (
    n === 'estados unidos' ||
    n === 'united states' ||
    n === 'united states of america' ||
    n === 'usa' ||
    n === 'eua'
  );
}

function resolveImdbVotes(m) {
  const vc = Number(m?.vote_count);
  if (Number.isFinite(vc) && vc > 0) return vc;
  const rawStr = m?.raw_api_data?.omdb?.imdbVotes;
  if (rawStr && rawStr !== 'N/A') {
    const parsed = parseInt(String(rawStr).replace(/,/g, ''), 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

/**
 * Ato IV: Passaporte (país único via Desafio 195), Diretores, Roteiristas, Estúdios, Décadas, Plataformas, Áudio & Relíquias.
 */
export function buildYearDnaData(movies, selectedYear, worldOriginMap = {}) {
  const targetYear = Number(selectedYear);
  const yearMovies = (movies || []).filter((m) => Number(m.year_seen) === targetYear);

  // Deduplica filmes assistidos mais de uma vez no mesmo ano, guardando contagem de sessões
  const dedupMap = new Map();
  const sessionCounts = new Map();
  for (const m of yearMovies) {
    const key = getMovieKey(m);
    sessionCounts.set(key, (sessionCounts.get(key) || 0) + 1);
    const existing = dedupMap.get(key);
    const currRating = Number(m.user_rating) || 0;
    const prevRating = existing ? Number(existing.user_rating) || 0 : -1;
    if (!existing || currRating > prevRating) {
      dedupMap.set(key, m);
    }
  }

  const deduped = Array.from(dedupMap.values());
  const totalMovies = deduped.length;
  const rated = deduped.filter((m) => Number(m.user_rating) > 0);
  const avgUserRating =
    rated.length > 0
      ? rated.reduce((acc, m) => acc + Number(m.user_rating), 0) / rated.length
      : 0;
  const totalRuntimeMin = deduped.reduce((acc, m) => acc + Math.max(0, Number(m.runtime) || 0), 0);

  // Diretores, Roteiristas, Estúdios, Gêneros & País Único por filme (Desafio 195)
  const directors = buildFrequencyRanking(deduped, (m) => toCleanList(m.directors));
  const writers = buildFrequencyRanking(deduped, (m) => toCleanList(m.writers));
  const studios = buildFrequencyRanking(deduped, (m) => toCleanList(m.studios));
  const genres = buildFrequencyRanking(deduped, (m) => toCleanList(m.genres));
  const originIsoHints = new Map();
  const countriesRaw = buildFrequencyRanking(deduped, (m) => {
    const mapped = m?.movie_id != null ? worldOriginMap[String(m.movie_id)] : null;
    if (mapped?.name) {
      if (mapped.iso && !originIsoHints.has(mapped.name)) {
        originIsoHints.set(mapped.name, mapped.iso);
      }
      return [mapped.name];
    }
    // Fallback local sem inflar co-produções: só conta se o filme tiver 1 país único
    const list = toCleanList(m.countries);
    return list.length === 1 ? [list[0]] : [];
  });
  const countries = countriesRaw.map((c) => ({
    ...c,
    iso: originIsoHints.get(c.name) || null,
  }));
  const topCountry = countries[0] || null;
  const topCountryIsUsa = Boolean(topCountry && isUsaCountryName(topCountry.name));
  const nonUsaCountries = countries.filter((c) => !isUsaCountryName(c.name));
  const passportChampionCountry =
    topCountryIsUsa ? countries[1] || topCountry : nonUsaCountries[0] || topCountry;

  // Décadas de lançamento
  const decadeMap = new Map();
  for (const m of deduped) {
    const ry = Number(m.release_year);
    if (!ry || ry < 1880) continue;
    const decadeNum = Math.floor(ry / 10) * 10;
    if (!decadeMap.has(decadeNum)) {
      decadeMap.set(decadeNum, {
        decadeNum,
        label: `${decadeNum}s`,
        count: 0,
        ratingSum: 0,
        ratedCount: 0,
        movies: [],
      });
    }
    const bucket = decadeMap.get(decadeNum);
    bucket.count += 1;
    bucket.movies.push(m);
    const r = Number(m.user_rating);
    if (r > 0) {
      bucket.ratingSum += r;
      bucket.ratedCount += 1;
    }
  }

  const decades = Array.from(decadeMap.values())
    .map((d) => {
      const sorted = [...d.movies].sort(
        (a, b) => Number(b.user_rating || 0) - Number(a.user_rating || 0)
      );
      return {
        decadeNum: d.decadeNum,
        label: d.label,
        count: d.count,
        avgRating: d.ratedCount > 0 ? d.ratingSum / d.ratedCount : 0,
        bestMovie: sorted[0] || null,
        movies: sorted,
      };
    })
    .sort((a, b) => a.decadeNum - b.decadeNum);

  const favoriteDecade =
    decades.length > 0
      ? [...decades].sort((a, b) => b.count - a.count || b.avgRating - a.avgRating)[0]
      : null;

  // Plataformas
  const platformsRaw = buildFrequencyRanking(deduped, (m) =>
    m.platform && String(m.platform).trim() ? [String(m.platform).trim()] : []
  );
  const platforms = platformsRaw.map((p) => ({
    ...p,
    pct: totalMovies > 0 ? Math.round((p.count / totalMovies) * 100) : 0,
  }));

  // Filmes assistidos no Cinema e em Blu-ray (destaque criativo no final do Ato IV)
  const sortByRatingThenTitle = (a, b) =>
    Number(b.user_rating || 0) - Number(a.user_rating || 0) ||
    String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');

  const cinemaMovies = deduped
    .filter((m) => {
      const p = stripAccentsLower(m.platform || '');
      return /cinema|imax|telona|sala de cinema/.test(p);
    })
    .sort(sortByRatingThenTitle);

  const blurayMovies = deduped
    .filter((m) => {
      const compact = stripAccentsLower(m.platform || '').replace(/[^a-z0-9]/g, '');
      return compact.includes('bluray');
    })
    .sort(sortByRatingThenTitle);

  // Áudio (Dublado vs Legendado vs Outros + nota média em cada modo)
  let dubbedCount = 0;
  let dubbedSum = 0;
  let dubbedRated = 0;
  let subtitledCount = 0;
  let subtitledSum = 0;
  let subtitledRated = 0;
  let otherAudioCount = 0;
  for (const m of deduped) {
    const audio = stripAccentsLower(m.audio_type || '');
    if (!audio) continue;
    const r = Number(m.user_rating);
    if (audio.includes('dubl')) {
      dubbedCount += 1;
      if (r > 0) {
        dubbedSum += r;
        dubbedRated += 1;
      }
    } else if (audio.includes('legen')) {
      subtitledCount += 1;
      if (r > 0) {
        subtitledSum += r;
        subtitledRated += 1;
      }
    } else {
      otherAudioCount += 1;
    }
  }
  const audioTagged = dubbedCount + subtitledCount + otherAudioCount;

  // Relíquias e Recordes do Ano
  const withYear = deduped
    .filter((m) => Number(m.release_year) > 1880)
    .sort(
      (a, b) =>
        Number(a.release_year) - Number(b.release_year) ||
        Number(b.user_rating || 0) - Number(a.user_rating || 0)
    );
  const oldestMovie = withYear[0] || null;
  const newestMovie =
    withYear.length > 0
      ? [...withYear].sort(
          (a, b) =>
            Number(b.release_year) - Number(a.release_year) ||
            Number(b.user_rating || 0) - Number(a.user_rating || 0)
        )[0]
      : null;
  const spanYears =
    oldestMovie && newestMovie
      ? Number(newestMovie.release_year) - Number(oldestMovie.release_year)
      : 0;

  const withRuntime = deduped
    .filter((m) => Number(m.runtime) > 0)
    .sort(
      (a, b) =>
        Number(b.runtime) - Number(a.runtime) ||
        Number(b.user_rating || 0) - Number(a.user_rating || 0)
    );
  const longestMovie = withRuntime[0] || null;
  const shortestMovie =
    withRuntime.length > 0
      ? [...withRuntime].sort(
          (a, b) =>
            Number(a.runtime) - Number(b.runtime) ||
            Number(b.user_rating || 0) - Number(a.user_rating || 0)
        )[0]
      : null;

  const withVotes = deduped
    .map((m) => ({ movie: m, votes: resolveImdbVotes(m) }))
    .filter((item) => item.votes > 0)
    .sort(
      (a, b) =>
        a.votes - b.votes ||
        Number(b.movie.user_rating || 0) - Number(a.movie.user_rating || 0)
    );
  const leastVotedEntry = withVotes[0] || null;
  const mostVotedEntry =
    withVotes.length > 0
      ? [...withVotes].sort(
          (a, b) =>
            b.votes - a.votes ||
            Number(b.movie.user_rating || 0) - Number(a.movie.user_rating || 0)
        )[0]
      : null;
  const rarestMovie = leastVotedEntry?.movie || null;
  const blockbusterMovie = mostVotedEntry?.movie || null;

  // Filme mais re-assistido no próprio ano (se houver 2+ sessões no mesmo ano)
  const rewatchedEntry =
    deduped
      .map((m) => ({ movie: m, sessions: sessionCounts.get(getMovieKey(m)) || 1 }))
      .filter((item) => item.sessions > 1)
      .sort(
        (a, b) =>
          b.sessions - a.sessions ||
          Number(b.movie.user_rating || 0) - Number(a.movie.user_rating || 0)
      )[0] || null;

  // Filme mais complexo (maior soma de gêneros + tags combinados)
  const mostComplexEntry =
    deduped
      .map((m) => {
        const gCount = toCleanList(m.genres).length;
        const tCount = toCleanList(m.tags).length;
        return { movie: m, gCount, tCount, score: gCount + tCount };
      })
      .filter((item) => item.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(b.movie.user_rating || 0) - Number(a.movie.user_rating || 0)
      )[0] || null;

  // Filme fora da bolha com maior nota do público IMDb que não seja repetido facilmente
  const highestImdbEntry =
    deduped
      .filter((m) => Number(m.imdb_rating) > 0)
      .sort(
        (a, b) =>
          Number(b.imdb_rating) - Number(a.imdb_rating) ||
          Number(b.user_rating || 0) - Number(a.user_rating || 0)
      )[0] || null;

  const withOscar = deduped
    .filter((m) => Number(m.oscar_wins) > 0 || Number(m.oscar_nominations) > 0)
    .sort(
      (a, b) =>
        Number(b.oscar_wins || 0) - Number(a.oscar_wins || 0) ||
        Number(b.oscar_nominations || 0) - Number(a.oscar_nominations || 0) ||
        Number(b.user_rating || 0) - Number(a.user_rating || 0)
    );
  const oscarKingMovie = withOscar[0] || null;

  const totalOscarWinsSeen = deduped.reduce(
    (acc, m) => acc + Math.max(0, Number(m.oscar_wins) || 0),
    0
  );

  // Relíquias em lista ordenada para vitrines/envelopes
  const relics = [
    oldestMovie && {
      id: 'oldest',
      emoji: '🏺',
      badge: 'Relíquia do Tempo',
      title: 'Mais Antigo do Ano',
      statLabel: `Ano ${oldestMovie.release_year}`,
      detail: `${targetYear - Number(oldestMovie.release_year)} anos antes desta sessão`,
      accentClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
      movie: oldestMovie,
    },
    longestMovie && {
      id: 'longest',
      emoji: '⏳',
      badge: 'Épico de Resistência',
      title: 'Maior Maratona',
      statLabel: `${longestMovie.runtime} min`,
      detail: `Nota pessoal ${Number(longestMovie.user_rating || 0).toFixed(2)}`,
      accentClass: 'border-purple-400/50 bg-purple-500/15 text-purple-200',
      movie: longestMovie,
    },
    shortestMovie && {
      id: 'shortest',
      emoji: '⚡',
      badge: 'Tiro Curto',
      title: 'Sessão Mais Rápida',
      statLabel: `${shortestMovie.runtime} min`,
      detail: `Direto ao ponto (${shortestMovie.release_year || '?'})`,
      accentClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
      movie: shortestMovie,
    },
    rarestMovie && {
      id: 'rarest',
      emoji: '🕳️',
      badge: 'Joia Subterrânea',
      title: 'Mais Raro (Menos Votos)',
      statLabel: `${Number(rarestMovie.vote_count).toLocaleString('pt-BR')} votos`,
      detail: 'Garimpado fora do radar comum',
      accentClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
      movie: rarestMovie,
    },
    blockbusterMovie && {
      id: 'blockbuster',
      emoji: '🌋',
      badge: 'Colosso de Público',
      title: 'Mais Popular (TMDB)',
      statLabel: `${Number(blockbusterMovie.vote_count).toLocaleString('pt-BR')} votos`,
      detail: `Nota ${Number(blockbusterMovie.user_rating || 0).toFixed(2)}`,
      accentClass: 'border-orange-400/50 bg-orange-500/15 text-orange-200',
      movie: blockbusterMovie,
    },
    oscarKingMovie && {
      id: 'oscar',
      emoji: '🏆',
      badge: 'Realeza da Academia',
      title: 'Mais Oscarizado',
      statLabel:
        Number(oscarKingMovie.oscar_wins) > 0
          ? `${oscarKingMovie.oscar_wins} ${Number(oscarKingMovie.oscar_wins) === 1 ? 'Oscar' : 'Oscars'}`
          : `${oscarKingMovie.oscar_nominations} indicações`,
      detail:
        Number(oscarKingMovie.oscar_wins) > 0
          ? `${oscarKingMovie.oscar_nominations || oscarKingMovie.oscar_wins} indicações oficiais`
          : 'Destaque nas votações da Academia',
      accentClass: 'border-yellow-400/50 bg-yellow-500/15 text-yellow-200',
      movie: oscarKingMovie,
    },
    newestMovie &&
      (!oldestMovie || getMovieKey(newestMovie) !== getMovieKey(oldestMovie)) && {
        id: 'newest',
        emoji: '🚀',
        badge: 'Estreia Recente',
        title: 'Mais Novo Assistido',
        statLabel: `Ano ${newestMovie.release_year}`,
        detail: `Salto de ${spanYears} anos do mais antigo ao mais novo`,
        accentClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
        movie: newestMovie,
      },
  ]
    .filter(Boolean)
    .slice(0, 6);

  // Título / Passaporte do Cinéfilo no Ano
  const pre1990Count = deduped.filter(
    (m) => Number(m.release_year) > 1880 && Number(m.release_year) < 1990
  ).length;
  const classicPct = totalMovies > 0 ? Math.round((pre1990Count / totalMovies) * 100) : 0;

  let passportTitle = {
    emoji: '🎞️',
    title: 'Curador Eclético da Temporada',
    subtitle: 'Equilíbrio entre épocas, territórios e novas descobertas.',
  };
  if (countries.length >= 10) {
    passportTitle = {
      emoji: '🧭',
      title: 'Viajante Sem Fronteiras',
      subtitle: `${countries.length} países carimbados no seu passaporte de ${selectedYear}.`,
    };
  } else if (classicPct >= 35) {
    passportTitle = {
      emoji: '🏺',
      title: 'Arqueólogo da Sétima Arte',
      subtitle: `${classicPct}% dos seus filmes viajaram para antes de 1990.`,
    };
  } else if (subtitledCount > dubbedCount && subtitledCount >= 5) {
    passportTitle = {
      emoji: '🎙️',
      title: 'Purista da Voz Original',
      subtitle: `${Math.round((subtitledCount / Math.max(1, audioTagged)) * 100)}% das sessões no áudio original legendado.`,
    };
  } else if (directors[0]?.count >= 3) {
    passportTitle = {
      emoji: '🎬',
      title: `Devoto de ${directors[0].name}`,
      subtitle: `Você acompanhou ${directors[0].count} obras desse mesmo comando de direção.`,
    };
  }

  return {
    selectedYear: targetYear,
    totalMovies,
    ratedCount: rated.length,
    avgUserRating,
    totalRuntimeMin,
    directors,
    topDirector: directors[0] || null,
    genres,
    topGenre: genres[0] || null,
    writers,
    topWriter: writers[0] || null,
    studios,
    topStudio: studios[0] || null,
    countries,
    topCountry,
    topCountryIsUsa,
    secondCountry: countries[1] || null,
    passportChampionCountry,
    decades,
    favoriteDecade,
    platforms,
    topPlatform: platforms[0] || null,
    cinemaMovies,
    blurayMovies,
    audio: {
      dubbedCount,
      dubbedAvgRating: dubbedRated > 0 ? dubbedSum / dubbedRated : 0,
      subtitledCount,
      subtitledAvgRating: subtitledRated > 0 ? subtitledSum / subtitledRated : 0,
      otherAudioCount,
      audioTagged,
      dubbedPct: audioTagged > 0 ? Math.round((dubbedCount / audioTagged) * 100) : 0,
      subtitledPct: audioTagged > 0 ? Math.round((subtitledCount / audioTagged) * 100) : 0,
    },
    relics,
    oldestMovie,
    newestMovie,
    longestMovie,
    shortestMovie,
    rarestMovie,
    leastVotedEntry,
    blockbusterMovie,
    mostVotedEntry,
    oscarKingMovie,
    rewatchedEntry,
    mostComplexEntry,
    highestImdbEntry,
    totalOscarWinsSeen,
    spanYears,
    classicPct,
    passportTitle,
  };
}

export const RETRO_GUILD_TIER_META = {
  platinum: { label: 'Platina', badgeClass: 'border-cyan-300/60 bg-cyan-500/20 text-cyan-200', dot: '🏆' },
  infinite: {
    label: 'Infinito',
    badgeClass:
      'border-cyan-300/75 bg-gradient-to-r from-cyan-500/20 via-fuchsia-500/20 to-amber-500/20 text-cyan-100',
    dot: '🌟',
  },
  diamond: { label: 'Diamante', badgeClass: 'border-sky-300/60 bg-sky-500/20 text-sky-200', dot: '💎' },
  adamantium: { label: 'Adamantium', badgeClass: 'border-fuchsia-300/60 bg-fuchsia-500/20 text-fuchsia-200', dot: '💠' },
  relic: { label: 'Relíquia', badgeClass: 'border-amber-300/65 bg-amber-500/25 text-amber-200', dot: '🏺' },
  legendary: { label: 'Lendário', badgeClass: 'border-amber-400/60 bg-amber-500/20 text-amber-200', dot: '👑' },
  mythic: { label: 'Mítico', badgeClass: 'border-rose-400/60 bg-rose-500/20 text-rose-200', dot: '💎' },
  exotic: { label: 'Exótico', badgeClass: 'border-rose-400/60 bg-rose-500/20 text-rose-200', dot: '💎' },
  very_hard: { label: 'Muito Difícil', badgeClass: 'border-amber-400/60 bg-amber-500/20 text-amber-200', dot: '🔥' },
  hard: { label: 'Difícil', badgeClass: 'border-purple-400/60 bg-purple-500/20 text-purple-200', dot: '💜' },
  gold: { label: 'Ouro', badgeClass: 'border-amber-400/60 bg-amber-500/20 text-amber-200', dot: '🥇' },
  epic: { label: 'Épico', badgeClass: 'border-purple-400/60 bg-purple-500/20 text-purple-200', dot: '💜' },
  rare: { label: 'Raro', badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200', dot: '✨' },
  silver: { label: 'Prata', badgeClass: 'border-zinc-300/50 bg-zinc-400/15 text-zinc-200', dot: '🥈' },
  medium: { label: 'Mediano', badgeClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200', dot: '🔵' },
  bronze: { label: 'Bronze', badgeClass: 'border-orange-400/50 bg-orange-500/15 text-orange-200', dot: '🥉' },
  common: { label: 'Comum', badgeClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200', dot: '🟢' },
};

export const RETRO_WALK_KIND_META = {
  director: { label: 'Diretores', singular: 'Diretor', icon: '🎬', accent: 'text-cyan-300' },
  actor: { label: 'Atores', singular: 'Ator/Atriz', icon: '🌟', accent: 'text-amber-300' },
  dublador: { label: 'Dubladores', singular: 'Dublador(a)', icon: '🎙️', accent: 'text-fuchsia-300' },
  group: { label: 'Elencos & Casais', singular: 'Elenco/Casal', icon: '👥', accent: 'text-emerald-300' },
};

export function formatGuildTierMeta(tier) {
  const k = String(tier || 'common').toLowerCase();
  return RETRO_GUILD_TIER_META[k] || RETRO_GUILD_TIER_META.common;
}

export function getLocalTodayYmdClient(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function cleanCapsuleYmd(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
}

/**
 * Retorna a data YYYY-MM-DD correspondente a `monthsBack` meses atrás, respeitando o último dia do mês alvo.
 */
function getMonthsAgoYmdClient(now, monthsBack) {
  const firstOfTarget = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const lastDay = new Date(
    firstOfTarget.getFullYear(),
    firstOfTarget.getMonth() + 1,
    0
  ).getDate();
  const safeDay = Math.min(now.getDate(), lastDay);
  return getLocalTodayYmdClient(
    new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), safeDay)
  );
}

export function resolveCapsuleVaultEraClient(releaseDate, releaseYear, now = new Date()) {
  const todayYmd = getLocalTodayYmdClient(now);
  const twoMonthsAgoYmd = getMonthsAgoYmdClient(now, 2);
  const currentYear = now.getFullYear();
  const cleanDate = cleanCapsuleYmd(releaseDate);
  const yrNum =
    releaseYear != null && Number.isFinite(Number(releaseYear))
      ? Number(releaseYear)
      : cleanDate
        ? Number(cleanDate.slice(0, 4))
        : null;

  if (cleanDate) {
    if (cleanDate > todayYmd) return 'future';
    if (cleanDate >= twoMonthsAgoYmd) return 'present';
    return 'past';
  }

  if (!yrNum || yrNum >= currentYear) return 'future';
  return 'past';
}

export function formatCapsuleReleaseDatePt(releaseDate, releaseYear) {
  const cleanDate = cleanCapsuleYmd(releaseDate);
  if (cleanDate) {
    const [y, m, d] = cleanDate.split('-');
    return {
      label: `${d}/${m}/${y}`,
      hasExactDate: true,
      ymd: cleanDate,
    };
  }
  if (releaseYear != null && Number.isFinite(Number(releaseYear))) {
    return {
      label: `${releaseYear} (s/ dia)`,
      hasExactDate: false,
      ymd: null,
    };
  }
  return {
    label: 'Sem data',
    hasExactDate: false,
    ymd: null,
  };
}

export function formatCapsuleFutureCountdown(releaseDate, now = new Date()) {
  const cleanDate = cleanCapsuleYmd(releaseDate);
  if (!cleanDate) return 'Sem data oficial';
  const [y, m, d] = cleanDate.split('-').map(Number);
  const targetMs = Date.UTC(y, m - 1, d);
  const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((targetMs - todayMs) / 86400000);
  if (diffDays <= 0) return 'Estreia hoje!';
  if (diffDays === 1) return 'Amanhã';
  if (diffDays < 30) return `em ${diffDays}d`;
  const months = Math.round(diffDays / 30.4);
  if (months < 12) return `em ${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.floor(diffDays / 365);
  const remM = Math.round((diffDays - years * 365) / 30.4);
  if (remM <= 0) return `em ${years} ${years === 1 ? 'ano' : 'anos'}`;
  return `em ${years}a ${remM}m`;
}

export const CAPSULE_VAULT_ERA_LABELS = {
  past: 'Relicário do Passado',
  present: 'Janela do Agora',
  future: 'Horizonte do Futuro',
};

/**
 * Ordena cápsulas cronologicamente pela data oficial de estreia (mais antiga -> mais distante),
 * mantendo filmes só com ano ao final do respectivo ano e títulos sem data ao final da lista.
 */
export function compareCapsulesByReleaseAsc(a, b) {
  const buildKey = (c) => {
    const cleanDate = cleanCapsuleYmd(c?.releaseDate);
    if (cleanDate) {
      return { dateKey: cleanDate, precisionRank: 0 };
    }
    const yr =
      c?.releaseYear != null && Number.isFinite(Number(c.releaseYear))
        ? Number(c.releaseYear)
        : null;
    if (yr && yr > 0) {
      return { dateKey: `${String(yr).padStart(4, '0')}-99-99`, precisionRank: 1 };
    }
    return { dateKey: '9999-99-99', precisionRank: 2 };
  };

  const ka = buildKey(a);
  const kb = buildKey(b);
  return (
    ka.dateKey.localeCompare(kb.dateKey) ||
    ka.precisionRank - kb.precisionRank ||
    String(a?.title || '').localeCompare(String(b?.title || ''), 'pt-BR') ||
    Number(a?.id || 0) - Number(b?.id || 0)
  );
}



