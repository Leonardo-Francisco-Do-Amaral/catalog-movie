import { query } from '../config/database';
import { formatCycleKeyLabel } from '../utils/cycleUtils';
import { TrophyTier } from '../data/trophyDefinitions';
import { CountryRarityTier, getCountryRarityTier, HISTORICAL_TERRITORIES, UN_COUNTRIES_195 } from '../data/unCountries195';
import { buildWorldChallengePayload } from './worldChallengeService';
import {
  buildTimeMachinePayload,
  computeTimeMachineXpSummary,
  TIME_MACHINE_RARITY_META,
  TimeMachineRarityTier,
  TimeMachineXpSummary,
} from './timeMachineService';
import type { EvaluatedTrophy, TrophiesSummaryResponse } from './trophyService';
import { UNIVERSE_MEGA_SAGAS, UNIVERSE_SAGAS } from '../data/universeDefinitions';
import {
  getQuickUniverseXpSummary,
  UniverseXpSummary,
  NewlyHitUniverseCheckpoint,
} from './universeCodexService';
import {
  WALK_OF_FAME_STARS,
  WalkOfFameXpSummary,
  WalkOfFameXpStarEntry,
  EMPTY_WALK_OF_FAME_XP_SUMMARY,
  computeWalkXpSplit,
  resolveRpgRankFromTier,
  getWalkCarPointsForRank,
} from '../data/walkOfFameData';
import {
  EMPTY_SECRET_DRAW_XP_SUMMARY,
  getQuickSecretDrawXpSummary,
  SECRET_DRAW_DIFFICULTY_META,
  SecretDrawDifficulty,
  SecretDrawXpSummary,
} from './secretDrawService';
import {
  ChimeraXpSummary,
  EMPTY_CHIMERA_XP_SUMMARY,
  getQuickChimeraXpSummary,
} from './chimeraService';
import {
  BingoXpSummary,
  EMPTY_BINGO_XP_SUMMARY,
  getQuickBingoXpSummary,
} from './bingoService';
import {
  EMPTY_OBSERVATORY_XP_SUMMARY,
  getQuickObservatoryXpSummary,
  ObservatoryXpSummary,
} from './observatoryService';
import {
  computeMovieCatalogGold,
  ensureGuildBazaarTables,
  GuildGoldBreakdown,
  MOVIE_GOLD_BAND_META,
  MovieGoldBandKey,
  MovieGoldBandMeta,
} from './guildBazaarService';
import { getSaoPaulo15DayCycleInfo } from '../utils/cycleUtils';

export const SECRET_DRAW_SOR_BY_DIFFICULTY: Record<SecretDrawDifficulty, number> = {
  common: 0.2,
  medium: 0.4,
  hard: 0.6,
  very_hard: 1.0,
  exotic: 1.3,
};

export type WorldChallengePayload = Awaited<ReturnType<typeof buildWorldChallengePayload>>;
export type TimeMachinePayload = Awaited<ReturnType<typeof buildTimeMachinePayload>>;

export const XP_PER_MOVIE = 10;
export const TROPHY_XP_PER_EXTRA_STAR = 55;

export const TROPHY_XP_BY_TIER: Record<TrophyTier, number> = {
  bronze: 15,
  silver: 25,
  epic: 40,
  gold: 70,
  mythic: 105,
  platinum: 1000,
};

export const COUNTRY_XP_BY_RARITY: Record<CountryRarityTier, number> = {
  common: 30,
  rare: 45,
  epic: 65,
  legendary: 100,
  relic: 225,
  mythic: 300,
};

export const COUNTRY_RARITY_META: Record<
  CountryRarityTier,
  { label: string; pluralLabel: string; icon: string; xpEach: number }
> = {
  common: { label: 'Comum', pluralLabel: 'Comuns', icon: '🟢', xpEach: 30 },
  rare: { label: 'Raro', pluralLabel: 'Raros', icon: '🔵', xpEach: 45 },
  epic: { label: 'Épico', pluralLabel: 'Épicos', icon: '💜', xpEach: 65 },
  legendary: { label: 'Lendário', pluralLabel: 'Lendários', icon: '🥇', xpEach: 100 },
  relic: { label: 'Relíquia', pluralLabel: 'Relíquias', icon: '⏳', xpEach: 225 },
  mythic: { label: 'Mítico', pluralLabel: 'Míticos', icon: '💎', xpEach: 300 },
};

export const TROPHY_TIER_META: Record<
  TrophyTier,
  { label: string; icon: string; xpEach: number }
> = {
  platinum: { label: 'Platina', icon: '🏆', xpEach: 1000 },
  mythic: { label: 'Mítico', icon: '💎', xpEach: 105 },
  gold: { label: 'Ouro', icon: '🥇', xpEach: 70 },
  epic: { label: 'Épico', icon: '💜', xpEach: 40 },
  silver: { label: 'Prata', icon: '🥈', xpEach: 25 },
  bronze: { label: 'Bronze', icon: '🥉', xpEach: 15 },
};

export interface LevelTitleRange {
  minLevel: number;
  maxLevel: number | null;
  title: string;
}

export const LEVEL_TITLE_RANGES: LevelTitleRange[] = [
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

export function getLevelTitle(level: number): string {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  if (safeLevel >= 200) {
    return LEVEL_TITLE_RANGES[LEVEL_TITLE_RANGES.length - 1].title;
  }
  const found = LEVEL_TITLE_RANGES.find(
    (r) => safeLevel >= r.minLevel && (r.maxLevel === null || safeLevel <= r.maxLevel)
  );
  return found ? found.title : LEVEL_TITLE_RANGES[0].title;
}

export function getNextTitleMilestone(level: number): { level: number; title: string } | null {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  if (safeLevel >= 200) return null;
  const nextMilestoneLevel = safeLevel < 5 ? 5 : Math.floor(safeLevel / 5) * 5 + 5;
  return {
    level: nextMilestoneLevel,
    title: getLevelTitle(nextMilestoneLevel),
  };
}

/**
 * Curva equilibrada de XP:
 * Nível 1 -> 2 exige 300 XP, com leve progressão linear de +5 XP por nível (300, 305, 310, 315...).
 */
export function getXpRequiredForLevelStep(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  return 300 + (safeLevel - 1) * 5;
}

export interface LevelProgressInfo {
  level: number;
  levelTitle: string;
  currentLevelBaseXp: number;
  nextLevelThresholdXp: number;
  xpInCurrentLevel: number;
  xpNeededForNextLevel: number;
  xpRemaining: number;
  progressPercentage: number;
  nextTitleMilestone: { level: number; title: string } | null;
}

export function calculateLevelFromXp(rawTotalXp: number): LevelProgressInfo {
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

export interface UserXpStatus extends LevelProgressInfo {
  totalXp: number;
  goldEconomy?: GuildGoldBreakdown;
  mysteryBoxFreeAvailable?: boolean;
  mysteryBoxTickets?: number;
  sources: {
    movies: {
      count: number;
      xpPerMovie: number;
      totalXp: number;
      totalGold?: number;
      byVoteBand?: Record<
        MovieGoldBandKey,
        MovieGoldBandMeta & { count: number; totalGold: number }
      >;
    };
    countries: {
      totalConqueredCount: number;
      relicsConqueredCount: number;
      relicsTotalCount: number;
      pendingCoproductionsCount: number;
      conqueredCodes: Record<string, { name: string; rarity: CountryRarityTier; xp: number }>;
      byRarity: Record<
        CountryRarityTier,
        { label: string; icon: string; count: number; total: number; xpEach: number; totalXp: number }
      >;
      totalXp: number;
    };
    trophies: {
      totalUnlocked: number;
      totalAvailable: number;
      unlockedIds: Record<string, { title: string; tier: TrophyTier; xp: number }>;
      byTier: Record<
        TrophyTier,
        { label: string; icon: string; count: number; total: number; xpEach: number; totalXp: number }
      >;
      extraStarsCount: number;
      xpPerExtraStar: number;
      extraStarsXp: number;
      totalXp: number;
    };
    timeMachine: TimeMachineXpSummary;
    universes: UniverseXpSummary;
    walkOfFame: WalkOfFameXpSummary;
    secretDraw: SecretDrawXpSummary;
    chimera: ChimeraXpSummary;
    bingo: BingoXpSummary;
    observatory: ObservatoryXpSummary;
  };
}

export interface XpGainTag {
  type:
    | 'movie'
    | 'movie_gold'
    | 'country'
    | 'trophy'
    | 'trophy_star'
    | 'time_machine'
    | 'time_decade'
    | 'universe_checkpoint'
    | 'universe_saga'
    | 'universe_mega'
    | 'walk_of_fame'
    | 'secret_draw'
    | 'chimera'
    | 'bingo'
    | 'observatory';
  icon: string;
  label: string;
  xp: number;
  rarityOrTier?: string;
}

export interface TimeMachineUnlockNotification {
  id: string;
  kind: 'year' | 'decade' | 'year_dethrone';
  year?: number;
  decadeId?: string;
  decadeLabel?: string;
  rarity: TimeMachineRarityTier | 'decade_relic';
  xp: number;
  movieId?: number;
  movieTitle?: string;
  posterUrl?: string | null;
  userRating?: number;
  previousMovieId?: number;
  previousMovieTitle?: string;
  previousPosterUrl?: string | null;
  previousUserRating?: number;
  winReason?: 'higher_rating' | 'tiebreak' | 'manual';
  isGhost?: boolean;
}

export interface WorldChallengeNotification {
  id: string;
  kind: 'country_unlock' | 'country_dethrone';
  countryCode: string;
  countryName: string;
  flagCode?: string | null;
  badgeIcon?: string | null;
  rarity: CountryRarityTier;
  xp: number;
  movieId?: number;
  movieTitle: string;
  posterUrl?: string | null;
  userRating?: number;
  previousMovieId?: number;
  previousMovieTitle?: string;
  previousPosterUrl?: string | null;
  previousUserRating?: number;
  winReason?: 'higher_rating' | 'tiebreak' | 'manual';
  sourceTrigger?: 'movie_add' | 'movie_edit' | 'coproduction_curate' | 'country_pick';
  isGhost?: boolean;
}

export interface XpStatGain {
  key: 'AGI' | 'INT' | 'DES' | 'SOR' | 'VIT' | 'FOR' | 'CAR';
  icon: string;
  label: string;
  gain?: number;
}

export interface XpGainEvent {
  gainedXp: number;
  goldGained?: number;
  sourceScope?: 'walk_of_fame';
  prevTotalXp: number;
  nextTotalXp: number;
  prevLevel: number;
  newLevel: number;
  prevPercentage: number;
  newPercentage: number;
  leveledUp: boolean;
  levelsGained: number;
  prevTitle: string;
  newTitle: string;
  titleChanged: boolean;
  xpInCurrentLevel: number;
  xpNeededForNextLevel: number;
  xpRemaining: number;
  tags: XpGainTag[];
  timeMachineUnlocks?: TimeMachineUnlockNotification[];
  universeCheckpoints?: NewlyHitUniverseCheckpoint[];
  statGains?: XpStatGain[];
  unlockedClass?: { name: string; icon?: string; flavor?: string } | null;
}

const EMPTY_UNIVERSE_XP_SUMMARY: UniverseXpSummary = {
  completedSagasCount: 0,
  totalSagasCount: UNIVERSE_SAGAS.length,
  completedMegaSagasCount: 0,
  totalMegaSagasCount: UNIVERSE_MEGA_SAGAS.length,
  unlockedCheckpointsCount: 0,
  checkpointsXp: 0,
  sagasXp: 0,
  megaSagasXp: 0,
  totalXp: 0,
  unlockedCheckpointKeys: {},
  completedSagas: {},
  completedMegaSagas: {},
};

export function isMovieCoproduction(m: any): boolean {
  const coprodLen = Array.isArray(m?.coproductionCountries) ? m.coproductionCountries.length : 0;
  const rawLen = Array.isArray(m?.countries) ? m.countries.length : 0;
  return coprodLen > 1 || (rawLen > 1 && coprodLen >= 1);
}

/**
 * Constrói o status completo de XP a partir dos dados do Desafio 195, Troféus e Códice dos Universos.
 * Respeita estritamente a Regra de Ouro da Central de Curadoria de Coproduções!
 */
export async function getQuickWalkOfFameXpSummary(): Promise<WalkOfFameXpSummary> {
  try {
    const res = await query(
      `SELECT star_id, stuck_tier, stuck_extra_stars, claimed_xp_pct, claimed_xp_extra_stars
       FROM walk_of_fame_album_state
       WHERE claimed_xp_pct > 0 OR claimed_xp_extra_stars > 0 OR stuck_tier IS NOT NULL`
    );
    const starMetaById = new Map(WALK_OF_FAME_STARS.map((s) => [s.id, s]));
    const starsById: Record<string, WalkOfFameXpStarEntry> = {};
    let milestonesXp = 0;
    let extraStarsXp = 0;
    let claimedStarsCount = 0;
    let totalClaimedExtraStars = 0;
    let stuckCount = 0;
    let carPointsRaw = 0;
    const stuckByRank: Record<string, number> = {};

    for (const r of res.rows || []) {
      const starId = String(r.star_id || '');
      const def = starMetaById.get(starId);
      if (!def) continue;
      const isDirector = def.kind === 'director';
      const isRisingStar = Boolean(isDirector && def.isNewEraVisionary);
      const claimedPct = Math.max(0, Number(r.claimed_xp_pct || 0));
      const claimedExtraStars = Math.max(0, Number(r.claimed_xp_extra_stars || 0));
      const split = computeWalkXpSplit(claimedPct, claimedExtraStars, isDirector, isRisingStar);

      const rawStuckTier = r.stuck_tier ? String(r.stuck_tier) : null;
      const stuckExtraStars = Math.max(0, Number(r.stuck_extra_stars || 0));
      const isValidStuck = Boolean(rawStuckTier && rawStuckTier !== 'cement' && rawStuckTier !== 'carving');
      const stuckRank = isValidStuck
        ? resolveRpgRankFromTier(rawStuckTier, stuckExtraStars, isDirector, isRisingStar)
        : null;
      const starCarPoints = stuckRank ? getWalkCarPointsForRank(stuckRank) : 0;

      if (isValidStuck && stuckRank && starCarPoints > 0) {
        stuckCount += 1;
        carPointsRaw += starCarPoints;
        stuckByRank[stuckRank] = (stuckByRank[stuckRank] || 0) + 1;
      }

      if (split.totalXp <= 0 && starCarPoints <= 0) continue;
      starsById[starId] = {
        starId,
        name: def?.name || starId,
        icon: def?.icon || '🌟',
        claimedPct,
        claimedExtraStars,
        xp: split.totalXp,
        stuckTier: isValidStuck ? rawStuckTier : null,
        stuckRank,
        carPoints: starCarPoints,
      };
      if (split.totalXp > 0) {
        milestonesXp += split.milestonesXp;
        extraStarsXp += split.extraStarsXp;
        claimedStarsCount += 1;
        totalClaimedExtraStars += claimedExtraStars;
      }
    }

    return {
      claimedStarsCount,
      totalClaimedExtraStars,
      milestonesXp,
      extraStarsXp,
      totalXp: milestonesXp + extraStarsXp,
      stuckCount,
      carPoints: Math.round(carPointsRaw * 10) / 10,
      stuckByRank,
      starsById,
    };
  } catch {
    return EMPTY_WALK_OF_FAME_XP_SUMMARY;
  }
}

export function buildUserXpStatus(
  worldData: WorldChallengePayload,
  trophiesList: Array<{ id: string; kind?: string; title: string; tier: TrophyTier; is_unlocked: boolean; extra_stars?: number; ranks?: any[] }>,
  universeSummary: UniverseXpSummary = EMPTY_UNIVERSE_XP_SUMMARY,
  walkOfFameSummary: WalkOfFameXpSummary = EMPTY_WALK_OF_FAME_XP_SUMMARY,
  secretDrawSummary: SecretDrawXpSummary = EMPTY_SECRET_DRAW_XP_SUMMARY,
  chimeraSummary: ChimeraXpSummary = EMPTY_CHIMERA_XP_SUMMARY,
  bingoSummary: BingoXpSummary = EMPTY_BINGO_XP_SUMMARY,
  observatorySummary: ObservatoryXpSummary = EMPTY_OBSERVATORY_XP_SUMMARY
): UserXpStatus {
  // 1. XP (todos os filmes) e Ouro ("Dois Extremos", teto 25 🪙 — apenas novos cadastros a partir de agora)
  const catalogMoviesArr = Array.isArray(worldData.catalogMovies) ? worldData.catalogMovies : [];
  const moviesCount = catalogMoviesArr.length;
  const moviesXp = moviesCount * XP_PER_MOVIE;
  const moviesByVoteBand: Record<
    MovieGoldBandKey,
    MovieGoldBandMeta & { count: number; totalGold: number }
  > = {
    ultra_obscure: { ...MOVIE_GOLD_BAND_META.ultra_obscure, count: 0, totalGold: 0 },
    obscure: { ...MOVIE_GOLD_BAND_META.obscure, count: 0, totalGold: 0 },
    niche: { ...MOVIE_GOLD_BAND_META.niche, count: 0, totalGold: 0 },
    common_mid: { ...MOVIE_GOLD_BAND_META.common_mid, count: 0, totalGold: 0 },
    popular: { ...MOVIE_GOLD_BAND_META.popular, count: 0, totalGold: 0 },
    blockbuster: { ...MOVIE_GOLD_BAND_META.blockbuster, count: 0, totalGold: 0 },
  };
  let moviesGold = 0;
  for (const m of catalogMoviesArr as any[]) {
    const awarded = Math.max(0, Number(m?.catalog_gold_awarded || 0));
    if (awarded <= 0) continue;
    const gInfo = computeMovieCatalogGold(m?.vote_count);
    const bandKey: MovieGoldBandKey =
      m?.catalog_gold_band && moviesByVoteBand[m.catalog_gold_band as MovieGoldBandKey]
        ? (m.catalog_gold_band as MovieGoldBandKey)
        : gInfo.bandKey;
    moviesByVoteBand[bandKey].count += 1;
    moviesByVoteBand[bandKey].totalGold += awarded;
    moviesGold += awarded;
  }

  // Contagem de coproduções aguardando curadoria manual
  const pendingCoproductionsCount = (worldData.catalogMovies || []).filter(
    (m) => isMovieCoproduction(m) && m.originMode !== 'manual'
  ).length;

  // 2. XP por Países (195 ONU) e Territórios Relíquia Conquistados no Desafio 195 (por raridade)
  // REGRA DE OURO: um país/território só gera XP se possuir ao menos 1 filme de origem única (!isCoproduction)
  // OU uma coprodução validada manualmente na Central de Curadoria (originMode === 'manual')!
  const relicsList = worldData.historicalCountries || HISTORICAL_TERRITORIES;
  const rarityTotals: Record<CountryRarityTier, number> = {
    common: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
    relic: relicsList.length,
    mythic: 0,
  };
  UN_COUNTRIES_195.forEach((c) => {
    const r = c.rarityTier || getCountryRarityTier(c.code);
    rarityTotals[r] = (rarityTotals[r] || 0) + 1;
  });

  const byRarity: UserXpStatus['sources']['countries']['byRarity'] = {
    common: { ...COUNTRY_RARITY_META.common, count: 0, total: rarityTotals.common, totalXp: 0 },
    rare: { ...COUNTRY_RARITY_META.rare, count: 0, total: rarityTotals.rare, totalXp: 0 },
    epic: { ...COUNTRY_RARITY_META.epic, count: 0, total: rarityTotals.epic, totalXp: 0 },
    legendary: { ...COUNTRY_RARITY_META.legendary, count: 0, total: rarityTotals.legendary, totalXp: 0 },
    relic: { ...COUNTRY_RARITY_META.relic, count: 0, total: rarityTotals.relic, totalXp: 0 },
    mythic: { ...COUNTRY_RARITY_META.mythic, count: 0, total: rarityTotals.mythic, totalXp: 0 },
  };

  const conqueredCodes: Record<string, { name: string; rarity: CountryRarityTier; xp: number }> = {};
  let countriesXp = 0;
  let totalConqueredCount = 0;
  let relicsConqueredCount = 0;

  for (const country of worldData.countries || []) {
    if (country.status !== 'conquered') continue;
    const validRepresentatives = (country.candidates || []).filter(
      (m) => !isMovieCoproduction(m) || m.originMode === 'manual'
    );
    if (validRepresentatives.length === 0) continue;

    const rarity: CountryRarityTier = country.rarityTier || getCountryRarityTier(country.code);
    const xpVal = COUNTRY_XP_BY_RARITY[rarity] || 30;
    byRarity[rarity].count += 1;
    byRarity[rarity].totalXp += xpVal;
    countriesXp += xpVal;
    totalConqueredCount += 1;
    conqueredCodes[country.code.toLowerCase()] = {
      name: country.name,
      rarity,
      xp: xpVal,
    };
  }

  for (const relic of worldData.historicalCountries || []) {
    if (relic.status !== 'conquered') continue;
    const validRepresentatives = (relic.candidates || []).filter(
      (m) => !isMovieCoproduction(m) || m.originMode === 'manual'
    );
    if (validRepresentatives.length === 0) continue;

    const rarity: CountryRarityTier = 'relic';
    const xpVal = COUNTRY_XP_BY_RARITY.relic;
    byRarity.relic.count += 1;
    byRarity.relic.totalXp += xpVal;
    countriesXp += xpVal;
    relicsConqueredCount += 1;
    conqueredCodes[relic.code.toLowerCase()] = {
      name: relic.name,
      rarity,
      xp: xpVal,
    };
  }

  // 3. XP por Troféus Conquistados
  const byTier: UserXpStatus['sources']['trophies']['byTier'] = {
    platinum: { ...TROPHY_TIER_META.platinum, count: 0, total: 0, totalXp: 0 },
    mythic: { ...TROPHY_TIER_META.mythic, count: 0, total: 0, totalXp: 0 },
    gold: { ...TROPHY_TIER_META.gold, count: 0, total: 0, totalXp: 0 },
    epic: { ...TROPHY_TIER_META.epic, count: 0, total: 0, totalXp: 0 },
    silver: { ...TROPHY_TIER_META.silver, count: 0, total: 0, totalXp: 0 },
    bronze: { ...TROPHY_TIER_META.bronze, count: 0, total: 0, totalXp: 0 },
  };

  const unlockedIds: Record<string, { title: string; tier: TrophyTier; xp: number }> = {};
  let trophiesXp = 0;
  let totalUnlocked = 0;
  let extraStarsCount = 0;

  let totalAvailableCount = 0;

  for (const t of trophiesList || []) {
    const isRankCard = t.kind === 'rank' || (Array.isArray(t.ranks) && t.ranks.length > 0);
    if (isRankCard && Array.isArray(t.ranks) && t.ranks.length > 0) {
      const cardExtraStars = Math.max(0, Number(t.extra_stars) || 0);
      if (cardExtraStars > 0) {
        extraStarsCount += cardExtraStars;
      }
      for (const r of t.ranks) {
        const tier = (String(r.tier || 'bronze').toLowerCase() as TrophyTier) || 'bronze';
        if (!byTier[tier]) continue;
        totalAvailableCount += 1;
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
      }
      continue;
    }

    const tier = (String(t.tier || 'bronze').toLowerCase() as TrophyTier) || 'bronze';
    if (!byTier[tier]) continue;
    totalAvailableCount += 1;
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
  }

  const extraStarsXp = extraStarsCount * TROPHY_XP_PER_EXTRA_STAR;
  trophiesXp += extraStarsXp;

  // 4. XP da Máquina do Tempo (Anos Conquistados + Bônus de Décadas Completas)
  const timeMachineSummary = computeTimeMachineXpSummary(worldData.catalogMovies || []);

  // 5. Códice dos Universos (rastreamento e troféus continuam ativos; XP foi migrado para o Observatório Astral)
  const rawUniverseSummary = universeSummary || EMPTY_UNIVERSE_XP_SUMMARY;
  const universesSummary: UniverseXpSummary = {
    ...rawUniverseSummary,
    checkpointsXp: 0,
    sagasXp: 0,
    megaSagasXp: 0,
    totalXp: 0,
  };

  // 6. XP da Calçada da Fama (Computado exclusivamente ao abrir pacotinhos)
  const safeWalkOfFameSummary = walkOfFameSummary || EMPTY_WALK_OF_FAME_XP_SUMMARY;

  // 7. XP da Sessão Secreta (Cartas concluídas)
  const safeSecretDrawSummary = secretDrawSummary || EMPTY_SECRET_DRAW_XP_SUMMARY;

  // 8. XP da Quimera Cinéfila (Contratos despertados & colhidos)
  const safeChimeraSummary = chimeraSummary || EMPTY_CHIMERA_XP_SUMMARY;

  // 9. XP do Bingo Mensal (Casas, Linhas e Cartela Cheia recolhidos)
  const safeBingoSummary = bingoSummary || EMPTY_BINGO_XP_SUMMARY;

  // 10. XP do Observatório Astral (Estrelas colhidas + Constelações + Portais + Legado do Antigo Universo)
  const safeObservatorySummary = observatorySummary || EMPTY_OBSERVATORY_XP_SUMMARY;

  const totalXp =
    moviesXp +
    countriesXp +
    trophiesXp +
    timeMachineSummary.totalXp +
    safeObservatorySummary.totalXp +
    safeWalkOfFameSummary.totalXp +
    safeSecretDrawSummary.totalXp +
    safeChimeraSummary.totalXp +
    safeBingoSummary.totalXp;
  const levelInfo = calculateLevelFromXp(totalXp);

  return {
    totalXp,
    ...levelInfo,
    sources: {
      movies: {
        count: moviesCount,
        xpPerMovie: XP_PER_MOVIE,
        totalXp: moviesXp,
        totalGold: moviesGold,
        byVoteBand: moviesByVoteBand,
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
        totalAvailable: totalAvailableCount,
        unlockedIds,
        byTier,
        extraStarsCount,
        xpPerExtraStar: TROPHY_XP_PER_EXTRA_STAR,
        extraStarsXp,
        totalXp: trophiesXp,
      },
      timeMachine: timeMachineSummary,
      universes: universesSummary,
      walkOfFame: safeWalkOfFameSummary,
      secretDraw: safeSecretDrawSummary,
      chimera: safeChimeraSummary,
      bingo: safeBingoSummary,
      observatory: safeObservatorySummary,
    },
  };
}

/**
 * Detecta anos inéditos e décadas recém-completadas na Máquina do Tempo entre dois snapshots de XP.
 */
export function computeTimeMachineUnlocks(
  prev: UserXpStatus | null | undefined,
  next: UserXpStatus | null | undefined
): TimeMachineUnlockNotification[] {
  if (!prev || !next || !next.sources?.timeMachine) return [];

  const prevYears = prev.sources?.timeMachine?.conqueredYears || {};
  const nextYears = next.sources?.timeMachine?.conqueredYears || {};
  const unlocks: TimeMachineUnlockNotification[] = [];

  const newlyConqueredYears = Object.values(nextYears)
    .filter((yInfo) => !prevYears[yInfo.year])
    .sort((a, b) => a.year - b.year); // Mais antigos / raros primeiro

  for (const yInfo of newlyConqueredYears) {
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
  }

  const prevDecades = prev.sources?.timeMachine?.completedDecades || {};
  const nextDecades = next.sources?.timeMachine?.completedDecades || {};
  for (const [decId, decInfo] of Object.entries(nextDecades)) {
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
  }

  return unlocks;
}

/**
 * Detecta conquistas inéditas (anos + décadas) E Tomadas de Trono Temporais (novo filme
 * assumindo o #1 de um ano que já possuía campeão automático).
 */
export function computeTimeMachineEvents(
  prevTm: TimeMachinePayload | null | undefined,
  nextTm: TimeMachinePayload | null | undefined,
  prevXp: UserXpStatus | null | undefined,
  nextXp: UserXpStatus | null | undefined,
  options: { movieId?: number; isGhost?: boolean } = {}
): TimeMachineUnlockNotification[] {
  const baseUnlocks = computeTimeMachineUnlocks(prevXp, nextXp).map((u) =>
    options.isGhost ? { ...u, isGhost: true } : u
  );

  if (!prevTm?.years || !nextTm?.years) {
    return baseUnlocks;
  }

  const unlockedYears = new Set(
    baseUnlocks.filter((u) => u.kind === 'year' && u.year != null).map((u) => Number(u.year))
  );
  const prevByYear = new Map(prevTm.years.map((y) => [Number(y.year), y]));
  const dethrones: TimeMachineUnlockNotification[] = [];

  for (const nextEntry of nextTm.years) {
    const yr = Number(nextEntry.year);
    if (unlockedYears.has(yr)) continue;

    const prevEntry = prevByYear.get(yr);
    if (
      !prevEntry ||
      prevEntry.status !== 'conquered' ||
      !prevEntry.champion ||
      !nextEntry.champion ||
      nextEntry.selectionMode !== 'auto'
    ) {
      continue;
    }

    const prevId = Number(prevEntry.champion.movie_id);
    const nextId = Number(nextEntry.champion.movie_id);
    if (nextId === prevId) continue;
    if (options.movieId && nextId !== Number(options.movieId)) continue;

    const prevRating = Number(prevEntry.champion.user_rating) || 0;
    const nextRating = Number(nextEntry.champion.user_rating) || 0;

    dethrones.push({
      id: `tm_dethrone_${yr}_${nextId}`,
      kind: 'year_dethrone',
      year: yr,
      rarity: nextEntry.rarityTier,
      xp: 0,
      movieId: nextId,
      movieTitle: String(nextEntry.champion.title || ''),
      posterUrl: nextEntry.champion.poster_url || null,
      userRating: nextRating,
      previousMovieId: prevId,
      previousMovieTitle: String(prevEntry.champion.title || ''),
      previousPosterUrl: prevEntry.champion.poster_url || null,
      previousUserRating: prevRating,
      winReason: nextRating > prevRating ? 'higher_rating' : 'tiebreak',
      isGhost: Boolean(options.isGhost),
    });
  }

  return [...baseUnlocks, ...dethrones];
}

/**
 * Detecta conquistas inéditas de países no Desafio 195 e Duelos pelo Trono do País
 * (inclusive quando acionado via Central de Curadoria de Coproduções ou escolha manual).
 */
export function computeWorldChallengeEvents(
  prevWorld: WorldChallengePayload | null | undefined,
  nextWorld: WorldChallengePayload | null | undefined,
  options: {
    sourceTrigger?: 'movie_add' | 'movie_edit' | 'coproduction_curate' | 'country_pick';
    movieId?: number;
    isGhost?: boolean;
  } = {}
): WorldChallengeNotification[] {
  if (!prevWorld?.countries || !nextWorld?.countries) return [];

  const prevList = [
    ...(prevWorld.countries || []),
    ...(prevWorld.historicalCountries || []),
  ];
  const nextList = [
    ...(nextWorld.countries || []),
    ...(nextWorld.historicalCountries || []),
  ];

  const prevByCode = new Map(prevList.map((c) => [c.code.toLowerCase(), c]));
  const events: WorldChallengeNotification[] = [];

  for (const nextCountry of nextList) {
    const code = nextCountry.code.toLowerCase();
    const prevCountry = prevByCode.get(code);
    const rarity: CountryRarityTier = nextCountry.rarityTier || getCountryRarityTier(code);
    const rawFlag =
      'flagCode' in nextCountry ? nextCountry.flagCode : nextCountry.code;
    const badgeIcon =
      'badgeIcon' in nextCountry ? nextCountry.badgeIcon || null : null;

    if ((!prevCountry || prevCountry.status !== 'conquered') && nextCountry.status === 'conquered' && nextCountry.champion) {
      events.push({
        id: `wc_unlock_${code}_${nextCountry.champion.movie_id}`,
        kind: 'country_unlock',
        countryCode: nextCountry.code,
        countryName: nextCountry.name,
        flagCode: rawFlag || null,
        badgeIcon,
        rarity,
        xp: COUNTRY_XP_BY_RARITY[rarity] || 30,
        movieId: Number(nextCountry.champion.movie_id),
        movieTitle: String(nextCountry.champion.title || ''),
        posterUrl: nextCountry.champion.poster_url || null,
        userRating: Number(nextCountry.champion.user_rating) || 0,
        sourceTrigger: options.sourceTrigger,
        isGhost: Boolean(options.isGhost),
      });
      continue;
    }

    if (
      prevCountry?.status === 'conquered' &&
      prevCountry.champion &&
      nextCountry.champion &&
      Number(nextCountry.champion.movie_id) !== Number(prevCountry.champion.movie_id)
    ) {
      const prevId = Number(prevCountry.champion.movie_id);
      const nextId = Number(nextCountry.champion.movie_id);
      const isPick = options.sourceTrigger === 'country_pick';
      if (!isPick) {
        if (nextCountry.selectionMode !== 'auto') continue;
        if (options.movieId && nextId !== Number(options.movieId)) continue;
      }

      const prevRating = Number(prevCountry.champion.user_rating) || 0;
      const nextRating = Number(nextCountry.champion.user_rating) || 0;

      events.push({
        id: `wc_dethrone_${code}_${nextId}`,
        kind: 'country_dethrone',
        countryCode: nextCountry.code,
        countryName: nextCountry.name,
        flagCode: rawFlag || null,
        badgeIcon,
        rarity,
        xp: 0,
        movieId: nextId,
        movieTitle: String(nextCountry.champion.title || ''),
        posterUrl: nextCountry.champion.poster_url || null,
        userRating: nextRating,
        previousMovieId: prevId,
        previousMovieTitle: String(prevCountry.champion.title || ''),
        previousPosterUrl: prevCountry.champion.poster_url || null,
        previousUserRating: prevRating,
        winReason: isPick ? 'manual' : nextRating > prevRating ? 'higher_rating' : 'tiebreak',
        sourceTrigger: options.sourceTrigger,
        isGhost: Boolean(options.isGhost),
      });
    }
  }

  return events;
}

/**
 * Snapshot rápido do banco antes de uma mutação (evita reavaliar 432 regras duas vezes).
 */
function parseRanksForXp(ranksConfigRaw: unknown, ranksStateRaw: unknown, fallbackTitle: string): any[] {
  const cfg = Array.isArray(ranksConfigRaw) ? ranksConfigRaw : [];
  const stateArr = Array.isArray(ranksStateRaw)
    ? ranksStateRaw
    : ranksStateRaw && typeof ranksStateRaw === 'object'
      ? Object.values(ranksStateRaw as Record<string, any>)
      : [];

  if (cfg.length === 0 && stateArr.length > 0) return stateArr;

  const stateById = new Map<string, any>(stateArr.filter((s) => s?.id).map((s) => [String(s.id), s]));
  return cfg.map((c: any) => {
    const st = stateById.get(String(c.id)) || {};
    return {
      id: String(c.id),
      tier: c.tier || 'bronze',
      title: c.title || fallbackTitle,
      is_unlocked: Boolean(st.is_unlocked),
    };
  });
}

export async function getQuickXpSnapshot(
  options: { worldData?: WorldChallengePayload; trophiesOverride?: any[] } = {}
): Promise<UserXpStatus> {
  await ensureGuildBazaarTables().catch(() => {});
  const [worldData, trophiesRes, observatorySummary, universeSummary, walkOfFameSummary, secretDrawSummary, chimeraSummary, bingoSummary, bazaarRowRes, rewardedMoviesRes] = await Promise.all([
    options.worldData ? Promise.resolve(options.worldData) : buildWorldChallengePayload(),
    options.trophiesOverride
      ? Promise.resolve(null)
      : query(`
          SELECT t.id, t.kind, t.title, t.tier, t.ranks_config, COALESCE(ut.is_unlocked, FALSE) AS is_unlocked, ut.ranks_state,
                 COALESCE(ut.extra_stars, 0) AS extra_stars
          FROM trophies t
          LEFT JOIN user_trophies ut ON ut.trophy_id = t.id
        `),
    getQuickObservatoryXpSummary().catch(() => EMPTY_OBSERVATORY_XP_SUMMARY),
    getQuickUniverseXpSummary().catch(() => EMPTY_UNIVERSE_XP_SUMMARY),
    getQuickWalkOfFameXpSummary().catch(() => EMPTY_WALK_OF_FAME_XP_SUMMARY),
    getQuickSecretDrawXpSummary().catch(() => EMPTY_SECRET_DRAW_XP_SUMMARY),
    getQuickChimeraXpSummary().catch(() => EMPTY_CHIMERA_XP_SUMMARY),
    getQuickBingoXpSummary().catch(() => EMPTY_BINGO_XP_SUMMARY),
    query(`SELECT * FROM guild_bazaar_profile WHERE id = 1`).catch(() => ({ rows: [] as any[] })),
    query(
      `SELECT id, vote_count, catalog_gold_awarded, catalog_gold_band
       FROM movies
       WHERE COALESCE(catalog_gold_awarded, 0) > 0`
    ).catch(() => ({ rows: [] as any[] })),
  ]);

  const trophiesList = options.trophiesOverride
    ? options.trophiesOverride
    : (trophiesRes?.rows || []).map((r: any) => ({
        id: String(r.id),
        kind: String(r.kind || 'unique'),
        title: String(r.title || ''),
        tier: (String(r.tier || 'bronze').toLowerCase() as TrophyTier) || 'bronze',
        is_unlocked: Boolean(r.is_unlocked),
        extra_stars: Number(r.extra_stars) || 0,
        ranks:
          r.kind === 'rank' || (Array.isArray(r.ranks_config) && r.ranks_config.length > 0)
            ? parseRanksForXp(r.ranks_config, r.ranks_state, String(r.title || ''))
            : undefined,
      }));

  const status = buildUserXpStatus(
    worldData,
    trophiesList,
    universeSummary,
    walkOfFameSummary,
    secretDrawSummary,
    chimeraSummary,
    bingoSummary,
    observatorySummary
  );

  const moviesByVoteBand: Record<
    MovieGoldBandKey,
    MovieGoldBandMeta & { count: number; totalGold: number }
  > = {
    ultra_obscure: { ...MOVIE_GOLD_BAND_META.ultra_obscure, count: 0, totalGold: 0 },
    obscure: { ...MOVIE_GOLD_BAND_META.obscure, count: 0, totalGold: 0 },
    niche: { ...MOVIE_GOLD_BAND_META.niche, count: 0, totalGold: 0 },
    common_mid: { ...MOVIE_GOLD_BAND_META.common_mid, count: 0, totalGold: 0 },
    popular: { ...MOVIE_GOLD_BAND_META.popular, count: 0, totalGold: 0 },
    blockbuster: { ...MOVIE_GOLD_BAND_META.blockbuster, count: 0, totalGold: 0 },
  };
  let earnedFromMovies = 0;
  let catalogBaseGold = 0;
  const rewardedRows = rewardedMoviesRes?.rows || [];
  for (const rm of rewardedRows) {
    const awarded = Math.max(0, Number(rm.catalog_gold_awarded || 0));
    const gInfo = computeMovieCatalogGold(rm.vote_count);
    const bandKey: MovieGoldBandKey =
      rm.catalog_gold_band && moviesByVoteBand[rm.catalog_gold_band as MovieGoldBandKey]
        ? (rm.catalog_gold_band as MovieGoldBandKey)
        : gInfo.bandKey;
    moviesByVoteBand[bandKey].count += 1;
    moviesByVoteBand[bandKey].totalGold += awarded;
    earnedFromMovies += awarded;
    catalogBaseGold += Math.min(awarded, gInfo.coins);
  }
  const loupeCatalogBonus = Math.max(0, earnedFromMovies - catalogBaseGold);

  const bzRow = bazaarRowRes?.rows?.[0] || null;
  const bonusCoins = Math.max(0, Number(bzRow?.bonus_coins || 0));
  const spentCoins = Math.max(0, Number(bzRow?.spent_coins || 0));
  const totalEarned = earnedFromMovies + bonusCoins;
  const coinsBalance = Math.max(0, totalEarned - spentCoins);

  const secretGoldPicks = Math.max(0, Number(secretDrawSummary?.totalGold || 0));
  const chimeraGoldTotal = Math.max(0, Number(chimeraSummary?.totalGold || 0));
  const bingoGoldTotal = Math.max(0, Number(bingoSummary?.totalGold || 0));
  const observatoryGoldTotal = Math.max(0, Number(observatorySummary?.totalGold || 0));
  const boxesOpenedCount = Math.max(0, Number(bzRow?.boxes_opened_count || 0));
  const lootboxGoldEarned = Math.max(0, Number(bzRow?.lootbox_gold_earned || 0));
  const specialCardsGold = Math.max(
    0,
    bonusCoins - (secretGoldPicks + chimeraGoldTotal + bingoGoldTotal + observatoryGoldTotal + lootboxGoldEarned)
  );

  if (status.sources?.movies) {
    status.sources.movies.totalGold = earnedFromMovies;
    status.sources.movies.byVoteBand = moviesByVoteBand;
  }

  const cycle15Key = getSaoPaulo15DayCycleInfo().cycleKey;
  const freeClaimed =
    String(bzRow?.free_box_cycle_key || '') === cycle15Key && Number(bzRow?.free_box_claimed || 0) >= 1;
  status.mysteryBoxFreeAvailable = !freeClaimed;
  status.mysteryBoxTickets = Math.max(0, Number(bzRow?.mystery_box_tickets || 0));
  status.goldEconomy = {
    totalEarned,
    spentCoins,
    coinsBalance,
    earnedFromMovies,
    catalogBaseGold,
    loupeCatalogBonus,
    bonusCoins,
    sources: {
      movies: {
        count: rewardedRows.length,
        totalGold: earnedFromMovies,
        baseGold: catalogBaseGold,
        loupeBonus: loupeCatalogBonus,
        byBand: moviesByVoteBand,
      },
      secretDraw: {
        count: Object.values(secretDrawSummary?.completedRoundsMap || {}).filter(
          (x) => Number(x?.gold || 0) > 0
        ).length,
        totalGold: secretGoldPicks + specialCardsGold,
        picksGold: secretGoldPicks,
        specialCardsGold,
      },
      chimera: {
        count: Object.values(chimeraSummary?.claimedMap || {}).filter((x) => Number(x?.gold || 0) > 0)
          .length,
        totalGold: chimeraGoldTotal,
      },
      bingo: {
        count: Object.values(bingoSummary?.claimedMap || {}).filter((x) => Number(x?.gold || 0) > 0)
          .length,
        totalGold: bingoGoldTotal,
      },
      observatory: {
        count:
          Number(observatorySummary?.starsHarvestedCount || 0) +
          Number(observatorySummary?.portalsOpenedCount || 0),
        totalGold: observatoryGoldTotal,
      },
      mysteryBox: {
        boxesOpened: boxesOpenedCount,
        totalGold: lootboxGoldEarned,
      },
    },
  };
  return status;
}

/**
 * Calcula o evento de ganho de XP comparando o estado anterior e o novo estado.
 */
export function computeXpGainEvent(
  prev: UserXpStatus | null | undefined,
  next: UserXpStatus | null | undefined
): XpGainEvent | null {
  if (!prev || !next) return null;
  const gainedXp = Math.max(0, next.totalXp - prev.totalXp);
  const prevCar = Number(prev.sources?.walkOfFame?.carPoints || 0);
  const nextCar = Number(next.sources?.walkOfFame?.carPoints || 0);
  const carPointsDiff = Math.round((nextCar - prevCar) * 10) / 10;
  const goldDiff = Math.max(
    0,
    Number(next.goldEconomy?.totalEarned || 0) - Number(prev.goldEconomy?.totalEarned || 0)
  );

  const STAT_KEYS: Array<XpStatGain['key']> = ['AGI', 'INT', 'DES', 'SOR', 'VIT', 'FOR', 'CAR'];
  const statDiffFor = (prevStats: any, nextStats: any) => {
    const out: Partial<Record<XpStatGain['key'], number>> = {};
    let hasPositive = false;
    for (const key of STAT_KEYS) {
      const diff = Math.round((Number(nextStats?.[key] || 0) - Number(prevStats?.[key] || 0)) * 10) / 10;
      if (diff > 0) {
        out[key] = diff;
        hasPositive = true;
      }
    }
    return { out, hasPositive };
  };
  const chimeraStatDelta = statDiffFor(prev.sources?.chimera?.statPoints, next.sources?.chimera?.statPoints);
  const bingoStatDelta = statDiffFor(prev.sources?.bingo?.statPoints, next.sources?.bingo?.statPoints);

  const prevSecretCheck = prev.sources?.secretDraw || EMPTY_SECRET_DRAW_XP_SUMMARY;
  const nextSecretCheck = next.sources?.secretDraw || EMPTY_SECRET_DRAW_XP_SUMMARY;
  const hasNewSecretEntry = Object.keys(nextSecretCheck.completedRoundsMap || {}).some(
    (k) => !prevSecretCheck.completedRoundsMap?.[k]
  );

  if (
    gainedXp <= 0 &&
    carPointsDiff <= 0 &&
    goldDiff <= 0 &&
    !chimeraStatDelta.hasPositive &&
    !bingoStatDelta.hasPositive &&
    !hasNewSecretEntry
  ) {
    return null;
  }

  const tags: XpGainTag[] = [];
  let taggedGold = 0;

  // 1. Tag de Filmes (XP + Ouro da curva dos Dois Extremos)
  const movieDiff = next.sources.movies.count - prev.sources.movies.count;
  if (movieDiff > 0) {
    const mXp = movieDiff * XP_PER_MOVIE;
    tags.push({
      type: 'movie',
      icon: '🎬',
      label: movieDiff === 1 ? `+${mXp} XP Filme` : `+${mXp} XP Filmes (${movieDiff})`,
      xp: mXp,
    });
    const prevMovieGold = Number(prev.sources.movies.totalGold || 0);
    const nextMovieGold = Number(next.sources.movies.totalGold || 0);
    const movieGoldDiff = Math.max(0, nextMovieGold - prevMovieGold);
    if (movieGoldDiff > 0) {
      tags.push({
        type: 'movie_gold',
        icon: '🪙',
        label:
          movieDiff === 1
            ? `+${movieGoldDiff} 🪙 Ouro de Filme`
            : `+${movieGoldDiff} 🪙 Ouro de Filmes (${movieDiff})`,
        xp: 0,
        rarityOrTier: 'gold',
      });
    }
  }

  // 2. Tags de Países recém-conquistados no Desafio 195
  const newCountries: Array<{ code: string; name: string; rarity: CountryRarityTier; xp: number }> = [];
  for (const [code, info] of Object.entries(next.sources.countries.conqueredCodes)) {
    if (!prev.sources.countries.conqueredCodes[code]) {
      newCountries.push({ code, ...info });
    }
  }

  if (newCountries.length > 0 && newCountries.length <= 2) {
    for (const c of newCountries) {
      const meta = COUNTRY_RARITY_META[c.rarity];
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
    }
  } else if (newCountries.length > 2) {
    const order: CountryRarityTier[] = ['mythic', 'relic', 'legendary', 'epic', 'rare', 'common'];
    for (const r of order) {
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
    }
  }

  // 3. Tags da Máquina do Tempo (Anos inéditos + Relíquias de Décadas)
  const timeMachineUnlocks = computeTimeMachineUnlocks(prev, next);
  const newYearUnlocks = timeMachineUnlocks.filter((u) => u.kind === 'year');
  const newDecadeUnlocks = timeMachineUnlocks.filter((u) => u.kind === 'decade');

  if (newYearUnlocks.length > 0 && newYearUnlocks.length <= 2) {
    for (const u of newYearUnlocks) {
      const rKey = (u.rarity as TimeMachineRarityTier) || 'common';
      const meta = TIME_MACHINE_RARITY_META[rKey] || TIME_MACHINE_RARITY_META.common;
      tags.push({
        type: 'time_machine',
        icon: '⏳',
        label: `+${u.xp} XP Ano ${meta.label} (${u.year})`,
        xp: u.xp,
        rarityOrTier: rKey,
      });
    }
  } else if (newYearUnlocks.length > 2) {
    const order: TimeMachineRarityTier[] = ['mythic', 'legendary', 'epic', 'rare', 'common'];
    for (const r of order) {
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
    }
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

  // 4. Tags de Troféus recém-desbloqueados
  const newTrophies: Array<{ id: string; title: string; tier: TrophyTier; xp: number }> = [];
  for (const [id, info] of Object.entries(next.sources.trophies.unlockedIds)) {
    if (!prev.sources.trophies.unlockedIds[id]) {
      newTrophies.push({ id, ...info });
    }
  }

  if (newTrophies.length > 0) {
    const tierOrder: TrophyTier[] = ['platinum', 'mythic', 'gold', 'epic', 'silver', 'bronze'];
    for (const tr of tierOrder) {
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
    }
  }

  const prevExtraTrophyStars = Number(prev.sources.trophies?.extraStarsCount || 0);
  const nextExtraTrophyStars = Number(next.sources.trophies?.extraStarsCount || 0);
  const newExtraTrophyStars = Math.max(0, nextExtraTrophyStars - prevExtraTrophyStars);
  if (newExtraTrophyStars > 0) {
    const starXp = newExtraTrophyStars * TROPHY_XP_PER_EXTRA_STAR;
    tags.push({
      type: 'trophy_star',
      icon: '🌟',
      label:
        newExtraTrophyStars === 1
          ? `+${starXp} XP Estrela Infinita`
          : `+${starXp.toLocaleString('pt-BR')} XP ${newExtraTrophyStars} Estrelas Infinitas`,
      xp: starXp,
      rarityOrTier: 'infinite',
    });
  }

  // 4.5. Tags do Observatório Astral (Estrelas colhidas, Bônus de Constelações & Portais; Códice não gera mais XP novo)
  const universeCheckpoints: NewlyHitUniverseCheckpoint[] = [];
  const prevObs = prev.sources?.observatory || EMPTY_OBSERVATORY_XP_SUMMARY;
  const nextObs = next.sources?.observatory || EMPTY_OBSERVATORY_XP_SUMMARY;

  for (const [k, entry] of Object.entries(nextObs.harvestedStarsMap || {})) {
    if (!prevObs.harvestedStarsMap?.[k]) {
      const eXp = Math.max(0, Number(entry.xp || 0));
      const eGold = Math.max(0, Number(entry.gold || 0));
      taggedGold += eGold;
      tags.push({
        type: 'observatory',
        icon: '🔭',
        label:
          eGold > 0
            ? `+${eXp} XP • +${eGold} 🪙 Estrela (${entry.title})`
            : `+${eXp} XP Estrela (${entry.title})`,
        xp: eXp,
        rarityOrTier: 'rare',
      });
    }
  }
  for (const [k, entry] of Object.entries(nextObs.constellationBonusesMap || {})) {
    if (!prevObs.constellationBonusesMap?.[k]) {
      const eXp = Math.max(0, Number(entry.xp || 0));
      const eGold = Math.max(0, Number(entry.gold || 0));
      taggedGold += eGold;
      tags.push({
        type: 'observatory',
        icon: '✨',
        label: `+${eXp} XP Poder (${entry.title})`,
        xp: eXp,
        rarityOrTier: 'gold',
      });
    }
  }
  for (const [k, entry] of Object.entries(nextObs.portalsMap || {})) {
    if (!prevObs.portalsMap?.[k]) {
      const eXp = Math.max(0, Number(entry.xp || 0));
      const eGold = Math.max(0, Number(entry.gold || 0));
      taggedGold += eGold;
      tags.push({
        type: 'observatory',
        icon: '🚀',
        label: `+${eXp} XP • +${eGold} 🪙 ${entry.title}`,
        xp: eXp,
        rarityOrTier: 'mythic',
      });
    }
  }

  // 5. Ganhos da Calçada da Fama (exclusivamente ao abrir pacote)
  const prevWalk = prev.sources?.walkOfFame || EMPTY_WALK_OF_FAME_XP_SUMMARY;
  const nextWalk = next.sources?.walkOfFame || EMPTY_WALK_OF_FAME_XP_SUMMARY;
  const changedWalkStars: Array<{ name: string; icon: string; deltaXp: number; claimedPct: number }> = [];
  for (const [starId, entry] of Object.entries(nextWalk.starsById || {})) {
    const prevXp = Number(prevWalk.starsById?.[starId]?.xp || 0);
    const deltaXp = Number(entry.xp || 0) - prevXp;
    if (deltaXp > 0) {
      changedWalkStars.push({
        name: entry.name || starId,
        icon: entry.icon || '🌟',
        deltaXp,
        claimedPct: Number(entry.claimedPct || 0),
      });
    }
  }
  if (changedWalkStars.length > 0 && changedWalkStars.length <= 2) {
    for (const s of changedWalkStars) {
      const rarity =
        s.claimedPct >= 90
          ? 'diamond'
          : s.claimedPct >= 75
          ? 'mythic'
          : s.claimedPct >= 60
          ? 'gold'
          : s.claimedPct >= 45
          ? 'epic'
          : s.claimedPct >= 30
          ? 'silver'
          : 'bronze';
      tags.push({
        type: 'walk_of_fame',
        icon: s.icon,
        label: `+${s.deltaXp} XP Calçada (${s.name})`,
        xp: s.deltaXp,
        rarityOrTier: rarity,
      });
    }
  } else if (changedWalkStars.length > 2) {
    const sumXp = changedWalkStars.reduce((acc, s) => acc + s.deltaXp, 0);
    tags.push({
      type: 'walk_of_fame',
      icon: '🌟',
      label: `+${sumXp} XP Calçada (${changedWalkStars.length} estrelas)`,
      xp: sumXp,
      rarityOrTier: 'gold',
    });
  }

  // 5b. Ganhos da Sessão Secreta (Cartas concluídas: XP, Ouro ou ambos)
  const prevSecret = prev.sources?.secretDraw || EMPTY_SECRET_DRAW_XP_SUMMARY;
  const nextSecret = next.sources?.secretDraw || EMPTY_SECRET_DRAW_XP_SUMMARY;
  const newSecretEntries = Object.entries(nextSecret.completedRoundsMap || {})
    .filter(([k]) => !prevSecret.completedRoundsMap?.[k])
    .map(([, val]) => val);

  for (const entry of newSecretEntries) {
    const meta = SECRET_DRAW_DIFFICULTY_META[entry.difficulty] || SECRET_DRAW_DIFFICULTY_META.common;
    const entryXp = Math.max(0, Number(entry.xp || 0));
    const entryGold = Math.max(0, Number(entry.gold || 0));
    taggedGold += entryGold;
    const rewardLabel =
      entryXp > 0 && entryGold > 0
        ? `+${entryXp} XP • +${entryGold} 🪙 Sessão Secreta (${meta.label}: ${entry.title})`
        : entryGold > 0
          ? `+${entryGold} 🪙 Ouro Sessão Secreta (${meta.label}: ${entry.title})`
          : `+${entryXp} XP Sessão Secreta (${meta.label}: ${entry.title})`;
    tags.push({
      type: 'secret_draw',
      icon: entryGold > 0 && entryXp === 0 ? '🪙' : meta.icon || '🃏',
      label: rewardLabel,
      xp: entryXp,
      rarityOrTier: entryGold > 0 && entryXp === 0 ? 'very_hard' : entry.difficulty,
    });
  }

  // 5c. Ganhos da Quimera Cinéfila (Contratos despertados e recolhidos: XP ou Ouro)
  const prevChimera = prev.sources?.chimera || EMPTY_CHIMERA_XP_SUMMARY;
  const nextChimera = next.sources?.chimera || EMPTY_CHIMERA_XP_SUMMARY;
  const newChimeraEntries = Object.entries(nextChimera.claimedMap || {})
    .filter(([k]) => !prevChimera.claimedMap?.[k])
    .map(([, val]) => val);

  for (const entry of newChimeraEntries) {
    const entryXp = Math.max(0, Number(entry.xp || 0));
    const entryGold = Math.max(0, Number(entry.gold || 0));
    taggedGold += entryGold;
    const jackpotSuffix = entry.jackpotsHitCount > 0 ? ` • 🎰 ${entry.jackpotsHitCount}/4 Jackpots` : '';
    const rewardLabel =
      entryXp > 0 && entryGold > 0
        ? `+${entryXp} XP • +${entryGold} 🪙 Quimera Cinéfila (${entry.movieTitle}${jackpotSuffix})`
        : entryGold > 0
          ? `+${entryGold} 🪙 Ouro Quimera (${entry.movieTitle}${jackpotSuffix})`
          : `+${entryXp} XP Quimera Cinéfila (${entry.movieTitle}${jackpotSuffix})`;
    tags.push({
      type: 'chimera',
      icon: entryGold > 0 && entryXp === 0 ? '🪙' : '🧪',
      label: rewardLabel,
      xp: entryXp,
      rarityOrTier: entryGold > 0 || entry.jackpotsHitCount >= 2 ? 'gold' : 'epic',
    });
  }

  // 5d. Ganhos do Bingo Mensal (Casas, Linhas e Cartela Cheia recolhidos: XP, Ouro ou ambos)
  const prevBingo = prev.sources?.bingo || EMPTY_BINGO_XP_SUMMARY;
  const nextBingo = next.sources?.bingo || EMPTY_BINGO_XP_SUMMARY;
  for (const [k, entry] of Object.entries(nextBingo.claimedMap || {})) {
    const prevEntry = prevBingo.claimedMap?.[k];
    const diffXp = Math.max(0, Number(entry.xp || 0) - Number(prevEntry?.xp || 0));
    const diffGold = Math.max(0, Number(entry.gold || 0) - Number(prevEntry?.gold || 0));
    if (diffXp > 0 || diffGold > 0) {
      taggedGold += diffGold;
      const sqDelta = Math.max(0, Number(entry.completedSquares || 0) - Number(prevEntry?.completedSquares || 0));
      const lnDelta = Math.max(0, Number(entry.completedLines || 0) - Number(prevEntry?.completedLines || 0));
      const suffix =
        lnDelta > 0
          ? `• ${lnDelta} linha${lnDelta > 1 ? 's' : ''}`
          : sqDelta > 0
            ? `• ${sqDelta} casa${sqDelta > 1 ? 's' : ''}`
            : `(${formatCycleKeyLabel(entry.monthKey, true)})`;
      const rewardLabel =
        diffXp > 0 && diffGold > 0
          ? `+${diffXp} XP • +${diffGold} 🪙 Bingo Mensal ${suffix}`
          : diffGold > 0
            ? `+${diffGold} 🪙 Ouro Bingo Mensal ${suffix}`
            : `+${diffXp} XP Bingo Mensal ${suffix}`;
      tags.push({
        type: 'bingo',
        icon: diffGold > 0 && diffXp === 0 ? '🪙' : '🎯',
        label: rewardLabel,
        xp: diffXp,
        rarityOrTier: diffGold > 0 || lnDelta > 0 || entry.completedLines >= 1 ? 'gold' : 'epic',
      });
    }
  }

  // 5e. Ouro de Cartas Especiais / Bazar não coberto por tags específicas acima (excluindo ouro de filmes já exibido)
  const prevMovieGoldSum = Number(prev.sources?.movies?.totalGold || 0);
  const nextMovieGoldSum = Number(next.sources?.movies?.totalGold || 0);
  const accountedMovieGold = Math.max(0, nextMovieGoldSum - prevMovieGoldSum);
  const extraBazaarGold = Math.max(0, goldDiff - taggedGold - accountedMovieGold);
  if (extraBazaarGold > 0) {
    tags.push({
      type: 'movie_gold',
      icon: '🪙',
      label: `+${extraBazaarGold} 🪙 Ouro de Guilda`,
      xp: 0,
      rarityOrTier: 'gold',
    });
  }

  // 6. Ganhos de Atributos RPG Cinéfilo baseados exclusivamente no que mudou neste evento de XP/Ouro
  const statTotals: Partial<Record<XpStatGain['key'], number>> = {};
  const addStat = (key: XpStatGain['key'], amount: number) => {
    const val = Number(amount || 0);
    if (val > 0) {
      statTotals[key] = (statTotals[key] || 0) + val;
    }
  };

  const sorGainFromMovies = movieDiff > 0 ? movieDiff * 0.2 : 0;
  const sorGainFromSecret = newSecretEntries.reduce(
    (sum, entry) => sum + (SECRET_DRAW_SOR_BY_DIFFICULTY[entry.difficulty] ?? 0.2),
    0
  );
  addStat('SOR', sorGainFromMovies + sorGainFromSecret);
  addStat('INT', newYearUnlocks.length * 0.8);
  addStat('DES', newCountries.length * 1.0);
  if (newTrophies.length > 0) {
    let vitPoints = 0;
    newTrophies.forEach((t) => {
      const tier = String(t.tier || '').toLowerCase();
      if (tier === 'platinum') vitPoints += 3.0;
      else if (tier === 'mythic') vitPoints += 1.0;
      else if (tier === 'gold') vitPoints += 0.8;
      else if (tier === 'epic') vitPoints += 0.6;
      else if (tier === 'silver') vitPoints += 0.4;
      else vitPoints += 0.2;
    });
    addStat('VIT', vitPoints);
  }
  addStat('CAR', carPointsDiff);
  for (const key of STAT_KEYS) {
    addStat(key, chimeraStatDelta.out[key] || 0);
    addStat(key, bingoStatDelta.out[key] || 0);
  }

  const STAT_ICON_BY_KEY: Record<XpStatGain['key'], string> = {
    AGI: '⚡',
    INT: '🧠',
    DES: '🌍',
    SOR: '🎯',
    VIT: '🏆',
    FOR: '👑',
    CAR: '🌟',
  };
  const statGains: XpStatGain[] = [];
  for (const key of STAT_KEYS) {
    const rounded = Math.round((statTotals[key] || 0) * 10) / 10;
    if (rounded > 0) {
      statGains.push({
        key,
        icon: STAT_ICON_BY_KEY[key],
        label: `+${rounded.toFixed(1)} ${key}`,
        gain: rounded,
      });
    }
  }

  // Fallback de segurança caso o ganho venha de ajuste/reavaliação sem entrada individual acima
  if (tags.length === 0) {
    if (gainedXp > 0) {
      tags.push({
        type: 'movie',
        icon: '✨',
        label: `+${gainedXp.toLocaleString('pt-BR')} XP Catálogo`,
        xp: gainedXp,
      });
    } else if (carPointsDiff > 0) {
      tags.push({
        type: 'walk_of_fame',
        icon: '🌟',
        label: `Figurinha colada (+${carPointsDiff.toFixed(1)} CAR)`,
        xp: 0,
        rarityOrTier: 'gold',
      });
    }
  }

  const isPureWalkOfFame =
    carPointsDiff > 0 &&
    movieDiff <= 0 &&
    newCountries.length === 0 &&
    newYearUnlocks.length === 0 &&
    newTrophies.length === 0 &&
    newSecretEntries.length === 0 &&
    newChimeraEntries.length === 0 &&
    !chimeraStatDelta.hasPositive &&
    !bingoStatDelta.hasPositive &&
    goldDiff <= 0 &&
    tags.every((t) => t.type === 'walk_of_fame');

  return {
    gainedXp,
    ...(goldDiff > 0 ? { goldGained: goldDiff } : {}),
    ...(isPureWalkOfFame ? { sourceScope: 'walk_of_fame' as const } : {}),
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
    universeCheckpoints: universeCheckpoints.length > 0 ? universeCheckpoints : undefined,
    statGains: statGains.length > 0 ? statGains : undefined,
  };
}
