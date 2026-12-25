import { query } from '../config/database';
import {
  computeCycleBankedBalance,
  getSaoPaulo15DayCycleInfo,
  getSaoPauloMonthCycleInfo,
} from '../utils/cycleUtils';
import {
  evaluateAndBuildUniverseCodex,
  getQuickUniverseXpSummary,
  UniverseSagaStatus,
} from './universeCodexService';
import {
  applyGoldenLoupeBonus,
  grantGuildBazaarCoins,
  grantMysteryBoxTickets,
  hasGuildRelic,
} from './guildBazaarService';
import { labAddWeeklyDrawChip } from './secretDrawService';
import { labAddChimeraChip } from './chimeraService';
import { labAddBingoChip } from './bingoService';

type UniverseCodexResponse = Awaited<ReturnType<typeof evaluateAndBuildUniverseCodex>>;

export const SKY_CANVAS_WIDTH = 2500;
export const SKY_CANVAS_HEIGHT = 1540;
export const MAX_CONSTELLATIONS_PER_GALAXY = 10;
export const MAX_FREE_STARS_BANK = 4;
export const FREE_STARS_PER_CYCLE = 1;
export const MAX_CONSTELLATION_PRISMS_BANK = 2;
export const CONSTELLATION_PRISMS_PER_MONTH = 1;
export const MAX_STAR_SWAP_TOKENS_BANK = 4;
export const STAR_SWAP_TOKENS_PER_CYCLE = 1;

export interface GalaxyThemeDef {
  id: string;
  worldNumber: number;
  tierLabel: string;
  titleSuffix: string;
  subtitle: string;
  perkSummary: string;
  worldSignature: string;
  backdropType: 'armillary' | 'spiral' | 'supernova' | 'abyss' | 'crown';
  accentColor: string;
  secondaryColor: string;
  badgeEmoji: string;
  xpReward: number;
  goldReward: number;
  passiveXpPct: number;
  passiveGoldPct: number;
  stepIncrements: readonly number[];
  tierRanges: readonly [{ min: number; max: number }, { min: number; max: number }, { min: number; max: number }];
  portalTargetIlluminated: number;
  portalMoviesPctTarget: number;
  skyAnchors: Array<{ x: number; y: number }>;
}

export const GALAXY_WORLDS: GalaxyThemeDef[] = [
  {
    id: 'sapphire_veil',
    worldNumber: 1,
    tierLabel: 'Nível I • Fronteira Estelar',
    titleSuffix: 'Nebulosa de Safira',
    subtitle: 'Mundo 1 • Planeta Safira & Órbita Armilar',
    perkSummary: 'Berço harmônico onde estrelas ciano e anéis safira giram sob meteoros azuis',
    worldSignature: '🪐 Planeta Safira + Lua Prateada + Meteoros Ciano',
    backdropType: 'armillary',
    accentColor: '#38bdf8',
    secondaryColor: '#6366f1',
    badgeEmoji: '🌌',
    xpReward: 200,
    goldReward: 100,
    passiveXpPct: 0,
    passiveGoldPct: 0,
    stepIncrements: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5],
    tierRanges: [
      { min: 3, max: 5 },
      { min: 3, max: 6 },
      { min: 4, max: 7 },
    ],
    portalTargetIlluminated: 5,
    portalMoviesPctTarget: 50,
    skyAnchors: [
      { x: 950, y: 750 },
      { x: 1550, y: 750 },
      { x: 540, y: 295 },
      { x: 1960, y: 295 },
      { x: 1250, y: 295 },
      { x: 540, y: 1205 },
      { x: 1960, y: 1205 },
      { x: 1250, y: 1205 },
      { x: 360, y: 750 },
      { x: 2140, y: 750 },
    ],
  },
  {
    id: 'emerald_ether',
    worldNumber: 2,
    tierLabel: 'Nível II • Setor Aurora',
    titleSuffix: 'Coração de Éter',
    subtitle: 'Mundo 2 • Auroras Esmeraldas & Mundos Gêmeos',
    perkSummary: 'Rios esmeraldas em espiral sob cortinas de aurora boreal e enxames estelares',
    worldSignature: '🌊 Mundo Oceânico + 2 Luas + Auroras Vivas',
    backdropType: 'spiral',
    accentColor: '#34d399',
    secondaryColor: '#06b6d4',
    badgeEmoji: '🌠',
    xpReward: 300,
    goldReward: 150,
    passiveXpPct: 10,
    passiveGoldPct: 10,
    stepIncrements: [0, 1, 2, 2, 3, 3, 4, 4, 5, 5],
    tierRanges: [
      { min: 4, max: 5 },
      { min: 4, max: 6 },
      { min: 5, max: 7 },
    ],
    portalTargetIlluminated: 6,
    portalMoviesPctTarget: 55,
    skyAnchors: [
      { x: 1250, y: 750 },
      { x: 820, y: 520 },
      { x: 1680, y: 980 },
      { x: 430, y: 320 },
      { x: 2070, y: 1180 },
      { x: 820, y: 1060 },
      { x: 1680, y: 440 },
      { x: 400, y: 1190 },
      { x: 2100, y: 310 },
      { x: 1250, y: 300 },
    ],
  },
  {
    id: 'crimson_forge',
    worldNumber: 3,
    tierLabel: 'Nível III • Núcleo Solar',
    titleSuffix: 'Forja Carmesim',
    subtitle: 'Mundo 3 • Nebulosa Rubra & Tempestade de Meteoros',
    perkSummary: 'Caldeira cósmica rubra com nuvens em brasa e tempestade de meteoros incandescentes',
    worldSignature: '🌋 Nebulosa Carmesim + Brasas Flutuantes + Chuva de Meteoros',
    backdropType: 'supernova',
    accentColor: '#fb7185',
    secondaryColor: '#f59e0b',
    badgeEmoji: '☄️',
    xpReward: 420,
    goldReward: 210,
    passiveXpPct: 15,
    passiveGoldPct: 15,
    stepIncrements: [0, 1, 2, 3, 3, 4, 4, 5, 5, 6],
    tierRanges: [
      { min: 4, max: 6 },
      { min: 5, max: 6 },
      { min: 5, max: 7 },
    ],
    portalTargetIlluminated: 7,
    portalMoviesPctTarget: 65,
    skyAnchors: [
      { x: 1250, y: 300 },
      { x: 760, y: 440 },
      { x: 1740, y: 440 },
      { x: 1250, y: 740 },
      { x: 420, y: 740 },
      { x: 2080, y: 740 },
      { x: 830, y: 1160 },
      { x: 1670, y: 1160 },
      { x: 390, y: 1180 },
      { x: 2110, y: 1180 },
    ],
  },
  {
    id: 'violet_abyss',
    worldNumber: 4,
    tierLabel: 'Nível IV • Abismo Arcano',
    titleSuffix: 'Véu Ametista',
    subtitle: 'Mundo 4 • Buraco Negro & Gigante Ametista',
    perkSummary: 'Abismo violeta guardado por singularidade gravitacional e cristais magenta',
    worldSignature: '🕳️ Buraco Negro Arcano + Gigante Anelar + Meteoros Violeta',
    backdropType: 'abyss',
    accentColor: '#c084fc',
    secondaryColor: '#ec4899',
    badgeEmoji: '🪐',
    xpReward: 560,
    goldReward: 280,
    passiveXpPct: 20,
    passiveGoldPct: 20,
    stepIncrements: [0, 2, 2, 3, 4, 4, 5, 5, 6, 6],
    tierRanges: [
      { min: 5, max: 6 },
      { min: 5, max: 7 },
      { min: 5, max: 7 },
    ],
    portalTargetIlluminated: 8,
    portalMoviesPctTarget: 75,
    skyAnchors: [
      { x: 880, y: 690 },
      { x: 1620, y: 690 },
      { x: 500, y: 310 },
      { x: 1250, y: 370 },
      { x: 2000, y: 310 },
      { x: 380, y: 770 },
      { x: 2120, y: 770 },
      { x: 560, y: 1190 },
      { x: 1250, y: 1130 },
      { x: 1940, y: 1190 },
    ],
  },
  {
    id: 'golden_crown',
    worldNumber: 5,
    tierLabel: 'Nível V • Santuário Imperial',
    titleSuffix: 'Coroa Áurea',
    subtitle: 'Mundo 5 • Santuário Imperial & Chuva de Cometas',
    perkSummary: 'Santuário supremo banhado em poeira de ouro real e constelações de cristal celeste',
    worldSignature: '👑 Mandala Imperial + Véus de Ouro + Chuva de Cometas',
    backdropType: 'crown',
    accentColor: '#fbbf24',
    secondaryColor: '#f97316',
    badgeEmoji: '✨',
    xpReward: 720,
    goldReward: 360,
    passiveXpPct: 25,
    passiveGoldPct: 25,
    stepIncrements: [0, 2, 3, 3, 4, 5, 5, 6, 6, 7],
    tierRanges: [
      { min: 5, max: 7 },
      { min: 5, max: 7 },
      { min: 6, max: 7 },
    ],
    portalTargetIlluminated: 9,
    portalMoviesPctTarget: 85,
    skyAnchors: [
      { x: 1250, y: 740 },
      { x: 770, y: 360 },
      { x: 1730, y: 360 },
      { x: 1250, y: 285 },
      { x: 380, y: 580 },
      { x: 2120, y: 580 },
      { x: 790, y: 860 },
      { x: 1710, y: 860 },
      { x: 480, y: 1185 },
      { x: 2020, y: 1185 },
    ],
  },
];

export const GALAXY_THEMES = GALAXY_WORLDS;
export const GALAXY_STEP_INCREMENTS = GALAXY_WORLDS[0].stepIncrements;

export function resolveGalaxyTheme(galaxyNumber: number): GalaxyThemeDef {
  const safeNum = Math.max(1, galaxyNumber);
  const idx = (safeNum - 1) % GALAXY_WORLDS.length;
  const base = GALAXY_WORLDS[idx];
  const cycle = Math.floor((safeNum - 1) / GALAXY_WORLDS.length);
  if (cycle === 0) return base;
  const sectorPassivePct = Math.min(35, 5 + (safeNum - 1) * 5);
  return {
    ...base,
    worldNumber: safeNum,
    tierLabel: `${base.tierLabel} • Setor ${cycle + 1}`,
    titleSuffix: `${base.titleSuffix} • Setor ${cycle + 1}`,
    subtitle: `Mundo ${safeNum} • ${base.subtitle.split('•')[1]?.trim() || 'Setor Profundo'}`,
    xpReward: 720 + (safeNum - 5) * 180,
    goldReward: 360 + (safeNum - 5) * 90,
    passiveXpPct: sectorPassivePct,
    passiveGoldPct: sectorPassivePct,
  };
}

export function getCumulativeRequiredForSlot(slotIndex: number, galaxyNumber = 1): number {
  const world = resolveGalaxyTheme(galaxyNumber);
  const safe = Math.max(0, Math.min(world.stepIncrements.length - 1, slotIndex));
  let sum = 0;
  for (let i = 0; i <= safe; i += 1) {
    sum += world.stepIncrements[i];
  }
  return sum;
}

export function getPendingRangeForSlot(slotIndex: number, galaxyNumber = 1): { min: number; max: number } {
  const world = resolveGalaxyTheme(galaxyNumber);
  if (slotIndex <= 2) return world.tierRanges[0];
  if (slotIndex <= 4) return world.tierRanges[1];
  return world.tierRanges[2];
}

const BALANCED_SKY_SLOTS = GALAXY_WORLDS[0].skyAnchors;

export interface ConstellationNodeTemplate {
  nodeIndex: number;
  x: number;
  y: number;
  starName: string;
  priority: number;
}

export interface ConstellationTemplate {
  id: string;
  name: string;
  latinName: string;
  symbol: string;
  lore: string;
  accentColor: string;
  nodes: ConstellationNodeTemplate[];
  edges: Array<[number, number]>;
}

export interface ConstellationPowerDef {
  key: string;
  kind: 'active' | 'completion';
  title: string;
  icon: string;
  shortTag: string;
  description: string;
}

export interface ConstellationPowerState {
  rerollUsed?: boolean;
  rerolledFromTitle?: string | null;
  targetNodeIndex?: number | null;
  ghostUsed?: boolean;
  ghostNodeIndex?: number | null;
  mirrorUsed?: boolean;
  mirroredNodeIndex?: number | null;
  completionRewardGranted?: boolean;
  completionRewardLabel?: string | null;
  completionXpAwarded?: number;
  completionGoldAwarded?: number;
  portalBonusApplied?: boolean;
}

export interface SkyConstellationStar {
  nodeIndex: number;
  x: number;
  y: number;
  starName: string;
  role: 'movie' | 'ancestral' | 'guide';
  sagaId: string | null;
  sagaTitle: string | null;
  sagaIcon: string | null;
  order: number | null;
  totalInSaga: number | null;
  watchedInSaga: number | null;
  title: string | null;
  originalTitle: string | null;
  year: number | null;
  posterUrl: string | null;
  watched: boolean;
  catalogWatched?: boolean;
  readyToClaim?: boolean;
  simulatedReady?: boolean;
  harvested?: boolean;
  ghostSkipped?: boolean;
  gemMirrorLit?: boolean;
  movieId: number | null;
  xpAwarded?: number;
  goldAwarded?: number;
  rewardPreviewXp?: number;
  rewardPreviewGold?: number;
  rewardPreviewNote?: string | null;
  harvestedAt?: string | null;
  simulated?: boolean;
}

export interface ObservatoryAvailableSwapNode {
  sagaId: string;
  sagaTitle: string;
  sagaIcon: string;
  totalInSaga: number;
  watchedInSaga: number;
  nextOrder: number;
  nextTitle: string;
  nextOriginalTitle: string | null;
  nextYear: number | null;
  posterUrl: string | null;
  previewXp: number;
  previewGold: number;
}

export interface SkyConstellationRecord {
  id: number;
  galaxyNumber: number;
  slotIndex: number;
  templateId: string;
  name: string;
  latinName: string;
  symbol: string;
  lore: string;
  accentColor: string;
  power: ConstellationPowerDef;
  powerState: ConstellationPowerState;
  universeId: string;
  universeTitle: string;
  universeIcon: string;
  posX: number;
  posY: number;
  scale: number;
  rotationDeg: number;
  status: 'active' | 'illuminated';
  stars: SkyConstellationStar[];
  edges: Array<[number, number]>;
  movieStarsCount: number;
  litStarsCount: number;
  readyStarsCount: number;
  ancestralStarsCount: number;
  progressPct: number;
  createdAt: string;
  completedAt: string | null;
  availableSwapNodes?: ObservatoryAvailableSwapNode[];
  rerollPoolCount?: number;
}

export interface ObservatoryAstralWallet {
  cycleKey: string;
  nextResetLabel: string;
  freeStarsRemaining: number;
  maxFreeStarsBank: number;
  freeStarsPerCycle: number;
  prismMonthKey: string;
  prismNextResetLabel: string;
  constellationPrismsRemaining: number;
  maxPrismsBank: number;
  prismsPerMonth: number;
  starSwapTokensRemaining: number;
  maxStarSwapsBank: number;
  starSwapsPerCycle: number;
  earnedFromMoviesTotal: number;
  spentTotal: number;
  legacyCodexMigrated: boolean;
  legacyCodexXp: number;
  legacyCodexCheckpointsXp: number;
  legacyCodexSagasXp: number;
  legacyCodexMegaSagasXp: number;
}

export interface ObservatoryXpSummary {
  totalXp: number;
  observatoryEarnedXp: number;
  legacyCodexXp: number;
  legacyCodexBreakdown: {
    checkpointsXp: number;
    sagasXp: number;
    megaSagasXp: number;
    unlockedCheckpointsCount: number;
    completedSagasCount: number;
    completedMegaSagasCount: number;
  };
  starsXp: number;
  constellationsXp: number;
  portalsXp: number;
  galaxyBonusXp: number;
  powerBonusXp: number;
  totalGold: number;
  starsHarvestedCount: number;
  completedConstellationsCount: number;
  portalsOpenedCount: number;
  freeStarsRemaining: number;
  harvestedStarsMap: Record<string, { title: string; xp: number; gold: number; galaxyNumber: number }>;
  constellationBonusesMap: Record<string, { title: string; xp: number; gold: number }>;
  portalsMap: Record<string, { title: string; xp: number; gold: number }>;
}

export const EMPTY_OBSERVATORY_XP_SUMMARY: ObservatoryXpSummary = {
  totalXp: 0,
  observatoryEarnedXp: 0,
  legacyCodexXp: 0,
  legacyCodexBreakdown: {
    checkpointsXp: 0,
    sagasXp: 0,
    megaSagasXp: 0,
    unlockedCheckpointsCount: 0,
    completedSagasCount: 0,
    completedMegaSagasCount: 0,
  },
  starsXp: 0,
  constellationsXp: 0,
  portalsXp: 0,
  galaxyBonusXp: 0,
  powerBonusXp: 0,
  totalGold: 0,
  starsHarvestedCount: 0,
  completedConstellationsCount: 0,
  portalsOpenedCount: 0,
  freeStarsRemaining: 0,
  harvestedStarsMap: {},
  constellationBonusesMap: {},
  portalsMap: {},
};

// 14 Constelações reais com 10–11 vértices bem espaçados (cabe até 2 pré-acesas + 7 pendentes + nós guia)
export const CONSTELLATION_TEMPLATES: ConstellationTemplate[] = [
  {
    id: 'pisces',
    name: 'Peixes',
    latinName: 'Pisces',
    symbol: '♓',
    lore: 'Dois peixes celestiais unidos pelo nó luminoso de Alrescha em cordas divergentes no firmamento.',
    accentColor: '#38bdf8',
    nodes: [
      { nodeIndex: 0, x: 50, y: 90, starName: 'Alrescha (α Psc)', priority: 1 },
      { nodeIndex: 1, x: 16, y: 34, starName: 'Circlet Oeste (γ Psc)', priority: 2 },
      { nodeIndex: 2, x: 84, y: 12, starName: 'Peixe Boreal (η Psc)', priority: 3 },
      { nodeIndex: 3, x: 34, y: 66, starName: 'Kullat Nunu (ω Psc)', priority: 4 },
      { nodeIndex: 4, x: 67, y: 62, starName: 'Torcularis (ζ Psc)', priority: 5 },
      { nodeIndex: 5, x: 6, y: 18, starName: 'Fum al Samakah (β Psc)', priority: 6 },
      { nodeIndex: 6, x: 24, y: 12, starName: 'Anel Norte (ι Psc)', priority: 7 },
      { nodeIndex: 7, x: 75, y: 34, starName: 'Peixe Boreal (υ Psc)', priority: 8 },
      { nodeIndex: 8, x: 32, y: 28, starName: 'Anel Leste (λ Psc)', priority: 9 },
      { nodeIndex: 9, x: 12, y: 48, starName: 'Anel Sul (θ Psc)', priority: 10 },
      { nodeIndex: 10, x: 93, y: 28, starName: 'Nadadeira (τ Psc)', priority: 11 },
    ],
    edges: [
      [0, 3], [3, 9], [9, 1], [1, 5], [5, 6], [6, 8], [8, 9],
      [0, 4], [4, 7], [7, 2], [2, 10], [10, 7],
    ],
  },
  {
    id: 'orion',
    name: 'Órion',
    latinName: 'Orion',
    symbol: '🏹',
    lore: 'O grande Caçador estelar guiado pelo Cinturão das Três Marias, Betelgeuse e Rigel.',
    accentColor: '#fbbf24',
    nodes: [
      { nodeIndex: 0, x: 28, y: 22, starName: 'Betelgeuse (α Ori)', priority: 1 },
      { nodeIndex: 1, x: 70, y: 84, starName: 'Rigel (β Ori)', priority: 2 },
      { nodeIndex: 2, x: 39, y: 53, starName: 'Alnitak (ζ Ori)', priority: 3 },
      { nodeIndex: 3, x: 50, y: 50, starName: 'Alnilam (ε Ori)', priority: 4 },
      { nodeIndex: 4, x: 61, y: 47, starName: 'Mintaka (δ Ori)', priority: 5 },
      { nodeIndex: 5, x: 68, y: 24, starName: 'Bellatrix (γ Ori)', priority: 6 },
      { nodeIndex: 6, x: 30, y: 82, starName: 'Saiph (κ Ori)', priority: 7 },
      { nodeIndex: 7, x: 48, y: 8, starName: 'Meissa (λ Ori)', priority: 8 },
      { nodeIndex: 8, x: 89, y: 18, starName: 'Arco Norte (π³ Ori)', priority: 9 },
      { nodeIndex: 9, x: 87, y: 60, starName: 'Arco Sul (π⁵ Ori)', priority: 10 },
    ],
    edges: [
      [0, 5], [0, 7], [5, 7], [0, 2], [5, 4],
      [2, 3], [3, 4], [2, 6], [4, 1], [6, 1],
      [5, 8], [8, 9], [9, 4],
    ],
  },
  {
    id: 'ursa_major',
    name: 'Ursa Maior',
    latinName: 'Ursa Major',
    symbol: '🐻',
    lore: 'O Grande Carro setentrional que aponta eternamente para a Estrela Polar.',
    accentColor: '#60a5fa',
    nodes: [
      { nodeIndex: 0, x: 20, y: 24, starName: 'Dubhe (α UMa)', priority: 1 },
      { nodeIndex: 1, x: 22, y: 52, starName: 'Merak (β UMa)', priority: 2 },
      { nodeIndex: 2, x: 44, y: 56, starName: 'Phecda (γ UMa)', priority: 3 },
      { nodeIndex: 3, x: 46, y: 30, starName: 'Megrez (δ UMa)', priority: 4 },
      { nodeIndex: 4, x: 64, y: 24, starName: 'Alioth (ε UMa)', priority: 5 },
      { nodeIndex: 5, x: 78, y: 16, starName: 'Mizar (ζ UMa)', priority: 6 },
      { nodeIndex: 6, x: 94, y: 28, starName: 'Alkaid (η UMa)', priority: 7 },
      { nodeIndex: 7, x: 6, y: 34, starName: 'Muscida (ο UMa)', priority: 8 },
      { nodeIndex: 8, x: 14, y: 78, starName: 'Talitha (ι UMa)', priority: 9 },
      { nodeIndex: 9, x: 56, y: 82, starName: 'Alula Australis (ξ UMa)', priority: 10 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [3, 4], [4, 5], [5, 6],
      [0, 7], [7, 8], [2, 9],
    ],
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    latinName: 'Cassiopeia',
    symbol: '👑',
    lore: 'A rainha etíope cujo grande W dourado brilha no céu circumpolar.',
    accentColor: '#c084fc',
    nodes: [
      { nodeIndex: 0, x: 10, y: 32, starName: 'Caph (β Cas)', priority: 1 },
      { nodeIndex: 1, x: 28, y: 68, starName: 'Schedar (α Cas)', priority: 2 },
      { nodeIndex: 2, x: 49, y: 28, starName: 'Gamma (γ Cas)', priority: 3 },
      { nodeIndex: 3, x: 70, y: 68, starName: 'Ruchbah (δ Cas)', priority: 4 },
      { nodeIndex: 4, x: 90, y: 26, starName: 'Segin (ε Cas)', priority: 5 },
      { nodeIndex: 5, x: 32, y: 12, starName: 'Achird (η Cas)', priority: 6 },
      { nodeIndex: 6, x: 8, y: 72, starName: 'Trono Oeste (κ Cas)', priority: 7 },
      { nodeIndex: 7, x: 68, y: 10, starName: 'Coroa Real (ι Cas)', priority: 8 },
      { nodeIndex: 8, x: 92, y: 64, starName: 'Trono Leste (ζ Cas)', priority: 9 },
      { nodeIndex: 9, x: 49, y: 84, starName: 'Base Real (υ Cas)', priority: 10 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 6], [2, 5], [5, 7], [7, 4], [4, 8], [1, 9], [9, 3],
    ],
  },
  {
    id: 'scorpius',
    name: 'Escorpião',
    latinName: 'Scorpius',
    symbol: '🦂',
    lore: 'Guardião do coração vermelho de Antares e cauda arqueada até o ferrão Shaula.',
    accentColor: '#fb7185',
    nodes: [
      { nodeIndex: 0, x: 48, y: 42, starName: 'Antares (α Sco)', priority: 1 },
      { nodeIndex: 1, x: 74, y: 24, starName: 'Dschubba (δ Sco)', priority: 2 },
      { nodeIndex: 2, x: 70, y: 76, starName: 'Shaula (λ Sco)', priority: 3 },
      { nodeIndex: 3, x: 80, y: 8, starName: 'Acrab (β Sco)', priority: 4 },
      { nodeIndex: 4, x: 76, y: 40, starName: 'Fang (π Sco)', priority: 5 },
      { nodeIndex: 5, x: 92, y: 46, starName: 'Garra Sul (ρ Sco)', priority: 6 },
      { nodeIndex: 6, x: 60, y: 30, starName: 'Alniyat (σ Sco)', priority: 7 },
      { nodeIndex: 7, x: 36, y: 54, starName: 'τ Scorpii', priority: 8 },
      { nodeIndex: 8, x: 24, y: 70, starName: 'Larawag (ε Sco)', priority: 9 },
      { nodeIndex: 9, x: 30, y: 88, starName: 'ζ Scorpii', priority: 10 },
      { nodeIndex: 10, x: 52, y: 90, starName: 'Sargas (θ Sco)', priority: 11 },
    ],
    edges: [
      [3, 1], [1, 4], [4, 5], [1, 6], [6, 0],
      [0, 7], [7, 8], [8, 9], [9, 10], [10, 2],
    ],
  },
  {
    id: 'leo',
    name: 'Leão',
    latinName: 'Leo',
    symbol: '🦁',
    lore: 'A foice majestosa de Regulus unida ao dorso e à cauda brilhante de Denebola.',
    accentColor: '#f59e0b',
    nodes: [
      { nodeIndex: 0, x: 32, y: 72, starName: 'Regulus (α Leo)', priority: 1 },
      { nodeIndex: 1, x: 92, y: 46, starName: 'Denebola (β Leo)', priority: 2 },
      { nodeIndex: 2, x: 40, y: 38, starName: 'Algieba (γ Leo)', priority: 3 },
      { nodeIndex: 3, x: 72, y: 34, starName: 'Zosma (δ Leo)', priority: 4 },
      { nodeIndex: 4, x: 30, y: 18, starName: 'Adhafera (ζ Leo)', priority: 5 },
      { nodeIndex: 5, x: 14, y: 16, starName: 'Rasalas (μ Leo)', priority: 6 },
      { nodeIndex: 6, x: 8, y: 36, starName: 'Alterf (λ Leo)', priority: 7 },
      { nodeIndex: 7, x: 70, y: 66, starName: 'Chertan (θ Leo)', priority: 8 },
      { nodeIndex: 8, x: 20, y: 54, starName: 'Subra (ο Leo)', priority: 9 },
      { nodeIndex: 9, x: 52, y: 84, starName: 'Pata Dianteira (ρ Leo)', priority: 10 },
    ],
    edges: [
      [0, 8], [8, 2], [2, 4], [4, 5], [5, 6],
      [2, 3], [3, 1], [1, 7], [7, 0], [3, 7], [0, 9],
    ],
  },
  {
    id: 'cygnus',
    name: 'Cisne',
    latinName: 'Cygnus',
    symbol: '🦢',
    lore: 'A Cruz do Norte estendendo suas asas ao longo da Via Láctea com Deneb e Albireo.',
    accentColor: '#22d3ee',
    nodes: [
      { nodeIndex: 0, x: 50, y: 10, starName: 'Deneb (α Cyg)', priority: 1 },
      { nodeIndex: 1, x: 50, y: 42, starName: 'Sadr (γ Cyg)', priority: 2 },
      { nodeIndex: 2, x: 50, y: 90, starName: 'Albireo (β Cyg)', priority: 3 },
      { nodeIndex: 3, x: 20, y: 44, starName: 'Gienah (ε Cyg)', priority: 4 },
      { nodeIndex: 4, x: 80, y: 40, starName: 'Fawaris (δ Cyg)', priority: 5 },
      { nodeIndex: 5, x: 6, y: 62, starName: 'Asa Oeste (ζ Cyg)', priority: 6 },
      { nodeIndex: 6, x: 94, y: 58, starName: 'Asa Leste (κ Cyg)', priority: 7 },
      { nodeIndex: 7, x: 34, y: 32, starName: 'Ombro Oeste (η Cyg)', priority: 8 },
      { nodeIndex: 8, x: 66, y: 30, starName: 'Ombro Leste (ι Cyg)', priority: 9 },
      { nodeIndex: 9, x: 50, y: 66, starName: 'Pescoço (χ Cyg)', priority: 10 },
    ],
    edges: [
      [0, 1], [1, 9], [9, 2], [5, 3], [3, 7], [7, 1], [1, 8], [8, 4], [4, 6],
    ],
  },
  {
    id: 'taurus',
    name: 'Touro',
    latinName: 'Taurus',
    symbol: '♉',
    lore: 'O olho rubi de Aldebaran nas Híades avançando com chifres longos rumo às Plêiades.',
    accentColor: '#f97316',
    nodes: [
      { nodeIndex: 0, x: 54, y: 60, starName: 'Aldebaran (α Tau)', priority: 1 },
      { nodeIndex: 1, x: 88, y: 16, starName: 'Elnath (β Tau)', priority: 2 },
      { nodeIndex: 2, x: 86, y: 52, starName: 'Tianguan (ζ Tau)', priority: 3 },
      { nodeIndex: 3, x: 42, y: 44, starName: 'Ain (ε Tau)', priority: 4 },
      { nodeIndex: 4, x: 28, y: 58, starName: 'Hyadum I (γ Tau)', priority: 5 },
      { nodeIndex: 5, x: 42, y: 68, starName: 'Chamukuy (θ Tau)', priority: 6 },
      { nodeIndex: 6, x: 12, y: 18, starName: 'Alcyone • Plêiades', priority: 7 },
      { nodeIndex: 7, x: 18, y: 84, starName: 'Pata Frontal (λ Tau)', priority: 8 },
      { nodeIndex: 8, x: 30, y: 30, starName: 'Dorso (κ Tau)', priority: 9 },
      { nodeIndex: 9, x: 8, y: 42, starName: 'Ombro (ο Tau)', priority: 10 },
    ],
    edges: [
      [1, 3], [3, 4], [4, 5], [5, 0], [0, 2],
      [3, 8], [8, 6], [6, 9], [9, 4], [4, 7],
    ],
  },
  {
    id: 'crux',
    name: 'Cruzeiro do Sul',
    latinName: 'Crux Australis',
    symbol: '✨',
    lore: 'A joia do hemisfério sul ladeada por Alfa e Beta Centauri guiando os navegantes.',
    accentColor: '#38bdf8',
    nodes: [
      { nodeIndex: 0, x: 44, y: 84, starName: 'Acrux (α Cru)', priority: 1 },
      { nodeIndex: 1, x: 44, y: 14, starName: 'Gacrux (γ Cru)', priority: 2 },
      { nodeIndex: 2, x: 18, y: 42, starName: 'Mimosa (β Cru)', priority: 3 },
      { nodeIndex: 3, x: 66, y: 42, starName: 'Imai (δ Cru)', priority: 4 },
      { nodeIndex: 4, x: 54, y: 56, starName: 'Intrometida (ε Cru)', priority: 5 },
      { nodeIndex: 5, x: 84, y: 78, starName: 'Rigil Kentaurus', priority: 6 },
      { nodeIndex: 6, x: 74, y: 64, starName: 'Hadar (β Cen)', priority: 7 },
      { nodeIndex: 7, x: 12, y: 20, starName: 'Saco de Carvão Oeste', priority: 8 },
      { nodeIndex: 8, x: 14, y: 74, starName: 'Mosca Austral', priority: 9 },
      { nodeIndex: 9, x: 82, y: 22, starName: 'Centauro Norte', priority: 10 },
    ],
    edges: [
      [1, 0], [2, 3], [1, 2], [2, 0], [0, 3], [3, 1],
      [0, 4], [5, 6], [2, 7], [0, 8], [3, 9],
    ],
  },
  {
    id: 'gemini',
    name: 'Gêmeos',
    latinName: 'Gemini',
    symbol: '♊',
    lore: 'Os irmãos imortais Castor e Pólux caminhando lado a lado pela eclíptica celeste.',
    accentColor: '#818cf8',
    nodes: [
      { nodeIndex: 0, x: 32, y: 14, starName: 'Castor (α Gem)', priority: 1 },
      { nodeIndex: 1, x: 68, y: 16, starName: 'Pólux (β Gem)', priority: 2 },
      { nodeIndex: 2, x: 24, y: 78, starName: 'Tejat (μ Gem)', priority: 3 },
      { nodeIndex: 3, x: 62, y: 82, starName: 'Alhena (γ Gem)', priority: 4 },
      { nodeIndex: 4, x: 34, y: 44, starName: 'Mebsuta (ε Gem)', priority: 5 },
      { nodeIndex: 5, x: 60, y: 46, starName: 'Wasat (δ Gem)', priority: 6 },
      { nodeIndex: 6, x: 10, y: 48, starName: 'Braço Oeste', priority: 7 },
      { nodeIndex: 7, x: 88, y: 46, starName: 'Braço Leste', priority: 8 },
      { nodeIndex: 8, x: 46, y: 30, starName: 'Nó dos Gêmeos', priority: 9 },
      { nodeIndex: 9, x: 42, y: 88, starName: 'Alzirr (ξ Gem)', priority: 10 },
    ],
    edges: [
      [0, 8], [8, 1], [0, 4], [4, 2], [1, 5], [5, 3],
      [4, 5], [4, 6], [5, 7], [3, 9],
    ],
  },
  {
    id: 'aquarius',
    name: 'Aquário',
    latinName: 'Aquarius',
    symbol: '♒',
    lore: 'O Guardião das Águas derramando um rio estelar luminoso rumo ao horizonte sul.',
    accentColor: '#22d3ee',
    nodes: [
      { nodeIndex: 0, x: 52, y: 26, starName: 'Sadalmelik (α Aqr)', priority: 1 },
      { nodeIndex: 1, x: 26, y: 36, starName: 'Sadalsuud (β Aqr)', priority: 2 },
      { nodeIndex: 2, x: 76, y: 34, starName: 'Urna (γ Aqr)', priority: 3 },
      { nodeIndex: 3, x: 66, y: 60, starName: 'Skat (δ Aqr)', priority: 4 },
      { nodeIndex: 4, x: 86, y: 86, starName: 'Fomalhaut • Foz', priority: 5 },
      { nodeIndex: 5, x: 10, y: 26, starName: 'Albali (ε Aqr)', priority: 6 },
      { nodeIndex: 6, x: 68, y: 14, starName: 'Sadachbia (ζ Aqr)', priority: 7 },
      { nodeIndex: 7, x: 42, y: 62, starName: 'Ancha (θ Aqr)', priority: 8 },
      { nodeIndex: 8, x: 56, y: 78, starName: 'Corredeira (λ Aqr)', priority: 9 },
      { nodeIndex: 9, x: 24, y: 74, starName: 'Onda Oeste (ι Aqr)', priority: 10 },
    ],
    edges: [
      [5, 1], [1, 0], [0, 2], [2, 6], [6, 0],
      [2, 3], [3, 8], [8, 4], [1, 7], [7, 9],
    ],
  },
  {
    id: 'sagittarius',
    name: 'Sagitário',
    latinName: 'Sagittarius',
    symbol: '♐',
    lore: 'O Arqueiro do centro galáctico apontando sua flecha em direção ao coração de Escorpião.',
    accentColor: '#f59e0b',
    nodes: [
      { nodeIndex: 0, x: 26, y: 54, starName: 'Kaus Australis (ε Sgr)', priority: 1 },
      { nodeIndex: 1, x: 64, y: 24, starName: 'Nunki (σ Sgr)', priority: 2 },
      { nodeIndex: 2, x: 46, y: 18, starName: 'Kaus Borealis (λ Sgr)', priority: 3 },
      { nodeIndex: 3, x: 30, y: 32, starName: 'Kaus Media (δ Sgr)', priority: 4 },
      { nodeIndex: 4, x: 10, y: 40, starName: 'Alnasl • Ponta da Flecha', priority: 5 },
      { nodeIndex: 5, x: 54, y: 58, starName: 'Ascella (ζ Sgr)', priority: 6 },
      { nodeIndex: 6, x: 84, y: 38, starName: 'Albaldah (π Sgr)', priority: 7 },
      { nodeIndex: 7, x: 82, y: 66, starName: 'Alça Sul (τ Sgr)', priority: 8 },
      { nodeIndex: 8, x: 22, y: 84, starName: 'Corona Austral', priority: 9 },
      { nodeIndex: 9, x: 64, y: 82, starName: 'Rukbat (α Sgr)', priority: 10 },
    ],
    edges: [
      [4, 3], [3, 2], [2, 1], [1, 5], [5, 0], [0, 3],
      [4, 0], [1, 6], [6, 7], [7, 5], [0, 8], [5, 9],
    ],
  },
  {
    id: 'draco',
    name: 'Dragão',
    latinName: 'Draco',
    symbol: '🐉',
    lore: 'A serpente estelar milenar que serpenteia ao redor do polo norte celeste.',
    accentColor: '#34d399',
    nodes: [
      { nodeIndex: 0, x: 18, y: 24, starName: 'Eltanin (γ Dra)', priority: 1 },
      { nodeIndex: 1, x: 10, y: 40, starName: 'Rastaban (β Dra)', priority: 2 },
      { nodeIndex: 2, x: 62, y: 58, starName: 'Thuban (α Dra)', priority: 3 },
      { nodeIndex: 3, x: 30, y: 38, starName: 'Kuma (ν Dra)', priority: 4 },
      { nodeIndex: 4, x: 38, y: 20, starName: 'Grumium (ξ Dra)', priority: 5 },
      { nodeIndex: 5, x: 58, y: 24, starName: 'Athebyne (η Dra)', priority: 6 },
      { nodeIndex: 6, x: 74, y: 40, starName: 'Edasich (ι Dra)', priority: 7 },
      { nodeIndex: 7, x: 44, y: 74, starName: 'Aldhibah (ζ Dra)', priority: 8 },
      { nodeIndex: 8, x: 26, y: 82, starName: 'Tais (δ Dra)', priority: 9 },
      { nodeIndex: 9, x: 78, y: 78, starName: 'Giausar (λ Dra)', priority: 10 },
      { nodeIndex: 10, x: 92, y: 66, starName: 'Ponta da Cauda', priority: 11 },
    ],
    edges: [
      [0, 1], [1, 3], [3, 4], [4, 0],
      [4, 5], [5, 6], [6, 2], [2, 7], [7, 8], [2, 9], [9, 10],
    ],
  },
  {
    id: 'pegasus',
    name: 'Pégaso',
    latinName: 'Pegasus',
    symbol: '🪽',
    lore: 'O corcel alado com o famoso Grande Quadrado estelar aberto em pleno voo cósmico.',
    accentColor: '#a78bfa',
    nodes: [
      { nodeIndex: 0, x: 32, y: 34, starName: 'Markab (α Peg)', priority: 1 },
      { nodeIndex: 1, x: 34, y: 68, starName: 'Scheat (β Peg)', priority: 2 },
      { nodeIndex: 2, x: 68, y: 66, starName: 'Algenib (γ Peg)', priority: 3 },
      { nodeIndex: 3, x: 66, y: 32, starName: 'Alpheratz (α And)', priority: 4 },
      { nodeIndex: 4, x: 10, y: 24, starName: 'Enif • Focinho', priority: 5 },
      { nodeIndex: 5, x: 16, y: 52, starName: 'Biham (θ Peg)', priority: 6 },
      { nodeIndex: 6, x: 24, y: 86, starName: 'Asa Norte (η Peg)', priority: 7 },
      { nodeIndex: 7, x: 54, y: 88, starName: 'Asa Leste (τ Peg)', priority: 8 },
      { nodeIndex: 8, x: 88, y: 22, starName: 'Crina Estelar', priority: 9 },
      { nodeIndex: 9, x: 88, y: 56, starName: 'Cauda Alada', priority: 10 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [0, 4], [4, 5], [5, 1], [1, 6], [6, 7], [3, 8], [2, 9],
    ],
  },
];

const TEMPLATE_BY_ID = new Map(CONSTELLATION_TEMPLATES.map((t) => [t.id, t]));

export const CONSTELLATION_POWERS: Record<string, ConstellationPowerDef> = {
  pisces: {
    key: 'pisces_twin_ancestrals',
    kind: 'active',
    title: 'Cordas Gêmeas',
    icon: '♓',
    shortTag: '2 Ancestrais Douradas',
    description: 'Nasce com 2 estrelas ancestrais douradas pré-acesas (quando disponíveis no universo).',
  },
  orion: {
    key: 'orion_star_hunter',
    kind: 'active',
    title: 'Caçador Estelar',
    icon: '🏹',
    shortTag: '+18 XP por Estrela',
    description: 'Cada estrela pendente colhida dentro de Órion concede +18 XP extras de caça.',
  },
  ursa_major: {
    key: 'ursa_polar_strength',
    kind: 'completion',
    title: 'Força Polar',
    icon: '🐻',
    shortTag: '+35% XP na Conclusão',
    description: 'Ao completar 100% Ursa Maior, concede um bônus de +35% sobre todo o XP das estrelas dela (além do prêmio base de 100%).',
  },
  cassiopeia: {
    key: 'cassiopeia_relic_key',
    kind: 'completion',
    title: 'Favor da Coroa',
    icon: '👑',
    shortTag: '+1 Chave Relicário 35mm',
    description: 'Ao iluminar 100% Cassiopeia, entrega +1 Chave do Relicário 35mm no Bazar do Arlequim.',
  },
  scorpius: {
    key: 'scorpius_secret_chip',
    kind: 'completion',
    title: 'Ferroada da Sorte',
    icon: '🦂',
    shortTag: '+1 Ficha Sessão Secreta',
    description: 'Ao iluminar 100% Escorpião, credita +1 Ficha da Sessão Secreta na Guilda.',
  },
  leo: {
    key: 'leo_chimera_forge',
    kind: 'completion',
    title: 'Forja Real',
    icon: '🦁',
    shortTag: '+1 Ficha de Quimera',
    description: 'Ao iluminar 100% Leão, credita +1 Ficha de Criação de Quimera na Guilda.',
  },
  cygnus: {
    key: 'cygnus_wing_reroll',
    kind: 'active',
    title: 'Asa de Troca',
    icon: '🦢',
    shortTag: '1 Re-sorteio Estelar',
    description: 'Concede 1 re-sorteio dentro de Cisne para trocar 1 estrela pendente por outro subconjunto.',
  },
  taurus: {
    key: 'taurus_final_charge',
    kind: 'active',
    title: 'Investida Final',
    icon: '♉',
    shortTag: 'Última 3× Ouro / 2× XP',
    description: 'A última estrela restante de Touro paga Ouro triplicado (3× 🪙) e XP dobrado (2× XP) ao ser colhida.',
  },
  crux: {
    key: 'crux_rare_compass',
    kind: 'active',
    title: 'Bússola Rara',
    icon: '✨',
    shortTag: 'Sagas Maiores & +9 🪙',
    description: 'Prioriza subconjuntos mais longos/menos concluídos ao nascer e rende +9 🪙 extras por estrela.',
  },
  gemini: {
    key: 'gemini_twin_mirror',
    kind: 'active',
    title: 'Espelho de Castor & Pólux',
    icon: '♊',
    shortTag: '1ª Estrela Acende Gêmea',
    description: 'A 1ª estrela colhida em Gêmeos ilumina junto uma estrela irmã (sem marcar o 2º filme no catálogo).',
  },
  aquarius: {
    key: 'aquarius_portal_tide',
    kind: 'completion',
    title: 'Maré do Portal',
    icon: '♒',
    shortTag: '+1 Constelação no Portal',
    description: 'Ao iluminar 100% Aquário, ela conta em dobro (+1 extra) na meta do Portal desta Galáxia.',
  },
  sagittarius: {
    key: 'sagittarius_astral_target',
    kind: 'active',
    title: 'Flecha Certeira',
    icon: '♐',
    shortTag: 'Alvo 3× XP & 2× 🪙',
    description: 'Marque 1 estrela em Sagitário como Alvo Astral para receber 3× XP e 2× Ouro base ao colher.',
  },
  draco: {
    key: 'draco_bingo_scroll',
    kind: 'completion',
    title: 'Pergaminho Dracônico',
    icon: '🐉',
    shortTag: '+1 Cartela Pergaminho 4×4',
    description: 'Ao iluminar 100% Dragão, credita +1 Cartela de Pergaminho 4×4 no Bingo Mensal.',
  },
  pegasus: {
    key: 'pegasus_ghost_star',
    kind: 'active',
    title: 'Voo Fantasma',
    icon: '🪽',
    shortTag: '1 Estrela Fantasma Manual',
    description: 'Completa 1 estrela manualmente dentro de Pégaso (0 XP / 0 🪙), mantendo o filme não-assistido.',
  },
};

export function getConstellationPower(templateId: string): ConstellationPowerDef {
  return CONSTELLATION_POWERS[templateId] || CONSTELLATION_POWERS.pisces;
}

export function computeStarRewardBreakdown(params: {
  totalInSaga: number | null | undefined;
  galaxyNumber: number;
  templateId: string;
  isTargetStar?: boolean;
  isLastRemainingStar?: boolean;
}): {
  baseXp: number;
  powerXp: number;
  galaxyBonusXp: number;
  totalXp: number;
  baseGold: number;
  powerGold: number;
  galaxyBonusGold: number;
  totalGold: number;
  note: string | null;
} {
  const nodeTotal = Math.max(0, Math.floor(Number(params.totalInSaga) || 0));
  const coreXp = 14 + nodeTotal * 4;
  const coreGold = 8 + nodeTotal * 3;

  const notes: string[] = [];
  let starXpAfterPower = coreXp;
  let extraPowerXp = 0;
  let starGoldAfterPower = coreGold;
  let extraPowerGold = 0;

  if (params.templateId === 'sagittarius' && params.isTargetStar) {
    starXpAfterPower = coreXp * 3;
    starGoldAfterPower = coreGold * 2;
    notes.push('🏹 Alvo Astral 3× XP / 2× 🪙');
  }
  if (params.templateId === 'orion') {
    extraPowerXp = 18;
    notes.push('🏹 Caçador +18 XP');
  }

  if (params.templateId === 'taurus' && params.isLastRemainingStar) {
    starGoldAfterPower = coreGold * 3;
    starXpAfterPower = coreXp * 2;
    notes.push('♉ Investida 3× 🪙 / 2× XP');
  }
  if (params.templateId === 'crux') {
    extraPowerGold = 9;
    notes.push('✨ Bússola +9 🪙');
  }

  const preGalaxyXp = starXpAfterPower + extraPowerXp;
  const preGalaxyGold = starGoldAfterPower + extraPowerGold;

  const passivePct = Math.max(0, Number(resolveGalaxyTheme(Math.max(1, Number(params.galaxyNumber || 1))).passiveXpPct || 0));
  const galaxyBonusXp = passivePct > 0 ? Math.max(1, Math.round(preGalaxyXp * (passivePct / 100))) : 0;
  const galaxyBonusGold = passivePct > 0 ? Math.max(1, Math.round(preGalaxyGold * (passivePct / 100))) : 0;

  if (passivePct > 0) {
    notes.push(`🌌 Galáxia +${passivePct}%`);
  }

  return {
    baseXp: coreXp,
    powerXp: preGalaxyXp - coreXp,
    galaxyBonusXp,
    totalXp: preGalaxyXp + galaxyBonusXp,
    baseGold: coreGold,
    powerGold: preGalaxyGold - coreGold,
    galaxyBonusGold,
    totalGold: preGalaxyGold + galaxyBonusGold,
    note: notes.length > 0 ? notes.join(' • ') : null,
  };
}

let observatoryTablesEnsured = false;

export async function ensureObservatoryTables(): Promise<void> {
  if (observatoryTablesEnsured) return;
  await query(`
    DROP TABLE IF EXISTS observatory_boss_expeditions;
    DROP TABLE IF EXISTS observatory_contracts;

    CREATE TABLE IF NOT EXISTS observatory_galaxies (
      galaxy_number INTEGER PRIMARY KEY,
      theme_id VARCHAR(64) NOT NULL,
      title VARCHAR(160) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      portal_claimed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP NULL
    );

    ALTER TABLE observatory_galaxies
      ADD COLUMN IF NOT EXISTS portal_claimed BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS bonus_unlock_stars INTEGER NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS observatory_sky_constellations (
      id SERIAL PRIMARY KEY,
      galaxy_number INTEGER NOT NULL DEFAULT 1,
      slot_index INTEGER NOT NULL DEFAULT 0,
      template_id VARCHAR(64) NOT NULL,
      constellation_name VARCHAR(120) NOT NULL,
      constellation_symbol VARCHAR(16) NOT NULL,
      universe_id VARCHAR(80) NOT NULL,
      universe_title VARCHAR(255) NOT NULL,
      universe_icon VARCHAR(32) NOT NULL DEFAULT '🌌',
      pos_x DOUBLE PRECISION NOT NULL,
      pos_y DOUBLE PRECISION NOT NULL,
      scale DOUBLE PRECISION NOT NULL DEFAULT 1.0,
      rotation_deg DOUBLE PRECISION NOT NULL DEFAULT 0,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      stars_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      edges_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      power_state_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP NULL
    );

    ALTER TABLE observatory_sky_constellations
      ADD COLUMN IF NOT EXISTS galaxy_number INTEGER NOT NULL DEFAULT 1,
      ADD COLUMN IF NOT EXISTS slot_index INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS power_state_json JSONB NOT NULL DEFAULT '{}'::jsonb;

    CREATE TABLE IF NOT EXISTS observatory_astral_wallet (
      id INTEGER PRIMARY KEY,
      cycle_key VARCHAR(32) NOT NULL,
      astral_charts_remaining INTEGER NOT NULL DEFAULT 1,
      cycle_chips_granted INTEGER NOT NULL DEFAULT 1,
      prism_month_key VARCHAR(20) NULL,
      constellation_prisms_remaining INTEGER NOT NULL DEFAULT 1,
      star_swap_tokens_remaining INTEGER NOT NULL DEFAULT 1,
      earned_from_movies_total INTEGER NOT NULL DEFAULT 0,
      spent_total INTEGER NOT NULL DEFAULT 0,
      legacy_codex_migrated BOOLEAN NOT NULL DEFAULT FALSE,
      legacy_codex_xp INTEGER NOT NULL DEFAULT 0,
      legacy_codex_checkpoints_xp INTEGER NOT NULL DEFAULT 0,
      legacy_codex_sagas_xp INTEGER NOT NULL DEFAULT 0,
      legacy_codex_megasagas_xp INTEGER NOT NULL DEFAULT 0,
      legacy_codex_breakdown_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE observatory_astral_wallet
      ADD COLUMN IF NOT EXISTS prism_month_key VARCHAR(20) NULL,
      ADD COLUMN IF NOT EXISTS constellation_prisms_remaining INTEGER NOT NULL DEFAULT 1,
      ADD COLUMN IF NOT EXISTS star_swap_tokens_remaining INTEGER NOT NULL DEFAULT 1,
      ADD COLUMN IF NOT EXISTS free_stars_remaining INTEGER NOT NULL DEFAULT 1,
      ADD COLUMN IF NOT EXISTS free_stars_cycle_key VARCHAR(32) NULL;

    CREATE TABLE IF NOT EXISTS observatory_reward_events (
      id SERIAL PRIMARY KEY,
      event_kind VARCHAR(32) NOT NULL,
      galaxy_number INTEGER NOT NULL DEFAULT 1,
      constellation_id INTEGER NULL,
      star_node_index INTEGER NULL,
      title TEXT NOT NULL,
      base_xp INTEGER NOT NULL DEFAULT 0,
      power_xp INTEGER NOT NULL DEFAULT 0,
      galaxy_bonus_xp INTEGER NOT NULL DEFAULT 0,
      xp_awarded INTEGER NOT NULL DEFAULT 0,
      base_gold INTEGER NOT NULL DEFAULT 0,
      power_gold INTEGER NOT NULL DEFAULT 0,
      galaxy_bonus_gold INTEGER NOT NULL DEFAULT 0,
      gold_awarded INTEGER NOT NULL DEFAULT 0,
      power_reward_label TEXT NULL,
      is_lab BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  observatoryTablesEnsured = true;
}

async function ensureObservatoryAstralWallet(): Promise<ObservatoryAstralWallet> {
  await ensureObservatoryTables();
  const cycleInfo = getSaoPaulo15DayCycleInfo();
  const monthInfo = getSaoPauloMonthCycleInfo();
  const res = await query(`SELECT * FROM observatory_astral_wallet WHERE id = 1`);
  let row = res.rows[0] || null;

  if (!row) {
    const codexSnap = await getQuickUniverseXpSummary().catch(() => null);
    const legacyXp = Math.max(0, Number(codexSnap?.totalXp || 0));
    const legacyCp = Math.max(0, Number(codexSnap?.checkpointsXp || 0));
    const legacySagas = Math.max(0, Number(codexSnap?.sagasXp || 0));
    const legacyMega = Math.max(0, Number(codexSnap?.megaSagasXp || 0));
    const breakdown = {
      unlockedCheckpointsCount: Number(codexSnap?.unlockedCheckpointsCount || 0),
      completedSagasCount: Number(codexSnap?.completedSagasCount || 0),
      completedMegaSagasCount: Number(codexSnap?.completedMegaSagasCount || 0),
    };

    const ins = await query(
      `INSERT INTO observatory_astral_wallet (
         id, cycle_key, free_stars_cycle_key, free_stars_remaining, cycle_chips_granted,
         prism_month_key, constellation_prisms_remaining, star_swap_tokens_remaining,
         legacy_codex_migrated, legacy_codex_xp, legacy_codex_checkpoints_xp,
         legacy_codex_sagas_xp, legacy_codex_megasagas_xp, legacy_codex_breakdown_json
       )
       VALUES (1, $1, $1, $2, 1, $3, $4, $5, TRUE, $6, $7, $8, $9, $10::jsonb)
       ON CONFLICT (id) DO NOTHING
       RETURNING *`,
      [
        cycleInfo.cycleKey,
        FREE_STARS_PER_CYCLE,
        monthInfo.monthKey,
        CONSTELLATION_PRISMS_PER_MONTH,
        STAR_SWAP_TOKENS_PER_CYCLE,
        legacyXp,
        legacyCp,
        legacySagas,
        legacyMega,
        JSON.stringify(breakdown),
      ]
    );
    row = ins.rows[0] || (await query(`SELECT * FROM observatory_astral_wallet WHERE id = 1`)).rows[0];
  } else {
    if (!row.legacy_codex_migrated) {
      const codexSnap = await getQuickUniverseXpSummary().catch(() => null);
      const legacyXp = Math.max(0, Number(codexSnap?.totalXp || 0));
      const legacyCp = Math.max(0, Number(codexSnap?.checkpointsXp || 0));
      const legacySagas = Math.max(0, Number(codexSnap?.sagasXp || 0));
      const legacyMega = Math.max(0, Number(codexSnap?.megaSagasXp || 0));
      const breakdown = {
        unlockedCheckpointsCount: Number(codexSnap?.unlockedCheckpointsCount || 0),
        completedSagasCount: Number(codexSnap?.completedSagasCount || 0),
        completedMegaSagasCount: Number(codexSnap?.completedMegaSagasCount || 0),
      };
      const migUpd = await query(
        `UPDATE observatory_astral_wallet
         SET legacy_codex_migrated = TRUE,
             legacy_codex_xp = $1,
             legacy_codex_checkpoints_xp = $2,
             legacy_codex_sagas_xp = $3,
             legacy_codex_megasagas_xp = $4,
             legacy_codex_breakdown_json = $5::jsonb,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = 1
         RETURNING *`,
        [legacyXp, legacyCp, legacySagas, legacyMega, JSON.stringify(breakdown)]
      );
      row = migUpd.rows[0];
    }

    // Recarga quinzenal (dias 1 e 15): +1 Estrela Gratuita e +1 Centelha Estelar
    const prevFreeCycleKey = row.free_stars_cycle_key ? String(row.free_stars_cycle_key) : null;
    if (!prevFreeCycleKey || prevFreeCycleKey !== cycleInfo.cycleKey || String(row.cycle_key) !== cycleInfo.cycleKey) {
      const nextFreeStars = prevFreeCycleKey
        ? computeCycleBankedBalance({
            previousCycleKey: prevFreeCycleKey,
            currentCycleIndex: cycleInfo.cycleIndex,
            currentCycleKey: cycleInfo.cycleKey,
            currentBalance: Number(row.free_stars_remaining ?? 0),
            allowancePerCycle: FREE_STARS_PER_CYCLE,
            maxBankCap: MAX_FREE_STARS_BANK,
          })
        : FREE_STARS_PER_CYCLE;
      const nextStarSwaps =
        String(row.cycle_key) !== cycleInfo.cycleKey
          ? computeCycleBankedBalance({
              previousCycleKey: row.cycle_key,
              currentCycleIndex: cycleInfo.cycleIndex,
              currentCycleKey: cycleInfo.cycleKey,
              currentBalance: Number(row.star_swap_tokens_remaining ?? 0),
              allowancePerCycle: STAR_SWAP_TOKENS_PER_CYCLE,
              maxBankCap: MAX_STAR_SWAP_TOKENS_BANK,
            })
          : Number(row.star_swap_tokens_remaining ?? 0);
      const cycleChangedIncrement = String(row.cycle_key) !== cycleInfo.cycleKey ? 1 : 0;
      const upd = await query(
        `UPDATE observatory_astral_wallet
         SET cycle_key = $1::varchar,
             free_stars_cycle_key = $1::varchar,
             free_stars_remaining = $2,
             star_swap_tokens_remaining = $3,
             cycle_chips_granted = COALESCE(cycle_chips_granted, 0) + $4,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = 1
         RETURNING *`,
        [cycleInfo.cycleKey, nextFreeStars, nextStarSwaps, cycleChangedIncrement]
      );
      row = upd.rows[0];
    }

    // Recarga mensal (dia 1): +1 Prisma Astral (re-sortear constelação inteira)
    if (!row.prism_month_key || String(row.prism_month_key) !== monthInfo.monthKey) {
      const nextPrisms = row.prism_month_key
        ? computeCycleBankedBalance({
            previousCycleKey: row.prism_month_key,
            currentCycleIndex: monthInfo.monthIndex,
            currentCycleKey: monthInfo.monthKey,
            currentBalance: Number(row.constellation_prisms_remaining ?? 0),
            allowancePerCycle: CONSTELLATION_PRISMS_PER_MONTH,
            maxBankCap: MAX_CONSTELLATION_PRISMS_BANK,
          })
        : Math.max(CONSTELLATION_PRISMS_PER_MONTH, Number(row.constellation_prisms_remaining ?? CONSTELLATION_PRISMS_PER_MONTH));

      const updPrism = await query(
        `UPDATE observatory_astral_wallet
         SET prism_month_key = $1,
             constellation_prisms_remaining = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = 1
         RETURNING *`,
        [monthInfo.monthKey, nextPrisms]
      );
      row = updPrism.rows[0];
    }
  }

  return {
    cycleKey: String(row.cycle_key || cycleInfo.cycleKey),
    nextResetLabel: cycleInfo.nextResetLabel,
    freeStarsRemaining: Math.max(0, Number(row.free_stars_remaining ?? FREE_STARS_PER_CYCLE)),
    maxFreeStarsBank: MAX_FREE_STARS_BANK,
    freeStarsPerCycle: FREE_STARS_PER_CYCLE,
    prismMonthKey: String(row.prism_month_key || monthInfo.monthKey),
    prismNextResetLabel: monthInfo.nextResetLabel,
    constellationPrismsRemaining: Math.max(0, Number(row.constellation_prisms_remaining ?? 1)),
    maxPrismsBank: MAX_CONSTELLATION_PRISMS_BANK,
    prismsPerMonth: CONSTELLATION_PRISMS_PER_MONTH,
    starSwapTokensRemaining: Math.max(0, Number(row.star_swap_tokens_remaining ?? 1)),
    maxStarSwapsBank: MAX_STAR_SWAP_TOKENS_BANK,
    starSwapsPerCycle: STAR_SWAP_TOKENS_PER_CYCLE,
    earnedFromMoviesTotal: Math.max(0, Number(row.earned_from_movies_total || 0)),
    spentTotal: Math.max(0, Number(row.spent_total || 0)),
    legacyCodexMigrated: Boolean(row.legacy_codex_migrated),
    legacyCodexXp: Math.max(0, Number(row.legacy_codex_xp || 0)),
    legacyCodexCheckpointsXp: Math.max(0, Number(row.legacy_codex_checkpoints_xp || 0)),
    legacyCodexSagasXp: Math.max(0, Number(row.legacy_codex_sagas_xp || 0)),
    legacyCodexMegaSagasXp: Math.max(0, Number(row.legacy_codex_megasagas_xp || 0)),
  };
}

export async function labAddObservatoryToken(
  tokenType: 'free_star' | 'chart' | 'prism' | 'star_swap' = 'free_star',
  amount = 1
): Promise<ObservatoryAstralWallet> {
  await ensureObservatoryAstralWallet();
  const safeAdd = Math.max(1, Math.min(10, Math.floor(Number(amount) || 1)));
  const column =
    tokenType === 'prism'
      ? 'constellation_prisms_remaining'
      : tokenType === 'star_swap'
        ? 'star_swap_tokens_remaining'
        : 'free_stars_remaining';
  await query(
    `UPDATE observatory_astral_wallet
     SET ${column} = COALESCE(${column}, 0) + $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = 1`,
    [safeAdd]
  );
  return ensureObservatoryAstralWallet();
}

export async function insertFreeStarIntoGalaxy(galaxyNumber?: number | null): Promise<{
  galaxyNumber: number;
  freeStarsRemaining: number;
  bonusUnlockStars: number;
}> {
  const status = await getObservatoryStatus(galaxyNumber);
  const gNum = status.activeGalaxyNumber;
  const prog = status.progression;
  const wallet = status.astralWallet;

  if (prog.isGalaxyFull) {
    throw new Error(
      `A Galáxia ${gNum} já completou todas as ${MAX_CONSTELLATIONS_PER_GALAXY} constelações!`
    );
  }
  if (prog.canGenerateNext) {
    throw new Error(
      `A constelação #${prog.constellationsCount + 1} já tem todas as estrelas coletadas e está pronta para gerar!`
    );
  }
  if (wallet.freeStarsRemaining < 1) {
    throw new Error(
      `Você está sem 🌟 Estrela Gratuita no momento (0/${wallet.maxFreeStarsBank}). Próxima recarga nos dias 1 e 15: ${wallet.nextResetLabel}.`
    );
  }

  await ensureGalaxyRow(gNum);
  const [walletUpd, galUpd] = await Promise.all([
    query(
      `UPDATE observatory_astral_wallet
       SET free_stars_remaining = GREATEST(0, COALESCE(free_stars_remaining, 0) - 1),
           spent_total = COALESCE(spent_total, 0) + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING free_stars_remaining`
    ),
    query(
      `UPDATE observatory_galaxies
       SET bonus_unlock_stars = COALESCE(bonus_unlock_stars, 0) + 1
       WHERE galaxy_number = $1
       RETURNING bonus_unlock_stars`,
      [gNum]
    ),
  ]);

  return {
    galaxyNumber: gNum,
    freeStarsRemaining: Math.max(0, Number(walletUpd.rows?.[0]?.free_stars_remaining ?? 0)),
    bonusUnlockStars: Math.max(0, Number(galUpd.rows?.[0]?.bonus_unlock_stars ?? 0)),
  };
}

async function ensureGalaxyRow(galaxyNumber: number): Promise<void> {
  const theme = resolveGalaxyTheme(galaxyNumber);
  await query(
    `INSERT INTO observatory_galaxies (galaxy_number, theme_id, title, status)
     VALUES ($1, $2, $3, 'active')
     ON CONFLICT (galaxy_number) DO NOTHING`,
    [galaxyNumber, theme.id, `Galáxia ${galaxyNumber} • ${theme.titleSuffix}`]
  );
}

function shuffleCopy<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function enrichStarRewardsForConstellation(
  stars: SkyConstellationStar[],
  galaxyNumber: number,
  templateId: string,
  powerState: ConstellationPowerState
): SkyConstellationStar[] {
  const unlitMovieStars = stars.filter((s) => s.role === 'movie' && !s.watched);
  const isLastRemainingSingle = unlitMovieStars.length === 1;
  return stars.map((star) => {
    if (star.role !== 'movie') return star;
    const isTarget =
      templateId === 'sagittarius' &&
      powerState.targetNodeIndex !== undefined &&
      powerState.targetNodeIndex !== null &&
      Number(powerState.targetNodeIndex) === star.nodeIndex;
    const isLast = isLastRemainingSingle && !star.watched;
    const bd = computeStarRewardBreakdown({
      totalInSaga: star.totalInSaga,
      galaxyNumber,
      templateId,
      isTargetStar: isTarget,
      isLastRemainingStar: isLast,
    });
    return {
      ...star,
      rewardPreviewXp: bd.totalXp,
      rewardPreviewGold: bd.totalGold,
      rewardPreviewNote: bd.note,
    };
  });
}

function mapConstellationRow(row: any): SkyConstellationRecord {
  const templateId = String(row.template_id || 'pisces');
  const tpl = TEMPLATE_BY_ID.get(templateId) || CONSTELLATION_TEMPLATES[0];
  const power = getConstellationPower(templateId);
  const powerState: ConstellationPowerState =
    row.power_state_json && typeof row.power_state_json === 'object' ? row.power_state_json : {};
  const galaxyNumber = Math.max(1, Number(row.galaxy_number || 1));
  const rawStars: SkyConstellationStar[] = Array.isArray(row.stars_json) ? row.stars_json : [];
  const stars = enrichStarRewardsForConstellation(rawStars, galaxyNumber, templateId, powerState);
  const edges: Array<[number, number]> = Array.isArray(row.edges_json) ? row.edges_json : tpl.edges;

  const pendingStars = stars.filter((s) => s.role === 'movie');
  const litStars = pendingStars.filter((s) => s.watched);
  const readyStars = pendingStars.filter((s) => !s.watched && s.readyToClaim);
  const ancestralStars = stars.filter((s) => s.role === 'ancestral');
  const progressPct =
    pendingStars.length > 0 ? Math.round((litStars.length / pendingStars.length) * 100) : 100;

  return {
    id: Number(row.id),
    galaxyNumber,
    slotIndex: Math.max(0, Number(row.slot_index || 0)),
    templateId,
    name: String(row.constellation_name || tpl.name),
    latinName: tpl.latinName,
    symbol: String(row.constellation_symbol || tpl.symbol),
    lore: tpl.lore,
    accentColor: tpl.accentColor,
    power,
    powerState,
    universeId: String(row.universe_id || ''),
    universeTitle: String(row.universe_title || ''),
    universeIcon: String(row.universe_icon || '🌌'),
    posX: Number(row.pos_x || SKY_CANVAS_WIDTH / 2),
    posY: Number(row.pos_y || SKY_CANVAS_HEIGHT / 2),
    scale: Number(row.scale || 1),
    rotationDeg: Number(row.rotation_deg || 0),
    status: row.status === 'illuminated' ? 'illuminated' : 'active',
    stars,
    edges,
    movieStarsCount: pendingStars.length,
    litStarsCount: litStars.length,
    readyStarsCount: readyStars.length,
    ancestralStarsCount: ancestralStars.length,
    progressPct,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
  };
}

function pickSkyAnchorForSlot(
  slotIndex: number,
  existingPositions: Array<{ posX: number; posY: number }>,
  galaxyNumber = 1
): { posX: number; posY: number; scale: number; rotationDeg: number } {
  const world = resolveGalaxyTheme(galaxyNumber);
  const anchors = world.skyAnchors?.length ? world.skyAnchors : BALANCED_SKY_SLOTS;
  let bestAnchor = anchors[slotIndex % anchors.length];
  if (existingPositions.length > 0) {
    let maxDist = -1;
    for (const candidate of anchors) {
      let minD = Infinity;
      for (const ex of existingPositions) {
        const d = Math.hypot(candidate.x - ex.posX, candidate.y - ex.posY);
        if (d < minD) minD = d;
      }
      if (minD > maxDist) {
        maxDist = minD;
        bestAnchor = candidate;
      }
    }
  }

  const jitterX = Math.round((Math.random() - 0.5) * 32);
  const jitterY = Math.round((Math.random() - 0.5) * 26);
  return {
    posX: Math.max(340, Math.min(SKY_CANVAS_WIDTH - 340, bestAnchor.x + jitterX)),
    posY: Math.max(275, Math.min(SKY_CANVAS_HEIGHT - 275, bestAnchor.y + jitterY)),
    scale: Number((0.97 + Math.random() * 0.08).toFixed(2)),
    rotationDeg: Math.round((Math.random() - 0.5) * 8),
  };
}

function buildUniverseBuckets(codex: UniverseCodexResponse): Array<{
  id: string;
  title: string;
  icon: string;
  allSagas: UniverseSagaStatus[];
  pendingSagas: UniverseSagaStatus[];
  watchedAnchorSagas: UniverseSagaStatus[];
}> {
  const buckets: Array<{
    id: string;
    title: string;
    icon: string;
    allSagas: UniverseSagaStatus[];
    pendingSagas: UniverseSagaStatus[];
    watchedAnchorSagas: UniverseSagaStatus[];
  }> = [];

  for (const ms of codex.megaSagas) {
    const allSagas = codex.sagas.filter((s) => s.megaSagaId === ms.id);
    const pendingSagas = allSagas.filter((s) => !s.isCompleted);
    const watchedAnchorSagas = allSagas.filter((s) => s.watchedCount > 0);
    if (pendingSagas.length > 0) {
      buckets.push({
        id: ms.id,
        title: ms.title,
        icon: ms.icon,
        allSagas,
        pendingSagas,
        watchedAnchorSagas,
      });
    }
  }

  const indepAll = codex.sagas.filter((s) => !s.megaSagaId);
  const indepPending = indepAll.filter((s) => !s.isCompleted);
  const indepWatched = indepAll.filter((s) => s.watchedCount > 0);
  if (indepPending.length > 0) {
    buckets.push({
      id: 'independent',
      title: 'Sagas Independentes',
      icon: '🧭',
      allSagas: indepAll,
      pendingSagas: indepPending,
      watchedAnchorSagas: indepWatched,
    });
  }

  return buckets;
}

export async function syncObservatoryAgainstCatalog(): Promise<{
  codex: UniverseCodexResponse;
  newlyLitStars: Array<{ constellationId: number; constellationName: string; movieTitle: string }>;
  newlyIlluminatedConstellations: Array<{ id: number; name: string; universeTitle: string }>;
}> {
  await ensureObservatoryTables();
  const [codex, skyRes] = await Promise.all([
    evaluateAndBuildUniverseCodex({ persist: false }),
    query(`SELECT * FROM observatory_sky_constellations ORDER BY galaxy_number ASC, id ASC`),
  ]);

  const sagaById = new Map(codex.sagas.map((s) => [s.id, s]));
  const newlyLitStars: Array<{ constellationId: number; constellationName: string; movieTitle: string }> = [];
  const newlyIlluminatedConstellations: Array<{ id: number; name: string; universeTitle: string }> = [];

  for (const row of skyRes.rows) {
    const rec = mapConstellationRow(row);
    const tpl = TEMPLATE_BY_ID.get(rec.templateId);
    const tplNodeByIdx = tpl ? new Map(tpl.nodes.map((n) => [n.nodeIndex, n])) : null;
    let dirty = false;

    const updatedStars = rec.stars.map((star) => {
      const tplNode = tplNodeByIdx?.get(star.nodeIndex);
      const nextX = tplNode ? tplNode.x : star.x;
      const nextY = tplNode ? tplNode.y : star.y;
      if (nextX !== star.x || nextY !== star.y) dirty = true;

      if (star.role === 'guide' || !star.sagaId || star.order == null) {
        return tplNode ? { ...star, x: nextX, y: nextY } : star;
      }

      const saga = sagaById.get(star.sagaId);
      if (!saga) {
        return tplNode ? { ...star, x: nextX, y: nextY } : star;
      }
      const liveMovie = saga.movies.find((m) => m.order === star.order);
      if (!liveMovie) {
        return tplNode ? { ...star, x: nextX, y: nextY } : star;
      }

      if (star.role === 'ancestral') {
        const nextMovieId = liveMovie.movieId ?? star.movieId ?? null;
        const nextPoster = liveMovie.posterUrl || star.posterUrl || null;
        const nextWatchedInSaga = saga.watchedCount;
        if (nextMovieId !== star.movieId || nextPoster !== star.posterUrl || nextWatchedInSaga !== star.watchedInSaga) {
          dirty = true;
        }
        return {
          ...star,
          x: nextX,
          y: nextY,
          watched: true,
          movieId: nextMovieId,
          posterUrl: nextPoster,
          watchedInSaga: nextWatchedInSaga,
        };
      }

      // Estrela já iluminada manualmente (Fantasma / Espelho Gêmeos) mantém filme livre no Códice!
      if (star.ghostSkipped || star.gemMirrorLit) {
        return tplNode ? { ...star, x: nextX, y: nextY } : star;
      }

      const catalogWatched = Boolean(star.simulatedReady) || Boolean(liveMovie.watched);
      const alreadyDone = Boolean(star.harvested || star.simulated || (star.watched && !star.readyToClaim));
      const nextReadyToClaim = !alreadyDone && catalogWatched;
      const nextWatched = alreadyDone;
      const nextMovieId = liveMovie.movieId ?? star.movieId ?? null;
      const nextPoster = liveMovie.posterUrl || star.posterUrl || null;
      const nextWatchedInSaga = saga.watchedCount;

      if (
        nextWatched !== star.watched ||
        nextReadyToClaim !== Boolean(star.readyToClaim) ||
        catalogWatched !== Boolean(star.catalogWatched) ||
        nextMovieId !== star.movieId ||
        nextPoster !== star.posterUrl ||
        nextWatchedInSaga !== star.watchedInSaga
      ) {
        dirty = true;
        if (!star.readyToClaim && nextReadyToClaim) {
          newlyLitStars.push({
            constellationId: rec.id,
            constellationName: rec.name,
            movieTitle: star.title || liveMovie.title,
          });
        }
      }

      return {
        ...star,
        x: nextX,
        y: nextY,
        watched: nextWatched,
        catalogWatched,
        readyToClaim: nextReadyToClaim,
        movieId: nextMovieId,
        posterUrl: nextPoster,
        watchedInSaga: nextWatchedInSaga,
      };
    });

    const nextEdges = tpl ? tpl.edges : rec.edges;
    if (tpl && JSON.stringify(nextEdges) !== JSON.stringify(rec.edges)) {
      dirty = true;
    }

    const pendingStars = updatedStars.filter((s) => s.role === 'movie');
    const allLit = pendingStars.length > 0 && pendingStars.every((s) => s.watched);
    const nextStatus = allLit ? 'illuminated' : 'active';
    if (nextStatus !== rec.status) dirty = true;

    if (dirty) {
      const wasActive = rec.status !== 'illuminated';
      await query(
        `UPDATE observatory_sky_constellations
         SET stars_json = $2::jsonb,
             edges_json = $3::jsonb,
             status = $4,
             completed_at = CASE WHEN $5::boolean THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE NULL END
         WHERE id = $1`,
        [rec.id, JSON.stringify(updatedStars), JSON.stringify(nextEdges), nextStatus, allLit]
      );
      if (wasActive && nextStatus === 'illuminated') {
        newlyIlluminatedConstellations.push({
          id: rec.id,
          name: rec.name,
          universeTitle: rec.universeTitle,
        });
      }
    }
  }

  return { codex, newlyLitStars, newlyIlluminatedConstellations };
}

function buildGalaxyProgressionSummary(
  galaxyNumber: number,
  galaxyConstellations: SkyConstellationRecord[],
  highestGalaxyNumber: number,
  bonusUnlockStars = 0
) {
  const world = resolveGalaxyTheme(galaxyNumber);
  const count = galaxyConstellations.length;
  const illuminatedCount = galaxyConstellations.filter((c) => c.status === 'illuminated').length;
  const hasIlluminatedAquarius = galaxyConstellations.some(
    (c) => c.templateId === 'aquarius' && c.status === 'illuminated'
  );
  const aquariusPortalBonus = hasIlluminatedAquarius ? 1 : 0;
  const effectiveIlluminatedCount = illuminatedCount + aquariusPortalBonus;

  const totalPendingMovies = galaxyConstellations.reduce((sum, c) => sum + c.movieStarsCount, 0);
  const litPendingMovies = galaxyConstellations.reduce((sum, c) => sum + c.litStarsCount, 0);
  const safeBonusUnlockStars = Math.max(0, Math.floor(Number(bonusUnlockStars || 0)));
  const effectiveUnlockStars = litPendingMovies + safeBonusUnlockStars;
  const galaxyMoviesPct =
    totalPendingMovies > 0 ? Math.round((litPendingMovies / totalPendingMovies) * 100) : 0;

  const isGalaxyFull = count >= MAX_CONSTELLATIONS_PER_GALAXY;
  const nextSlotIndex = Math.min(count, MAX_CONSTELLATIONS_PER_GALAXY - 1);
  const requiredCumulativeForNext = isGalaxyFull
    ? null
    : getCumulativeRequiredForSlot(nextSlotIndex, galaxyNumber);
  const prevCumulativeForNext =
    !isGalaxyFull && nextSlotIndex > 0
      ? getCumulativeRequiredForSlot(nextSlotIndex - 1, galaxyNumber)
      : 0;
  const incrementForNext = isGalaxyFull ? 0 : world.stepIncrements[nextSlotIndex];
  const moviesRemainingForNext =
    requiredCumulativeForNext === null
      ? 0
      : Math.max(0, requiredCumulativeForNext - effectiveUnlockStars);
  const canGenerateNext = !isGalaxyFull && moviesRemainingForNext === 0;
  const stepStarsTotal = incrementForNext;
  const stepStarsCollected = isGalaxyFull
    ? 0
    : stepStarsTotal <= 0
      ? 0
      : Math.max(0, Math.min(stepStarsTotal, effectiveUnlockStars - prevCumulativeForNext));
  const stepStarsRemaining = Math.max(0, stepStarsTotal - stepStarsCollected);

  const portalTargetIlluminated = world.portalTargetIlluminated;
  const portalMoviesPctTarget = world.portalMoviesPctTarget;
  const portalReadyByConstellations = effectiveIlluminatedCount >= portalTargetIlluminated;
  const portalReadyByMovies = totalPendingMovies > 0 && galaxyMoviesPct >= portalMoviesPctTarget;
  const canOpenNextGalaxy =
    galaxyNumber === highestGalaxyNumber &&
    isGalaxyFull &&
    (portalReadyByConstellations || portalReadyByMovies);

  const ladder = world.stepIncrements.map((stepInc, idx) => {
    const cumReq = getCumulativeRequiredForSlot(idx, galaxyNumber);
    const prevCumReq = idx > 0 ? getCumulativeRequiredForSlot(idx - 1, galaxyNumber) : 0;
    const range = getPendingRangeForSlot(idx, galaxyNumber);
    const conInSlot = galaxyConstellations[idx] || null;
    const remainingMovies = Math.max(0, cumReq - effectiveUnlockStars);
    const progressPct =
      cumReq <= 0 ? 100 : Math.min(100, Math.round((effectiveUnlockStars / cumReq) * 100));
    const slotStepCollected =
      stepInc <= 0 ? 0 : Math.max(0, Math.min(stepInc, effectiveUnlockStars - prevCumReq));
    const slotStepRemaining = Math.max(0, stepInc - slotStepCollected);
    return {
      slotNumber: idx + 1,
      incrementRequired: stepInc,
      prevCumulativeRequired: prevCumReq,
      cumulativeRequired: cumReq,
      minMovies: range.min,
      maxMovies: range.max,
      remainingMovies,
      progressPct,
      stepStarsTotal: stepInc,
      stepStarsCollected: slotStepCollected,
      stepStarsRemaining: slotStepRemaining,
      isCreated: Boolean(conInSlot),
      isIlluminated: conInSlot?.status === 'illuminated',
      isUnlockedNow: !conInSlot && idx === count && effectiveUnlockStars >= cumReq,
      isCurrentTarget: !conInSlot && idx === count,
      constellationId: conInSlot?.id ?? null,
      constellationName: conInSlot?.name || null,
      constellationSymbol: conInSlot?.symbol || null,
      universeTitle: conInSlot?.universeTitle || null,
      accentColor: conInSlot?.accentColor || null,
      litStarsCount: conInSlot ? conInSlot.litStarsCount : 0,
      movieStarsCount: conInSlot ? conInSlot.movieStarsCount : 0,
      readyStarsCount: conInSlot ? conInSlot.readyStarsCount : 0,
      constellationProgressPct: conInSlot ? conInSlot.progressPct : 0,
    };
  });

  const nextPendingRange = getPendingRangeForSlot(nextSlotIndex, galaxyNumber);

  return {
    galaxyNumber,
    theme: world,
    title: `Galáxia ${galaxyNumber} • ${world.titleSuffix}`,
    constellationsCount: count,
    maxConstellations: MAX_CONSTELLATIONS_PER_GALAXY,
    illuminatedCount,
    aquariusPortalBonus,
    effectiveIlluminatedCount,
    portalTargetIlluminated,
    portalMoviesPctTarget,
    totalPendingMovies,
    litPendingMovies,
    bonusUnlockStars: safeBonusUnlockStars,
    effectiveUnlockStars,
    galaxyMoviesPct,
    isGalaxyFull,
    canGenerateNext,
    incrementForNext,
    requiredCumulativeForNext,
    moviesRemainingForNext,
    stepStarsTotal,
    stepStarsCollected,
    stepStarsRemaining,
    nextPendingRange,
    portalReadyByConstellations,
    portalReadyByMovies,
    canOpenNextGalaxy,
    nextGalaxyExists: galaxyNumber < highestGalaxyNumber,
    ladder,
  };
}

export async function getQuickObservatoryXpSummary(): Promise<ObservatoryXpSummary> {
  try {
    const wallet = await ensureObservatoryAstralWallet();
    const evRes = await query(
      `SELECT id, event_kind, galaxy_number, constellation_id, star_node_index, title,
              base_xp, power_xp, galaxy_bonus_xp, xp_awarded,
              base_gold, power_gold, galaxy_bonus_gold, gold_awarded
       FROM observatory_reward_events
       WHERE COALESCE(is_lab, FALSE) = FALSE
       ORDER BY created_at ASC, id ASC`
    );

    let starsXp = 0;
    let constellationsXp = 0;
    let portalsXp = 0;
    let galaxyBonusXp = 0;
    let powerBonusXp = 0;
    let totalGold = 0;
    let starsHarvestedCount = 0;
    let completedConstellationsCount = 0;
    let portalsOpenedCount = 0;

    const harvestedStarsMap: ObservatoryXpSummary['harvestedStarsMap'] = {};
    const constellationBonusesMap: ObservatoryXpSummary['constellationBonusesMap'] = {};
    const portalsMap: ObservatoryXpSummary['portalsMap'] = {};

    for (const r of evRes.rows || []) {
      const kind = String(r.event_kind || 'star_harvest');
      const xp = Math.max(0, Number(r.xp_awarded || 0));
      const gold = Math.max(0, Number(r.gold_awarded || 0));
      const gBonus = Math.max(0, Number(r.galaxy_bonus_xp || 0));
      const pBonus = Math.max(0, Number(r.power_xp || 0));
      const gNum = Math.max(1, Number(r.galaxy_number || 1));

      totalGold += gold;
      galaxyBonusXp += gBonus;
      powerBonusXp += pBonus;

      if (kind === 'star_harvest') {
        starsXp += xp;
        starsHarvestedCount += 1;
        harvestedStarsMap[`star_${r.id}`] = {
          title: String(r.title || `Estrela #${r.id}`),
          xp,
          gold,
          galaxyNumber: gNum,
        };
      } else if (kind === 'constellation_bonus') {
        constellationsXp += xp;
        completedConstellationsCount += 1;
        constellationBonusesMap[`con_${r.constellation_id || r.id}`] = {
          title: String(r.title || `Constelação #${r.id}`),
          xp,
          gold,
        };
      } else if (kind === 'portal_unlock') {
        portalsXp += xp;
        portalsOpenedCount += 1;
        portalsMap[`portal_${gNum}`] = {
          title: String(r.title || `Portal G${gNum}`),
          xp,
          gold,
        };
      }
    }

    const observatoryEarnedXp = starsXp + constellationsXp + portalsXp;
    const legacyCodexXp = wallet.legacyCodexXp;

    const rawBd = await query(
      `SELECT legacy_codex_breakdown_json FROM observatory_astral_wallet WHERE id = 1`
    ).catch(() => ({ rows: [] as any[] }));
    const rawJson = rawBd.rows?.[0]?.legacy_codex_breakdown_json || {};

    return {
      totalXp: observatoryEarnedXp + legacyCodexXp,
      observatoryEarnedXp,
      legacyCodexXp,
      legacyCodexBreakdown: {
        checkpointsXp: wallet.legacyCodexCheckpointsXp,
        sagasXp: wallet.legacyCodexSagasXp,
        megaSagasXp: wallet.legacyCodexMegaSagasXp,
        unlockedCheckpointsCount: Number(rawJson.unlockedCheckpointsCount || 0),
        completedSagasCount: Number(rawJson.completedSagasCount || 0),
        completedMegaSagasCount: Number(rawJson.completedMegaSagasCount || 0),
      },
      starsXp,
      constellationsXp,
      portalsXp,
      galaxyBonusXp,
      powerBonusXp,
      totalGold,
      starsHarvestedCount,
      completedConstellationsCount,
      portalsOpenedCount,
      freeStarsRemaining: wallet.freeStarsRemaining,
      harvestedStarsMap,
      constellationBonusesMap,
      portalsMap,
    };
  } catch {
    return EMPTY_OBSERVATORY_XP_SUMMARY;
  }
}

export async function getObservatoryStatus(requestedGalaxyNumber?: number | null) {
  const { codex } = await syncObservatoryAgainstCatalog();
  const astralWallet = await ensureObservatoryAstralWallet();
  await ensureGalaxyRow(1);

  const [galaxiesRes, skyRes, obsXpSummary, recentEvRes, hasGoldenLoupe] = await Promise.all([
    query(`SELECT * FROM observatory_galaxies ORDER BY galaxy_number ASC`),
    query(`SELECT * FROM observatory_sky_constellations ORDER BY galaxy_number ASC, slot_index ASC, id ASC`),
    getQuickObservatoryXpSummary(),
    query(
      `SELECT id, event_kind, galaxy_number, constellation_id, title,
              base_xp, power_xp, galaxy_bonus_xp, xp_awarded, gold_awarded,
              power_reward_label, created_at
       FROM observatory_reward_events
       WHERE COALESCE(is_lab, FALSE) = FALSE
       ORDER BY created_at DESC, id DESC
       LIMIT 30`
    ).catch(() => ({ rows: [] as any[] })),
    hasGuildRelic('golden_loupe').catch(() => false),
  ]);

  const allConstellations = skyRes.rows.map(mapConstellationRow);
  const maxGalaxyFromConstellations = allConstellations.reduce(
    (m, c) => Math.max(m, c.galaxyNumber),
    1
  );
  const maxGalaxyFromTable = (galaxiesRes.rows || []).reduce(
    (m: number, g: any) => Math.max(m, Number(g.galaxy_number || 1)),
    1
  );
  const highestGalaxyNumber = Math.max(1, maxGalaxyFromConstellations, maxGalaxyFromTable);

  const activeGalaxyNumber =
    requestedGalaxyNumber && requestedGalaxyNumber >= 1 && requestedGalaxyNumber <= highestGalaxyNumber
      ? requestedGalaxyNumber
      : highestGalaxyNumber;

  const bonusStarsByGalaxy = new Map<number, number>();
  for (const gRow of galaxiesRes.rows || []) {
    bonusStarsByGalaxy.set(
      Number(gRow.galaxy_number || 1),
      Math.max(0, Number(gRow.bonus_unlock_stars || 0))
    );
  }

  const galaxyConstellations = allConstellations.filter((c) => c.galaxyNumber === activeGalaxyNumber);
  const progression = buildGalaxyProgressionSummary(
    activeGalaxyNumber,
    galaxyConstellations,
    highestGalaxyNumber,
    bonusStarsByGalaxy.get(activeGalaxyNumber) || 0
  );
  const frontierConstellations = allConstellations.filter((c) => c.galaxyNumber === highestGalaxyNumber);
  const frontierProgression =
    activeGalaxyNumber === highestGalaxyNumber
      ? progression
      : buildGalaxyProgressionSummary(
          highestGalaxyNumber,
          frontierConstellations,
          highestGalaxyNumber,
          bonusStarsByGalaxy.get(highestGalaxyNumber) || 0
        );

  // Lista rápida de todos os filmes pendentes nesta Galáxia (com prévia real de XP/Ouro + prontas para colher)
  const missingMoviesInGalaxy = galaxyConstellations.flatMap((con) =>
    con.stars
      .filter((s) => s.role === 'movie' && !s.watched)
      .map((s) => ({
        constellationId: con.id,
        constellationName: con.name,
        constellationSymbol: con.symbol,
        templateId: con.templateId,
        powerTitle: con.power.title,
        powerIcon: con.power.icon,
        universeTitle: con.universeTitle,
        universeIcon: con.universeIcon,
        nodeIndex: s.nodeIndex,
        starName: s.starName,
        sagaId: s.sagaId,
        sagaTitle: s.sagaTitle,
        sagaIcon: s.sagaIcon,
        order: s.order,
        totalInSaga: s.totalInSaga,
        title: s.title,
        originalTitle: s.originalTitle,
        year: s.year,
        posterUrl: s.posterUrl,
        readyToClaim: Boolean(s.readyToClaim),
        catalogWatched: Boolean(s.catalogWatched),
        rewardPreviewXp: s.rewardPreviewXp ?? 14 + (s.totalInSaga || 0) * 4,
        rewardPreviewGold: s.rewardPreviewGold ?? 8 + (s.totalInSaga || 0) * 3,
        rewardPreviewNote: s.rewardPreviewNote || null,
        isAstralTarget:
          con.templateId === 'sagittarius' &&
          con.powerState?.targetNodeIndex === s.nodeIndex,
      }))
  );

  const readyToHarvestStars = allConstellations.flatMap((con) =>
    con.stars
      .filter((s) => s.role === 'movie' && !s.watched && s.readyToClaim)
      .map((s) => ({
        galaxyNumber: con.galaxyNumber,
        constellationId: con.id,
        constellationName: con.name,
        constellationSymbol: con.symbol,
        templateId: con.templateId,
        nodeIndex: s.nodeIndex,
        starName: s.starName,
        sagaTitle: s.sagaTitle,
        sagaIcon: s.sagaIcon,
        order: s.order,
        totalInSaga: s.totalInSaga,
        title: s.title,
        year: s.year,
        posterUrl: s.posterUrl,
        rewardPreviewXp: s.rewardPreviewXp ?? 14 + (s.totalInSaga || 0) * 4,
        rewardPreviewGold: s.rewardPreviewGold ?? 8 + (s.totalInSaga || 0) * 3,
        rewardPreviewNote: s.rewardPreviewNote || null,
      }))
  );

  const readyInActiveGalaxy = readyToHarvestStars.filter((s) => s.galaxyNumber === activeGalaxyNumber);

  const worldMapCount = Math.max(GALAXY_WORLDS.length, highestGalaxyNumber + 1);
  const worldMap = Array.from({ length: worldMapCount }, (_, idx) => {
    const gNum = idx + 1;
    const world = resolveGalaxyTheme(gNum);
    const items = allConstellations.filter((c) => c.galaxyNumber === gNum);
    const prog = buildGalaxyProgressionSummary(
      gNum,
      items,
      highestGalaxyNumber,
      bonusStarsByGalaxy.get(gNum) || 0
    );
    const unlocked = gNum <= highestGalaxyNumber;
    const isFrontierNext = gNum === highestGalaxyNumber + 1;

    let unlockHint = 'Mundo explorável';
    let canOpenFromMap = false;
    let unlockProgress: {
      isFrontierNext: boolean;
      prerequisiteGalaxyNumber: number;
      constellationsCurrent: number;
      constellationsTarget: number;
      constellationsMissing: number;
      constellationsPct: number;
      illuminatedCurrent: number;
      illuminatedTarget: number;
      illuminatedMissing: number;
      illuminatedPct: number;
      moviesPctCurrent: number;
      moviesPctTarget: number;
      moviesRelPct: number;
      masteryPct: number;
      overallPct: number;
    } | null = null;

    if (!unlocked) {
      const prevTheme = resolveGalaxyTheme(Math.max(1, gNum - 1));
      if (isFrontierNext) {
        const prevItems = allConstellations.filter((c) => c.galaxyNumber === highestGalaxyNumber);
        const prevProg = buildGalaxyProgressionSummary(
          highestGalaxyNumber,
          prevItems,
          highestGalaxyNumber,
          bonusStarsByGalaxy.get(highestGalaxyNumber) || 0
        );
        const cCur = prevProg.constellationsCount;
        const cTarget = MAX_CONSTELLATIONS_PER_GALAXY;
        const cMiss = Math.max(0, cTarget - cCur);
        const cPct = Math.min(100, Math.round((cCur / Math.max(1, cTarget)) * 100));

        const iCur = prevProg.effectiveIlluminatedCount;
        const iTarget = prevProg.portalTargetIlluminated;
        const iMiss = Math.max(0, iTarget - iCur);
        const iPct = Math.min(100, Math.round((iCur / Math.max(1, iTarget)) * 100));

        const mCur = prevProg.galaxyMoviesPct;
        const mTarget = prevProg.portalMoviesPctTarget;
        const mRelPct = Math.min(100, Math.round((mCur / Math.max(1, mTarget)) * 100));
        const masteryPct = Math.max(iPct, mRelPct);

        if (prevProg.canOpenNextGalaxy) {
          canOpenFromMap = true;
          unlockHint = `Portal pronto na Galáxia ${highestGalaxyNumber}! Clique para desbloquear agora.`;
        } else {
          const parts: string[] = [];
          if (cMiss > 0) {
            parts.push(`criar +${cMiss} constelação(ões) na Galáxia ${highestGalaxyNumber}`);
          }
          if (!prevProg.portalReadyByConstellations && !prevProg.portalReadyByMovies) {
            parts.push(
              `iluminar +${iMiss} constelação(ões) 100% (ou atingir ${mTarget}% dos filmes — atual ${mCur}%)`
            );
          }
          unlockHint = `Para liberar: ${parts.join(' e ')}.`;
        }

        unlockProgress = {
          isFrontierNext: true,
          prerequisiteGalaxyNumber: highestGalaxyNumber,
          constellationsCurrent: cCur,
          constellationsTarget: cTarget,
          constellationsMissing: cMiss,
          constellationsPct: cPct,
          illuminatedCurrent: iCur,
          illuminatedTarget: iTarget,
          illuminatedMissing: iMiss,
          illuminatedPct: iPct,
          moviesPctCurrent: mCur,
          moviesPctTarget: mTarget,
          moviesRelPct: mRelPct,
          masteryPct,
          overallPct: canOpenFromMap ? 100 : Math.min(99, Math.round((cPct + masteryPct) / 2)),
        };
      } else {
        unlockHint = `Desbloqueie primeiro a Galáxia ${gNum - 1}.`;
        unlockProgress = {
          isFrontierNext: false,
          prerequisiteGalaxyNumber: Math.max(1, gNum - 1),
          constellationsCurrent: 0,
          constellationsTarget: MAX_CONSTELLATIONS_PER_GALAXY,
          constellationsMissing: MAX_CONSTELLATIONS_PER_GALAXY,
          constellationsPct: 0,
          illuminatedCurrent: 0,
          illuminatedTarget: prevTheme.portalTargetIlluminated,
          illuminatedMissing: prevTheme.portalTargetIlluminated,
          illuminatedPct: 0,
          moviesPctCurrent: 0,
          moviesPctTarget: prevTheme.portalMoviesPctTarget,
          moviesRelPct: 0,
          masteryPct: 0,
          overallPct: 0,
        };
      }
    }

    const missingMovies = items.flatMap((c) =>
      c.stars
        .filter((s) => s.role === 'movie' && !s.watched)
        .map((s) => ({
          constellationId: c.id,
          constellationName: c.name,
          constellationSymbol: c.symbol,
          nodeIndex: s.nodeIndex,
          sagaId: s.sagaId,
          sagaTitle: s.sagaTitle,
          sagaIcon: s.sagaIcon,
          order: s.order,
          totalInSaga: s.totalInSaga,
          title: s.title,
          originalTitle: s.originalTitle,
          year: s.year,
          posterUrl: s.posterUrl,
          readyToClaim: Boolean(s.readyToClaim),
          rewardPreviewXp: s.rewardPreviewXp ?? 14 + (s.totalInSaga || 0) * 4,
          rewardPreviewGold: s.rewardPreviewGold ?? 8 + (s.totalInSaga || 0) * 3,
        }))
    );

    const watchedMovies = items.flatMap((c) =>
      c.stars
        .filter((s) => (s.role === 'movie' && s.watched) || s.role === 'ancestral')
        .map((s) => ({
          role: s.role,
          constellationId: c.id,
          constellationName: c.name,
          constellationSymbol: c.symbol,
          nodeIndex: s.nodeIndex,
          sagaId: s.sagaId,
          sagaTitle: s.sagaTitle,
          sagaIcon: s.sagaIcon,
          order: s.order,
          totalInSaga: s.totalInSaga,
          title: s.title,
          originalTitle: s.originalTitle,
          year: s.year,
          posterUrl: s.posterUrl,
          xpAwarded: s.xpAwarded || 0,
          goldAwarded: s.goldAwarded || 0,
          ghostSkipped: Boolean(s.ghostSkipped),
          gemMirrorLit: Boolean(s.gemMirrorLit),
        }))
    );

    const nextMissingTitles = missingMovies.slice(0, 4);

    return {
      galaxyNumber: gNum,
      theme: world,
      title: `Galáxia ${gNum} • ${world.titleSuffix}`,
      unlocked,
      isCurrent: gNum === activeGalaxyNumber,
      isFrontierNext,
      isCompleted: unlocked && prog.isGalaxyFull && (prog.portalReadyByConstellations || prog.portalReadyByMovies),
      canOpenFromMap,
      unlockHint,
      unlockProgress,
      constellationsCount: prog.constellationsCount,
      maxConstellations: MAX_CONSTELLATIONS_PER_GALAXY,
      illuminatedCount: prog.illuminatedCount,
      effectiveIlluminatedCount: prog.effectiveIlluminatedCount,
      portalTargetIlluminated: prog.portalTargetIlluminated,
      totalPendingMovies: prog.totalPendingMovies,
      litPendingMovies: prog.litPendingMovies,
      missingMoviesCount: missingMovies.length,
      readyToClaimCount: items.reduce((acc, c) => acc + c.readyStarsCount, 0),
      galaxyMoviesPct: prog.galaxyMoviesPct,
      portalMoviesPctTarget: prog.portalMoviesPctTarget,
      passiveBonusLabel:
        world.passiveXpPct > 0
          ? `+${world.passiveXpPct}% XP e Ouro (local nesta Galáxia)`
          : 'Sem passiva (Galáxia inicial)',
      futureRewards: {
        planned: false,
        xpLabel: 'XP do Portal',
        goldLabel: 'Ouro do Portal',
        xpEstimate: world.xpReward,
        goldEstimate: world.goldReward,
      },
      missingMovies,
      watchedMovies,
      constellationPreviews: items.map((c) => ({
        id: c.id,
        name: c.name,
        symbol: c.symbol,
        status: c.status,
        litStarsCount: c.litStarsCount,
        movieStarsCount: c.movieStarsCount,
        readyStarsCount: c.readyStarsCount,
        progressPct: c.progressPct,
        universeTitle: c.universeTitle,
      })),
      nextMissingTitles,
    };
  });

  const galaxiesList = worldMap
    .filter((w) => w.unlocked)
    .map((w) => ({
      galaxyNumber: w.galaxyNumber,
      theme: w.theme,
      title: w.title,
      constellationsCount: w.constellationsCount,
      maxConstellations: w.maxConstellations,
      illuminatedCount: w.illuminatedCount,
      litMovies: w.litPendingMovies,
      totalMovies: w.totalPendingMovies,
      readyToClaimCount: w.readyToClaimCount,
    }));

  const buckets = buildUniverseBuckets(codex);
  const bucketById = new Map(buckets.map((b) => [b.id, b]));

  const buildAvailableSwapNodes = (con: SkyConstellationRecord): ObservatoryAvailableSwapNode[] => {
    if (con.status === 'illuminated') return [];
    const bucket = bucketById.get(con.universeId);
    if (!bucket) return [];
    const usedInCon = new Set(con.stars.map((s) => s.sagaId).filter(Boolean) as string[]);
    const usedInOtherCons = new Set<string>();
    for (const other of galaxyConstellations) {
      if (other.id === con.id) continue;
      for (const st of other.stars) {
        if (st.sagaId) usedInOtherCons.add(String(st.sagaId));
      }
    }
    const eligible = bucket.pendingSagas.filter(
      (s) => !usedInCon.has(s.id) && !usedInOtherCons.has(s.id)
    );
    const nodes: ObservatoryAvailableSwapNode[] = [];
    for (const saga of eligible) {
      const nextCanonical = [...saga.movies]
        .filter((m) => !m.watched)
        .sort((a, b) => a.order - b.order)[0];
      if (!nextCanonical) continue;
      const bd = computeStarRewardBreakdown({
        totalInSaga: saga.totalCount,
        galaxyNumber: con.galaxyNumber,
        templateId: con.templateId,
      });
      nodes.push({
        sagaId: saga.id,
        sagaTitle: saga.title,
        sagaIcon: saga.icon,
        totalInSaga: saga.totalCount,
        watchedInSaga: saga.watchedCount,
        nextOrder: nextCanonical.order,
        nextTitle: nextCanonical.title,
        nextOriginalTitle: nextCanonical.originalTitle || null,
        nextYear: nextCanonical.year,
        posterUrl: nextCanonical.posterUrl || null,
        previewXp: bd.totalXp,
        previewGold: bd.totalGold,
      });
    }
    return nodes;
  };

  const countRerollPool = (con: SkyConstellationRecord): number => {
    if (con.status === 'illuminated' || con.litStarsCount > 0) return 0;
    const usedUniversesOther = new Set(
      galaxyConstellations.filter((o) => o.id !== con.id).map((o) => o.universeId)
    );
    const usedSagasAll = new Set<string>();
    for (const c of galaxyConstellations) {
      for (const st of c.stars) {
        if (st.sagaId) usedSagasAll.add(String(st.sagaId));
      }
    }
    const altBuckets = buckets.filter((b) => {
      if (b.id === 'independent') {
        return b.pendingSagas.some((s) => !usedSagasAll.has(s.id));
      }
      return b.id !== con.universeId && !usedUniversesOther.has(b.id) && b.pendingSagas.length > 0;
    });
    if (altBuckets.length > 0) return altBuckets.length;
    return buckets.filter(
      (b) => b.id !== con.universeId && b.pendingSagas.some((s) => !usedSagasAll.has(s.id))
    ).length;
  };

  const enrichedGalaxyConstellations = galaxyConstellations.map((con) => ({
    ...con,
    availableSwapNodes: buildAvailableSwapNodes(con),
    rerollPoolCount: countRerollPool(con),
  }));

  const templateStatsById = new Map<string, { createdCount: number; illuminatedCount: number }>();
  for (const con of allConstellations) {
    const cur = templateStatsById.get(con.templateId) || { createdCount: 0, illuminatedCount: 0 };
    cur.createdCount += 1;
    if (con.status === 'illuminated') cur.illuminatedCount += 1;
    templateStatsById.set(con.templateId, cur);
  }

  return {
    skyDimensions: {
      width: SKY_CANVAS_WIDTH,
      height: SKY_CANVAS_HEIGHT,
    },
    activeGalaxyNumber,
    highestGalaxyNumber,
    hasGoldenLoupe: Boolean(hasGoldenLoupe),
    galaxies: galaxiesList,
    worldMap,
    progression,
    constellations: enrichedGalaxyConstellations,
    missingMoviesInGalaxy,
    readyToHarvestStars,
    readyInActiveGalaxy,
    readyActionsBreakdown: {
      harvestStars: readyToHarvestStars.length,
      canGenerateConstellation:
        frontierProgression.canGenerateNext || progression.canGenerateNext ? 1 : 0,
      canOpenGalaxy: frontierProgression.canOpenNextGalaxy || progression.canOpenNextGalaxy ? 1 : 0,
    },
    readyToClaimCount:
      readyToHarvestStars.length +
      (frontierProgression.canGenerateNext || progression.canGenerateNext ? 1 : 0) +
      (frontierProgression.canOpenNextGalaxy || progression.canOpenNextGalaxy ? 1 : 0),
    astralWallet,
    xpSummary: obsXpSummary,
    recentRewardEvents: (recentEvRes.rows || []).map((r: any) => ({
      id: Number(r.id),
      eventKind: String(r.event_kind || 'star_harvest'),
      galaxyNumber: Math.max(1, Number(r.galaxy_number || 1)),
      constellationId: r.constellation_id != null ? Number(r.constellation_id) : null,
      title: String(r.title || ''),
      baseXp: Math.max(0, Number(r.base_xp || 0)),
      powerXp: Math.max(0, Number(r.power_xp || 0)),
      galaxyBonusXp: Math.max(0, Number(r.galaxy_bonus_xp || 0)),
      xpAwarded: Math.max(0, Number(r.xp_awarded || 0)),
      goldAwarded: Math.max(0, Number(r.gold_awarded || 0)),
      powerRewardLabel: r.power_reward_label ? String(r.power_reward_label) : null,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    })),
    globalStats: {
      totalConstellations: allConstellations.length,
      totalIlluminated: allConstellations.filter((c) => c.status === 'illuminated').length,
      totalMovieStars: allConstellations.reduce((sum, c) => sum + c.movieStarsCount, 0),
      totalLitStars: allConstellations.reduce((sum, c) => sum + c.litStarsCount, 0),
    },
    templates: CONSTELLATION_TEMPLATES.map((t) => {
      const st = templateStatsById.get(t.id) || { createdCount: 0, illuminatedCount: 0 };
      return {
        id: t.id,
        name: t.name,
        latinName: t.latinName,
        symbol: t.symbol,
        nodesCount: t.nodes.length,
        lore: t.lore,
        accentColor: t.accentColor,
        power: getConstellationPower(t.id),
        createdCount: st.createdCount,
        illuminatedCount: st.illuminatedCount,
      };
    }),
    universeOptions: buckets.map((b) => ({
      id: b.id,
      title: b.title,
      icon: b.icon,
      pendingSubsetsCount: b.pendingSagas.length,
      watchedSubsetsCount: b.watchedAnchorSagas.length,
      pendingMoviesCount: b.pendingSagas.reduce(
        (acc, s) => acc + Math.max(0, s.totalCount - s.watchedCount),
        0
      ),
    })),
    codexStats: {
      totalSagas: codex.summary.totalSagas,
      completedSagas: codex.summary.completedSagas,
      pendingSagas: Math.max(0, codex.summary.totalSagas - codex.summary.completedSagas),
    },
  };
}

async function recordObservatoryRewardEvent(params: {
  eventKind: 'star_harvest' | 'constellation_bonus' | 'portal_unlock';
  galaxyNumber: number;
  constellationId?: number | null;
  starNodeIndex?: number | null;
  title: string;
  baseXp: number;
  powerXp: number;
  galaxyBonusXp: number;
  xpAwarded: number;
  baseGold: number;
  powerGold: number;
  galaxyBonusGold: number;
  goldAwarded: number;
  powerRewardLabel?: string | null;
  isLab?: boolean;
}): Promise<{ goldAwarded: number; loupeBonusGold: number }> {
  const isLab = Boolean(params.isLab);
  const preLoupeGold = Math.max(0, Math.round(params.goldAwarded));
  const loupe =
    !isLab && preLoupeGold > 0
      ? await applyGoldenLoupeBonus(preLoupeGold).catch(() => ({
          finalGold: preLoupeGold,
          bonusGold: 0,
          applied: false,
        }))
      : { finalGold: preLoupeGold, bonusGold: 0, applied: false };

  const finalGoldAwarded = Math.max(0, Math.round(loupe.finalGold));
  const loupeNote =
    loupe.applied && loupe.bonusGold > 0 ? `🔍 Lupa +${loupe.bonusGold} 🪙` : null;
  const labelParts = [params.powerRewardLabel, loupeNote].filter(Boolean);
  const finalLabel = labelParts.length > 0 ? labelParts.join(' • ') : null;

  await query(
    `INSERT INTO observatory_reward_events (
       event_kind, galaxy_number, constellation_id, star_node_index, title,
       base_xp, power_xp, galaxy_bonus_xp, xp_awarded,
       base_gold, power_gold, galaxy_bonus_gold, gold_awarded,
       power_reward_label, is_lab
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
    [
      params.eventKind,
      params.galaxyNumber,
      params.constellationId ?? null,
      params.starNodeIndex ?? null,
      params.title,
      Math.max(0, Math.round(params.baseXp)),
      Math.max(0, Math.round(params.powerXp)),
      Math.max(0, Math.round(params.galaxyBonusXp)),
      Math.max(0, Math.round(params.xpAwarded)),
      Math.max(0, Math.round(params.baseGold)),
      Math.max(0, Math.round(params.powerGold)),
      Math.max(0, Math.round(params.galaxyBonusGold)),
      finalGoldAwarded,
      finalLabel,
      isLab,
    ]
  );

  if (!isLab && finalGoldAwarded > 0) {
    await grantGuildBazaarCoins(finalGoldAwarded, {
      source: 'observatory',
      label: params.title,
    });
  }

  return {
    goldAwarded: finalGoldAwarded,
    loupeBonusGold: loupe.bonusGold,
  };
}

async function applyConstellationCompletionRewards(params: {
  rec: SkyConstellationRecord;
  stars: SkyConstellationStar[];
  powerState: ConstellationPowerState;
  isLab?: boolean;
}): Promise<{
  powerState: ConstellationPowerState;
  rewardLabel: string;
  bonusXp: number;
  bonusGold: number;
}> {
  const { rec, stars, isLab = false } = params;
  const nextPowerState: ConstellationPowerState = { ...(params.powerState || {}) };
  if (nextPowerState.completionRewardGranted) {
    return {
      powerState: nextPowerState,
      rewardLabel: nextPowerState.completionRewardLabel || rec.power.title,
      bonusXp: Number(nextPowerState.completionXpAwarded || 0),
      bonusGold: Number(nextPowerState.completionGoldAwarded || 0),
    };
  }

  const movieStars = stars.filter((s) => s.role === 'movie');
  const movieStarsCount = movieStars.length;
  const baseCompletionXp = movieStarsCount * 12;
  const baseCompletionGold = movieStarsCount * 8;

  const harvestedXpSum = movieStars.reduce(
    (sum, s) => sum + Math.max(0, Number(s.xpAwarded || s.rewardPreviewXp || 0)),
    0
  );
  const ursaPowerXp =
    rec.templateId === 'ursa_major' ? Math.max(10, Math.round(harvestedXpSum * 0.35)) : 0;

  const preGalXp = baseCompletionXp + ursaPowerXp;
  const preGalGold = baseCompletionGold;
  const passivePct = Math.max(
    0,
    Number(resolveGalaxyTheme(Math.max(1, Number(rec.galaxyNumber || 1))).passiveXpPct || 0)
  );
  const galBonusXp = passivePct > 0 ? Math.max(1, Math.round(preGalXp * (passivePct / 100))) : 0;
  const galBonusGold = passivePct > 0 ? Math.max(1, Math.round(preGalGold * (passivePct / 100))) : 0;

  const bonusXp = preGalXp + galBonusXp;
  const bonusGold = preGalGold + galBonusGold;

  let specialRewardPrefix = '';
  if (rec.templateId === 'ursa_major') {
    specialRewardPrefix = `🐻 Força Polar (+35% XP)`;
  } else if (rec.templateId === 'cassiopeia') {
    specialRewardPrefix = '👑 +1 Chave do Relicário 35mm (Bazar)';
    if (!isLab) {
      await grantMysteryBoxTickets(1);
    }
  } else if (rec.templateId === 'scorpius') {
    specialRewardPrefix = '🦂 +1 Ficha da Sessão Secreta';
    if (!isLab) {
      await labAddWeeklyDrawChip(1, 'draw');
    }
  } else if (rec.templateId === 'leo') {
    specialRewardPrefix = '🦁 +1 Ficha de Criação de Quimera';
    if (!isLab) {
      await labAddChimeraChip(1, 'forge');
    }
  } else if (rec.templateId === 'draco') {
    specialRewardPrefix = '🐉 +1 Cartela de Pergaminho 4×4 (Bingo)';
    if (!isLab) {
      await labAddBingoChip('forge', 1);
    }
  } else if (rec.templateId === 'aquarius') {
    nextPowerState.portalBonusApplied = true;
    specialRewardPrefix = '♒ Maré do Portal (+1 meta Portal)';
  }

  let finalBonusGold = bonusGold;
  let rewardLabel = specialRewardPrefix
    ? `${specialRewardPrefix} • +${bonusXp} XP e +${finalBonusGold} 🪙`
    : `${rec.power.icon} 100% Iluminada: +${bonusXp} XP e +${finalBonusGold} 🪙`;

  if (!isLab && (bonusXp > 0 || bonusGold > 0)) {
    const recEv = await recordObservatoryRewardEvent({
      eventKind: 'constellation_bonus',
      galaxyNumber: rec.galaxyNumber,
      constellationId: rec.id,
      title: `${rec.symbol} ${rec.name} — Conclusão 100%`,
      baseXp: baseCompletionXp,
      powerXp: ursaPowerXp,
      galaxyBonusXp: galBonusXp,
      xpAwarded: bonusXp,
      baseGold: baseCompletionGold,
      powerGold: 0,
      galaxyBonusGold: galBonusGold,
      goldAwarded: bonusGold,
      powerRewardLabel: rewardLabel,
      isLab: false,
    });
    if (recEv.loupeBonusGold > 0) {
      finalBonusGold = recEv.goldAwarded;
      rewardLabel = specialRewardPrefix
        ? `${specialRewardPrefix} • +${bonusXp} XP e +${finalBonusGold} 🪙 (🔍 Lupa +${recEv.loupeBonusGold})`
        : `${rec.power.icon} 100% Iluminada: +${bonusXp} XP e +${finalBonusGold} 🪙 (🔍 Lupa +${recEv.loupeBonusGold})`;
    }
  }

  nextPowerState.completionRewardGranted = true;
  nextPowerState.completionRewardLabel = rewardLabel;
  nextPowerState.completionXpAwarded = bonusXp;
  nextPowerState.completionGoldAwarded = finalBonusGold;

  return {
    powerState: nextPowerState,
    rewardLabel,
    bonusXp,
    bonusGold: finalBonusGold,
  };
}

function buildConstellationStarsFromBucket(params: {
  template: ConstellationTemplate;
  pickedBucket: ReturnType<typeof buildUniverseBuckets>[number];
  candidateSagas: UniverseSagaStatus[];
  desiredPendingCount: number;
}): SkyConstellationStar[] {
  const { template, pickedBucket, candidateSagas, desiredPendingCount } = params;

  let orderedPool = shuffleCopy(candidateSagas);
  if (template.id === 'crux') {
    orderedPool = [...candidateSagas].sort(
      (a, b) =>
        b.totalCount - a.totalCount ||
        a.watchedCount / Math.max(1, a.totalCount) - b.watchedCount / Math.max(1, b.totalCount)
    );
    orderedPool = shuffleCopy(
      orderedPool.slice(0, Math.max(desiredPendingCount + 2, candidateSagas.length))
    );
  }

  const chosenPendingSagas = orderedPool.slice(
    0,
    Math.min(desiredPendingCount, orderedPool.length)
  );
  const chosenPendingSagaIds = new Set(chosenPendingSagas.map((s) => s.id));

  const remainingVertexCapacity = Math.max(0, template.nodes.length - chosenPendingSagas.length);
  const baseAncestralRoll = template.id === 'pisces' ? 2 : 1 + Math.floor(Math.random() * 2);
  const desiredAncestralCount = Math.min(remainingVertexCapacity, baseAncestralRoll);

  const otherWatchedSagas = shuffleCopy(
    pickedBucket.allSagas.filter(
      (s) => !chosenPendingSagaIds.has(s.id) && s.movies.some((m) => m.watched)
    )
  );
  const chosenAncestralEntries: Array<{ saga: UniverseSagaStatus; movie: any }> = [];
  for (const ws of otherWatchedSagas) {
    if (chosenAncestralEntries.length >= desiredAncestralCount) break;
    const watchedList = ws.movies.filter((m) => m.watched);
    const pickedWatched = watchedList[watchedList.length - 1] || watchedList[0];
    if (pickedWatched) {
      chosenAncestralEntries.push({ saga: ws, movie: pickedWatched });
    }
  }

  const totalSpecialCount = chosenPendingSagas.length + chosenAncestralEntries.length;
  const priorityVertices = [...template.nodes]
    .sort((a, b) => a.priority - b.priority)
    .slice(0, totalSpecialCount);
  const shuffledVertices = shuffleCopy(priorityVertices);

  const assignmentByNodeIndex = new Map<
    number,
    { kind: 'movie'; saga: UniverseSagaStatus } | { kind: 'ancestral'; saga: UniverseSagaStatus; movie: any }
  >();

  let vCursor = 0;
  for (const pendingSaga of chosenPendingSagas) {
    const v = shuffledVertices[vCursor++];
    if (v) assignmentByNodeIndex.set(v.nodeIndex, { kind: 'movie', saga: pendingSaga });
  }
  for (const anc of chosenAncestralEntries) {
    const v = shuffledVertices[vCursor++];
    if (v) assignmentByNodeIndex.set(v.nodeIndex, { kind: 'ancestral', saga: anc.saga, movie: anc.movie });
  }

  return template.nodes.map((node) => {
    const item = assignmentByNodeIndex.get(node.nodeIndex);
    if (!item) {
      return {
        nodeIndex: node.nodeIndex,
        x: node.x,
        y: node.y,
        starName: node.starName,
        role: 'guide',
        sagaId: null,
        sagaTitle: null,
        sagaIcon: null,
        order: null,
        totalInSaga: null,
        watchedInSaga: null,
        title: null,
        originalTitle: null,
        year: null,
        posterUrl: null,
        watched: false,
        movieId: null,
      };
    }

    if (item.kind === 'ancestral') {
      return {
        nodeIndex: node.nodeIndex,
        x: node.x,
        y: node.y,
        starName: node.starName,
        role: 'ancestral',
        sagaId: item.saga.id,
        sagaTitle: item.saga.title,
        sagaIcon: item.saga.icon,
        order: item.movie.order,
        totalInSaga: item.saga.totalCount,
        watchedInSaga: item.saga.watchedCount,
        title: item.movie.title,
        originalTitle: item.movie.originalTitle || null,
        year: item.movie.year,
        posterUrl: item.movie.posterUrl || null,
        watched: true,
        movieId: item.movie.movieId ?? null,
      };
    }

    const nextCanonical = [...item.saga.movies]
      .filter((m) => !m.watched)
      .sort((a, b) => a.order - b.order)[0];

    if (!nextCanonical) {
      return {
        nodeIndex: node.nodeIndex,
        x: node.x,
        y: node.y,
        starName: node.starName,
        role: 'guide',
        sagaId: null,
        sagaTitle: null,
        sagaIcon: null,
        order: null,
        totalInSaga: null,
        watchedInSaga: null,
        title: null,
        originalTitle: null,
        year: null,
        posterUrl: null,
        watched: false,
        movieId: null,
      };
    }

    return {
      nodeIndex: node.nodeIndex,
      x: node.x,
      y: node.y,
      starName: node.starName,
      role: 'movie',
      sagaId: item.saga.id,
      sagaTitle: item.saga.title,
      sagaIcon: item.saga.icon,
      order: nextCanonical.order,
      totalInSaga: item.saga.totalCount,
      watchedInSaga: item.saga.watchedCount,
      title: nextCanonical.title,
      originalTitle: nextCanonical.originalTitle || null,
      year: nextCanonical.year,
      posterUrl: nextCanonical.posterUrl || null,
      watched: false,
      catalogWatched: false,
      readyToClaim: false,
      harvested: false,
      movieId: null,
    };
  });
}

export async function generateSkyConstellation(params: {
  galaxyNumber?: number | null;
  templateId?: string | null;
  universeId?: string | null;
  bypassLock?: boolean;
} = {}): Promise<SkyConstellationRecord> {
  const status = await getObservatoryStatus(params.galaxyNumber);
  const gNum = status.activeGalaxyNumber;
  const prog = status.progression;

  if (prog.isGalaxyFull) {
    throw new Error(
      `A Galáxia ${gNum} já completou o limite de ${MAX_CONSTELLATIONS_PER_GALAXY} constelações! Desbloqueie a próxima Galáxia para expandir o céu.`
    );
  }

  if (!params.bypassLock && !prog.canGenerateNext) {
    throw new Error(
      `Colete mais ${prog.moviesRemainingForNext} estrela(s) nesta Galáxia (assistindo filmes ou usando 🌟 Estrela Gratuita dos dias 1 e 15) para gerar a próxima constelação.`
    );
  }

  const [codex, existingInGalaxyRes] = await Promise.all([
    evaluateAndBuildUniverseCodex({ persist: false }),
    query(
      `SELECT template_id, universe_id, pos_x, pos_y, slot_index, stars_json
       FROM observatory_sky_constellations
       WHERE galaxy_number = $1
       ORDER BY slot_index ASC, id ASC`,
      [gNum]
    ),
  ]);

  const buckets = buildUniverseBuckets(codex);
  if (buckets.length === 0) {
    throw new Error('Todos os universos e subconjuntos do seu Códice já foram 100% assistidos!');
  }

  const usedSagaIdsInGalaxy = new Set<string>();
  for (const r of existingInGalaxyRes.rows || []) {
    const arr = Array.isArray(r.stars_json) ? r.stars_json : [];
    for (const s of arr) {
      if (s?.sagaId) usedSagaIdsInGalaxy.add(String(s.sagaId));
    }
  }

  const slotIndex = existingInGalaxyRes.rows.length;
  const { min: minPending, max: maxPending } = getPendingRangeForSlot(slotIndex, gNum);
  const desiredPendingCount = minPending + Math.floor(Math.random() * (maxPending - minPending + 1));

  // 1. Forma da constelação sem repetir dentro da mesma Galáxia
  const requestedTpl =
    params.templateId && params.templateId !== 'random'
      ? TEMPLATE_BY_ID.get(params.templateId)
      : null;
  const usedTemplates = new Set(existingInGalaxyRes.rows.map((r: any) => String(r.template_id)));
  const freshTemplates = CONSTELLATION_TEMPLATES.filter((t) => !usedTemplates.has(t.id));
  const template =
    requestedTpl ||
    (freshTemplates.length > 0
      ? freshTemplates[Math.floor(Math.random() * freshTemplates.length)]
      : CONSTELLATION_TEMPLATES[Math.floor(Math.random() * CONSTELLATION_TEMPLATES.length)]);

  // 2. Universo: Mega-Sagas não repetem na mesma Galáxia; Cinturão Independente pode aparecer várias vezes enquanto houver sagas independentes inéditas!
  const requestedBucket =
    params.universeId && params.universeId !== 'random'
      ? buckets.find((b) => b.id === params.universeId)
      : null;
  const usedUniverses = new Set(existingInGalaxyRes.rows.map((r: any) => String(r.universe_id)));

  const getAvailableSagasForBucket = (b: (typeof buckets)[number]) => {
    const freshInGalaxy = b.pendingSagas.filter((s) => !usedSagaIdsInGalaxy.has(s.id));
    return freshInGalaxy.length > 0 ? freshInGalaxy : b.pendingSagas;
  };

  const unusedBuckets = buckets.filter((b) => {
    if (b.id === 'independent') {
      return b.pendingSagas.some((s) => !usedSagaIdsInGalaxy.has(s.id));
    }
    return !usedUniverses.has(b.id);
  });

  const poolAfterRepeat = unusedBuckets.length > 0 ? unusedBuckets : buckets;
  const sizedPool = poolAfterRepeat.filter((b) => getAvailableSagasForBucket(b).length >= minPending);
  const finalUniversePool = sizedPool.length > 0 ? sizedPool : poolAfterRepeat;
  const pickedBucket =
    requestedBucket || finalUniversePool[Math.floor(Math.random() * finalUniversePool.length)];

  // 3-5. Monta as estrelas pendentes, ancestrais douradas e guias
  const candidateSagas = getAvailableSagasForBucket(pickedBucket);
  const stars = buildConstellationStarsFromBucket({
    template,
    pickedBucket,
    candidateSagas,
    desiredPendingCount,
  });

  const placement = pickSkyAnchorForSlot(
    slotIndex,
    existingInGalaxyRes.rows.map((r: any) => ({
      posX: Number(r.pos_x),
      posY: Number(r.pos_y),
    })),
    gNum
  );

  await ensureGalaxyRow(gNum);

  const ins = await query(
    `INSERT INTO observatory_sky_constellations (
      galaxy_number, slot_index, template_id, constellation_name, constellation_symbol,
      universe_id, universe_title, universe_icon,
      pos_x, pos_y, scale, rotation_deg, status, stars_json, edges_json, power_state_json
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active', $13::jsonb, $14::jsonb, '{}'::jsonb)
    RETURNING *`,
    [
      gNum,
      slotIndex,
      template.id,
      template.name,
      template.symbol,
      pickedBucket.id,
      pickedBucket.title,
      pickedBucket.icon,
      placement.posX,
      placement.posY,
      placement.scale,
      placement.rotationDeg,
      JSON.stringify(stars),
      JSON.stringify(template.edges),
    ]
  );

  return mapConstellationRow(ins.rows[0]);
}

export async function rerollWholeConstellation(constellationId: number): Promise<{
  updatedConstellation: SkyConstellationRecord;
  previousTitle: string;
  message: string;
}> {
  const wallet = await ensureObservatoryAstralWallet();
  if (wallet.constellationPrismsRemaining < 1) {
    throw new Error(
      `Você está sem 🧭 Prisma Astral (0/${wallet.maxPrismsBank}). Recarrega dia 1º (${wallet.prismNextResetLabel})!`
    );
  }

  const curRes = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    constellationId,
  ]);
  const curRow = curRes.rows[0];
  if (!curRow) throw new Error('Constelação não encontrada no céu.');

  const curRec = mapConstellationRow(curRow);
  if (curRec.status === 'illuminated') {
    throw new Error('Constelações já 100% iluminadas são eternas e não podem ser re-sorteadas.');
  }
  if (curRec.litStarsCount > 0) {
    throw new Error(
      'Esta constelação já possui estrela(s) colhida(s). Para trocar uma estrela pendente individual, use a ✨ Centelha Estelar!'
    );
  }

  const [codex, galaxyRes] = await Promise.all([
    evaluateAndBuildUniverseCodex({ persist: false }),
    query(
      `SELECT id, template_id, universe_id, stars_json
       FROM observatory_sky_constellations
       WHERE galaxy_number = $1`,
      [curRec.galaxyNumber]
    ),
  ]);

  const buckets = buildUniverseBuckets(codex);
  const otherRows = (galaxyRes.rows || []).filter((r: any) => Number(r.id) !== curRec.id);
  const usedUniversesOther = new Set(otherRows.map((r: any) => String(r.universe_id)));
  const usedTemplatesOther = new Set(otherRows.map((r: any) => String(r.template_id)));

  const usedSagaIdsOther = new Set<string>();
  for (const r of otherRows) {
    const arr = Array.isArray(r.stars_json) ? r.stars_json : [];
    for (const s of arr) {
      if (s?.sagaId) usedSagaIdsOther.add(String(s.sagaId));
    }
  }
  const currentSagaIds = new Set(
    curRec.stars.map((s) => s.sagaId).filter(Boolean) as string[]
  );
  const usedSagaIdsAll = new Set([...usedSagaIdsOther, ...currentSagaIds]);

  const getFreshOtherSagas = (b: (typeof buckets)[number]) =>
    b.pendingSagas.filter((s) => !usedSagaIdsAll.has(s.id));

  // Preferir um universo diferente (sem repetir no céu desta Galáxia); aceita Cinturão Independente se houver sagas inéditas sobrando
  let candidateBuckets = buckets.filter((b) => {
    if (b.id === 'independent') {
      return getFreshOtherSagas(b).length > 0;
    }
    return b.id !== curRec.universeId && !usedUniversesOther.has(b.id) && b.pendingSagas.length > 0;
  });
  if (candidateBuckets.length === 0) {
    candidateBuckets = buckets.filter(
      (b) => b.id !== curRec.universeId && getFreshOtherSagas(b).length > 0
    );
  }
  if (candidateBuckets.length === 0) {
    candidateBuckets = buckets.filter((b) => getFreshOtherSagas(b).length > 0);
  }

  if (candidateBuckets.length === 0) {
    throw new Error(
      'Não há outro universo ou subconjunto pendente disponível para re-sortear esta constelação!'
    );
  }

  const slotRange = getPendingRangeForSlot(curRec.slotIndex, curRec.galaxyNumber);
  const desiredPendingCount = Math.max(
    slotRange.min,
    Math.min(slotRange.max, curRec.movieStarsCount || slotRange.min)
  );

  const sizedCandidates = candidateBuckets.filter((b) => {
    const fresh = b.pendingSagas.filter((s) => !usedSagaIdsOther.has(s.id) && !(b.id === curRec.universeId && currentSagaIds.has(s.id)));
    return fresh.length >= slotRange.min;
  });
  const finalPool = sizedCandidates.length > 0 ? sizedCandidates : candidateBuckets;
  const pickedBucket = finalPool[Math.floor(Math.random() * finalPool.length)];

  const candidateSagas = pickedBucket.pendingSagas.filter(
    (s) =>
      !usedSagaIdsOther.has(s.id) &&
      !(pickedBucket.id === curRec.universeId && currentSagaIds.has(s.id))
  );
  const finalCandidateSagas =
    candidateSagas.length > 0 ? candidateSagas : pickedBucket.pendingSagas;

  const freshTemplates = CONSTELLATION_TEMPLATES.filter(
    (t) => t.id !== curRec.templateId && !usedTemplatesOther.has(t.id)
  );
  const altTemplates = CONSTELLATION_TEMPLATES.filter((t) => t.id !== curRec.templateId);
  const templatePool = freshTemplates.length > 0 ? freshTemplates : altTemplates;
  const template = templatePool[Math.floor(Math.random() * templatePool.length)] || CONSTELLATION_TEMPLATES[0];

  const stars = buildConstellationStarsFromBucket({
    template,
    pickedBucket,
    candidateSagas: finalCandidateSagas,
    desiredPendingCount,
  });

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET template_id = $2,
         constellation_name = $3,
         constellation_symbol = $4,
         universe_id = $5,
         universe_title = $6,
         universe_icon = $7,
         stars_json = $8::jsonb,
         edges_json = $9::jsonb,
         power_state_json = '{}'::jsonb,
         status = 'active',
         completed_at = NULL
     WHERE id = $1
     RETURNING *`,
    [
      curRec.id,
      template.id,
      template.name,
      template.symbol,
      pickedBucket.id,
      pickedBucket.title,
      pickedBucket.icon,
      JSON.stringify(stars),
      JSON.stringify(template.edges),
    ]
  );

  await query(
    `UPDATE observatory_astral_wallet
     SET constellation_prisms_remaining = GREATEST(0, COALESCE(constellation_prisms_remaining, 0) - 1),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = 1`
  );

  await syncObservatoryAgainstCatalog();
  const refreshedRes = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    curRec.id,
  ]);
  const updatedConstellation = mapConstellationRow(refreshedRes.rows[0] || upd.rows[0]);

  return {
    updatedConstellation,
    previousTitle: `${curRec.symbol} ${curRec.name} (${curRec.universeTitle})`,
    message: `🧭 Prisma Astral transmutou ${curRec.symbol} ${curRec.name} em ${updatedConstellation.symbol} ${updatedConstellation.name} (${updatedConstellation.universeTitle})!`,
  };
}

export async function swapConstellationStarFromUniverse(params: {
  constellationId: number;
  nodeIndex: number;
  targetSagaId?: string | null;
}): Promise<{
  updatedConstellation: SkyConstellationRecord;
  swappedFromTitle: string;
  swappedToTitle: string;
  message: string;
}> {
  const wallet = await ensureObservatoryAstralWallet();
  if (wallet.starSwapTokensRemaining < 1) {
    throw new Error(
      `Você está sem ✨ Centelha Estelar (0/${wallet.maxStarSwapsBank}). Recarrega dia 1º e dia 15 (${wallet.nextResetLabel})!`
    );
  }

  const curRes = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    params.constellationId,
  ]);
  const curRow = curRes.rows[0];
  if (!curRow) throw new Error('Constelação não encontrada.');

  const rec = mapConstellationRow(curRow);
  if (rec.status === 'illuminated') {
    throw new Error('Esta constelação já está 100% iluminada.');
  }

  const star = rec.stars.find(
    (s) => s.nodeIndex === Number(params.nodeIndex) && s.role === 'movie'
  );
  if (!star) throw new Error('Selecione uma estrela pendente válida para trocar.');
  if (star.watched) throw new Error('Esta estrela já está iluminada.');
  if (star.readyToClaim || star.catalogWatched) {
    throw new Error('Este filme já está pronto no catálogo — colha a estrela em vez de trocá-la!');
  }

  const [codex, galaxyRes] = await Promise.all([
    evaluateAndBuildUniverseCodex({ persist: false }),
    query(
      `SELECT id, stars_json FROM observatory_sky_constellations WHERE galaxy_number = $1`,
      [rec.galaxyNumber]
    ),
  ]);

  const buckets = buildUniverseBuckets(codex);
  const bucket = buckets.find((b) => b.id === rec.universeId);
  if (!bucket) {
    throw new Error(`Não há mais nós disponíveis em ${rec.universeTitle}.`);
  }

  const usedInThisCon = new Set(rec.stars.map((s) => s.sagaId).filter(Boolean) as string[]);
  const usedInOtherCons = new Set<string>();
  for (const r of galaxyRes.rows || []) {
    if (Number(r.id) === rec.id) continue;
    const arr = Array.isArray(r.stars_json) ? r.stars_json : [];
    for (const st of arr) {
      if (st?.sagaId) usedInOtherCons.add(String(st.sagaId));
    }
  }

  const availableSagas = bucket.pendingSagas.filter(
    (s) => !usedInThisCon.has(s.id) && !usedInOtherCons.has(s.id)
  );
  if (availableSagas.length === 0) {
    throw new Error(
      `Não há mais nós pendentes disponíveis dentro de ${rec.universeTitle} para trocar esta estrela!`
    );
  }

  let pickedSaga: UniverseSagaStatus | undefined;
  if (params.targetSagaId) {
    pickedSaga = availableSagas.find((s) => s.id === params.targetSagaId);
    if (!pickedSaga) {
      throw new Error('O nó selecionado não está mais disponível neste universo.');
    }
  } else {
    pickedSaga = availableSagas[Math.floor(Math.random() * availableSagas.length)];
  }

  const nextMovie = [...pickedSaga.movies]
    .filter((m) => !m.watched)
    .sort((a, b) => a.order - b.order)[0];
  if (!nextMovie) {
    throw new Error('O nó escolhido não possui filmes pendentes restantes.');
  }

  const nextStars = rec.stars.map((s) =>
    s.nodeIndex === star.nodeIndex
      ? {
          ...s,
          sagaId: pickedSaga!.id,
          sagaTitle: pickedSaga!.title,
          sagaIcon: pickedSaga!.icon,
          order: nextMovie.order,
          totalInSaga: pickedSaga!.totalCount,
          watchedInSaga: pickedSaga!.watchedCount,
          title: nextMovie.title,
          originalTitle: nextMovie.originalTitle || null,
          year: nextMovie.year,
          posterUrl: nextMovie.posterUrl || null,
          catalogWatched: false,
          readyToClaim: false,
          simulatedReady: false,
        }
      : s
  );

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET stars_json = $2::jsonb
     WHERE id = $1
     RETURNING *`,
    [rec.id, JSON.stringify(nextStars)]
  );

  await query(
    `UPDATE observatory_astral_wallet
     SET star_swap_tokens_remaining = GREATEST(0, COALESCE(star_swap_tokens_remaining, 0) - 1),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = 1`
  );

  const updatedConstellation = mapConstellationRow(upd.rows[0]);
  return {
    updatedConstellation,
    swappedFromTitle: star.title || star.starName,
    swappedToTitle: nextMovie.title,
    message: `✨ Centelha Estelar trocou "${star.title}" por "${nextMovie.title}" (${pickedSaga.title})!`,
  };
}

export async function harvestObservatoryStar(params: {
  constellationId: number;
  nodeIndex: number;
}): Promise<{
  updatedConstellation: SkyConstellationRecord;
  xpAwarded: number;
  goldAwarded: number;
  completedConstellation: boolean;
  constellationRewardLabel: string | null;
  constellationBonusXp: number;
  constellationBonusGold: number;
  mirrorLitStarTitle: string | null;
}> {
  await ensureObservatoryTables();
  const res = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    params.constellationId,
  ]);
  const row = res.rows[0];
  if (!row) throw new Error('Constelação não encontrada no céu.');

  const rec = mapConstellationRow(row);
  const targetStar = rec.stars.find(
    (s) => s.nodeIndex === Number(params.nodeIndex) && s.role === 'movie'
  );
  if (!targetStar) throw new Error('Estrela não encontrada nesta constelação.');
  if (targetStar.watched) throw new Error('Esta estrela já foi colhida no céu.');
  if (!targetStar.readyToClaim && !targetStar.catalogWatched) {
    throw new Error('Catalogar/assistir a este filme primeiro para liberar a colheita desta estrela!');
  }

  const unlitBefore = rec.stars.filter((s) => s.role === 'movie' && !s.watched);
  const isTarget =
    rec.templateId === 'sagittarius' &&
    rec.powerState?.targetNodeIndex === targetStar.nodeIndex;
  const isLastRemaining = unlitBefore.length === 1;

  const bd = computeStarRewardBreakdown({
    totalInSaga: targetStar.totalInSaga,
    galaxyNumber: rec.galaxyNumber,
    templateId: rec.templateId,
    isTargetStar: isTarget,
    isLastRemainingStar: isLastRemaining,
  });

  const nowIso = new Date().toISOString();
  let mirrorLitStarTitle: string | null = null;
  let nextPowerState: ConstellationPowerState = { ...(rec.powerState || {}) };

  let nextStars = rec.stars.map((s) =>
    s.nodeIndex === targetStar.nodeIndex
      ? {
          ...s,
          watched: true,
          harvested: true,
          readyToClaim: false,
          xpAwarded: bd.totalXp,
          goldAwarded: bd.totalGold,
          harvestedAt: nowIso,
        }
      : s
  );

  // Poder ♊ Gêmeos: 1ª estrela pendente colhida ilumina automaticamente 1 estrela gêmea sem marcar o 2º filme
  if (rec.templateId === 'gemini' && !nextPowerState.mirrorUsed) {
    const candidates = nextStars.filter(
      (s) => s.role === 'movie' && !s.watched && s.nodeIndex !== targetStar.nodeIndex
    );
    const preferredMirror = candidates.find((s) => !s.readyToClaim) || candidates[0];
    if (preferredMirror) {
      mirrorLitStarTitle = preferredMirror.title || preferredMirror.starName;
      nextPowerState.mirrorUsed = true;
      nextPowerState.mirroredNodeIndex = preferredMirror.nodeIndex;
      nextStars = nextStars.map((s) =>
        s.nodeIndex === preferredMirror.nodeIndex
          ? {
              ...s,
              watched: true,
              gemMirrorLit: true,
              readyToClaim: false,
              xpAwarded: 0,
              goldAwarded: 0,
              harvestedAt: nowIso,
            }
          : s
      );
    }
  }

  const starEvent = await recordObservatoryRewardEvent({
    eventKind: 'star_harvest',
    galaxyNumber: rec.galaxyNumber,
    constellationId: rec.id,
    starNodeIndex: targetStar.nodeIndex,
    title: targetStar.title || `${rec.symbol} ${rec.name}`,
    baseXp: bd.baseXp,
    powerXp: bd.powerXp,
    galaxyBonusXp: bd.galaxyBonusXp,
    xpAwarded: bd.totalXp,
    baseGold: bd.baseGold,
    powerGold: bd.powerGold,
    galaxyBonusGold: bd.galaxyBonusGold,
    goldAwarded: bd.totalGold,
    powerRewardLabel: bd.note,
    isLab: false,
  });

  if (starEvent.goldAwarded !== bd.totalGold) {
    nextStars = nextStars.map((s) =>
      s.nodeIndex === targetStar.nodeIndex ? { ...s, goldAwarded: starEvent.goldAwarded } : s
    );
  }

  const pendingAfter = nextStars.filter((s) => s.role === 'movie');
  const allLitAfter = pendingAfter.length > 0 && pendingAfter.every((s) => s.watched);
  const nextStatus = allLitAfter ? 'illuminated' : 'active';

  let constellationRewardLabel: string | null = null;
  let constellationBonusXp = 0;
  let constellationBonusGold = 0;

  if (allLitAfter) {
    const comp = await applyConstellationCompletionRewards({
      rec,
      stars: nextStars,
      powerState: nextPowerState,
      isLab: false,
    });
    nextPowerState = comp.powerState;
    constellationRewardLabel = comp.rewardLabel;
    constellationBonusXp = comp.bonusXp;
    constellationBonusGold = comp.bonusGold;
  }

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET stars_json = $2::jsonb,
         power_state_json = $3::jsonb,
         status = $4,
         completed_at = CASE WHEN $5::boolean THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE NULL END
     WHERE id = $1
     RETURNING *`,
    [rec.id, JSON.stringify(nextStars), JSON.stringify(nextPowerState), nextStatus, allLitAfter]
  );

  return {
    updatedConstellation: mapConstellationRow(upd.rows[0]),
    xpAwarded: bd.totalXp,
    goldAwarded: starEvent.goldAwarded,
    completedConstellation: allLitAfter,
    constellationRewardLabel,
    constellationBonusXp,
    constellationBonusGold,
    mirrorLitStarTitle,
  };
}

export async function harvestAllReadyStars(galaxyNumber?: number | null): Promise<{
  harvestedCount: number;
  totalXpAwarded: number;
  totalGoldAwarded: number;
  completedConstellations: Array<{ id: number; name: string; symbol: string; rewardLabel: string | null; bonusXp: number }>;
}> {
  const status = await getObservatoryStatus(galaxyNumber);
  const targets =
    galaxyNumber != null ? status.readyInActiveGalaxy : status.readyToHarvestStars;
  let harvestedCount = 0;
  let totalXpAwarded = 0;
  let totalGoldAwarded = 0;
  const completedConstellations: Array<{
    id: number;
    name: string;
    symbol: string;
    rewardLabel: string | null;
    bonusXp: number;
  }> = [];

  for (const item of targets) {
    try {
      const res = await harvestObservatoryStar({
        constellationId: item.constellationId,
        nodeIndex: item.nodeIndex,
      });
      harvestedCount += 1;
      totalXpAwarded += res.xpAwarded + res.constellationBonusXp;
      totalGoldAwarded += res.goldAwarded + res.constellationBonusGold;
      if (res.completedConstellation) {
        completedConstellations.push({
          id: res.updatedConstellation.id,
          name: res.updatedConstellation.name,
          symbol: res.updatedConstellation.symbol,
          rewardLabel: res.constellationRewardLabel,
          bonusXp: res.constellationBonusXp,
        });
      }
    } catch {
      // Estrela já iluminada pelo Espelho de Gêmeos no mesmo lote
    }
  }

  return {
    harvestedCount,
    totalXpAwarded,
    totalGoldAwarded,
    completedConstellations,
  };
}

export async function useConstellationPower(params: {
  constellationId: number;
  action: 'reroll_star' | 'set_target' | 'ghost_star';
  nodeIndex: number;
}): Promise<{
  updatedConstellation: SkyConstellationRecord;
  message: string;
  completedConstellation: boolean;
  constellationRewardLabel: string | null;
  constellationBonusXp: number;
}> {
  await ensureObservatoryTables();
  const res = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    params.constellationId,
  ]);
  const row = res.rows[0];
  if (!row) throw new Error('Constelação não encontrada.');

  const rec = mapConstellationRow(row);
  const star = rec.stars.find(
    (s) => s.nodeIndex === Number(params.nodeIndex) && s.role === 'movie'
  );
  if (!star) throw new Error('Selecione uma estrela pendente válida.');
  if (star.watched) throw new Error('Essa estrela já está iluminada.');

  let nextStars = [...rec.stars];
  let nextPowerState: ConstellationPowerState = { ...(rec.powerState || {}) };
  let message = '';

  if (params.action === 'set_target') {
    if (rec.templateId !== 'sagittarius') {
      throw new Error('Apenas ♐ Sagitário pode marcar Alvo Astral (3× XP / 2× Ouro).');
    }
    nextPowerState.targetNodeIndex = star.nodeIndex;
    message = `🏹 "${star.title}" marcada como Alvo Astral (3× XP e 2× Ouro na colheita)!`;
  } else if (params.action === 'ghost_star') {
    if (rec.templateId !== 'pegasus') {
      throw new Error('Apenas 🪽 Pégaso possui o Ritual da Estrela Fantasma.');
    }
    if (nextPowerState.ghostUsed) {
      throw new Error('O Ritual da Estrela Fantasma de Pégaso já foi utilizado nesta constelação.');
    }
    if (star.readyToClaim || star.catalogWatched) {
      throw new Error('Este filme já está no catálogo — colha a estrela normalmente para receber XP e Ouro!');
    }
    const nowIso = new Date().toISOString();
    nextPowerState.ghostUsed = true;
    nextPowerState.ghostNodeIndex = star.nodeIndex;
    nextStars = nextStars.map((s) =>
      s.nodeIndex === star.nodeIndex
        ? {
            ...s,
            watched: true,
            ghostSkipped: true,
            catalogWatched: false,
            readyToClaim: false,
            xpAwarded: 0,
            goldAwarded: 0,
            harvestedAt: nowIso,
          }
        : s
    );
    message = `🪽 Estrela Fantasma ativada em "${star.title}"! Iluminada em Pégaso (0 XP / 0 🪙) e filme mantido livre no catálogo.`;
  } else if (params.action === 'reroll_star') {
    if (rec.templateId !== 'cygnus') {
      throw new Error('Apenas 🦢 Cisne possui Asa de Troca (Re-sorteio Estelar).');
    }
    if (nextPowerState.rerollUsed) {
      throw new Error('O Re-sorteio Estelar de Cisne já foi usado nesta constelação.');
    }
    if (star.readyToClaim || star.catalogWatched) {
      throw new Error('Esta estrela já está pronta para colheita — não é possível re-sortear.');
    }

    const codex = await evaluateAndBuildUniverseCodex({ persist: false });
    const buckets = buildUniverseBuckets(codex);
    const currentSagaIds = new Set(rec.stars.map((s) => s.sagaId).filter(Boolean) as string[]);
    const curBucket = buckets.find((b) => b.id === rec.universeId);
    let pool = (curBucket?.pendingSagas || []).filter((s) => !currentSagaIds.has(s.id));
    if (pool.length === 0) {
      pool = codex.sagas.filter((s) => !s.isCompleted && !currentSagaIds.has(s.id));
    }
    if (pool.length === 0) {
      throw new Error('Não há outro subconjunto pendente disponível para re-sorteio no momento.');
    }
    const pickedSaga = pool[Math.floor(Math.random() * pool.length)];
    const nextMovie = [...pickedSaga.movies].filter((m) => !m.watched).sort((a, b) => a.order - b.order)[0];
    if (!nextMovie) {
      throw new Error('Nenhum filme pendente encontrado para substituir esta estrela.');
    }

    nextPowerState.rerollUsed = true;
    nextPowerState.rerolledFromTitle = star.title;
    nextStars = nextStars.map((s) =>
      s.nodeIndex === star.nodeIndex
        ? {
            ...s,
            sagaId: pickedSaga.id,
            sagaTitle: pickedSaga.title,
            sagaIcon: pickedSaga.icon,
            order: nextMovie.order,
            totalInSaga: pickedSaga.totalCount,
            watchedInSaga: pickedSaga.watchedCount,
            title: nextMovie.title,
            originalTitle: nextMovie.originalTitle || null,
            year: nextMovie.year,
            posterUrl: nextMovie.posterUrl || null,
            catalogWatched: false,
            readyToClaim: false,
          }
        : s
    );
    message = `🦢 Asa de Troca: "${star.title}" substituída por "${nextMovie.title}"!`;
  }

  const pendingAfter = nextStars.filter((s) => s.role === 'movie');
  const allLitAfter = pendingAfter.length > 0 && pendingAfter.every((s) => s.watched);
  const nextStatus = allLitAfter ? 'illuminated' : 'active';

  let constellationRewardLabel: string | null = null;
  let constellationBonusXp = 0;

  if (allLitAfter) {
    const comp = await applyConstellationCompletionRewards({
      rec,
      stars: nextStars,
      powerState: nextPowerState,
      isLab: false,
    });
    nextPowerState = comp.powerState;
    constellationRewardLabel = comp.rewardLabel;
    constellationBonusXp = comp.bonusXp;
  }

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET stars_json = $2::jsonb,
         power_state_json = $3::jsonb,
         status = $4,
         completed_at = CASE WHEN $5::boolean THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE NULL END
     WHERE id = $1
     RETURNING *`,
    [rec.id, JSON.stringify(nextStars), JSON.stringify(nextPowerState), nextStatus, allLitAfter]
  );

  return {
    updatedConstellation: mapConstellationRow(upd.rows[0]),
    message,
    completedConstellation: allLitAfter,
    constellationRewardLabel,
    constellationBonusXp,
  };
}

export async function openNextGalaxy(params: { forceLab?: boolean } = {}): Promise<{
  openedGalaxyNumber: number;
  portalXpAwarded: number;
  portalGoldAwarded: number;
}> {
  const status = await getObservatoryStatus();
  const curNum = status.highestGalaxyNumber;
  const curProg = buildGalaxyProgressionSummary(
    curNum,
    (await query(
      `SELECT * FROM observatory_sky_constellations WHERE galaxy_number = $1 ORDER BY id ASC`,
      [curNum]
    )).rows.map(mapConstellationRow),
    curNum
  );

  if (!params.forceLab && !curProg.canOpenNextGalaxy) {
    throw new Error(
      `Portal Intergaláctico ainda selado! Preencha ${MAX_CONSTELLATIONS_PER_GALAXY}/10 constelações e ilumine ${curProg.portalTargetIlluminated}/10 (ou ${curProg.portalMoviesPctTarget}% dos filmes) na Galáxia ${curNum}.`
    );
  }

  let portalXpAwarded = 0;
  let portalGoldAwarded = 0;

  const galRes = await query(`SELECT portal_claimed FROM observatory_galaxies WHERE galaxy_number = $1`, [
    curNum,
  ]);
  const alreadyClaimed = Boolean(galRes.rows[0]?.portal_claimed);

  if (!params.forceLab && !alreadyClaimed) {
    const theme = resolveGalaxyTheme(curNum);
    const passivePct = Math.max(0, Number(theme.passiveXpPct || 0));
    const gBonusXp = passivePct > 0 ? Math.max(1, Math.round(theme.xpReward * (passivePct / 100))) : 0;
    const gBonusGold = passivePct > 0 ? Math.max(1, Math.round(theme.goldReward * (passivePct / 100))) : 0;
    portalXpAwarded = theme.xpReward + gBonusXp;
    const recordedPortal = await recordObservatoryRewardEvent({
      eventKind: 'portal_unlock',
      galaxyNumber: curNum,
      title: `Portal Galáxia ${curNum} (${theme.titleSuffix})`,
      baseXp: theme.xpReward,
      powerXp: 0,
      galaxyBonusXp: gBonusXp,
      xpAwarded: portalXpAwarded,
      baseGold: theme.goldReward,
      powerGold: 0,
      galaxyBonusGold: gBonusGold,
      goldAwarded: theme.goldReward + gBonusGold,
      powerRewardLabel: `🚀 Portal aberto para Galáxia ${curNum + 1}`,
      isLab: false,
    });
    portalGoldAwarded = recordedPortal.goldAwarded;
  }

  const nextNum = curNum + 1;
  await query(
    `UPDATE observatory_galaxies
     SET status = 'completed',
         portal_claimed = TRUE,
         completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP)
     WHERE galaxy_number = $1`,
    [curNum]
  );
  await ensureGalaxyRow(nextNum);

  return { openedGalaxyNumber: nextNum, portalXpAwarded, portalGoldAwarded };
}

export async function simulateLightStar(params: {
  constellationId: number;
  nodeIndex?: number | null;
}): Promise<SkyConstellationRecord> {
  await ensureObservatoryTables();
  const res = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    params.constellationId,
  ]);
  const row = res.rows[0];
  if (!row) throw new Error('Constelação não encontrada no céu.');

  const rec = mapConstellationRow(row);
  let targetIndex = params.nodeIndex;
  if (targetIndex == null) {
    const firstUnlit = rec.stars.find((s) => s.role === 'movie' && !s.watched);
    if (!firstUnlit) throw new Error('Todas as estrelas pendentes desta constelação já estão acesas!');
    targetIndex = firstUnlit.nodeIndex;
  }

  const nextStars = rec.stars.map((s) =>
    s.nodeIndex === targetIndex && s.role === 'movie'
      ? { ...s, watched: true, readyToClaim: false, simulated: true }
      : s
  );

  const pendingStars = nextStars.filter((s) => s.role === 'movie');
  const allLit = pendingStars.length > 0 && pendingStars.every((s) => s.watched);
  const nextStatus = allLit ? 'illuminated' : 'active';
  let nextPowerState = { ...(rec.powerState || {}) };
  if (allLit) {
    const comp = await applyConstellationCompletionRewards({
      rec,
      stars: nextStars,
      powerState: nextPowerState,
      isLab: true,
    });
    nextPowerState = comp.powerState;
  }

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET stars_json = $2::jsonb,
         power_state_json = $3::jsonb,
         status = $4,
         completed_at = CASE WHEN $5::boolean THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE NULL END
     WHERE id = $1
     RETURNING *`,
    [rec.id, JSON.stringify(nextStars), JSON.stringify(nextPowerState), nextStatus, allLit]
  );

  return mapConstellationRow(upd.rows[0]);
}

export async function labMarkStarReady(params: {
  constellationId: number;
  nodeIndex?: number | null;
}): Promise<SkyConstellationRecord> {
  await ensureObservatoryTables();
  const res = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    params.constellationId,
  ]);
  const row = res.rows[0];
  if (!row) throw new Error('Constelação não encontrada.');

  const rec = mapConstellationRow(row);
  let targetIndex = params.nodeIndex;
  if (targetIndex == null) {
    const candidate = rec.stars.find((s) => s.role === 'movie' && !s.watched && !s.readyToClaim);
    if (!candidate) throw new Error('Nenhuma estrela pendente elegível para simular pronta!');
    targetIndex = candidate.nodeIndex;
  }

  const nextStars = rec.stars.map((s) =>
    s.nodeIndex === targetIndex && s.role === 'movie'
      ? { ...s, catalogWatched: true, readyToClaim: true, simulatedReady: true }
      : s
  );

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET stars_json = $2::jsonb
     WHERE id = $1
     RETURNING *`,
    [rec.id, JSON.stringify(nextStars)]
  );

  return mapConstellationRow(upd.rows[0]);
}

export async function labIlluminateConstellation(constellationId: number): Promise<SkyConstellationRecord> {
  await ensureObservatoryTables();
  const res = await query(`SELECT * FROM observatory_sky_constellations WHERE id = $1`, [
    constellationId,
  ]);
  const row = res.rows[0];
  if (!row) throw new Error('Constelação não encontrada.');

  const rec = mapConstellationRow(row);
  const nextStars = rec.stars.map((s) =>
    s.role === 'movie' ? { ...s, watched: true, readyToClaim: false, simulated: true } : s
  );

  const comp = await applyConstellationCompletionRewards({
    rec,
    stars: nextStars,
    powerState: rec.powerState,
    isLab: true,
  });

  const upd = await query(
    `UPDATE observatory_sky_constellations
     SET stars_json = $2::jsonb,
         power_state_json = $3::jsonb,
         status = 'illuminated',
         completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP)
     WHERE id = $1
     RETURNING *`,
    [rec.id, JSON.stringify(nextStars), JSON.stringify(comp.powerState)]
  );

  return mapConstellationRow(upd.rows[0]);
}

export async function labPreparePortalForGalaxy(galaxyNumber: number): Promise<{
  generatedCount: number;
  illuminatedCount: number;
}> {
  await ensureObservatoryTables();
  let generatedCount = 0;

  let status = await getObservatoryStatus(galaxyNumber);
  while (status.constellations.length < MAX_CONSTELLATIONS_PER_GALAXY) {
    await generateSkyConstellation({
      galaxyNumber,
      bypassLock: true,
    });
    generatedCount += 1;
    status = await getObservatoryStatus(galaxyNumber);
  }

  const targetIlluminated = resolveGalaxyTheme(galaxyNumber).portalTargetIlluminated;
  let illuminatedCount = status.constellations.filter((c) => c.status === 'illuminated').length;
  for (const con of status.constellations) {
    if (illuminatedCount >= targetIlluminated) break;
    if (con.status !== 'illuminated') {
      await labIlluminateConstellation(con.id);
      illuminatedCount += 1;
    }
  }

  return { generatedCount, illuminatedCount };
}

export async function deleteSkyConstellation(constellationId: number): Promise<void> {
  await ensureObservatoryTables();
  await query(`DELETE FROM observatory_sky_constellations WHERE id = $1`, [constellationId]);
}

export async function clearObservatorySky(params: { galaxyNumber?: number | null; all?: boolean } = {}): Promise<void> {
  await ensureObservatoryTables();
  await query(`DELETE FROM observatory_reward_events WHERE is_lab = TRUE`);
  if (params.all || !params.galaxyNumber) {
    await query(`DELETE FROM observatory_sky_constellations`);
    await query(`DELETE FROM observatory_galaxies`);
    await ensureGalaxyRow(1);
  } else {
    await query(`DELETE FROM observatory_sky_constellations WHERE galaxy_number = $1`, [
      params.galaxyNumber,
    ]);
    await query(
      `UPDATE observatory_galaxies SET bonus_unlock_stars = 0 WHERE galaxy_number = $1`,
      [params.galaxyNumber]
    );
  }
}
