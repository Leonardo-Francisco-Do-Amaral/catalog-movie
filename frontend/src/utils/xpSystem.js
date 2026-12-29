import { UN_COUNTRIES_195, HISTORICAL_TERRITORIES } from '../data/unCountries195';
import { getCountryRarityTier } from '../data/countryRarityTiers';
import { formatCycleKeyLabel } from './cycleCountdown';

export const XP_PER_MOVIE = 10;

export const MOVIE_GOLD_BAND_META = {
  ultra_obscure: {
    key: 'ultra_obscure',
    label: 'Muito Desconhecido',
    shortLabel: '< 500 votos',
    votesRangeLabel: '1 a 499 votos',
    icon: '🕯️',
    coinsEach: 25,
    color: 'text-rose-300',
    badge: 'bg-rose-500/15 border-rose-400/40 text-rose-200',
  },
  obscure: {
    key: 'obscure',
    label: 'Desconhecido',
    shortLabel: '500–3k votos',
    votesRangeLabel: '500 a 2.999 votos',
    icon: '🔍',
    coinsEach: 18,
    color: 'text-purple-300',
    badge: 'bg-purple-500/15 border-purple-400/40 text-purple-200',
  },
  niche: {
    key: 'niche',
    label: 'Pouco Conhecido',
    shortLabel: '3k–15k votos',
    votesRangeLabel: '3.000 a 14.999 votos',
    icon: '🎞️',
    coinsEach: 11,
    color: 'text-sky-300',
    badge: 'bg-sky-500/15 border-sky-400/40 text-sky-200',
  },
  common_mid: {
    key: 'common_mid',
    label: 'Miolo Comum',
    shortLabel: '15k–200k votos',
    votesRangeLabel: '15.000 a 199.999 votos',
    icon: '🍿',
    coinsEach: 6,
    color: 'text-emerald-300',
    badge: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200',
  },
  popular: {
    key: 'popular',
    label: 'Bem Popular',
    shortLabel: '200k–600k votos',
    votesRangeLabel: '200.000 a 599.999 votos',
    icon: '🌟',
    coinsEach: 14,
    color: 'text-cyan-300',
    badge: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200',
  },
  blockbuster: {
    key: 'blockbuster',
    label: 'Colosso Popular',
    shortLabel: '≥ 600k votos',
    votesRangeLabel: '600.000+ votos',
    icon: '👑',
    coinsEach: 25,
    color: 'text-amber-300',
    badge: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
  },
};

export const MOVIE_GOLD_BAND_ORDER = [
  'ultra_obscure',
  'obscure',
  'niche',
  'common_mid',
  'popular',
  'blockbuster',
];

export function computeMovieCatalogGold(voteCount) {
  const v = Number(voteCount);
  let bandKey = 'common_mid';
  if (Number.isFinite(v) && v > 0) {
    if (v < 500) bandKey = 'ultra_obscure';
    else if (v < 3000) bandKey = 'obscure';
    else if (v < 15000) bandKey = 'niche';
    else if (v < 200000) bandKey = 'common_mid';
    else if (v < 600000) bandKey = 'popular';
    else bandKey = 'blockbuster';
  }
  const bandMeta = MOVIE_GOLD_BAND_META[bandKey];
  return {
    coins: bandMeta.coinsEach,
    bandKey,
    bandMeta,
  };
}

export function computeMoviesGoldSummaryClient(movies = []) {
  const byVoteBand = {};
  MOVIE_GOLD_BAND_ORDER.forEach((k) => {
    byVoteBand[k] = { ...MOVIE_GOLD_BAND_META[k], count: 0, totalGold: 0 };
  });
  let totalGold = 0;
  (movies || []).forEach((m) => {
    const awarded = Math.max(0, Number(m?.catalog_gold_awarded || 0));
    if (awarded <= 0) return;
    const info = computeMovieCatalogGold(m?.vote_count ?? m?.raw_api_data?.tmdb?.vote_count);
    const bandKey = m?.catalog_gold_band && byVoteBand[m.catalog_gold_band] ? m.catalog_gold_band : info.bandKey;
    byVoteBand[bandKey].count += 1;
    byVoteBand[bandKey].totalGold += awarded;
    totalGold += awarded;
  });
  return { totalGold, byVoteBand };
}
export const MIN_TIME_MACHINE_YEAR = 1920;
export const DECADE_COMPLETION_XP = 100;

export const DECADE_COMPLETION_XP_BY_DECADE = {
  '1920s': 1100,
  '1930s': 1000,
  '1940s': 900,
  '1950s': 800,
  '1960s': 700,
  '1970s': 600,
  '1980s': 500,
  '1990s': 400,
  '2000s': 300,
  '2010s': 200,
  '2020s': 100,
};

export function getDecadeCompletionXp(decadeIdOrStart) {
  if (typeof decadeIdOrStart === 'string') {
    const key = decadeIdOrStart.trim();
    if (key === 'pioneers') return 0;
    if (DECADE_COMPLETION_XP_BY_DECADE[key] !== undefined) {
      return DECADE_COMPLETION_XP_BY_DECADE[key];
    }
    const parsed = parseInt(key, 10);
    if (!Number.isFinite(parsed) || parsed < MIN_TIME_MACHINE_YEAR) return 0;
    const decStart = Math.floor(parsed / 10) * 10;
    return DECADE_COMPLETION_XP_BY_DECADE[`${decStart}s`] ?? Math.max(100, 100 + ((2020 - decStart) / 10) * 100);
  }
  const num = Number(decadeIdOrStart);
  if (!Number.isFinite(num) || num < MIN_TIME_MACHINE_YEAR) return 0;
  const decStart = Math.floor(num / 10) * 10;
  return DECADE_COMPLETION_XP_BY_DECADE[`${decStart}s`] ?? Math.max(100, 100 + ((2020 - decStart) / 10) * 100);
}

export function getMaxTimeMachineYear() {
  return Math.max(2027, new Date().getFullYear());
}

export const TROPHY_XP_BY_TIER = {
  bronze: 15,
  silver: 25,
  epic: 40,
  gold: 70,
  mythic: 105,
  platinum: 1000,
};
export const TROPHY_XP_PER_EXTRA_STAR = 55;

export const COUNTRY_XP_BY_RARITY = {
  common: 30,
  rare: 45,
  epic: 65,
  legendary: 100,
  relic: 225,
  mythic: 300,
};

export const TIME_MACHINE_XP_BY_RARITY = {
  common: 20,
  rare: 35,
  epic: 55,
  legendary: 90,
  mythic: 200,
};

export const COUNTRY_RARITY_META = {
  common: { label: 'Comum', pluralLabel: 'Comuns', icon: '🟢', xpEach: 30, color: 'text-emerald-300', badge: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' },
  rare: { label: 'Raro', pluralLabel: 'Raros', icon: '🔵', xpEach: 45, color: 'text-sky-300', badge: 'bg-sky-500/15 border-sky-400/40 text-sky-300' },
  epic: { label: 'Épico', pluralLabel: 'Épicos', icon: '💜', xpEach: 65, color: 'text-purple-300', badge: 'bg-purple-500/15 border-purple-400/40 text-purple-300' },
  legendary: { label: 'Lendário', pluralLabel: 'Lendários', icon: '🥇', xpEach: 100, color: 'text-amber-300', badge: 'bg-amber-500/15 border-amber-400/45 text-amber-300' },
  relic: { label: 'Relíquia', pluralLabel: 'Relíquias', icon: '⏳', xpEach: 225, color: 'text-teal-300', badge: 'bg-teal-500/20 border-teal-400/50 text-teal-200' },
  mythic: { label: 'Mítico', pluralLabel: 'Míticos', icon: '💎', xpEach: 300, color: 'text-rose-300', badge: 'bg-rose-500/20 border-rose-500/50 text-rose-300' },
};

export const TIME_MACHINE_RARITY_META = {
  common: {
    key: 'common',
    label: 'Contemporâneo',
    pluralLabel: 'Contemporâneos',
    eraRangeLabel: '2015 – Hoje',
    icon: '🟢',
    xpEach: 20,
    xp: 20,
    color: 'text-emerald-300',
    badge: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    borderGlow: 'border-emerald-500/50 shadow-[0_0_24px_rgba(16,185,129,0.22)]',
    accentHex: '#10B981',
  },
  rare: {
    key: 'rare',
    label: 'Moderno',
    pluralLabel: 'Modernos',
    eraRangeLabel: '1995 – 2014',
    icon: '🔵',
    xpEach: 35,
    xp: 35,
    color: 'text-cyan-300',
    badge: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
    borderGlow: 'border-cyan-400/55 shadow-[0_0_26px_rgba(34,211,238,0.26)]',
    accentHex: '#06B6D4',
  },
  epic: {
    key: 'epic',
    label: 'Era VHS & Cult',
    pluralLabel: 'Era VHS & Cult',
    eraRangeLabel: '1975 – 1994',
    icon: '💜',
    xpEach: 55,
    xp: 55,
    color: 'text-purple-300',
    badge: 'bg-purple-500/15 border-purple-400/40 text-purple-300',
    borderGlow: 'border-purple-400/55 shadow-[0_0_28px_rgba(168,85,247,0.3)]',
    accentHex: '#A855F7',
  },
  legendary: {
    key: 'legendary',
    label: 'Era de Ouro',
    pluralLabel: 'Era de Ouro',
    eraRangeLabel: '1950 – 1974',
    icon: '🥇',
    xpEach: 90,
    xp: 90,
    color: 'text-amber-300',
    badge: 'bg-amber-500/15 border-amber-400/45 text-amber-300',
    borderGlow: 'border-amber-400/60 shadow-[0_0_32px_rgba(245,158,11,0.34)]',
    accentHex: '#F59E0B',
  },
  mythic: {
    key: 'mythic',
    label: 'Relíquia P&B',
    pluralLabel: 'Relíquias P&B',
    eraRangeLabel: 'Pré-1950',
    icon: '💎',
    xpEach: 200,
    xp: 200,
    color: 'text-rose-300',
    badge: 'bg-rose-500/20 border-rose-500/50 text-rose-300',
    borderGlow: 'border-rose-500/65 shadow-[0_0_36px_rgba(244,63,94,0.4)]',
    accentHex: '#F43F5E',
  },
};

export const DECADE_META = {
  '2020s': { id: '2020s', decadeStart: 2020, label: 'Anos 2020', subtitle: 'Novo Cinema Global, Multiversos & Retorno às Salas', badgeIcon: '🚀' },
  '2010s': { id: '2010s', decadeStart: 2010, label: 'Anos 2010', subtitle: 'Revolução do Streaming, A24 & Sagas Épicas', badgeIcon: '📱' },
  '2000s': { id: '2000s', decadeStart: 2000, label: 'Anos 2000', subtitle: 'Virada do Milênio, Era Digital & Trilogias Lendárias', badgeIcon: '💿' },
  '1990s': { id: '1990s', decadeStart: 1990, label: 'Anos 1990', subtitle: 'Explosão Indie, Videolocadoras & Revolução CGI', badgeIcon: '📼' },
  '1980s': { id: '1980s', decadeStart: 1980, label: 'Anos 1980', subtitle: 'Era dos Blockbusters, Synthwave & Aventura Clássica', badgeIcon: '🕹️' },
  '1970s': { id: '1970s', decadeStart: 1970, label: 'Anos 1970', subtitle: 'Nova Hollywood, Cinema de Autor & Suspenses Políticos', badgeIcon: '🎞️' },
  '1960s': { id: '1960s', decadeStart: 1960, label: 'Anos 1960', subtitle: 'Nouvelle Vague, Western Spaghetti & Contracultura', badgeIcon: '🕶️' },
  '1950s': { id: '1950s', decadeStart: 1950, label: 'Anos 1950', subtitle: 'Esplendor Technicolor, CinemaScope & Mestres do Suspense', badgeIcon: '🎭' },
  '1940s': { id: '1940s', decadeStart: 1940, label: 'Anos 1940', subtitle: 'Sombras do Film Noir, Neorrealismo & Clássicos Eternos', badgeIcon: '🕵️' },
  '1930s': { id: '1930s', decadeStart: 1930, label: 'Anos 1930', subtitle: 'Triunfo do Cinema Falado, Monstros Clássicos & Era de Ouro', badgeIcon: '🎙️' },
  '1920s': { id: '1920s', decadeStart: 1920, label: 'Anos 1920', subtitle: 'Apogeu do Cinema Mudo, Expressionismo & Montagem Soviética', badgeIcon: '🎩' },
  pioneers: { id: 'pioneers', decadeStart: 1888, label: 'Era dos Pioneiros (< 1920)', subtitle: 'A Invenção da Sétima Arte, Lumière & Georges Méliès', badgeIcon: '🕯️' },
};

export function getYearRarityTier(year) {
  const y = Number(year);
  if (y >= 2015) return 'common';
  if (y >= 1995) return 'rare';
  if (y >= 1975) return 'epic';
  if (y >= 1950) return 'legendary';
  return 'mythic';
}

export function getDecadeKeyForYear(year) {
  const y = Number(year);
  if (y < MIN_TIME_MACHINE_YEAR) return 'pioneers';
  const decadeStart = Math.floor(y / 10) * 10;
  return `${decadeStart}s`;
}

export function compareTimeMachineCandidates(a, b) {
  const rDiff = (Number(b?.user_rating) || 0) - (Number(a?.user_rating) || 0);
  if (Math.abs(rDiff) > 0.0001) return rDiff;

  const imdbDiff = (Number(b?.imdb_rating) || 0) - (Number(a?.imdb_rating) || 0);
  if (Math.abs(imdbDiff) > 0.0001) return imdbDiff;

  const ysDiff = (Number(b?.year_seen) || 0) - (Number(a?.year_seen) || 0);
  if (ysDiff !== 0) return ysDiff;

  const msDiff = (Number(b?.month_seen) || 0) - (Number(a?.month_seen) || 0);
  if (msDiff !== 0) return msDiff;

  return (Number(b?.movie_id || b?.id) || 0) - (Number(a?.movie_id || a?.id) || 0);
}

export const TROPHY_TIER_META = {
  platinum: { label: 'Platina', icon: '🏆', xpEach: 1000, color: 'text-blue-200', badge: 'bg-blue-950/60 border-blue-300/50 text-blue-200' },
  mythic: { label: 'Mítico', icon: '💎', xpEach: 105, color: 'text-red-300', badge: 'bg-red-950/50 border-red-500/50 text-red-300' },
  gold: { label: 'Ouro', icon: '🥇', xpEach: 70, color: 'text-amber-300', badge: 'bg-amber-500/20 border-amber-400/50 text-amber-300' },
  epic: { label: 'Épico', icon: '💜', xpEach: 40, color: 'text-purple-300', badge: 'bg-purple-900/40 border-purple-500/50 text-purple-300' },
  silver: { label: 'Prata', icon: '🥈', xpEach: 25, color: 'text-zinc-200', badge: 'bg-zinc-700/40 border-zinc-400/50 text-zinc-100' },
  bronze: { label: 'Bronze', icon: '🥉', xpEach: 15, color: 'text-orange-300', badge: 'bg-[#CD7F32]/20 border-[#CD7F32]/50 text-[#E5A663]' },
};

export const LEVEL_TITLE_RANGES = [
  { minLevel: 1, maxLevel: 4, title: 'Turista da Sessão da Tarde' },
  { minLevel: 5, maxLevel: 9, title: 'Sobrevivente das Legendas do YouTube' },
  { minLevel: 10, maxLevel: 14, title: 'Freguês da Pipoca de R$ 60 Reais' },
  { minLevel: 15, maxLevel: 19, title: 'Vamos Jogar um Jogo?' },
  { minLevel: 20, maxLevel: 24, title: 'Quantas Armadilhas Você Fez para Chegar Aqui?' },
  { minLevel: 25, maxLevel: 29, title: 'Você Já Deve Ter Visto Bastante a Mulher do Paul W.S. Anderson!' },
  { minLevel: 30, maxLevel: 34, title: 'Advogado do Bill Finger Contra o Bob Kane' },
  { minLevel: 35, maxLevel: 39, title: 'Fiscal de Câmera Lenta do Zack Snyder' },
  { minLevel: 40, maxLevel: 44, title: 'Dublê de Explosão do Michael Bay' },
  { minLevel: 45, maxLevel: 49, title: 'Você Tem Tempo para Trabalhar?!' },
  { minLevel: 50, maxLevel: 54, title: 'Sócio Majoritário da Blumhouse e da A24' },
  { minLevel: 55, maxLevel: 59, title: 'Mais Troféus que Jogo Exclusivo de PS5!' },
  { minLevel: 60, maxLevel: 64, title: 'Inimigo Número 1 do Botão de Pause' },
  { minLevel: 65, maxLevel: 69, title: 'Membro Secreto do Invocaversus' },
  { minLevel: 70, maxLevel: 74, title: 'Juiz Implacável do 9.800 (10 Só Deus!)' },
  { minLevel: 75, maxLevel: 79, title: 'Dono do Tabuleiro de War dos 195 Países' },
  { minLevel: 80, maxLevel: 84, title: 'Nem o Diretor Viu Tantos Filmes Quanto Você!' },
  { minLevel: 85, maxLevel: 89, title: 'A Cadeira do Sofá Já Tem o Formato do Seu Corpo' },
  { minLevel: 90, maxLevel: 94, title: 'Chefe Final da Máfia de Hollywood' },
  { minLevel: 95, maxLevel: 99, title: 'Platinador Supremo da PSN Cinematográfica' },
  { minLevel: 100, maxLevel: 104, title: 'A Entidade Absoluta do Cinema (Zerou a Vida Social!)' },
  { minLevel: 105, maxLevel: 109, title: 'Já Dá Pra Pedir Pensão Alimentícia pro Letterboxd' },
  { minLevel: 110, maxLevel: 114, title: 'Assistiu até o Making Of dos Créditos de Figurante' },
  { minLevel: 115, maxLevel: 119, title: 'O Algoritmo do Streaming Pede Dicas Pra Você' },
  { minLevel: 120, maxLevel: 124, title: 'Sobreviveu a Três "Baseado em Fatos Reais" num Sábado' },
  { minLevel: 125, maxLevel: 129, title: 'O Martin Scorsese Te Mandou Áudio de 4 Minutos Discordando' },
  { minLevel: 130, maxLevel: 134, title: 'Donatário Vitalício da Poltrona K-14 do IMAX' },
  { minLevel: 135, maxLevel: 139, title: 'Já Viu Mais Trailers que o Projecionista do Shopping' },
  { minLevel: 140, maxLevel: 144, title: 'Dá Nota com 3 Casas Decimais Até pra Propaganda do Detran' },
  { minLevel: 145, maxLevel: 149, title: 'A Wikipédia Consulta Sua Planilha Antes de Editar Filmografia' },
  { minLevel: 150, maxLevel: 154, title: 'Conseguiu Achar Filme Bom na Coreia do Norte Sem VPN' },
  { minLevel: 155, maxLevel: 159, title: 'Fiscal Oficial de Roteiro Furado & Microfone no Boom' },
  { minLevel: 160, maxLevel: 164, title: 'Christopher Nolan Ligou Pedindo Explicação do Seu Final' },
  { minLevel: 165, maxLevel: 169, title: 'Maratonou Nicolas Cage Sem Pular os Direto-pra-DVD' },
  { minLevel: 170, maxLevel: 174, title: 'O Óculos 3D Já Faz Parte da Sua Estrutura Óssea' },
  { minLevel: 175, maxLevel: 179, title: 'Tem Mais Estrela Infinita que a Via Láctea no Quarto' },
  { minLevel: 180, maxLevel: 184, title: 'A A24 Já Mandou Boleto de Sócio-Torcedor' },
  { minLevel: 185, maxLevel: 189, title: 'Desbloqueou Filmes que Só Existiam em VHS de Locadora' },
  { minLevel: 190, maxLevel: 194, title: 'Seu Controle Remoto Aposentou e Pediu Recolhimento do INSS' },
  { minLevel: 195, maxLevel: 199, title: 'Patrimônio Histórico Tombado da Sétima Arte (e do Sofá)' },
  { minLevel: 200, maxLevel: null, title: 'Lenda Cósmica Nível 200: O Próprio Cinema Te Pede Autógrafo!' },
];

export function getLevelTitle(level) {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  if (safeLevel >= 200) {
    return LEVEL_TITLE_RANGES[LEVEL_TITLE_RANGES.length - 1].title;
  }
  const found = LEVEL_TITLE_RANGES.find(
    (r) => safeLevel >= r.minLevel && (r.maxLevel === null || safeLevel <= r.maxLevel)
  );
  return found ? found.title : LEVEL_TITLE_RANGES[0].title;
}

export function getNextTitleMilestone(level) {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  if (safeLevel >= 200) return null;
  const nextMilestoneLevel = safeLevel < 5 ? 5 : Math.floor(safeLevel / 5) * 5 + 5;
  return {
    level: nextMilestoneLevel,
    title: getLevelTitle(nextMilestoneLevel),
  };
}

export function getXpRequiredForLevelStep(level) {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  return 300 + (safeLevel - 1) * 5;
}

export function calculateLevelFromXp(rawTotalXp) {
  const totalXp = Math.max(0, Math.floor(rawTotalXp || 0));
  let level = 1;
  let accumulatedXp = 0;

  while (true) {
    const stepXp = getXpRequiredForLevelStep(level);
    if (totalXp >= accumulatedXp + stepXp) {
      accumulatedXp += stepXp;
      level++;
    } else {
      const currentLevelBaseXp = accumulatedXp;
      const nextLevelThresholdXp = accumulatedXp + stepXp;
      const xpInCurrentLevel = totalXp - currentLevelBaseXp;
      const xpNeededForNextLevel = stepXp;
      const xpRemaining = nextLevelThresholdXp - totalXp;
      const progressPercentage =
        stepXp > 0 ? Math.min(100, Math.round((xpInCurrentLevel / stepXp) * 1000) / 10) : 0;

      return {
        level,
        levelTitle: getLevelTitle(level),
        currentLevelBaseXp,
        nextLevelThresholdXp,
        xpInCurrentLevel,
        xpNeededForNextLevel,
        xpRemaining,
        progressPercentage,
        nextTitleMilestone: getNextTitleMilestone(level),
      };
    }
  }
}

const cleanStr = (str) =>
  str
    ? String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
    : '';

export function isMovieCoproduction(m) {
  const coprodLen = Array.isArray(m?.coproductionCountries) ? m.coproductionCountries.length : 0;
  const rawLen = Array.isArray(m?.countries) ? m.countries.length : 0;
  return coprodLen > 1 || (rawLen > 1 && coprodLen >= 1);
}

export function computeClientTimeMachineXpSummary(uniqueMovies = []) {
  const maxYear = getMaxTimeMachineYear();
  const moviesByYear = new Map();

  (uniqueMovies || []).forEach((m) => {
    const y = Number(m.release_year);
    if (!Number.isFinite(y) || y < 1888 || y > maxYear + 2) return;
    if (!moviesByYear.has(y)) moviesByYear.set(y, []);
    moviesByYear.get(y).push(m);
  });

  const rarityTotals = { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0 };
  for (let y = MIN_TIME_MACHINE_YEAR; y <= maxYear; y++) {
    const r = getYearRarityTier(y);
    rarityTotals[r] += 1;
  }
  for (const y of moviesByYear.keys()) {
    if (y < MIN_TIME_MACHINE_YEAR || y > maxYear) {
      const r = getYearRarityTier(y);
      rarityTotals[r] += 1;
    }
  }

  const byRarity = {
    common: { ...TIME_MACHINE_RARITY_META.common, count: 0, total: rarityTotals.common, totalXp: 0 },
    rare: { ...TIME_MACHINE_RARITY_META.rare, count: 0, total: rarityTotals.rare, totalXp: 0 },
    epic: { ...TIME_MACHINE_RARITY_META.epic, count: 0, total: rarityTotals.epic, totalXp: 0 },
    legendary: { ...TIME_MACHINE_RARITY_META.legendary, count: 0, total: rarityTotals.legendary, totalXp: 0 },
    mythic: { ...TIME_MACHINE_RARITY_META.mythic, count: 0, total: rarityTotals.mythic, totalXp: 0 },
  };

  const conqueredYears = {};
  let yearsXp = 0;

  Array.from(moviesByYear.keys())
    .sort((a, b) => b - a)
    .forEach((y) => {
      const candidates = [...(moviesByYear.get(y) || [])].sort(compareTimeMachineCandidates);
      if (candidates.length === 0) return;
      const top = candidates[0];
      const rarity = getYearRarityTier(y);
      const xpVal = TIME_MACHINE_XP_BY_RARITY[rarity] || 20;

      byRarity[rarity].count += 1;
      byRarity[rarity].totalXp += xpVal;
      yearsXp += xpVal;

      conqueredYears[y] = {
        year: y,
        rarity,
        xp: xpVal,
        moviesCount: candidates.length,
        topMovieTitle: String(top.title || ''),
        topMoviePoster: top.poster_url || null,
        topUserRating: Number(top.user_rating) || 0,
      };
    });

  const completedDecades = {};
  let decadesXp = 0;
  for (let decStart = MIN_TIME_MACHINE_YEAR; decStart <= Math.floor(maxYear / 10) * 10; decStart += 10) {
    const decKey = `${decStart}s`;
    let allTen = true;
    for (let y = decStart; y <= decStart + 9; y++) {
      if (!conqueredYears[y]) {
        allTen = false;
        break;
      }
    }
    if (allTen) {
      const meta = DECADE_META[decKey] || { id: decKey, label: `Anos ${decStart}` };
      const decadeXp = getDecadeCompletionXp(decKey);
      completedDecades[decKey] = {
        id: decKey,
        label: meta.label,
        xp: decadeXp,
      };
      decadesXp += decadeXp;
    }
  }

  return {
    totalConqueredYears: Object.keys(conqueredYears).length,
    totalOfficialYears: maxYear - MIN_TIME_MACHINE_YEAR + 1,
    conqueredYears,
    completedDecades,
    byRarity,
    yearsXp,
    decadesXp,
    totalXp: yearsXp + decadesXp,
  };
}

/**
 * Fallback client-side completo para calcular o XP caso o backend esteja offline ou carregando.
 */
export function calculateClientXpStatus(movies = [], trophiesOverride = null, localChallengeState = null) {
  let savedLocal = localChallengeState;
  if (!savedLocal && typeof window !== 'undefined') {
    try {
      savedLocal = JSON.parse(localStorage.getItem('world_challenge_195_offline') || '{}');
    } catch {
      savedLocal = {};
    }
  }
  const manualOrigins = savedLocal?.origins || {};

  const unLookup = new Map();
  const unByCode = new Map();
  const histLookup = new Map();
  const histByCode = new Map();
  const rarityTotals = {
    common: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
    relic: HISTORICAL_TERRITORIES.length,
    mythic: 0,
  };

  UN_COUNTRIES_195.forEach((c) => {
    unByCode.set(c.code, c);
    unLookup.set(cleanStr(c.code), c.code);
    unLookup.set(cleanStr(c.iso3), c.code);
    unLookup.set(cleanStr(c.name), c.code);
    (c.aliases || []).forEach((al) => unLookup.set(cleanStr(al), c.code));
    const r = c.rarityTier || getCountryRarityTier(c.code);
    rarityTotals[r] = (rarityTotals[r] || 0) + 1;
  });

  HISTORICAL_TERRITORIES.forEach((h) => {
    histByCode.set(h.code, h);
    histLookup.set(cleanStr(h.code), h.code);
    if (h.iso3) histLookup.set(cleanStr(h.iso3), h.code);
    histLookup.set(cleanStr(h.name), h.code);
    (h.aliases || []).forEach((al) => histLookup.set(cleanStr(al), h.code));
  });

  // Deduplica filmes únicos
  const uniqueMoviesMap = new Map();
  movies.forEach((m) => {
    const mid = m.movie_id || m.id || `${m.title}_${m.release_year || ''}`;
    if (!uniqueMoviesMap.has(mid)) {
      uniqueMoviesMap.set(mid, m);
    }
  });

  const uniqueMovies = Array.from(uniqueMoviesMap.values());
  const moviesCount = uniqueMovies.length;
  const moviesXp = moviesCount * XP_PER_MOVIE;
  const moviesGoldSummary = computeMoviesGoldSummaryClient(uniqueMovies);

  let pendingCoproductionsCount = 0;
  const conqueredCodes = {};
  let totalConqueredCount = 0;
  let relicsConqueredCount = 0;

  uniqueMovies.forEach((m) => {
    const mid = m.movie_id || m.id;
    const rawCountries = Array.isArray(m.countries) ? m.countries : [];
    const resolvedCodes = [];
    const seen = new Set();
    rawCountries.forEach((raw) => {
      const cleanedRaw = cleanStr(raw);
      const codeMatch = histLookup.get(cleanedRaw) || unLookup.get(cleanedRaw);
      if (codeMatch && !seen.has(codeMatch)) {
        seen.add(codeMatch);
        resolvedCodes.push(codeMatch);
      }
    });

    const isCoprod = resolvedCodes.length > 1 || (rawCountries.length > 1 && resolvedCodes.length >= 1);
    const manualCode = (mid && manualOrigins[mid]) || (m.originMode === 'manual' ? m.primaryCountryCode : null);

    if (isCoprod && !manualCode) {
      pendingCoproductionsCount += 1;
      return; // REGRA DE OURO: coprodução não validada NÃO gera XP de país!
    }

    const activeCode = (manualCode || resolvedCodes[0] || '').toLowerCase();
    if (!activeCode || conqueredCodes[activeCode]) return;

    if (unByCode.has(activeCode)) {
      const def = unByCode.get(activeCode);
      const rarity = def.rarityTier || getCountryRarityTier(activeCode);
      conqueredCodes[activeCode] = {
        name: def.name,
        rarity,
        xp: COUNTRY_XP_BY_RARITY[rarity] || 30,
      };
      totalConqueredCount += 1;
    } else if (histByCode.has(activeCode)) {
      const hDef = histByCode.get(activeCode);
      conqueredCodes[activeCode] = {
        name: hDef.name,
        rarity: 'relic',
        xp: COUNTRY_XP_BY_RARITY.relic,
      };
      relicsConqueredCount += 1;
    }
  });

  const byRarity = {
    common: { ...COUNTRY_RARITY_META.common, count: 0, total: rarityTotals.common, totalXp: 0 },
    rare: { ...COUNTRY_RARITY_META.rare, count: 0, total: rarityTotals.rare, totalXp: 0 },
    epic: { ...COUNTRY_RARITY_META.epic, count: 0, total: rarityTotals.epic, totalXp: 0 },
    legendary: { ...COUNTRY_RARITY_META.legendary, count: 0, total: rarityTotals.legendary, totalXp: 0 },
    relic: { ...COUNTRY_RARITY_META.relic, count: 0, total: rarityTotals.relic, totalXp: 0 },
    mythic: { ...COUNTRY_RARITY_META.mythic, count: 0, total: rarityTotals.mythic, totalXp: 0 },
  };

  let countriesXp = 0;
  Object.values(conqueredCodes).forEach((info) => {
    byRarity[info.rarity].count += 1;
    byRarity[info.rarity].totalXp += info.xp;
    countriesXp += info.xp;
  });

  const trophiesList = Array.isArray(trophiesOverride) ? trophiesOverride : [];

  const byTier = {
    platinum: { ...TROPHY_TIER_META.platinum, count: 0, total: 0, totalXp: 0 },
    mythic: { ...TROPHY_TIER_META.mythic, count: 0, total: 0, totalXp: 0 },
    gold: { ...TROPHY_TIER_META.gold, count: 0, total: 0, totalXp: 0 },
    epic: { ...TROPHY_TIER_META.epic, count: 0, total: 0, totalXp: 0 },
    silver: { ...TROPHY_TIER_META.silver, count: 0, total: 0, totalXp: 0 },
    bronze: { ...TROPHY_TIER_META.bronze, count: 0, total: 0, totalXp: 0 },
  };

  const unlockedIds = {};
  let trophiesXp = 0;
  let totalUnlocked = 0;
  let extraStarsCount = 0;

  trophiesList.forEach((t) => {
    const isRankCard = t.kind === 'rank' || (Array.isArray(t.ranks) && t.ranks.length > 0);
    if (isRankCard && Array.isArray(t.ranks) && t.ranks.length > 0) {
      const cardExtraStars = Math.max(0, Number(t.extra_stars) || 0);
      if (cardExtraStars > 0) extraStarsCount += cardExtraStars;
      t.ranks.forEach((r) => {
        const tier = String(r.tier || 'bronze').toLowerCase();
        if (!byTier[tier]) return;
        byTier[tier].total += 1;
        if (r.is_unlocked) {
          const xpVal = TROPHY_XP_BY_TIER[tier] || 15;
          byTier[tier].count += 1;
          byTier[tier].totalXp += xpVal;
          trophiesXp += xpVal;
          totalUnlocked += 1;
          unlockedIds[r.id] = {
            title: r.title || t.title,
            tier,
            xp: xpVal,
          };
        }
      });
      return;
    }

    const tier = String(t.tier || 'bronze').toLowerCase();
    if (!byTier[tier]) return;
    byTier[tier].total += 1;
    if (t.is_unlocked) {
      const xpVal = TROPHY_XP_BY_TIER[tier] || 15;
      byTier[tier].count += 1;
      byTier[tier].totalXp += xpVal;
      trophiesXp += xpVal;
      totalUnlocked += 1;
      unlockedIds[t.id] = {
        title: t.title,
        tier,
        xp: xpVal,
      };
    }
  });

  const extraStarsXp = extraStarsCount * TROPHY_XP_PER_EXTRA_STAR;
  trophiesXp += extraStarsXp;

  const timeMachineSummary = computeClientTimeMachineXpSummary(uniqueMovies);
  const totalXp = moviesXp + countriesXp + trophiesXp + timeMachineSummary.totalXp;
  const levelInfo = calculateLevelFromXp(totalXp);

  return {
    totalXp,
    ...levelInfo,
    sources: {
      movies: {
        count: moviesCount,
        xpPerMovie: XP_PER_MOVIE,
        totalXp: moviesXp,
        totalGold: moviesGoldSummary.totalGold,
        byVoteBand: moviesGoldSummary.byVoteBand,
      },
      countries: {
        totalConqueredCount,
        relicsConqueredCount,
        relicsTotalCount: rarityTotals.relic,
        pendingCoproductionsCount,
        conqueredCodes,
        byRarity,
        totalXp: countriesXp,
      },
      trophies: {
        totalUnlocked,
        totalAvailable: trophiesList.length,
        unlockedIds,
        byTier,
        extraStarsCount,
        xpPerExtraStar: TROPHY_XP_PER_EXTRA_STAR,
        extraStarsXp,
        totalXp: trophiesXp,
      },
      timeMachine: timeMachineSummary,
    },
  };
}

export function computeTimeMachineUnlocksClient(prev, next) {
  if (!prev || !next || !next.sources?.timeMachine) return [];

  const prevYears = prev.sources?.timeMachine?.conqueredYears || {};
  const nextYears = next.sources?.timeMachine?.conqueredYears || {};
  const unlocks = [];

  Object.values(nextYears)
    .filter((yInfo) => !prevYears[yInfo.year])
    .sort((a, b) => a.year - b.year)
    .forEach((yInfo) => {
      unlocks.push({
        id: `tm_year_${yInfo.year}`,
        kind: 'year',
        year: yInfo.year,
        rarity: yInfo.rarity,
        xp: yInfo.xp,
        movieTitle: yInfo.topMovieTitle,
        posterUrl: yInfo.topMoviePoster,
        userRating: yInfo.topUserRating,
      });
    });

  const prevDecades = prev.sources?.timeMachine?.completedDecades || {};
  const nextDecades = next.sources?.timeMachine?.completedDecades || {};
  Object.entries(nextDecades).forEach(([decId, decInfo]) => {
    if (!prevDecades[decId]) {
      unlocks.push({
        id: `tm_decade_${decId}`,
        kind: 'decade',
        decadeId: decId,
        decadeLabel: decInfo.label,
        rarity: 'decade_relic',
        xp: decInfo.xp,
      });
    }
  });

  return unlocks;
}

export function computeXpGainEvent(prev, next) {
  if (!prev || !next) return null;
  const gainedXp = next.totalXp - prev.totalXp;
  if (gainedXp <= 0) return null;

  const tags = [];

  const movieDiff = (next.sources?.movies?.count || 0) - (prev.sources?.movies?.count || 0);
  if (movieDiff > 0) {
    const mXp = movieDiff * XP_PER_MOVIE;
    tags.push({
      type: 'movie',
      icon: '🎬',
      label: movieDiff === 1 ? `+${mXp} XP Filme` : `+${mXp} XP Filmes (${movieDiff})`,
      xp: mXp,
    });
  }

  const prevCountries = prev.sources?.countries?.conqueredCodes || {};
  const nextCountries = next.sources?.countries?.conqueredCodes || {};
  const newCountries = [];
  Object.entries(nextCountries).forEach(([code, info]) => {
    if (!prevCountries[code]) {
      newCountries.push({ code, ...info });
    }
  });

  if (newCountries.length > 0 && newCountries.length <= 2) {
    newCountries.forEach((c) => {
      const meta = COUNTRY_RARITY_META[c.rarity] || COUNTRY_RARITY_META.common;
      tags.push({
        type: 'country',
        icon: meta.icon,
        label:
          c.rarity === 'relic'
            ? `+${c.xp} XP Relíquia (${c.name})`
            : `+${c.xp} XP País ${meta.label} (${c.name})`,
        xp: c.xp,
        rarityOrTier: c.rarity,
      });
    });
  } else if (newCountries.length > 2) {
    ['mythic', 'relic', 'legendary', 'epic', 'rare', 'common'].forEach((r) => {
      const group = newCountries.filter((c) => c.rarity === r);
      if (group.length > 0) {
        const meta = COUNTRY_RARITY_META[r];
        const sumXp = group.reduce((acc, x) => acc + x.xp, 0);
        tags.push({
          type: 'country',
          icon: meta.icon,
          label:
            r === 'relic'
              ? group.length === 1
                ? `+${sumXp} XP Relíquia (${group[0].name})`
                : `+${sumXp} XP ${group.length} Relíquias`
              : group.length === 1
                ? `+${sumXp} XP País ${meta.label} (${group[0].name})`
                : `+${sumXp} XP ${group.length} Países ${meta.pluralLabel}`,
          xp: sumXp,
          rarityOrTier: r,
        });
      }
    });
  }

  const timeMachineUnlocks = computeTimeMachineUnlocksClient(prev, next);
  const newYearUnlocks = timeMachineUnlocks.filter((u) => u.kind === 'year');
  const newDecadeUnlocks = timeMachineUnlocks.filter((u) => u.kind === 'decade');

  if (newYearUnlocks.length > 0 && newYearUnlocks.length <= 2) {
    newYearUnlocks.forEach((u) => {
      const meta = TIME_MACHINE_RARITY_META[u.rarity] || TIME_MACHINE_RARITY_META.common;
      tags.push({
        type: 'time_machine',
        icon: '⏳',
        label: `+${u.xp} XP Ano ${meta.label} (${u.year})`,
        xp: u.xp,
        rarityOrTier: u.rarity,
      });
    });
  } else if (newYearUnlocks.length > 2) {
    ['mythic', 'legendary', 'epic', 'rare', 'common'].forEach((r) => {
      const group = newYearUnlocks.filter((u) => u.rarity === r);
      if (group.length > 0) {
        const meta = TIME_MACHINE_RARITY_META[r];
        const sumXp = group.reduce((acc, x) => acc + x.xp, 0);
        tags.push({
          type: 'time_machine',
          icon: '⏳',
          label:
            group.length === 1
              ? `+${sumXp} XP Ano ${meta.label} (${group[0].year})`
              : `+${sumXp} XP ${group.length} Anos (${meta.pluralLabel})`,
          xp: sumXp,
          rarityOrTier: r,
        });
      }
    });
  }

  if (newDecadeUnlocks.length > 0) {
    const sumDecXp = newDecadeUnlocks.reduce((acc, d) => acc + d.xp, 0);
    tags.push({
      type: 'time_decade',
      icon: '🕰️',
      label:
        newDecadeUnlocks.length === 1
          ? `+${sumDecXp} XP Década Completa (${newDecadeUnlocks[0].decadeLabel})`
          : `+${sumDecXp} XP ${newDecadeUnlocks.length} Décadas Completas`,
      xp: sumDecXp,
      rarityOrTier: 'legendary',
    });
  }

  const prevTrophies = prev.sources?.trophies?.unlockedIds || {};
  const nextTrophies = next.sources?.trophies?.unlockedIds || {};
  const newTrophies = [];
  Object.entries(nextTrophies).forEach(([id, info]) => {
    if (!prevTrophies[id]) {
      newTrophies.push({ id, ...info });
    }
  });

  if (newTrophies.length > 0) {
    ['platinum', 'mythic', 'gold', 'epic', 'silver', 'bronze'].forEach((tr) => {
      const group = newTrophies.filter((t) => t.tier === tr);
      if (group.length > 0) {
        const meta = TROPHY_TIER_META[tr];
        const sumXp = group.reduce((acc, x) => acc + x.xp, 0);
        const fmtSum = sumXp.toLocaleString('pt-BR');
        tags.push({
          type: 'trophy',
          icon: meta.icon,
          label:
            group.length === 1
              ? `+${fmtSum} XP Troféu ${meta.label}`
              : `+${fmtSum} XP ${group.length} Troféus ${meta.label}`,
          xp: sumXp,
          rarityOrTier: tr,
        });
      }
    });
  }

  const prevStars = Number(prev.sources?.trophies?.extraStarsCount || 0);
  const nextStars = Number(next.sources?.trophies?.extraStarsCount || 0);
  const starDiff = Math.max(0, nextStars - prevStars);
  if (starDiff > 0) {
    const starXp = starDiff * TROPHY_XP_PER_EXTRA_STAR;
    tags.push({
      type: 'trophy_star',
      icon: '🌟',
      label: starDiff === 1 ? `+${starXp} XP Estrela Infinita` : `+${starXp.toLocaleString('pt-BR')} XP ${starDiff} Estrelas Infinitas`,
      xp: starXp,
      rarityOrTier: 'infinite',
    });
  }

  const prevSecretRounds = prev.sources?.secretDraw?.completedRoundsMap || {};
  const nextSecretRounds = next.sources?.secretDraw?.completedRoundsMap || {};
  Object.entries(nextSecretRounds).forEach(([k, entry]) => {
    if (!prevSecretRounds[k] && entry?.xp > 0) {
      tags.push({
        type: 'secret_draw',
        icon: '🃏',
        label: `+${entry.xp} XP Sessão Secreta (${entry.title})`,
        xp: entry.xp,
        rarityOrTier: entry.difficulty || 'common',
      });
    }
  });

  const prevChimeraClaimed = prev.sources?.chimera?.claimedMap || {};
  const nextChimeraClaimed = next.sources?.chimera?.claimedMap || {};
  Object.entries(nextChimeraClaimed).forEach(([k, entry]) => {
    if (!prevChimeraClaimed[k] && entry?.xp > 0) {
      tags.push({
        type: 'chimera',
        icon: '🧪',
        label: `+${entry.xp} XP Quimera Cinéfila (${entry.movieTitle})`,
        xp: entry.xp,
        rarityOrTier: entry.jackpotsHitCount >= 2 ? 'gold' : 'epic',
      });
    }
  });

  const prevBingoClaimed = prev.sources?.bingo?.claimedMap || {};
  const nextBingoClaimed = next.sources?.bingo?.claimedMap || {};
  Object.entries(nextBingoClaimed).forEach(([k, entry]) => {
    const prevEntry = prevBingoClaimed[k];
    const diffXp = Math.max(0, Number(entry?.xp || 0) - Number(prevEntry?.xp || 0));
    if (diffXp > 0) {
      tags.push({
        type: 'bingo',
        icon: '🎯',
        label: `+${diffXp} XP Bingo Mensal (${formatCycleKeyLabel(entry.monthKey, { short: true })})`,
        xp: diffXp,
        rarityOrTier: 'gold',
      });
    }
  });

  if (tags.length === 0) {
    tags.push({
      type: 'movie',
      icon: '✨',
      label: `+${gainedXp.toLocaleString('pt-BR')} XP Catálogo`,
      xp: gainedXp,
    });
  }

  return {
    gainedXp,
    prevTotalXp: prev.totalXp,
    nextTotalXp: next.totalXp,
    prevLevel: prev.level,
    newLevel: next.level,
    prevPercentage: prev.progressPercentage,
    newPercentage: next.progressPercentage,
    leveledUp: next.level > prev.level,
    levelsGained: Math.max(0, next.level - prev.level),
    prevTitle: prev.levelTitle,
    newTitle: next.levelTitle,
    titleChanged: prev.levelTitle !== next.levelTitle,
    xpInCurrentLevel: next.xpInCurrentLevel,
    xpNeededForNextLevel: next.xpNeededForNextLevel,
    xpRemaining: next.xpRemaining,
    tags,
    timeMachineUnlocks,
  };
}

/**
 * ============================================================================
 * ORQUESTRADOR DE 4 ESTÁGIOS DE NOTIFICAÇÕES:
 * 1º Estágio: Troféus PS5 (PS5TrophyToastContainer) -> aparece e desaparece 100%
 * 2º Estágio: Máquina do Tempo (TimeMachineToastContainer) -> anos/décadas inéditos e duelos de ano
 * 3º Estágio: Desafio 195 Países (WorldChallengeToastContainer) -> países inéditos e duelos pelo trono do país
 * 4º Estágio: Barra de XP (XPGainToastContainer) -> aparece por último somando tudo + atributos + classe!
 * ============================================================================
 */
let isTrophyActiveFlag = false;
let activeTrophyToastsCount = 0;

let isTimeMachineActiveFlag = false;
let pendingTimeMachineQueue = [];

let isWorldChallengeActiveFlag = false;
let pendingWorldChallengeQueue = [];

let isXpBarActiveFlag = false;
let pendingUniverseVictoryQueue = [];
let pendingWalkPackQueue = [];
let walkPackFlushTimer = null;

let bufferedXpEvent = null;
let bufferedXpStatus = null;
let bufferedHarlequinEvent = null;
let fallbackFlushTimer = null;

function flushPendingUniverseVictories() {
  if (typeof window === 'undefined' || pendingUniverseVictoryQueue.length === 0) return false;
  const items = [...pendingUniverseVictoryQueue];
  pendingUniverseVictoryQueue = [];
  window.dispatchEvent(new CustomEvent('cine-universe-victory', { detail: items }));
  return true;
}

function flushPendingWalkPackToasts(delayMs = 0) {
  if (typeof window === 'undefined' || pendingWalkPackQueue.length === 0) return false;
  const items = [...pendingWalkPackQueue];
  pendingWalkPackQueue = [];
  if (walkPackFlushTimer) {
    clearTimeout(walkPackFlushTimer);
    walkPackFlushTimer = null;
  }
  const dispatch = () => {
    walkPackFlushTimer = null;
    window.dispatchEvent(new CustomEvent('cine-walk-pack-toast', { detail: items }));
  };
  if (delayMs > 0) {
    walkPackFlushTimer = setTimeout(dispatch, delayMs);
  } else {
    dispatch();
  }
  return true;
}

function armSafetyFlushTimer() {
  if (fallbackFlushTimer) clearTimeout(fallbackFlushTimer);
  fallbackFlushTimer = setTimeout(() => {
    if (
      pendingTimeMachineQueue.length > 0 ||
      isTimeMachineActiveFlag ||
      pendingWorldChallengeQueue.length > 0 ||
      isWorldChallengeActiveFlag ||
      bufferedXpEvent ||
      bufferedHarlequinEvent ||
      isXpBarActiveFlag ||
      pendingUniverseVictoryQueue.length > 0 ||
      pendingWalkPackQueue.length > 0
    ) {
      console.warn('[XP System] Fallback safety timer acionado para liberar fila pendente.');
      isTrophyActiveFlag = false;
      activeTrophyToastsCount = 0;
      isTimeMachineActiveFlag = false;
      pendingTimeMachineQueue = [];
      isWorldChallengeActiveFlag = false;
      pendingWorldChallengeQueue = [];
      flushBufferedXpGain();
      isXpBarActiveFlag = false;
      flushPendingUniverseVictories();
      flushPendingWalkPackToasts(0);
    }
  }, 55000);
}

export function isXpBarActive() {
  return isXpBarActiveFlag;
}

export function isTrophyToastActive() {
  return isTrophyActiveFlag || activeTrophyToastsCount > 0;
}

export function isTimeMachineToastActiveOrQueued() {
  return isTimeMachineActiveFlag || pendingTimeMachineQueue.length > 0;
}

export function isWorldChallengeToastActiveOrQueued() {
  return isWorldChallengeActiveFlag || pendingWorldChallengeQueue.length > 0;
}

function shouldHoldXpBar() {
  return (
    isTrophyToastActive() ||
    isTimeMachineToastActiveOrQueued() ||
    isWorldChallengeToastActiveOrQueued()
  );
}

function flushPendingTimeMachineUnlocks() {
  if (typeof window === 'undefined' || pendingTimeMachineQueue.length === 0) return false;
  const items = [...pendingTimeMachineQueue];
  pendingTimeMachineQueue = [];
  isTimeMachineActiveFlag = true;
  armSafetyFlushTimer();
  window.dispatchEvent(new CustomEvent('cine-time-machine-unlock', { detail: items }));
  return true;
}

function flushPendingWorldChallengeUnlocks() {
  if (typeof window === 'undefined' || pendingWorldChallengeQueue.length === 0) return false;
  const items = [...pendingWorldChallengeQueue];
  pendingWorldChallengeQueue = [];
  isWorldChallengeActiveFlag = true;
  armSafetyFlushTimer();
  window.dispatchEvent(new CustomEvent('cine-world-challenge-unlock', { detail: items }));
  return true;
}

export function notifyTrophiesStarted() {
  isTrophyActiveFlag = true;
  activeTrophyToastsCount = Math.max(activeTrophyToastsCount, 1);
  armSafetyFlushTimer();
}

export function notifyTrophiesCleared() {
  isTrophyActiveFlag = false;
  activeTrophyToastsCount = 0;

  // Estágio 2: Máquina do Tempo
  if (pendingTimeMachineQueue.length > 0) {
    flushPendingTimeMachineUnlocks();
    return;
  }
  if (isTimeMachineActiveFlag) {
    return;
  }

  // Estágio 3: Desafio 195 Países
  if (pendingWorldChallengeQueue.length > 0) {
    flushPendingWorldChallengeUnlocks();
    return;
  }
  if (isWorldChallengeActiveFlag) {
    return;
  }

  if (fallbackFlushTimer) {
    clearTimeout(fallbackFlushTimer);
    fallbackFlushTimer = null;
  }
  flushBufferedXpGain();
}

export function triggerTimeMachineUnlock(unlockItems, forceImmediate = false) {
  if (typeof window === 'undefined') return;
  const list = Array.isArray(unlockItems) ? unlockItems.filter(Boolean) : unlockItems ? [unlockItems] : [];
  if (list.length === 0) return;

  if (!forceImmediate && isTrophyToastActive()) {
    pendingTimeMachineQueue.push(...list);
    armSafetyFlushTimer();
    return;
  }

  isTimeMachineActiveFlag = true;
  armSafetyFlushTimer();
  window.dispatchEvent(new CustomEvent('cine-time-machine-unlock', { detail: list }));
}

export function notifyTimeMachineStarted() {
  isTimeMachineActiveFlag = true;
  armSafetyFlushTimer();
}

export function notifyTimeMachineCleared() {
  isTimeMachineActiveFlag = false;

  if (isTrophyToastActive()) return;
  if (pendingTimeMachineQueue.length > 0) {
    flushPendingTimeMachineUnlocks();
    return;
  }

  if (pendingWorldChallengeQueue.length > 0) {
    flushPendingWorldChallengeUnlocks();
    return;
  }
  if (isWorldChallengeActiveFlag) {
    return;
  }

  if (fallbackFlushTimer) {
    clearTimeout(fallbackFlushTimer);
    fallbackFlushTimer = null;
  }
  flushBufferedXpGain();
}

export function triggerWorldChallengeUnlock(unlockItems, forceImmediate = false) {
  if (typeof window === 'undefined') return;
  const list = Array.isArray(unlockItems) ? unlockItems.filter(Boolean) : unlockItems ? [unlockItems] : [];
  if (list.length === 0) return;

  if (!forceImmediate && (isTrophyToastActive() || isTimeMachineToastActiveOrQueued())) {
    pendingWorldChallengeQueue.push(...list);
    armSafetyFlushTimer();
    return;
  }

  isWorldChallengeActiveFlag = true;
  armSafetyFlushTimer();
  window.dispatchEvent(new CustomEvent('cine-world-challenge-unlock', { detail: list }));
}

export function notifyWorldChallengeStarted() {
  isWorldChallengeActiveFlag = true;
  armSafetyFlushTimer();
}

export function notifyWorldChallengeCleared() {
  isWorldChallengeActiveFlag = false;

  if (isTrophyToastActive() || isTimeMachineToastActiveOrQueued()) return;
  if (pendingWorldChallengeQueue.length > 0) {
    flushPendingWorldChallengeUnlocks();
    return;
  }

  if (fallbackFlushTimer) {
    clearTimeout(fallbackFlushTimer);
    fallbackFlushTimer = null;
  }
  flushBufferedXpGain();
}

/**
 * Mescla dois eventos de ganho de XP (ex: XP de filme + XP de múltiplos troféus + Máquina do Tempo)
 * garantindo que o progresso inicial (prev) e o final (new) sejam preservados com a soma total do XP ganho.
 */
export function mergeXpGainEvents(baseEvent, incomingEvent) {
  if (!baseEvent) return incomingEvent;
  if (!incomingEvent) return baseEvent;

  const gainedXp = (baseEvent.gainedXp || 0) + (incomingEvent.gainedXp || 0);
  const goldGained = (baseEvent.goldGained || 0) + (incomingEvent.goldGained || 0);
  const prevTotalXp = baseEvent.prevTotalXp ?? incomingEvent.prevTotalXp;
  const nextTotalXp = incomingEvent.nextTotalXp ?? (prevTotalXp + gainedXp);
  const prevLevel = baseEvent.prevLevel ?? incomingEvent.prevLevel;
  const newLevel = incomingEvent.newLevel ?? baseEvent.newLevel;
  const prevPercentage = baseEvent.prevPercentage ?? incomingEvent.prevPercentage;
  const newPercentage = incomingEvent.newPercentage ?? baseEvent.newPercentage;
  const leveledUp = newLevel > prevLevel || baseEvent.leveledUp || incomingEvent.leveledUp;
  const levelsGained = Math.max(0, newLevel - prevLevel);
  const prevTitle = baseEvent.prevTitle || incomingEvent.prevTitle;
  const newTitle = incomingEvent.newTitle || baseEvent.newTitle;
  const titleChanged = prevTitle !== newTitle;

  const mergedTags = [...(baseEvent.tags || [])];
  (incomingEvent.tags || []).forEach((inTag) => {
    const existingIndex = mergedTags.findIndex(
      (t) => t.type === inTag.type && (t.rarityOrTier === inTag.rarityOrTier || (!t.rarityOrTier && !inTag.rarityOrTier))
    );
    if (existingIndex >= 0) {
      const existing = mergedTags[existingIndex];
      const sumXp = (existing.xp || 0) + (inTag.xp || 0);
      let label = inTag.label;
      if (inTag.type === 'movie') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Catálogo`;
      } else if (inTag.type === 'trophy') {
        const tierName = inTag.rarityOrTier ? TROPHY_TIER_META[inTag.rarityOrTier]?.label || inTag.rarityOrTier : 'Troféu';
        label = `+${sumXp.toLocaleString('pt-BR')} XP Troféus ${tierName}`;
      } else if (inTag.type === 'trophy_star') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Estrelas Infinitas`;
      } else if (inTag.type === 'country') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Países Desafio 195`;
      } else if (inTag.type === 'time_machine') {
        const tmName = inTag.rarityOrTier ? TIME_MACHINE_RARITY_META[inTag.rarityOrTier]?.pluralLabel || 'Máquina do Tempo' : 'Máquina do Tempo';
        label = `+${sumXp.toLocaleString('pt-BR')} XP Anos (${tmName})`;
      } else if (inTag.type === 'time_decade') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Relíquias de Década`;
      } else if (inTag.type === 'universe_checkpoint') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Marcos de Saga`;
      } else if (inTag.type === 'universe_saga') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Sagas Dominadas`;
      } else if (inTag.type === 'universe_mega') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Mega-Sagas Míticas`;
      } else if (inTag.type === 'walk_of_fame') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Calçada da Fama`;
      } else if (inTag.type === 'chimera') {
        label = `+${sumXp.toLocaleString('pt-BR')} XP Quimera Cinéfila`;
      }
      mergedTags[existingIndex] = {
        ...existing,
        xp: sumXp,
        label,
      };
    } else {
      mergedTags.push({ ...inTag });
    }
  });

  // Mescla ganhos de atributos (statGains) preservando todos os incrementos
  const baseStatGains = baseEvent.statGains || [];
  const incomingStatGains = incomingEvent.statGains || [];
  const mergedStatGains = [...baseStatGains];
  incomingStatGains.forEach((sg) => {
    const existingIndex = mergedStatGains.findIndex((x) => x.key === sg.key);
    if (existingIndex >= 0) {
      const existing = mergedStatGains[existingIndex];
      const sumGain = Math.round(((existing.gain || 0) + (sg.gain || 0)) * 10) / 10;
      mergedStatGains[existingIndex] = {
        ...existing,
        gain: sumGain,
        label: sumGain > 0 ? `+${sumGain.toFixed(1)} ${sg.key}` : sg.label,
      };
    } else {
      mergedStatGains.push({ ...sg });
    }
  });

  const unlockedClass = incomingEvent.unlockedClass || baseEvent.unlockedClass || null;
  const mergedUniverseCheckpoints = [
    ...(baseEvent.universeCheckpoints || []),
    ...(incomingEvent.universeCheckpoints || []),
  ];

  return {
    gainedXp,
    prevTotalXp,
    nextTotalXp,
    prevLevel,
    newLevel,
    prevPercentage,
    newPercentage,
    leveledUp,
    levelsGained,
    prevTitle,
    newTitle,
    titleChanged,
    xpInCurrentLevel: incomingEvent.xpInCurrentLevel ?? baseEvent.xpInCurrentLevel,
    xpNeededForNextLevel: incomingEvent.xpNeededForNextLevel ?? baseEvent.xpNeededForNextLevel,
    xpRemaining: incomingEvent.xpRemaining ?? baseEvent.xpRemaining,
    ...(goldGained > 0 ? { goldGained } : {}),
    tags: mergedTags,
    statGains: mergedStatGains.length > 0 ? mergedStatGains : undefined,
    universeCheckpoints: mergedUniverseCheckpoints.length > 0 ? mergedUniverseCheckpoints : undefined,
    unlockedClass,
    isGhost: Boolean(incomingEvent.isGhost || baseEvent.isGhost),
  };
}

function hasMeaningfulXpFeedback(xpGainEvent) {
  if (!xpGainEvent) return false;
  return (
    (xpGainEvent.gainedXp || 0) > 0 ||
    (xpGainEvent.goldGained || 0) > 0 ||
    Boolean(xpGainEvent.unlockedClass) ||
    (Array.isArray(xpGainEvent.tags) && xpGainEvent.tags.length > 0) ||
    (Array.isArray(xpGainEvent.universeCheckpoints) && xpGainEvent.universeCheckpoints.length > 0) ||
    (Array.isArray(xpGainEvent.statGains) && xpGainEvent.statGains.length > 0)
  );
}

export function notifyXpBarStarted() {
  isXpBarActiveFlag = true;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cine-xp-bar-visibility', { detail: { visible: true } }));
  }
  armSafetyFlushTimer();
}

export function notifyXpBarCleared() {
  isXpBarActiveFlag = false;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cine-xp-bar-visibility', { detail: { visible: false } }));
  }
  if (fallbackFlushTimer) {
    clearTimeout(fallbackFlushTimer);
    fallbackFlushTimer = null;
  }
  flushPendingUniverseVictories();
}

function flushBufferedHarlequinEvent() {
  if (typeof window === 'undefined' || !bufferedHarlequinEvent) return false;
  const ev = bufferedHarlequinEvent;
  bufferedHarlequinEvent = null;
  window.dispatchEvent(
    new CustomEvent('cine-harlequin-world-event', {
      detail: {
        type: ev.type,
        payload: ev.payload,
        at: Date.now(),
      },
    })
  );
  return true;
}

export function triggerHarlequinWorldEvent(type, payload = {}, forceImmediate = false) {
  if (typeof window === 'undefined' || !type) return;

  // Para eventos pós-cadastro de filme, aguarda os estágios 1..3 (Troféus, Máquina do Tempo,
  // Desafio 195) terminarem para surgir junto da Barra de XP no estágio final!
  if (!forceImmediate && shouldHoldXpBar()) {
    bufferedHarlequinEvent = { type, payload, at: Date.now() };
    armSafetyFlushTimer();
    return;
  }

  window.dispatchEvent(
    new CustomEvent('cine-harlequin-world-event', {
      detail: { type, payload, at: Date.now() },
    })
  );
}

export function triggerUniverseVictory(victoryItems, forceImmediate = false) {
  if (typeof window === 'undefined') return;
  const list = Array.isArray(victoryItems)
    ? victoryItems.filter(Boolean)
    : victoryItems
    ? [victoryItems]
    : [];
  if (list.length === 0) return;

  if (!forceImmediate && (shouldHoldXpBar() || isXpBarActiveFlag || bufferedXpEvent)) {
    pendingUniverseVictoryQueue.push(...list);
    armSafetyFlushTimer();
    return;
  }

  window.dispatchEvent(new CustomEvent('cine-universe-victory', { detail: list }));
}

export function triggerWalkOfFamePackToast(packs, forceImmediate = false) {
  if (typeof window === 'undefined') return;
  const list = Array.isArray(packs) ? packs.filter(Boolean) : packs ? [packs] : [];
  if (list.length === 0) return;

  if (!forceImmediate && shouldHoldXpBar()) {
    const existingIds = new Set(pendingWalkPackQueue.map((p) => p.packId).filter(Boolean));
    const unique = list.filter((p) => !p.packId || !existingIds.has(p.packId));
    if (unique.length > 0) {
      pendingWalkPackQueue.push(...unique);
      armSafetyFlushTimer();
    }
    return;
  }

  window.dispatchEvent(new CustomEvent('cine-walk-pack-toast', { detail: list }));
}

export function flushBufferedXpGain() {
  if (!bufferedXpEvent) {
    if (bufferedXpStatus) {
      dispatchXpStatusUpdate(bufferedXpStatus);
      bufferedXpStatus = null;
    }
    flushBufferedHarlequinEvent();
    flushPendingUniverseVictories();
    flushPendingWalkPackToasts(0);
    return;
  }

  const eventToDispatch = bufferedXpEvent;
  const statusToDispatch = bufferedXpStatus;
  bufferedXpEvent = null;
  bufferedXpStatus = null;

  if (statusToDispatch) {
    dispatchXpStatusUpdate(statusToDispatch);
  }
  if (hasMeaningfulXpFeedback(eventToDispatch)) {
    isXpBarActiveFlag = true;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cine-xp-bar-visibility', { detail: { visible: true } }));
    }
    armSafetyFlushTimer();
    window.dispatchEvent(new CustomEvent('cine-xp-gain-toast', { detail: eventToDispatch }));
    flushBufferedHarlequinEvent();
    flushPendingWalkPackToasts(450);
  } else {
    flushBufferedHarlequinEvent();
    flushPendingUniverseVictories();
    flushPendingWalkPackToasts(0);
  }
}

/**
 * Eventos globais de sincronização instantânea de XP entre todas as páginas e Header
 */
const RPG_STAT_META_BY_KEY = {
  AGI: { key: 'AGI', icon: '⚡' },
  INT: { key: 'INT', icon: '🧠' },
  DES: { key: 'DES', icon: '🌍' },
  SOR: { key: 'SOR', icon: '🎯' },
  VIT: { key: 'VIT', icon: '🏆' },
  FOR: { key: 'FOR', icon: '👑' },
  CAR: { key: 'CAR', icon: '🌟' },
};

let rpgResolverMovies = [];
let rpgLastXpStatus = null;
let rpgLastTotalXp = null;
let rpgBaselineSnapshot = null;
let rpgProgressResolverFn = null;

export function registerRpgProgressResolver(fn) {
  rpgProgressResolverFn = typeof fn === 'function' ? fn : null;
}

export function syncRpgProgressBaseline({ movies = null, xpStatus = null, forceReset = false } = {}) {
  let moviesChanged = false;
  if (Array.isArray(movies)) {
    moviesChanged = movies.length !== rpgResolverMovies.length || rpgResolverMovies.length === 0;
    rpgResolverMovies = movies;
  }
  if (xpStatus) {
    rpgLastXpStatus = xpStatus;
  }
  const effectiveXp = xpStatus || rpgLastXpStatus;
  if (!effectiveXp) return;

  const nextTotalXp = Number(effectiveXp.totalXp);
  const xpDecreased =
    rpgLastTotalXp !== null && Number.isFinite(nextTotalXp) && nextTotalXp < rpgLastTotalXp;
  if (Number.isFinite(nextTotalXp)) {
    rpgLastTotalXp = nextTotalXp;
  }

  if (
    rpgProgressResolverFn &&
    (rpgBaselineSnapshot === null || forceReset || xpDecreased || (Array.isArray(movies) && moviesChanged))
  ) {
    const snap = rpgProgressResolverFn(rpgResolverMovies, effectiveXp);
    if (snap) {
      rpgBaselineSnapshot = snap;
    }
  }
}

function enrichXpEventWithRpgProgress(xpGainEvent, updatedXpStatus) {
  if (!xpGainEvent || typeof xpGainEvent !== 'object') return xpGainEvent;

  const { _rpgMoviesOverride, ...cleanEvent } = xpGainEvent;
  if (cleanEvent.isGhost || !updatedXpStatus || !rpgProgressResolverFn) {
    return cleanEvent;
  }

  const moviesForEval = Array.isArray(_rpgMoviesOverride) ? _rpgMoviesOverride : rpgResolverMovies;
  const nextSnap = rpgProgressResolverFn(moviesForEval, updatedXpStatus);
  if (!nextSnap) return cleanEvent;

  const enriched = { ...cleanEvent };
  const isPureWalkOfFameEvent =
    cleanEvent.sourceScope === 'walk_of_fame' ||
    (Array.isArray(cleanEvent.tags) &&
      cleanEvent.tags.length > 0 &&
      cleanEvent.tags.every((t) => t.type === 'walk_of_fame'));

  if (rpgBaselineSnapshot) {
    if (!enriched.unlockedClass) {
      const newlyUnlockedClasses = (nextSnap.allClasses || []).filter(
        (c) => c.isUnlocked && !rpgBaselineSnapshot.unlockedClassIds.has(c.id)
      );
      if (newlyUnlockedClasses.length > 0) {
        const topClass = newlyUnlockedClasses[newlyUnlockedClasses.length - 1];
        enriched.unlockedClass = {
          name: topClass.className,
          icon: topClass.classIcon,
          flavor: topClass.titleFlavor,
        };
      }
    }

    const existingStats = Array.isArray(enriched.statGains) ? [...enriched.statGains] : [];
    const existingKeys = new Set(existingStats.map((s) => s.key));
    for (const [statKey, meta] of Object.entries(RPG_STAT_META_BY_KEY)) {
      if (isPureWalkOfFameEvent && statKey !== 'CAR') continue;
      if (existingKeys.has(statKey)) continue;
      const prevVal = Number(rpgBaselineSnapshot.attrExact?.[statKey] || 0);
      const nextVal = Number(nextSnap.attrExact?.[statKey] || 0);
      const delta = Math.round((nextVal - prevVal) * 10) / 10;
      if (delta >= 0.1) {
        existingStats.push({
          key: meta.key,
          icon: meta.icon,
          label: `+${delta.toFixed(1)} ${meta.key}`,
          gain: delta,
        });
      }
    }
    if (isPureWalkOfFameEvent) {
      const carOnlyStats = existingStats.filter((s) => s.key === 'CAR');
      enriched.statGains = carOnlyStats.length > 0 ? carOnlyStats : undefined;
    } else if (existingStats.length > 0) {
      enriched.statGains = existingStats;
    }
  } else if (isPureWalkOfFameEvent && Array.isArray(enriched.statGains)) {
    const carOnlyStats = enriched.statGains.filter((s) => s.key === 'CAR');
    enriched.statGains = carOnlyStats.length > 0 ? carOnlyStats : undefined;
  }

  if (Array.isArray(_rpgMoviesOverride)) {
    rpgResolverMovies = _rpgMoviesOverride;
  }
  rpgBaselineSnapshot = nextSnap;
  rpgLastXpStatus = updatedXpStatus;
  const nextTotalXp = Number(updatedXpStatus.totalXp);
  if (Number.isFinite(nextTotalXp)) {
    rpgLastTotalXp = nextTotalXp;
  }
  return enriched;
}

export function dispatchXpStatusUpdate(xpStatus, { commitBaseline = false } = {}) {
  if (typeof window === 'undefined' || !xpStatus) return;
  syncRpgProgressBaseline({ xpStatus, forceReset: commitBaseline });
  window.dispatchEvent(new CustomEvent('cine-xp-status-sync', { detail: xpStatus }));
}

export function triggerXPGainToast(xpGainEvent, updatedXpStatus = null, forceImmediate = false) {
  if (typeof window === 'undefined') return;

  const resolvedEvent = enrichXpEventWithRpgProgress(xpGainEvent, updatedXpStatus);

  if (!hasMeaningfulXpFeedback(resolvedEvent)) {
    if (updatedXpStatus) {
      dispatchXpStatusUpdate(updatedXpStatus);
    }
    if (!shouldHoldXpBar() && !isXpBarActiveFlag) {
      flushPendingUniverseVictories();
    }
    return;
  }

  // Se houver troféus PS5 ou desbloqueio da Máquina do Tempo em exibição/fila,
  // retém a barra de XP até que ambos os estágios anteriores tenham sumido 100%!
  if (!forceImmediate && shouldHoldXpBar()) {
    bufferedXpEvent = mergeXpGainEvents(bufferedXpEvent, resolvedEvent);
    if (updatedXpStatus) {
      bufferedXpStatus = updatedXpStatus;
    }
    return;
  }

  if (updatedXpStatus) {
    dispatchXpStatusUpdate(updatedXpStatus);
  }
  isXpBarActiveFlag = true;
  armSafetyFlushTimer();
  window.dispatchEvent(new CustomEvent('cine-xp-gain-toast', { detail: resolvedEvent }));
}
