import { resolveBackendAssetUrl } from './apiConfig';

// Acabamentos oficiais aprovados para Bronze (15% = Opção 2) e Prata (30% = Opção 2)
export const OFFICIAL_BRONZE_ID = 'bronze_forjado';
export const OFFICIAL_SILVER_ID = 'prata_platina';

const FIXED_TIER_THEMES = {
  carving: {
    key: 'carving',
    shortTag: 'BLOQUEADA',
    label: 'Em Progresso',
    icon: '🔒',
    pctHint: '0%–14%',
    accentHex: '#a1a1aa',
    frameBackground: 'linear-gradient(135deg, #3f3f46, #27272a 50%, #52525b)',
    innerTrimColor: 'rgba(161, 161, 170, 0.25)',
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.55)',
    badgeStyle: {
      backgroundColor: 'rgba(63, 63, 70, 0.85)',
      borderColor: 'rgba(161, 161, 170, 0.5)',
      color: '#e4e4e7',
    },
    metallicType: 'matte',
  },
  bronze: {
    key: 'bronze',
    shortTag: 'BRONZE FORJADO',
    label: 'Teste de Elenco',
    icon: '🎟️',
    pctHint: '15%+',
    accentHex: '#f59e0b',
    frameBackground: 'linear-gradient(135deg, #78350f, #ea580c 26%, #fdba74 50%, #b45309 76%, #451a03)',
    innerTrimColor: 'rgba(253, 186, 116, 0.65)',
    boxShadow: '0 10px 30px rgba(234, 88, 12, 0.38)',
    badgeStyle: {
      backgroundColor: 'rgba(154, 52, 18, 0.92)',
      borderColor: 'rgba(253, 186, 116, 0.8)',
      color: '#ffedd5',
    },
    metallicType: OFFICIAL_BRONZE_ID,
  },
  silver: {
    key: 'silver',
    shortTag: 'PLATINA GLINT',
    label: 'Rouba-Cena',
    icon: '🎬',
    pctHint: '30%+',
    accentHex: '#e0f2fe',
    frameBackground: 'linear-gradient(135deg, #334155, #bae6fd 26%, #ffffff 50%, #cbd5e1 74%, #1e293b)',
    innerTrimColor: 'rgba(224, 242, 254, 0.8)',
    boxShadow: '0 10px 30px rgba(186, 230, 253, 0.34)',
    badgeStyle: {
      backgroundColor: 'rgba(30, 41, 59, 0.92)',
      borderColor: '#e0f2fe',
      color: '#ffffff',
    },
    metallicType: OFFICIAL_SILVER_ID,
  },
  epic: {
    key: 'epic',
    shortTag: 'AURORA BOREAL',
    label: 'Queridinho dos Holofotes',
    icon: '🌌',
    pctHint: '45%+',
    accentHex: '#34d399',
    frameBackground: 'linear-gradient(135deg, #064e3b, #34d399 28%, #22d3ee 54%, #a855f7 80%, #022c22)',
    innerTrimColor: 'rgba(110, 231, 183, 0.82)',
    boxShadow: '0 12px 34px rgba(52, 211, 153, 0.42)',
    badgeStyle: {
      backgroundColor: 'rgba(6, 78, 59, 0.94)',
      borderColor: '#6ee7b7',
      color: '#ecfdf5',
    },
    metallicType: 'aurora_wave',
  },
  gold: {
    key: 'gold',
    shortTag: 'OURO LÍQUIDO 24K',
    label: 'Estrela na Calçada',
    icon: '🏆',
    pctHint: '60%+',
    accentHex: '#facc15',
    frameBackground:
      'linear-gradient(135deg, #713f12, #fde047 22%, #fef9c3 46%, #ca8a04 68%, #facc15 88%, #78350f)',
    innerTrimColor: 'rgba(254, 240, 138, 0.9)',
    boxShadow: '0 12px 34px rgba(250, 204, 21, 0.45)',
    badgeStyle: {
      backgroundColor: 'rgba(113, 63, 18, 0.94)',
      borderColor: 'rgba(254, 240, 138, 0.95)',
      color: '#fef9c3',
    },
    metallicType: 'liquid_gold',
  },
  mythic: {
    key: 'mythic',
    shortTag: 'CYBER SCANLINE',
    label: 'Lenda Viva do Set',
    icon: '📟',
    pctHint: '75%+',
    accentHex: '#22d3ee',
    frameBackground: 'linear-gradient(135deg, #083344, #22d3ee 25%, #f43f5e 52%, #a855f7 78%, #09090b)',
    innerTrimColor: 'rgba(34, 211, 238, 0.85)',
    boxShadow: '0 12px 36px rgba(34, 211, 238, 0.44)',
    badgeStyle: {
      backgroundColor: 'rgba(8, 51, 68, 0.94)',
      borderColor: '#22d3ee',
      color: '#cffafe',
    },
    metallicType: 'cyber_glitch',
  },
  diamond: {
    key: 'diamond',
    shortTag: 'CRACKED ICE PRISM',
    label: 'Imortal da Sétima Arte',
    icon: '💎',
    pctHint: '90%+',
    accentHex: '#38bdf8',
    frameBackground: 'linear-gradient(125deg, #38bdf8, #e0f2fe 24%, #a855f7 52%, #f43f5e 76%, #38bdf8)',
    innerTrimColor: 'rgba(186, 230, 253, 0.95)',
    boxShadow: '0 14px 40px rgba(56, 189, 248, 0.48)',
    badgeStyle: {
      backgroundColor: 'rgba(12, 74, 110, 0.92)',
      borderColor: '#7dd3fc',
      color: '#e0f2fe',
    },
    metallicType: 'cracked_ice',
  },
};

export const RISING_STAR_RANK_X_TOOLTIP =
  'Estrela em Ascensão (Rank X → X+ → X++): diretores com teto enxuto de até 7 filmes na carreira. 40% (Rank X): libera a figurinha, Frase de Set, 1ª Curiosidade e Foto Própria (+70 XP). 80% (Rank X+): libera os marcos de 60% & 80% (Manias de Set, Curiosidades #2–#3 e Obra-Prima, +150 XP). 100% (Rank X++): libera o Cânone Total (Show de Cartazes e 10 Auras, +125 XP).';

export const RISING_STAR_THEME = {
  id: 'rising_5_titanium_hud',
  key: 'rising',
  shortTag: 'ESTRELA EM ASCENSÃO',
  label: 'Estrela em Ascensão (≤ 7 filmes)',
  name: 'Visor IMAX Titânio & Safira',
  badge: 'Visor IMAX',
  icon: '🌟',
  pctHint: '40% / 80% / 100% • Rank X → X++',
  accentHex: '#38bdf8',
  frameBackground:
    'linear-gradient(135deg, #09090b 0%, #38bdf8 26%, #f8fafc 50%, #818cf8 74%, #09090b 100%)',
  innerTrimColor: 'rgba(186, 230, 253, 0.9)',
  boxShadow: '0 12px 30px -6px rgba(56, 189, 248, 0.52), 0 0 24px rgba(129, 140, 248, 0.35)',
  badgeStyle: {
    backgroundColor: 'rgba(9, 9, 11, 0.92)',
    color: '#e0f2fe',
    borderColor: '#38bdf8',
  },
  metallicType: 'rising_titanium_hud',
  film35mmStyle: 'reel_scroll',
  filmTrackBg: 'rgba(9, 9, 11, 0.95)',
  filmHoleColor: 'rgba(224, 242, 254, 0.8)',
  filmCode: 'IMAX CAM',
};

export const RISING_STAR_STAGE_THEMES = {
  silver: {
    ...RISING_STAR_THEME,
    key: 'silver',
    shortTag: 'RANK X • 40%',
    label: 'Estágio 1 • Rank X',
    icon: '🌟',
    pctHint: '40%+',
    accentHex: '#38bdf8',
    filmCode: 'IMAX • X',
  },
  mythic: {
    ...RISING_STAR_THEME,
    key: 'mythic',
    shortTag: 'RANK X+ • 80%',
    label: 'Estágio 2 • Rank X+',
    icon: '⚡',
    pctHint: '80%+',
    accentHex: '#818cf8',
    frameBackground:
      'linear-gradient(135deg, #09090b 0%, #6366f1 24%, #e0e7ff 50%, #ec4899 76%, #09090b 100%)',
    innerTrimColor: 'rgba(165, 180, 252, 0.95)',
    boxShadow: '0 14px 36px -6px rgba(99, 102, 241, 0.56), 0 0 28px rgba(236, 72, 153, 0.34)',
    badgeStyle: {
      backgroundColor: 'rgba(30, 27, 75, 0.94)',
      color: '#e0e7ff',
      borderColor: '#818cf8',
    },
    filmCode: 'IMAX • X+',
  },
  diamond: {
    ...RISING_STAR_THEME,
    key: 'diamond',
    shortTag: 'RANK X++ • 100%',
    label: 'Estágio 3 • Rank X++',
    icon: '👑',
    pctHint: '100%',
    accentHex: '#fde047',
    frameBackground:
      'linear-gradient(135deg, #09090b 0%, #38bdf8 22%, #ffffff 48%, #fde047 74%, #1e1b4b 100%)',
    innerTrimColor: 'rgba(254, 240, 138, 0.96)',
    boxShadow: '0 14px 42px rgba(255, 255, 255, 0.42), 0 0 32px rgba(250, 204, 21, 0.42)',
    badgeStyle: {
      backgroundColor: 'rgba(15, 23, 42, 0.94)',
      color: '#fef9c3',
      borderColor: '#fde047',
    },
    filmCode: 'IMAX • X++',
  },
};

export function getRisingStarTheme(tierKey) {
  if (!tierKey || tierKey === 'carving' || tierKey === 'cement') {
    return {
      ...DIRECTOR_TIER_THEMES.carving,
      pctHint: '0%–39%',
      label: 'Estrela em Ascensão (Bloqueada)',
    };
  }
  if (tierKey === 'diamond') return RISING_STAR_STAGE_THEMES.diamond;
  if (tierKey === 'mythic' || tierKey === 'gold') return RISING_STAR_STAGE_THEMES.mythic;
  return RISING_STAR_STAGE_THEMES.silver;
}

export const DIRECTOR_TIER_THEMES = {
  carving: {
    ...FIXED_TIER_THEMES.carving,
    label: 'Claquete Fechada',
    pctHint: '0%–19%',
    film35mmStyle: 'classic',
    filmCode: 'BLOQUEADA',
  },
  bronze: {
    key: 'bronze',
    shortTag: 'TAKE 1 • CLAQUETE',
    label: 'Take 1: Claquete Inicial',
    icon: '🎬',
    pctHint: '20%+',
    accentHex: '#fbbf24',
    frameBackground:
      'linear-gradient(135deg, #713f12 0%, #d97706 25%, #fde68a 50%, #b45309 75%, #451a03 100%)',
    innerTrimColor: 'rgba(253, 224, 71, 0.72)',
    boxShadow: '0 10px 30px rgba(245, 158, 11, 0.42)',
    badgeStyle: FIXED_TIER_THEMES.bronze.badgeStyle,
    metallicType: 'film35_scrolling_ember',
    film35mmStyle: 'reel_scroll',
    filmTrackBg: 'rgba(24, 14, 5, 0.76)',
    filmHoleColor: 'rgba(253, 230, 138, 0.48)',
    filmCode: '24FPS',
  },
  silver: {
    key: 'silver',
    shortTag: 'TAKE 2 • CORTE DO DIRETOR',
    label: 'Take 2: Corte do Diretor',
    icon: '✂️',
    pctHint: '40%+',
    accentHex: '#7dd3fc',
    frameBackground:
      'linear-gradient(135deg, #0f172a 0%, #38bdf8 26%, #e0f2fe 50%, #64748b 76%, #0f172a 100%)',
    innerTrimColor: 'rgba(125, 211, 252, 0.85)',
    boxShadow: '0 12px 32px rgba(56, 189, 248, 0.34)',
    badgeStyle: FIXED_TIER_THEMES.silver.badgeStyle,
    metallicType: 'film35_moviola_cut',
    film35mmStyle: 'reel_scroll',
    filmTrackBg: 'rgba(15, 23, 42, 0.8)',
    filmHoleColor: 'rgba(125, 211, 252, 0.62)',
    filmCode: 'MOVIOLA',
  },
  gold: {
    key: 'gold',
    shortTag: 'TAKE 3 • DNA AUTORAL',
    label: 'Take 3: DNA Autoral & Manias',
    icon: '🎯',
    pctHint: '60%+',
    accentHex: '#fbbf24',
    frameBackground:
      'linear-gradient(135deg, #1c1917 0%, #b45309 22%, #fde047 50%, #f59e0b 78%, #1c1917 100%)',
    innerTrimColor: 'rgba(253, 224, 71, 0.88)',
    boxShadow: '0 12px 34px rgba(234, 179, 8, 0.5)',
    badgeStyle: FIXED_TIER_THEMES.gold.badgeStyle,
    metallicType: 'film35_gala_confetti',
    film35mmStyle: 'reel_scroll',
    filmTrackBg: 'rgba(12, 10, 9, 0.84)',
    filmHoleColor: 'rgba(250, 204, 21, 0.72)',
    filmCode: 'PREMIERE',
  },
  mythic: {
    key: 'mythic',
    shortTag: 'TAKE 4 • SESSÃO DE GALA',
    label: 'Take 4: Sessão de Gala',
    icon: '🎞️',
    pctHint: '80%+',
    accentHex: '#fb7185',
    frameBackground:
      'linear-gradient(135deg, #4c0519 0%, #e11d48 28%, #fbbf24 52%, #7e22ce 78%, #1f030d 100%)',
    innerTrimColor: 'rgba(251, 113, 133, 0.88)',
    boxShadow: '0 14px 38px rgba(225, 29, 72, 0.46)',
    badgeStyle: {
      backgroundColor: 'rgba(76, 5, 25, 0.94)',
      borderColor: '#fb7185',
      color: '#ffe4e6',
    },
    metallicType: 'film35_premiere_flash',
    film35mmStyle: 'reel_scroll',
    filmTrackBg: 'rgba(24, 3, 10, 0.84)',
    filmHoleColor: 'rgba(251, 113, 133, 0.78)',
    filmCode: 'GALA',
  },
  diamond: {
    key: 'diamond',
    shortTag: 'TAKE 5 • CÂNONE ABSOLUTO',
    label: 'Take 5: Cânone Absoluto',
    icon: '🌟',
    pctHint: '90%+',
    accentHex: '#fde047',
    frameBackground:
      'linear-gradient(135deg, #0f172a 0%, #38bdf8 22%, #ffffff 48%, #fde047 72%, #1e1b4b 100%)',
    innerTrimColor: 'rgba(255, 255, 255, 0.96)',
    boxShadow: '0 14px 42px rgba(255, 255, 255, 0.42), 0 0 32px rgba(250, 204, 21, 0.38)',
    badgeStyle: FIXED_TIER_THEMES.diamond.badgeStyle,
    metallicType: 'film35_celestial_reel',
    film35mmStyle: 'reel_scroll',
    filmTrackBg: 'rgba(15, 23, 42, 0.78)',
    filmHoleColor: 'rgba(254, 249, 195, 0.9)',
    filmCode: 'MASTER',
  },
};

export function getThemeForTier(tierKey, isDirector = false) {
  if (isDirector) {
    return DIRECTOR_TIER_THEMES[tierKey] || DIRECTOR_TIER_THEMES.carving;
  }
  return FIXED_TIER_THEMES[tierKey] || FIXED_TIER_THEMES.carving;
}

export const STICKER_TIER_THEMES = {
  bronze: FIXED_TIER_THEMES.bronze,
  silver: FIXED_TIER_THEMES.silver,
  epic: FIXED_TIER_THEMES.epic,
  gold: FIXED_TIER_THEMES.gold,
  mythic: FIXED_TIER_THEMES.mythic,
  diamond: FIXED_TIER_THEMES.diamond,
};

export const resolveWalkMediaUrl = resolveBackendAssetUrl;

/**
 * Resolve o nome exibido na assinatura cursiva (autógrafo 90%+).
 * Em figurinhas coletivas (casais, elencos ou duplas), retorna apenas o nome
 * do integrante atualmente selecionado na carta, nunca o nome do conjunto.
 */
export function resolveWalkAutographName(star) {
  if (!star) return '';
  if (isCollectiveUnitShowcaseStar(star)) {
    return getCollectiveThemePreset(star).shortLabel || star.name || '';
  }
  if (isCoupleStar(star)) {
    const customTheme = String(star.coupleThemeSignature || '').trim();
    if (customTheme) return customTheme;
    const romanceMeta = getCoupleRomanceData(star);
    if (romanceMeta?.shortTitle) return romanceMeta.shortTitle;
    return String(star.name || '').replace(/\s*\([^)]*\)\s*/g, '').trim() || star.name;
  }
  const members = Array.isArray(star.groupMembers) ? star.groupMembers : [];
  if (members.length > 0) {
    if (star.selectedSkinUrl && Array.isArray(star.skinOptions)) {
      const matchedMemberSkin = star.skinOptions.find(
        (sk) => sk?.kind === 'member' && sk?.imageUrl === star.selectedSkinUrl
      );
      if (matchedMemberSkin?.label) {
        return matchedMemberSkin.label;
      }
    }
    if (star.featuredMemberName) {
      const matchedMember = members.find((m) => m?.name === star.featuredMemberName);
      if (matchedMember?.name) return matchedMember.name;
      return star.featuredMemberName;
    }
    if (members[0]?.name) {
      return members[0].name;
    }
  }
  return star.name || '';
}

export const IMMORTAL_AURA_LIST = [
  {
    id: 'prism',
    label: 'Prisma Cracked Ice',
    shortLabel: 'Prisma',
    requiredStars: 0,
    swatch: 'linear-gradient(135deg, #38bdf8, #a855f7, #f59e0b)',
    frameBg:
      'linear-gradient(135deg, #06b6d4 0%, #3b82f6 25%, #a855f7 50%, #f43f5e 75%, #fbbf24 100%)',
    shadow: '0 0 28px rgba(56,189,248,0.5), 0 0 42px rgba(168,85,247,0.32)',
    accent: '#38bdf8',
  },
  {
    id: 'gold',
    label: 'Ouro Real 24K',
    shortLabel: 'Ouro',
    requiredStars: 1,
    swatch: 'linear-gradient(135deg, #fef08a, #f59e0b, #b45309)',
    frameBg:
      'linear-gradient(135deg, #78350f 0%, #f59e0b 32%, #fef08a 52%, #d97706 78%, #78350f 100%)',
    shadow: '0 0 28px rgba(245,158,11,0.55), 0 0 42px rgba(254,240,138,0.28)',
    accent: '#fbbf24',
  },
  {
    id: 'ruby',
    label: 'Rubi Estelar',
    shortLabel: 'Rubi',
    requiredStars: 2,
    swatch: 'linear-gradient(135deg, #fda4af, #e11d48, #881337)',
    frameBg:
      'linear-gradient(135deg, #4c0519 0%, #e11d48 35%, #fecdd3 54%, #be123c 80%, #4c0519 100%)',
    shadow: '0 0 28px rgba(244,63,94,0.52), 0 0 42px rgba(190,18,60,0.34)',
    accent: '#fb7185',
  },
  {
    id: 'cyan',
    label: 'Ciano Glacial',
    shortLabel: 'Ciano',
    requiredStars: 3,
    swatch: 'linear-gradient(135deg, #cffafe, #06b6d4, #0369a1)',
    frameBg:
      'linear-gradient(135deg, #082f49 0%, #0284c7 30%, #a5f3fc 52%, #06b6d4 78%, #0c4a6e 100%)',
    shadow: '0 0 28px rgba(6,182,212,0.55), 0 0 42px rgba(165,243,252,0.26)',
    accent: '#22d3ee',
  },
  {
    id: 'emerald',
    label: 'Esmeralda Imperial',
    shortLabel: 'Esmeralda',
    requiredStars: 4,
    swatch: 'linear-gradient(135deg, #a7f3d0, #10b981, #064e3b)',
    frameBg:
      'linear-gradient(135deg, #022c22 0%, #10b981 30%, #a7f3d0 52%, #059669 78%, #064e3b 100%)',
    shadow: '0 0 28px rgba(16,185,129,0.55), 0 0 42px rgba(167,243,208,0.25)',
    accent: '#34d399',
  },
  {
    id: 'amethyst',
    label: 'Ametista Cósmica',
    shortLabel: 'Ametista',
    requiredStars: 5,
    swatch: 'linear-gradient(135deg, #e9d5ff, #9333ea, #3b0764)',
    frameBg:
      'linear-gradient(135deg, #2e1065 0%, #9333ea 30%, #f3e8ff 52%, #7e22ce 78%, #3b0764 100%)',
    shadow: '0 0 28px rgba(168,85,247,0.58), 0 0 42px rgba(216,180,254,0.28)',
    accent: '#c084fc',
  },
  {
    id: 'magma',
    label: 'Solar Magma',
    shortLabel: 'Magma',
    requiredStars: 6,
    swatch: 'linear-gradient(135deg, #fde047, #f97316, #9a3412)',
    frameBg:
      'linear-gradient(135deg, #431407 0%, #ea580c 30%, #fed7aa 52%, #dc2626 78%, #450a0a 100%)',
    shadow: '0 0 28px rgba(249,115,22,0.58), 0 0 42px rgba(251,146,60,0.32)',
    accent: '#fb923c',
  },
  {
    id: 'rose_neon',
    label: 'Rosa Neon Synth',
    shortLabel: 'Neon',
    requiredStars: 7,
    swatch: 'linear-gradient(135deg, #f9a8d4, #ec4899, #6366f1)',
    frameBg:
      'linear-gradient(135deg, #500724 0%, #ec4899 30%, #fbcfe8 50%, #6366f1 78%, #1e1b4b 100%)',
    shadow: '0 0 28px rgba(236,72,153,0.58), 0 0 42px rgba(99,102,241,0.34)',
    accent: '#f472b6',
  },
  {
    id: 'celestial',
    label: 'Platina Celestial',
    shortLabel: 'Celestial',
    requiredStars: 8,
    swatch: 'linear-gradient(135deg, #ffffff, #e2e8f0, #94a3b8)',
    frameBg:
      'linear-gradient(135deg, #1e293b 0%, #cbd5e1 28%, #ffffff 50%, #7dd3fc 76%, #0f172a 100%)',
    shadow: '0 0 30px rgba(255,255,255,0.52), 0 0 44px rgba(186,230,253,0.35)',
    accent: '#f8fafc',
  },
  {
    id: 'void',
    label: 'Eclipse Void',
    shortLabel: 'Eclipse',
    requiredStars: 9,
    swatch: 'linear-gradient(135deg, #18181b, #6d28d9, #fbbf24)',
    frameBg:
      'linear-gradient(135deg, #09090b 0%, #4c1d95 34%, #fde047 50%, #5b21b6 66%, #09090b 100%)',
    shadow: '0 0 32px rgba(139,92,246,0.65), 0 0 48px rgba(251,191,36,0.35)',
    accent: '#e879f9',
  },
];

export const IMMORTAL_AURA_PRESETS = Object.fromEntries(
  IMMORTAL_AURA_LIST.map((preset) => [preset.id, preset])
);

export const WALK_MILESTONE_XP = {
  15: 20,
  30: 30,
  45: 40,
  60: 55,
  75: 75,
  90: 105,
};

export const DIRECTOR_MILESTONE_XP = {
  20: 25,
  40: 45,
  60: 65,
  80: 85,
  90: 125,
};

export const RISING_STAR_MILESTONE_XP = {
  40: 70,
  80: 150,
  100: 125,
};

export const WALK_EXTRA_STAR_XP = 60;
export const WALK_FILMS_PER_EXTRA_STAR = 2;

export function computeWalkXpClient(
  percentage = 0,
  extraStars = 0,
  isDirector = false,
  isNewEraVisionary = false
) {
  let xp = 0;
  const table =
    isDirector && isNewEraVisionary
      ? RISING_STAR_MILESTONE_XP
      : isDirector
      ? DIRECTOR_MILESTONE_XP
      : WALK_MILESTONE_XP;
  for (const [th, reward] of Object.entries(table)) {
    if (percentage >= Number(th)) xp += reward;
  }
  xp += Math.max(0, Number(extraStars || 0)) * WALK_EXTRA_STAR_XP;
  return xp;
}

export function resolveWalkRpgRank(
  percentage = 0,
  extraStars = 0,
  isDirector = false,
  isNewEraVisionary = false
) {
  if (isDirector && isNewEraVisionary) {
    if (percentage >= 100) return 'X++';
    if (percentage >= 80) return 'X+';
    if (percentage >= 40) return 'X';
    return 'E';
  }
  if (percentage >= 90 && extraStars > 0) return 'SS';
  if (percentage >= 90) return 'S';
  if (isDirector) {
    if (percentage >= 80) return 'A+';
    if (percentage >= 60) return 'A';
    if (percentage >= 40) return 'B';
    if (percentage >= 20) return 'C';
    return 'E';
  }
  if (percentage >= 75) return 'A+';
  if (percentage >= 60) return 'A';
  if (percentage >= 45) return 'B';
  if (percentage >= 30) return 'C';
  if (percentage >= 15) return 'D';
  return 'E';
}

export const WALK_CAR_POINTS_BY_RANK = {
  D: 0.1,
  C: 0.2,
  B: 0.3,
  A: 0.4,
  'A+': 0.5,
  S: 0.6,
  SS: 0.7,
  X: 0.3,
  'X+': 0.5,
  'X++': 0.7,
};

export const ACTOR_RANK_ORDER = ['D', 'C', 'B', 'A', 'A+', 'S', 'SS'];
export const DIRECTOR_RANK_ORDER = ['C', 'B', 'A', 'A+', 'S', 'SS', 'X', 'X+', 'X++'];

export const WALK_RANK_DISPLAY_META = {
  E: {
    rank: 'E',
    label: 'Figurinhas Rank E',
    shortLabel: 'Rank E',
    badgeClass: 'bg-zinc-800/80 text-zinc-300 border-zinc-600/70',
    barGradient: 'from-zinc-600 to-zinc-400',
    points: 0,
    actorHint: '0%–14%',
    directorHint: '0%–19%',
  },
  D: {
    rank: 'D',
    label: 'Figurinhas Rank D',
    shortLabel: 'Rank D',
    badgeClass: 'bg-[#cd7f32]/25 text-amber-200 border-[#cd7f32]/65',
    barGradient: 'from-amber-700 to-orange-400',
    points: 0.1,
    actorHint: '15%–29%',
    directorHint: null,
  },
  C: {
    rank: 'C',
    label: 'Figurinhas Rank C',
    shortLabel: 'Rank C',
    badgeClass: 'bg-slate-400/20 text-slate-200 border-slate-300/60',
    barGradient: 'from-slate-400 to-zinc-200',
    points: 0.2,
    actorHint: '30%–44%',
    directorHint: '20%–39%',
  },
  B: {
    rank: 'B',
    label: 'Figurinhas Rank B',
    shortLabel: 'Rank B',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/65',
    barGradient: 'from-purple-500 to-fuchsia-400',
    points: 0.3,
    actorHint: '45%–59%',
    directorHint: '40%–59%',
  },
  A: {
    rank: 'A',
    label: 'Figurinhas Rank A',
    shortLabel: 'Rank A',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-400/65',
    barGradient: 'from-amber-500 to-yellow-300',
    points: 0.4,
    actorHint: '60%–74%',
    directorHint: '60%–79%',
  },
  'A+': {
    rank: 'A+',
    label: 'Figurinhas Rank A+',
    shortLabel: 'Rank A+',
    badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-400/70',
    barGradient: 'from-rose-500 to-pink-400',
    points: 0.5,
    actorHint: '75%–89%',
    directorHint: '80%–89%',
  },
  S: {
    rank: 'S',
    label: 'Figurinhas Rank S',
    shortLabel: 'Rank S',
    badgeClass: 'bg-sky-500/25 text-sky-200 border-sky-400/75',
    barGradient: 'from-sky-500 to-cyan-300',
    points: 0.6,
    actorHint: '90%+',
    directorHint: '90%+',
  },
  SS: {
    rank: 'SS',
    label: 'Figurinhas Rank SS',
    shortLabel: 'Rank SS',
    badgeClass:
      'bg-gradient-to-r from-amber-400/35 via-yellow-300/25 to-sky-400/35 text-amber-100 border-amber-300/80',
    barGradient: 'from-amber-300 via-yellow-200 to-sky-400',
    points: 0.7,
    actorHint: '90%+ ★',
    directorHint: '90%+ ★',
  },
  X: {
    rank: 'X',
    label: 'Estrela em Ascensão • Rank X',
    shortLabel: 'Rank X',
    badgeClass:
      'bg-gradient-to-r from-sky-500/35 via-indigo-500/35 to-cyan-400/35 text-sky-100 border-sky-300/85',
    barGradient: 'from-sky-400 via-indigo-400 to-cyan-300',
    points: 0.3,
    actorHint: null,
    directorHint: '≤7 filmes • 40%–79%',
  },
  'X+': {
    rank: 'X+',
    label: 'Estrela em Ascensão • Rank X+',
    shortLabel: 'Rank X+',
    badgeClass:
      'bg-gradient-to-r from-indigo-500/35 via-fuchsia-500/30 to-sky-400/35 text-indigo-100 border-indigo-300/85',
    barGradient: 'from-indigo-400 via-fuchsia-400 to-sky-300',
    points: 0.5,
    actorHint: null,
    directorHint: '≤7 filmes • 80%–99%',
  },
  'X++': {
    rank: 'X++',
    label: 'Estrela em Ascensão • Rank X++',
    shortLabel: 'Rank X++',
    badgeClass:
      'bg-gradient-to-r from-amber-400/35 via-sky-400/35 to-fuchsia-400/35 text-amber-100 border-amber-300/90',
    barGradient: 'from-amber-300 via-white to-sky-400',
    points: 0.7,
    actorHint: null,
    directorHint: '≤7 filmes • 100%',
  },
};

export function resolveWalkRpgRankFromTier(
  tierKey,
  extraStars = 0,
  isDirector = false,
  isNewEraVisionary = false
) {
  const key = String(tierKey || '').toLowerCase();
  if (!key || key === 'cement' || key === 'carving') return 'E';
  if (isDirector && isNewEraVisionary) {
    if (key === 'diamond') return 'X++';
    if (key === 'mythic' || key === 'gold') return 'X+';
    if (key === 'silver' || key === 'bronze' || key === 'epic') return 'X';
    return 'E';
  }
  if (key === 'diamond') return extraStars > 0 ? 'SS' : 'S';
  if (key === 'mythic') return 'A+';
  if (key === 'gold') return 'A';
  if (isDirector) {
    if (key === 'silver') return 'B';
    if (key === 'bronze') return 'C';
    return 'E';
  }
  if (key === 'epic') return 'B';
  if (key === 'silver') return 'C';
  if (key === 'bronze') return 'D';
  return 'E';
}

export function getWalkCarPointsForRank(rank) {
  if (!rank) return 0;
  return WALK_CAR_POINTS_BY_RANK[String(rank)] || 0;
}

export const WALK_UNLOCK_ROADMAP = [
  { pct: 15, xpReward: 15, tierKey: 'bronze', icon: '💬', title: 'Frase Marcante + Colar no Álbum', short: '15% Frase (+15 XP)' },
  { pct: 30, xpReward: 25, tierKey: 'silver', icon: '🔍', title: '1ª Curiosidade de Bastidores', short: '30% Curiosidade #1 (+25 XP)' },
  { pct: 45, xpReward: 35, tierKey: 'epic', icon: '🎨', title: '5 Skins (Fotos Reais + Upload/Link)', short: '45% 5 Skins + Foto (+35 XP)' },
  { pct: 60, xpReward: 50, tierKey: 'gold', icon: '✨', title: '2ª e 3ª Curiosidades', short: '60% Curiosidades #2–#3 (+50 XP)' },
  {
    pct: 75,
    xpReward: 70,
    tierKey: 'mythic',
    icon: '🎞️',
    title: 'Linha do Tempo Cinemática & Raio-X das Décadas',
    short: '75% Linha do Tempo (+70 XP)',
  },
  {
    pct: 90,
    xpReward: 100,
    tierKey: 'diamond',
    icon: '💎',
    title: 'Edição Assinada + 10 Auras por ★ + Obra-Prima',
    short: '90% Assinada + Auras (+100 XP)',
  },
];

export const DIRECTOR_UNLOCK_ROADMAP = [
  {
    pct: 20,
    take: 1,
    xpReward: 25,
    tierKey: 'bronze',
    icon: '🎬',
    title: 'Take 1: Claquete Inicial — Figurinha + Frase de Set',
    short: '20% Take 1 (+25 XP)',
  },
  {
    pct: 40,
    take: 2,
    xpReward: 45,
    tierKey: 'silver',
    icon: '✂️',
    title: 'Take 2: Corte do Diretor — 1ª Curiosidade + Opção de Foto Própria',
    short: '40% Take 2 (+45 XP)',
  },
  {
    pct: 60,
    take: 3,
    xpReward: 65,
    tierKey: 'gold',
    icon: '🎯',
    title: 'Take 3: DNA Autoral & Manias — Bingo de Manias de Set',
    short: '60% Take 3 (+65 XP)',
  },
  {
    pct: 80,
    take: 4,
    xpReward: 85,
    tierKey: 'mythic',
    icon: '🎞️',
    title: 'Take 4: Sessão de Gala 70mm — Curiosidades #2–#3 + Obra-Prima',
    short: '80% Take 4 (+85 XP)',
  },
  {
    pct: 90,
    take: 5,
    xpReward: 125,
    tierKey: 'diamond',
    icon: '🌟',
    title: 'Take 5: Cânone Absoluto — Show de Cartazes (Oscar & Framboesa) + 10 Auras',
    short: '90% Take 5 (+125 XP)',
  },
];

export const DUBLADOR_UNLOCK_ROADMAP = [
  { pct: 15, xpReward: 15, tierKey: 'bronze', icon: '💬', title: 'Frase Marcante + Colar no Álbum', short: '15% Frase (+15 XP)' },
  { pct: 30, xpReward: 25, tierKey: 'silver', icon: '🔍', title: 'Curiosidade de Bastidores', short: '30% Curiosidade (+25 XP)' },
  { pct: 45, xpReward: 35, tierKey: 'epic', icon: '🎨', title: '5 Skins (Fotos Reais + Upload/Link)', short: '45% 5 Skins + Foto (+35 XP)' },
  { pct: 60, xpReward: 50, tierKey: 'gold', icon: '🎙️', title: 'Vozes Marcantes (Player de Áudio)', short: '60% Vozes Marcantes (+50 XP)' },
  {
    pct: 75,
    xpReward: 70,
    tierKey: 'mythic',
    icon: '🎞️',
    title: 'Linha do Tempo Cinemática & Raio-X das Décadas',
    short: '75% Linha do Tempo (+70 XP)',
  },
  {
    pct: 90,
    xpReward: 100,
    tierKey: 'diamond',
    icon: '💎',
    title: 'Edição Assinada + 10 Auras por ★ + Obra-Prima',
    short: '90% Assinada + Auras (+100 XP)',
  },
];

export const RISING_STAR_UNLOCK_ROADMAP = [
  {
    pct: 40,
    xpReward: 70,
    tierKey: 'silver',
    icon: '🌟',
    title: 'Rank X (40%) — Figurinha + Frase de Set + Curiosidade #1 + Foto Própria',
    short: '40% Rank X: Figurinha + Marco 40% (+70 XP)',
  },
  {
    pct: 80,
    xpReward: 150,
    tierKey: 'mythic',
    icon: '⚡',
    title: 'Rank X+ (80%) — DNA Autoral & Manias (60%) + Curiosidades #2–#3 + Obra-Prima',
    short: '80% Rank X+: Marcos 60% & 80% (+150 XP)',
  },
  {
    pct: 100,
    xpReward: 125,
    tierKey: 'diamond',
    icon: '👑',
    title: 'Rank X++ (100%) — Cânone Total: Show de Cartazes (Oscar & Framboesa) + 10 Auras',
    short: '100% Rank X++: Tudo Restante (+125 XP)',
  },
];

// Flag mestre de exibição do tocador oficial do Spotify no dossiê dos compositores.
// Se necessário desativar no futuro (ex.: versão comercial), mude para `false` para deixar apenas os links externos.
export const ENABLE_SPOTIFY_EMBED_PLAYER = true;

export const COMPOSER_UNLOCK_ROADMAP = [
  { pct: 15, xpReward: 15, tierKey: 'bronze', icon: '🎹', title: 'Frase Marcante + Teclado Piano de Cauda', short: '15% Frase + Piano (+15 XP)' },
  { pct: 30, xpReward: 25, tierKey: 'silver', icon: '🎧', title: 'Curiosidade + Estúdio Spotify & Áudio Livre', short: '30% Spotify + Curiosidade (+25 XP)' },
  { pct: 45, xpReward: 35, tierKey: 'epic', icon: '🎼', title: '5 Skins + Assinatura Sonora & Instrumentos', short: '45% Assinatura + Skins (+35 XP)' },
  { pct: 60, xpReward: 50, tierKey: 'gold', icon: '🎚️', title: 'Mesa Equalizadora — Climas Sonoros do Catálogo', short: '60% Equalizador (+50 XP)' },
  {
    pct: 75,
    xpReward: 70,
    tierKey: 'mythic',
    icon: '💿',
    title: 'Capa do Vinil LP + Partitura das Eras',
    short: '75% Disco + Partitura (+70 XP)',
  },
  {
    pct: 90,
    xpReward: 100,
    tierKey: 'diamond',
    icon: '💎',
    title: 'Edição Autografada + 10 Auras Cósmicas por ★',
    short: '90% Assinada + Auras (+100 XP)',
  },
];

export const COUPLE_UNLOCK_ROADMAP = [
  { pct: 15, xpReward: 15, tierKey: 'bronze', icon: '💬', title: 'Frase Marcante + Colar no Álbum', short: '15% Frase (+15 XP)' },
  { pct: 30, xpReward: 25, tierKey: 'silver', icon: '🔍', title: 'Curiosidade do Casal', short: '30% Curiosidade (+25 XP)' },
  { pct: 45, xpReward: 35, tierKey: 'epic', icon: '🎨', title: '5 Skins (Fotos Reais + Upload/Link)', short: '45% 5 Skins + Foto (+35 XP)' },
  {
    pct: 60,
    xpReward: 50,
    tierKey: 'gold',
    icon: '💑',
    title: 'História do Casal, Casamento & Química em Tela',
    short: '60% Casal & Química (+50 XP)',
  },
  {
    pct: 75,
    xpReward: 70,
    tierKey: 'mythic',
    icon: '🎞️',
    title: 'Linha do Tempo Cinemática & Raio-X das Décadas',
    short: '75% Linha do Tempo (+70 XP)',
  },
  {
    pct: 90,
    xpReward: 100,
    tierKey: 'diamond',
    icon: '💎',
    title: 'Edição Assinada + 10 Auras por ★ + Obra-Prima',
    short: '90% Assinada + Auras (+100 XP)',
  },
];

export const COLLECTIVE_UNLOCK_ROADMAP = [
  { pct: 15, xpReward: 15, tierKey: 'bronze', icon: '💬', title: 'Frase do Elenco + Capa & 6 Figurinhas', short: '15% Frase + Elenco (+15 XP)' },
  { pct: 30, xpReward: 25, tierKey: 'silver', icon: '📸', title: 'Capa Principal do Elenco (Foto do Computador)', short: '30% Foto na Capa (+25 XP)' },
  { pct: 45, xpReward: 35, tierKey: 'epic', icon: '🔍', title: 'Curiosidade Exclusiva do Elenco', short: '45% Curiosidade (+35 XP)' },
  { pct: 60, xpReward: 50, tierKey: 'gold', icon: '🌟', title: 'Síntese da Aliança & Radar do MVP', short: '60% Síntese & Radar (+50 XP)' },
  {
    pct: 75,
    xpReward: 70,
    tierKey: 'mythic',
    icon: '🎞️',
    title: 'Linha do Tempo Cinemática & Raio-X das Décadas',
    short: '75% Linha do Tempo (+70 XP)',
  },
  {
    pct: 90,
    xpReward: 100,
    tierKey: 'diamond',
    icon: '💎',
    title: 'Assinatura da Aliança + 10 Auras por ★ + Obra-Prima',
    short: '90% Assinada + Auras (+100 XP)',
  },
];

export function isCoupleStar(star) {
  return Boolean(
    star &&
      star.alameda === 'casais' &&
      !isDirectorStar(star) &&
      !isDubladorStar(star) &&
      !isComposerStar(star)
  );
}

export function isSpecialCoupleStar(star) {
  if (!isCoupleStar(star)) return false;
  const rawId = String(star.baseStarId || star.id || '').replace(/^lab_clone_(solo|couple|group)_/, '');
  return (
    rawId === 'cf_familia_russell_hawn' ||
    (Array.isArray(star.groupMembers) && star.groupMembers.length > 2)
  );
}

export function resolveCoupleCardTitle(star) {
  if (!star) return '';
  const full = String(star.name || '').trim();
  if (!isCoupleStar(star)) return full;
  if (full.includes(' — ')) {
    return full.split(' — ')[0].trim();
  }
  const parenIdx = full.indexOf(' (');
  if (parenIdx > 0) {
    return full.slice(0, parenIdx).trim();
  }
  const romance = getCoupleRomanceData(star);
  return romance?.shortTitle || full;
}

function computeMonthsDiff(startYear, startMonth, endYear, endMonth) {
  if (!Number.isFinite(startYear)) return 0;
  const sMonth = Number.isFinite(startMonth) ? startMonth : 1;
  const total = (endYear - startYear) * 12 + (endMonth - sMonth);
  return Math.max(0, total);
}

export function computeCoupleDuration(meta, now = new Date()) {
  if (!meta || !Number.isFinite(meta.relationshipStartYear)) return null;
  const nowYear = Math.max(2026, now.getFullYear());
  const nowMonth = now.getFullYear() > 2026 ? now.getMonth() + 1 : 12;

  const startY = meta.relationshipStartYear;
  const startM = meta.relationshipStartMonth || 6;
  const totalMonths = computeMonthsDiff(startY, startM, nowYear, nowMonth);
  const totalYears = Math.max(1, Math.floor(totalMonths / 12));

  const childrenCount = Number(meta.childrenCount || 0);
  const hasChildren = childrenCount > 0;
  const childrenWord =
    meta.childrenWord || (childrenCount === 1 ? 'filho' : 'filhos');
  const pronouns = meta.pluralPronoun || 'Juntos';
  const leadIcon = meta.isSpecialFamily ? '👨‍👩‍👧‍👦' : '💑';

  const yearsLabel = `${totalYears} ${totalYears === 1 ? 'ano' : 'anos'}`;
  const cardLabel = hasChildren
    ? `${leadIcon} ${pronouns} há ${yearsLabel} com ${childrenCount} ${childrenWord}`
    : `${leadIcon} ${pronouns} há ${yearsLabel}`;

  const hasMarriage = Number.isFinite(meta.marriageYear);
  const originPart = meta.originSummary
    ? `(${meta.originSummary})`
    : hasMarriage
    ? `(desde ${startY} • casados em ${meta.marriageYear})`
    : `(desde ${startY})`;

  const childrenPart = hasChildren
    ? meta.childrenNamesSummary
      ? ` com ${childrenCount} ${childrenWord} (${meta.childrenNamesSummary})`
      : ` com ${childrenCount} ${childrenWord}`
    : '';

  const dossierLabel = `${leadIcon} ${pronouns} há ${yearsLabel} ${originPart}${childrenPart}`;

  return {
    isMarried: hasMarriage,
    isSpecialFamily: Boolean(meta.isSpecialFamily),
    totalYears,
    childrenCount,
    cardLabel,
    dossierLabel,
  };
}

const DEFAULT_COUPLE_ROMANCE_BY_ID = {
  cf_zendaya_holland: {
    shortTitle: 'Casal Aranha',
    leftTag: '🕸️ Zendaya',
    rightTag: 'Tom Holland 🕸️',
    relationshipStartYear: 2021,
    relationshipStartMonth: 7,
    marriageYear: 2026,
    marriageMonth: 3,
    childrenCount: 0,
    originSummary: 'namoro desde 2021 • casados em 2026',
    statusBadge: '💍 Juntos há 5 anos • Casados em 2026',
    sinceLabel: 'Casados em 2026 • Namoro desde 2021',
    relationshipSubtitle:
      'Conheceram-se em 2016 em "Homem-Aranha", assumiram o namoro em 2021 e oficializaram o casamento secreto em 2026.',
    milestones: [
      { year: '2016', icon: '🎬', label: 'Onde se Conheceram', detail: 'Testes e set de "Homem-Aranha: De Volta ao Lar"' },
      { year: '2021', icon: '❤️', label: 'Namoro Assumido', detail: 'Assumem o romance publicamente em julho de 2021' },
      { year: '2025', icon: '💎', label: 'Pedido de Noivado', detail: 'Anel de noivado revelado no Globo de Ouro de 2025' },
      { year: '2026', icon: '💍', label: 'Casamento Secreto!', detail: 'Casamento oficializado em 2026 — marido e mulher!' },
    ],
  },
  cf_reynolds_lively: {
    shortTitle: 'Ryan & Blake',
    leftTag: '⚔️ Ryan',
    rightTag: 'Blake ✨',
    relationshipStartYear: 2011,
    relationshipStartMonth: 10,
    marriageYear: 2012,
    marriageMonth: 9,
    childrenCount: 4,
    childrenWord: 'filhos',
    childrenNamesSummary: 'James, Inez, Betty & Olin',
    originSummary: 'juntos desde 2011 • casados em 2012',
    statusBadge: '💍 Juntos há 15 anos • 4 filhos',
    sinceLabel: 'Juntos desde 2011 • Casados em 2012',
    relationshipSubtitle:
      'Conheceram-se em "Lanterna Verde" (2010), casaram em 2012 e formam uma família animada com 4 filhos.',
    milestones: [
      { year: '2010', icon: '🎬', label: 'Onde se Conheceram', detail: 'Dividiram o set de filmagens de "Lanterna Verde"' },
      { year: '2011', icon: '❤️', label: 'Início do Namoro', detail: 'Engatam o romance em outubro após um encontro duplo' },
      { year: '2012', icon: '💍', label: 'Casamento!', detail: 'Cerimônia reservada em setembro de 2012 na Carolina do Sul' },
      { year: '2014', icon: '👶', label: 'Nascimento de James', detail: 'Nasce James Reynolds, a primeira filha do casal, em dezembro' },
      { year: '2016', icon: '👶', label: 'Nascimento de Inez', detail: 'Nasce Inez Reynolds, segunda filha do casal, em setembro' },
      { year: '2019', icon: '👶', label: 'Nascimento de Betty', detail: 'Nasce Betty Reynolds, terceira filha do casal, em outubro' },
      { year: '2023', icon: '👶', label: 'Nascimento de Olin', detail: 'Nasce o caçula Olin Reynolds, quarto filho do casal, em fevereiro' },
    ],
  },
  cf_harris_burtka: {
    shortTitle: 'Neil & David',
    leftTag: '🎩 Neil',
    rightTag: 'David 🍰',
    relationshipStartYear: 2004,
    relationshipStartMonth: 4,
    marriageYear: 2014,
    marriageMonth: 9,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'gêmeos Gideon & Harper',
    originSummary: 'juntos desde 2004 • casados em 2014',
    statusBadge: '💍 Juntos há 22 anos • Gêmeos',
    sinceLabel: 'Juntos desde 2004 • Casados em 2014',
    relationshipSubtitle:
      'Juntos desde 2004, deram as boas-vindas aos gêmeos Gideon e Harper em 2010 via barriga solidária e oficializaram o casamento na Itália em 2014.',
    milestones: [
      { year: '2004', icon: '❤️', label: 'Início do Namoro', detail: 'Primeiro encontro e início do namoro em abril de 2004 em NY' },
      { year: '2007', icon: '💎', label: 'Noivado & TV', detail: 'Ficam noivos e dividem cena em "How I Met Your Mother"' },
      { year: '2010', icon: '👶', label: 'Nascimento de Gideon Scott', detail: 'Nasce em 12/10/2010 o filho gêmeo Gideon via barriga solidária' },
      { year: '2010', icon: '👶', label: 'Nascimento de Harper Grace', detail: 'Nasce no mesmo dia sua irmã gêmea Harper Grace' },
      { year: '2014', icon: '💍', label: 'Casados na Itália!', detail: 'Cerimônia emocionante oficializada na Itália em setembro de 2014' },
    ],
  },
  cf_paulson_taylor: {
    shortTitle: 'Sarah & Holland',
    leftTag: '🎭 Sarah',
    rightTag: 'Holland ⚖️',
    relationshipStartYear: 2015,
    relationshipStartMonth: 12,
    marriageYear: null,
    marriageMonth: null,
    childrenCount: 0,
    pluralPronoun: 'Juntas',
    originSummary: 'juntas desde 2015',
    statusBadge: '💑 Juntas há 11 anos',
    sinceLabel: 'Juntas desde 2015 • Primeiro encontro em 2005',
    relationshipSubtitle:
      'Se cruzaram em um jantar em 2005, reconectaram-se pelo Twitter em 2015 e vivem uma parceria sólida há 11 anos.',
    milestones: [
      { year: '2005', icon: '🎬', label: 'Primeiro Encontro', detail: 'Breve encontro em um jantar beneficente em 2005' },
      { year: '2015', icon: '❤️', label: 'Início do Namoro', detail: 'Voltaram a conversar no Twitter e assumiram o namoro' },
      { year: '2018', icon: '✨', label: 'Tapetes Vermelhos', detail: 'Consolidam uma das relações mais admiradas de Hollywood' },
      { year: '2026', icon: '💑', label: '11 Anos Juntas!', detail: 'Mais de uma década de parceria nos palcos, TV e cinema' },
    ],
  },
  cf_marco_pigossi_calvani: {
    shortTitle: 'Marco²',
    leftTag: '🌊 Pigossi',
    rightTag: 'Calvani 🎬',
    relationshipStartYear: 2021,
    relationshipStartMonth: 11,
    marriageYear: 2024,
    marriageMonth: 9,
    childrenCount: 0,
    originSummary: 'juntos desde 2021 • casados em 2024',
    statusBadge: '💍 Juntos há 5 anos • Casados em 2024',
    sinceLabel: 'Juntos desde 2021 • Casamento na Toscana em 2024',
    relationshipSubtitle:
      'Assumiram o romance em 2021, trabalharam juntos em "Maré Alta" e celebraram o casamento na Toscana em 2024.',
    milestones: [
      { year: '2021', icon: '❤️', label: 'Romance Público', detail: 'Assumem o relacionamento entre Brasil, EUA e Itália' },
      { year: '2023', icon: '🎬', label: 'Parceria em Maré Alta', detail: 'Marco Calvani dirige o longa para Marco Pigossi' },
      { year: '2024', icon: '🏆', label: 'Estreia em Festivais', detail: 'Obra ganha destaque e aplausos internacionais' },
      { year: '2024', icon: '💍', label: 'Casados na Toscana!', detail: 'Cerimônia íntima na Itália com ternos combinando' },
    ],
  },
  cf_emily_blunt_krasinski: {
    shortTitle: 'Emily & John',
    leftTag: '🎬 Emily',
    rightTag: 'John 🎬',
    relationshipStartYear: 2008,
    relationshipStartMonth: 11,
    marriageYear: 2010,
    marriageMonth: 7,
    childrenCount: 2,
    childrenWord: 'filhas',
    childrenNamesSummary: 'Hazel & Violet',
    originSummary: 'juntos desde 2008 • casados em 2010',
    statusBadge: '💍 Juntos há 18 anos • 2 filhas',
    sinceLabel: 'Juntos desde 2008 • Casados em 2010',
    relationshipSubtitle:
      'Conheceram-se em Los Angeles em 2008, casaram na Itália em 2010 e criam duas filhas enquanto assinam sucessos juntos.',
    milestones: [
      { year: '2008', icon: '❤️', label: 'Primeiro Encontro', detail: 'Apresentados em Los Angeles, começam a namorar em 2008' },
      { year: '2010', icon: '💍', label: 'Casados na Itália!', detail: 'Cerimônia reservada no Lago de Como em julho de 2010' },
      { year: '2014', icon: '👶', label: 'Nascimento de Hazel', detail: 'Nasce Hazel, primeira filha do casal, em fevereiro de 2014' },
      { year: '2016', icon: '👶', label: 'Nascimento de Violet', detail: 'Nasce a segunda filha, Violet, em junho de 2016' },
      { year: '2018', icon: '🎬', label: 'Um Lugar Silencioso', detail: 'John dirige e contracena com Emily no fenômeno mundial' },
    ],
  },
  cf_kirsten_dunst_plemons: {
    shortTitle: 'Kirsten & Jesse',
    leftTag: '🌸 Kirsten',
    rightTag: 'Jesse 🤠',
    relationshipStartYear: 2016,
    relationshipStartMonth: 5,
    marriageYear: 2022,
    marriageMonth: 7,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Ennis & James',
    originSummary: 'juntos desde 2016 • casados em 2022',
    statusBadge: '💍 Juntos há 10 anos • 2 filhos',
    sinceLabel: 'Juntos desde 2016 • Casados em 2022',
    relationshipSubtitle:
      'Apaixonaram-se após "Fargo" (2015), tiveram dois filhos e celebraram o casamento na Jamaica após indicações conjuntas ao Oscar.',
    milestones: [
      { year: '2015', icon: '🎬', label: 'Set de Fargo', detail: 'Interpretam marido e mulher na 2ª temporada da série' },
      { year: '2016', icon: '❤️', label: 'Início do Namoro', detail: 'Assumem o romance em maio de 2016 e ficam noivos em 2017' },
      { year: '2018', icon: '👶', label: 'Nascimento de Ennis', detail: 'Nasce Ennis Howard, o primeiro filho do casal, em 2018' },
      { year: '2021', icon: '👶', label: 'Nascimento de James', detail: 'Nasce o segundo filho, James Robert, em maio de 2021' },
      { year: '2022', icon: '💍', label: 'Oscar & Casamento!', detail: 'Indicados por "Ataque dos Cães" e casam na Jamaica' },
    ],
  },
  cf_tais_lazaro: {
    shortTitle: 'Taís & Lázaro',
    leftTag: '💛 Taís',
    rightTag: 'Lázaro 🎬',
    relationshipStartYear: 2004,
    relationshipStartMonth: 9,
    marriageYear: 2011,
    marriageMonth: 6,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'João Vicente & Maria Antônia',
    originSummary: 'juntos desde 2004 • casamento civil em 2011',
    statusBadge: '💍 Juntos há 22 anos • 2 filhos',
    sinceLabel: 'Juntos desde 2004 • Casamento civil em 2011',
    relationshipSubtitle:
      'Juntos há mais de duas décadas entre cinema, teatro e TV, formando uma família linda com João Vicente e Maria Antônia.',
    milestones: [
      { year: '2004', icon: '❤️', label: 'Início do Namoro', detail: 'Começam o relacionamento nos bastidores da TV brasileira' },
      { year: '2011', icon: '💍', label: 'Casamento Civil!', detail: 'Oficializam a união no civil em 9 de junho de 2011' },
      { year: '2011', icon: '👶', label: 'Nascimento de João Vicente', detail: 'Nasce João Vicente, primeiro filho do casal, em junho de 2011' },
      { year: '2015', icon: '👶', label: 'Nascimento de Maria Antônia', detail: 'Nasce a caçula Maria Antônia em janeiro de 2015' },
      { year: '2022', icon: '🎬', label: 'Medida Provisória', detail: 'Lázaro dirige Taís em um marco do cinema brasileiro' },
    ],
  },
  cf_matt_bomer_simon_halls: {
    shortTitle: 'Matt & Simon',
    leftTag: '🥂 Matt',
    rightTag: 'Simon 🎯',
    relationshipStartYear: 2008,
    relationshipStartMonth: 6,
    marriageYear: 2011,
    marriageMonth: 6,
    childrenCount: 3,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Kit, Walker & Henry',
    originSummary: 'juntos desde 2008 • casados em 2011',
    statusBadge: '💍 Juntos há 18 anos • 3 filhos',
    sinceLabel: 'Juntos desde 2008 • Casados em 2011',
    relationshipSubtitle:
      'Casados desde 2011 em Nova York, criam juntos seus três filhos: Kit e os gêmeos Walker e Henry.',
    milestones: [
      { year: '2005', icon: '👶', label: 'Nascimento de Kit', detail: 'Nasce Kit Halls, filho mais velho criado pelo casal (via barriga solidária)' },
      { year: '2008', icon: '❤️', label: 'União do Casal', detail: 'Matt e Simon consolidam sua história juntos' },
      { year: '2008', icon: '👶', label: 'Nascimento de Walker', detail: 'Nasce o gêmeo Walker Halls em 2008 via barriga solidária' },
      { year: '2008', icon: '👶', label: 'Nascimento de Henry', detail: 'Nasce o gêmeo Henry Halls ao lado de seu irmão Walker' },
      { year: '2011', icon: '💍', label: 'Casamento em NY!', detail: 'Casamento reservado oficializado em Nova York' },
      { year: '2023', icon: '🏆', label: 'Família & Prêmios', detail: 'Criam os 3 filhos entre sucessos como "Maestro" e "Fellow Travelers"' },
    ],
  },
  cf_gosling_mendes: {
    shortTitle: 'Ryan & Eva',
    leftTag: '🌸 Ryan',
    rightTag: 'Eva 🌺',
    relationshipStartYear: 2011,
    relationshipStartMonth: 9,
    marriageYear: 2022,
    marriageMonth: 11,
    childrenCount: 2,
    childrenWord: 'filhas',
    childrenNamesSummary: 'Esmeralda & Amada',
    originSummary: 'juntos desde 2011 • casamento confirmado em 2022',
    statusBadge: '💍 Juntos há 15 anos • 2 filhas',
    sinceLabel: 'Juntos desde 2011 • Casamento confirmado em 2022',
    relationshipSubtitle:
      'Apaixonaram-se no set de "O Lugar Onde Tudo Termina" (2011) e criam longe dos holofotes suas duas filhas, Esmeralda e Amada.',
    milestones: [
      { year: '2011', icon: '❤️', label: 'Onde se Conheceram', detail: 'Filmaram juntos "O Lugar Onde Tudo Termina" e começaram a namorar' },
      { year: '2014', icon: '👶', label: 'Nascimento de Esmeralda', detail: 'Nasce a primeira filha, Esmeralda Amada, em setembro de 2014' },
      { year: '2016', icon: '👶', label: 'Nascimento de Amada', detail: 'Nasce a segunda filha, Amada Lee, em abril de 2016' },
      { year: '2022', icon: '💍', label: 'Casamento Confirmado!', detail: 'Eva chama Ryan de marido publicamente e confirma a união' },
    ],
  },
  cf_realeza_espanha: {
    shortTitle: 'Bardem & Penélope',
    leftTag: '👑 Javier',
    rightTag: 'Penélope 👑',
    relationshipStartYear: 2007,
    relationshipStartMonth: 8,
    marriageYear: 2010,
    marriageMonth: 7,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Leonardo & Luna',
    originSummary: 'juntos desde 2007 • casados em 2010',
    statusBadge: '💍 Juntos há 19 anos • 2 filhos',
    sinceLabel: 'Juntos desde 2007 • Casados em 2010',
    relationshipSubtitle:
      'Reencontraram-se em "Vicky Cristina Barcelona" (2007), casaram nas Bahamas em 2010 e são pais de Leonardo e Luna.',
    milestones: [
      { year: '1992', icon: '🎬', label: 'Primeiro Filme Juntos', detail: 'Dividiram o clássico espanhol "Jamón, Jamón" ainda jovens' },
      { year: '2007', icon: '❤️', label: 'Namoro em Barcelona', detail: 'Iniciam o romance após filmarem "Vicky Cristina Barcelona"' },
      { year: '2010', icon: '💍', label: 'Casados nas Bahamas!', detail: 'Casamento secreto nas Bahamas em julho de 2010' },
      { year: '2011', icon: '👶', label: 'Nascimento de Leonardo', detail: 'Nasce Leonardo, o primogênito do casal, em janeiro de 2011' },
      { year: '2013', icon: '👶', label: 'Nascimento de Luna', detail: 'Nasce Luna, a filha caçula, em julho de 2013' },
      { year: '2022', icon: '🏆', label: 'Oscar em Dobro', detail: 'Indicados no mesmo ano ao Oscar, somando 8 indicações' },
    ],
  },
  cf_daniel_craig_rachel_weisz: {
    shortTitle: 'Craig & Weisz',
    leftTag: '🍸 Daniel',
    rightTag: 'Rachel 🏆',
    relationshipStartYear: 2010,
    relationshipStartMonth: 12,
    marriageYear: 2011,
    marriageMonth: 6,
    childrenCount: 1,
    childrenWord: 'filha',
    childrenNamesSummary: 'filha nascida em 2018',
    originSummary: 'juntos desde 2010 • casados em 2011',
    statusBadge: '💍 Juntos há 16 anos • 1 filha',
    sinceLabel: 'Juntos desde 2010 • Casados em 2011',
    relationshipSubtitle:
      'Amigos dos palcos londrinos desde 1994, casaram em 2011 em Nova York e tiveram uma filha juntos em 2018.',
    milestones: [
      { year: '1994', icon: '🎬', label: 'Palcos de Londres', detail: 'Ficam amigos dividindo o teatro em "Les Grandes Horizontales"' },
      { year: '2010', icon: '❤️', label: 'A Casa dos Sonhos', detail: 'Começam a namorar filmando marido e mulher nas telas' },
      { year: '2011', icon: '💍', label: 'Casados em NY!', detail: 'Cerimônia secreta para quatro convidados, junto dos filhos Ella (1992) e Henry (2006)' },
      { year: '2018', icon: '👶', label: 'Nascimento da Filha', detail: 'Nasce em setembro de 2018 a primeira filha de Daniel e Rachel juntos' },
    ],
  },
  cf_familia_russell_hawn: {
    shortTitle: 'Kurt & Goldie',
    leftTag: '🤠 Kurt',
    rightTag: 'Goldie ✨',
    isSpecialFamily: true,
    relationshipStartYear: 1983,
    relationshipStartMonth: 2,
    marriageYear: null,
    marriageMonth: null,
    childrenCount: 4,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Oliver, Kate, Boston & Wyatt',
    originSummary: 'juntos desde 1983 • sem aliança',
    statusBadge: '👨‍👩‍👧‍👦 43 anos juntos • 4 filhos',
    sinceLabel: 'Juntos desde 1983 • Sem aliança no cartório',
    relationshipSubtitle:
      'Juntos há mais de 40 anos sem nunca assinar papel, uniram Oliver, Kate e Boston no mesmo lar e tiveram Wyatt em 1986.',
    milestones: [
      { year: '1983', icon: '❤️', label: 'Início da União', detail: 'Apaixonam-se em "Armas e Amores" e formam família sem casamento formal' },
      { year: '1983', icon: '🏡', label: 'Criação de Oliver Hudson', detail: 'Nascido em 1976 (filho de Goldie), foi criado desde menino por Kurt como pai' },
      { year: '1983', icon: '🏡', label: 'Criação de Kate Hudson', detail: 'Nascida em 1979 (filha de Goldie), adotou Kurt de coração como figura paterna' },
      { year: '1983', icon: '🏡', label: 'Família c/ Boston Russell', detail: 'Nascido em 1980 (filho de Kurt), passa a integrar o lar unido dos dois' },
      { year: '1986', icon: '👶', label: 'Nascimento de Wyatt Russell', detail: 'Nasce Wyatt Hawn Russell, único filho biológico dos dois juntos, em julho de 1986' },
      { year: '1987', icon: '🎬', label: 'Um Salto para a Felicidade', detail: 'Imortalizam a sintonia do casal na comédia romântica clássica' },
      { year: '2026', icon: '💞', label: '43 Anos Sem Aliança!', detail: 'Duas gerações unidas brilhando em Hollywood' },
    ],
  },
  cf_jodie_foster_hedison: {
    shortTitle: 'Jodie & Alexandra',
    leftTag: '🦋 Jodie 🏆',
    rightTag: 'Alexandra 📸',
    relationshipStartYear: 2013,
    relationshipStartMonth: 10,
    marriageYear: 2014,
    marriageMonth: 4,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Charles & Kit',
    pluralPronoun: 'Juntas',
    originSummary: 'juntas desde 2013 • casadas em 2014',
    statusBadge: '💍 Juntas há 13 anos • 2 filhos',
    sinceLabel: 'Juntas desde 2013 • Casadas em abril de 2014',
    relationshipSubtitle:
      'Começaram a namorar em 2013, oficializaram o casamento em abril de 2014 e criam em família os filhos Charles e Kit entre cinema e fotografia.',
    milestones: [
      { year: '2013', icon: '❤️', label: 'Início do Namoro', detail: 'Aproximam-se e assumem o relacionamento em meados de 2013' },
      { year: '2014', icon: '💍', label: 'Casamento!', detail: 'Oficializam a união em cerimônia reservada em abril de 2014' },
      { year: '2014', icon: '🏡', label: 'Família c/ Charles & Kit', detail: 'Unem a rotina criativa à criação dos filhos Charles (1998) e Kit (2001)' },
      { year: '2024', icon: '🎬', label: 'Nyad & Indicações', detail: 'Jodie conquista nova indicação ao Oscar celebrada ao lado de Alexandra' },
    ],
  },
  cf_colman_raul_domingo: {
    shortTitle: 'Colman & Raúl',
    leftTag: '✨ Colman',
    rightTag: 'Raúl 🎬',
    relationshipStartYear: 2005,
    relationshipStartMonth: 6,
    marriageYear: 2014,
    marriageMonth: 8,
    childrenCount: 0,
    originSummary: 'juntos desde 2005 • casados em 2014',
    statusBadge: '💍 Juntos há 21 anos • Casados em 2014',
    sinceLabel: 'Juntos desde 2005 • Encontro de Craigslist -> Casamento em 2014',
    relationshipSubtitle:
      'Trocaram um olhar na porta de uma farmácia em 2005, reencontraram-se pelo Craigslist e fundaram a produtora Edith Productions após o casamento de 2014.',
    milestones: [
      { year: '2005', icon: '❤️', label: 'Olhar na Walgreens', detail: 'Sem se falar, os dois postaram no Craigslist na mesma noite procurando um ao outro' },
      { year: '2014', icon: '💍', label: 'Casamento!', detail: 'Oficializam o casamento em agosto de 2014 após quase uma década juntos' },
      { year: '2020', icon: '🎬', label: 'Edith Productions', detail: 'Cofundam produtora de cinema e assinam "Sing Sing" e "Identidades em Jogo"' },
      { year: '2025', icon: '🏆', label: 'Duas Vezes ao Oscar', detail: 'Colman recebe indicações seguidas por "Rustin" e "Sing Sing" ao lado de Raúl' },
    ],
  },
  cf_lily_tomlin_jane_wagner: {
    shortTitle: 'Lily & Jane',
    leftTag: '⏳ Lily',
    rightTag: 'Jane ✍️',
    relationshipStartYear: 1971,
    relationshipStartMonth: 3,
    marriageYear: 2013,
    marriageMonth: 12,
    childrenCount: 0,
    pluralPronoun: 'Juntas',
    originSummary: 'juntas desde 1971 • casadas em 2013',
    statusBadge: '💍 Juntas há 55 anos • Casadas em 2013',
    sinceLabel: 'Juntas desde 1971 • Mais de meio século de amor e roteiro',
    relationshipSubtitle:
      'Unidas na vida e na criação artística desde 1971, assinaram peças históricas e filmes juntas antes do casamento na véspera de Ano Novo de 2013.',
    milestones: [
      { year: '1971', icon: '❤️', label: 'Início da União', detail: 'Conhecem-se quando Lily convida Jane para colaborar em seu álbum de comédia' },
      { year: '1981', icon: '🎬', label: 'Cinema Juntas', detail: 'Jane dirige Lily na sátira "A Incrível Mulher Que Encolheu"' },
      { year: '1985', icon: '🎭', label: 'Triunfo na Broadway', detail: 'A peça criada por elas vence o Tony Award e vira filme-show icônico' },
      { year: '2013', icon: '💍', label: 'Casadas no Réveillon!', detail: 'Após 42 anos juntas, oficializam o casamento em 31 de dezembro em Los Angeles' },
    ],
  },
  cf_andrew_rannells_tuc_watkins: {
    shortTitle: 'Andrew & Tuc',
    leftTag: '🎭 Andrew',
    rightTag: 'Tuc 🎭',
    relationshipStartYear: 2019,
    relationshipStartMonth: 1,
    marriageYear: null,
    marriageMonth: null,
    childrenCount: 0,
    originSummary: 'juntos desde 2019',
    statusBadge: '💑 Juntos há 7 anos',
    sinceLabel: 'Juntos desde 2019 • Química da Broadway em 2018',
    relationshipSubtitle:
      'Viveram um casal na Broadway em "The Boys in the Band" (2018), levaram o romance para fora dos palcos em 2019 e contracenaram juntos no filme de 2020.',
    milestones: [
      { year: '2018', icon: '🎭', label: 'Palcos da Broadway', detail: 'Contracenam como o casal Hank e Larry em "The Boys in the Band"' },
      { year: '2019', icon: '❤️', label: 'Romance Público', detail: 'Assumem o namoro fora dos palcos em 2019' },
      { year: '2020', icon: '🎬', label: 'Filme na Netflix', detail: 'Reprisam os papéis na adaptação cinematográfica produzida por Ryan Murphy' },
      { year: '2025', icon: '✨', label: 'Parceria em Nova York', detail: 'Seguem juntos dividindo estreias teatrais e projetos no cinema' },
    ],
  },
  cf_nathan_lane_devlin_elliott: {
    shortTitle: 'Nathan & Devlin',
    leftTag: '👑 Nathan',
    rightTag: 'Devlin ✍️',
    relationshipStartYear: 1997,
    relationshipStartMonth: 6,
    marriageYear: 2015,
    marriageMonth: 11,
    childrenCount: 0,
    originSummary: 'juntos desde 1997 • casados em 2015',
    statusBadge: '💍 Juntos há 29 anos • Casados em 2015',
    sinceLabel: 'Juntos desde 1997 • Casados na Prefeitura de NY em 2015',
    relationshipSubtitle:
      'Após 18 anos de namoro discreto nos bastidores do teatro, oficializaram o casamento em Nova York em novembro de 2015 e cocriaram livros juntos.',
    milestones: [
      { year: '1997', icon: '❤️', label: 'Início do Namoro', detail: 'Começam o relacionamento em meio aos palcos de Nova York' },
      { year: '2015', icon: '📚', label: 'Livro Naughty Mabel', detail: 'Lançam juntos o livro infantil protagonizado por sua buldogue francesa' },
      { year: '2015', icon: '💍', label: 'Casados em NY!', detail: 'Após 18 anos juntos, oficializam a união em 17 de novembro de 2015' },
      { year: '2025', icon: '🎭', label: 'Quase 3 Décadas', detail: 'Celebram 28+ anos de companheirismo no teatro e cinema' },
    ],
  },
  cf_gellar_prinze: {
    shortTitle: 'Sarah & Freddie',
    leftTag: '🔍 Sarah',
    rightTag: 'Freddie 🚐',
    relationshipStartYear: 2000,
    relationshipStartMonth: 1,
    marriageYear: 2002,
    marriageMonth: 9,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Charlotte & Rocky',
    originSummary: 'juntos desde 2000 • casados em 2002',
    statusBadge: '💍 Juntos há 26 anos • 2 filhos',
    sinceLabel: 'Juntos desde 2000 • Conheceram-se em 1997 • Casados em 2002',
    relationshipSubtitle:
      'Ficaram amigos no set de "Eu Sei o Que Vocês Fizeram no Verão Passado" (1997), namoraram a partir de 2000, casaram no ano de "Scooby-Doo" (2002) e têm dois filhos.',
    milestones: [
      { year: '1997', icon: '🎬', label: 'Set do Terror Teen', detail: 'Contracenam em "Eu Sei o Que Vocês Fizeram no Verão Passado"' },
      { year: '2000', icon: '❤️', label: 'Início do Namoro', detail: 'Um jantar entre amigos vira encontro a dois e começa o romance' },
      { year: '2002', icon: '💍', label: 'Scooby-Doo & Casamento!', detail: 'Estrelam Daphne e Fred e casam-se no México em 1º de setembro' },
      { year: '2009', icon: '👶', label: 'Nascimento de Charlotte', detail: 'Nasce Charlotte Grace, primeira filha do casal, em setembro de 2009' },
      { year: '2012', icon: '👶', label: 'Nascimento de Rocky', detail: 'Nasce o segundo filho, Rocky James, em setembro de 2012' },
    ],
  },
  cf_paul_dano_zoe_kazan: {
    shortTitle: 'Paul & Zoe',
    leftTag: '🖋️ Paul',
    rightTag: 'Zoe 📝',
    relationshipStartYear: 2007,
    relationshipStartMonth: 9,
    marriageYear: null,
    marriageMonth: null,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Alma & filho caçula',
    originSummary: 'juntos desde 2007 • 2 filhos',
    statusBadge: '💑 Juntos há 19 anos • 2 filhos',
    sinceLabel: 'Juntos desde 2007 • Cinema Indie em Parceria',
    relationshipSubtitle:
      'Parceiros desde 2007, assinaram juntos "Ruby Sparks" e "Vida Selvagem" e são pais de dois filhos mantidos com extrema privacidade.',
    milestones: [
      { year: '2007', icon: '❤️', label: 'Início da União', detail: 'Conhecem-se no teatro de Nova York e começam a namorar em 2007' },
      { year: '2012', icon: '🎬', label: 'Ruby Sparks', detail: 'Zoe escreve o romance mágico especialmente para contracenar com Paul' },
      { year: '2018', icon: '👶', label: 'Nascimento da Filha', detail: 'Nasce a primeira filha do casal em agosto, ano de estreia de "Vida Selvagem"' },
      { year: '2022', icon: '👶', label: 'Nascimento do 2º Filho', detail: 'Nasce o segundo filho do casal no segundo semestre de 2022' },
    ],
  },
  cf_kevin_bacon_kyra_sedgwick: {
    shortTitle: 'Kevin & Kyra',
    leftTag: '🕺 Kevin',
    rightTag: 'Kyra 🌟',
    relationshipStartYear: 1987,
    relationshipStartMonth: 6,
    marriageYear: 1988,
    marriageMonth: 9,
    childrenCount: 2,
    childrenWord: 'filhos',
    childrenNamesSummary: 'Travis & Sosie',
    originSummary: 'juntos desde 1987 • casados em 1988',
    statusBadge: '💍 Juntos há 39 anos • 2 filhos',
    sinceLabel: 'Juntos desde 1987 • Casados desde 1988',
    relationshipSubtitle:
      'Unidos após filmarem "Lemon Sky" (1987), são casados desde setembro de 1988 e formaram uma família artística com os filhos Travis e Sosie.',
    milestones: [
      { year: '1987', icon: '❤️', label: 'Set de Lemon Sky', detail: 'Aproximam-se nas gravações da peça televisiva em 1987' },
      { year: '1988', icon: '💍', label: 'Casamento!', detail: 'Casam-se em 4 de setembro de 1988 dando início a quase 40 anos juntos' },
      { year: '1989', icon: '👶', label: 'Nascimento de Travis', detail: 'Nasce o primogênito Travis Bacon em junho de 1989' },
      { year: '1992', icon: '👶', label: 'Nascimento de Sosie', detail: 'Nasce Sosie Bacon em março de 1992 — hoje estrela de "Sorria"' },
      { year: '2022', icon: '🎬', label: 'Especial Marvel Juntos', detail: 'Reúnem-se em tela em "Guardiões da Galáxia: Especial de Festas"' },
    ],
  },
  cf_george_brad_takei: {
    shortTitle: 'George & Brad',
    leftTag: '🖖 George',
    rightTag: 'Brad 📖',
    relationshipStartYear: 1987,
    relationshipStartMonth: 3,
    marriageYear: 2008,
    marriageMonth: 9,
    childrenCount: 0,
    originSummary: 'juntos desde 1987 • casados em 2008',
    statusBadge: '💍 Juntos há 39 anos • Casados em 2008',
    sinceLabel: 'Juntos desde 1987 • Casados em Los Angeles em 2008',
    relationshipSubtitle:
      'Conheceram-se num clube de corrida nos anos 1980, construíram 39 anos de parceria e celebraram o casamento histórico em Los Angeles em 2008.',
    milestones: [
      { year: '1987', icon: '❤️', label: 'Início da Parceria', detail: 'Iniciam relacionamento após encontros em clube de corrida em L.A.' },
      { year: '2008', icon: '💍', label: 'Casamento Histórico!', detail: 'Casam-se em 14 de setembro de 2008 e Brad adota o sobrenome Takei' },
      { year: '2014', icon: '🎬', label: 'To Be Takei', detail: 'Documentário retrata a história de vida, ativismo e casamento dos dois' },
      { year: '2026', icon: '🖖', label: 'Quase 40 Anos', detail: 'Seguem juntos como vozes influentes de cultura pop e direitos civis' },
    ],
  },
};

export function getCoupleRomanceData(star) {
  if (!star) return null;
  if (star.coupleRomanceMeta) {
    return {
      ...star.coupleRomanceMeta,
      duration:
        star.coupleRomanceMeta.duration || computeCoupleDuration(star.coupleRomanceMeta),
    };
  }
  const rawId = String(star.baseStarId || star.id || '');
  const cleanId = rawId.replace(/^lab_clone_(solo|couple|group)_/, '');
  const normName = String(star.name || '').toLowerCase();
  const resolved =
    DEFAULT_COUPLE_ROMANCE_BY_ID[rawId] ||
    DEFAULT_COUPLE_ROMANCE_BY_ID[cleanId] ||
    (normName.includes('casal aranha') || normName.includes('zendaya')
      ? DEFAULT_COUPLE_ROMANCE_BY_ID.cf_zendaya_holland
      : null) || {
      shortTitle: String(star.name || '').replace(/\s*\([^)]*\)\s*/g, '').trim() || star.name,
      statusBadge: '💑 Casal',
      sinceLabel: 'Parceria nas Telas e na Vida Real',
      relationshipSubtitle: star.knownFor || star.tagline || 'Casal conectado no cinema e fora dele.',
      milestones: [],
    };
  return {
    ...resolved,
    duration: computeCoupleDuration(resolved),
  };
}

export function computeCoupleChemistry(star) {
  const members = Array.isArray(star?.groupMembers) ? star.groupMembers : [];
  const watched = Array.isArray(star?.watchedFilms) ? star.watchedFilms : [];
  const pending = Array.isArray(star?.pendingFilms) ? star.pendingFilms : [];
  const left = members[0] || { name: 'Integrante 1' };
  const right = members[1] || { name: 'Integrante 2' };
  const childNamesSet = new Set(members.slice(2).map((m) => m?.name).filter(Boolean));

  const jointWatched = watched.filter(
    (f) => Array.isArray(f.memberNames) && f.memberNames.length >= 2
  );
  const leftSoloWatched = watched.filter(
    (f) => Array.isArray(f.memberNames) && f.memberNames.includes(left.name) && f.memberNames.length < 2
  );
  const rightSoloWatched = watched.filter(
    (f) => Array.isArray(f.memberNames) && f.memberNames.includes(right.name) && f.memberNames.length < 2
  );
  const childrenSoloWatched = watched.filter(
    (f) =>
      Array.isArray(f.memberNames) &&
      f.memberNames.length < 2 &&
      f.memberNames.some((n) => childNamesSet.has(n))
  );
  const jointPending = pending.filter(
    (f) => Array.isArray(f.memberNames) && f.memberNames.length >= 2
  );

  return {
    left,
    right,
    jointWatched,
    leftSoloWatched,
    rightSoloWatched,
    childrenSoloWatched,
    jointPending,
  };
}

export function isDirectorStar(star) {
  return Boolean(star && (star.kind === 'director' || star.alameda === 'diretores'));
}

export function isDubladorStar(star) {
  return Boolean(star && (star.kind === 'dublador' || star.alameda === 'vozes'));
}

export function isComposerStar(star) {
  return Boolean(star && (star.kind === 'composer' || star.alameda === 'compositores'));
}

export function getUnlockRoadmapForStar(star) {
  if (isDirectorStar(star) && star?.isNewEraVisionary) {
    return RISING_STAR_UNLOCK_ROADMAP;
  }
  if (isDirectorStar(star)) {
    return DIRECTOR_UNLOCK_ROADMAP;
  }
  if (isDubladorStar(star)) {
    return DUBLADOR_UNLOCK_ROADMAP;
  }
  if (isComposerStar(star)) {
    return COMPOSER_UNLOCK_ROADMAP;
  }
  if (isCoupleStar(star)) {
    return COUPLE_UNLOCK_ROADMAP;
  }
  if (isCollectiveUnitShowcaseStar(star)) {
    return COLLECTIVE_UNLOCK_ROADMAP;
  }
  return WALK_UNLOCK_ROADMAP;
}

export function tierKeyForPct(pct, isDirector = false) {
  if (isDirector) {
    if (pct >= 90) return 'diamond';
    if (pct >= 80) return 'mythic';
    if (pct >= 60) return 'gold';
    if (pct >= 40) return 'silver';
    if (pct >= 20) return 'bronze';
    return 'carving';
  }
  if (pct >= 90) return 'diamond';
  if (pct >= 75) return 'mythic';
  if (pct >= 60) return 'gold';
  if (pct >= 45) return 'epic';
  if (pct >= 30) return 'silver';
  if (pct >= 15) return 'bronze';
  return 'carving';
}

export function resolveUnlocksForPct(
  pct,
  isDirector = false,
  isNewEraVisionary = false,
  isDublador = false,
  isCollectivePrototype = false
) {
  if (isDirector && isNewEraVisionary) {
    return {
      quoteUnlocked: pct >= 40,
      curiosity1Unlocked: pct >= 40,
      skinsUnlocked: pct >= 40,
      timelineUnlocked: pct >= 80,
      curiosities23Unlocked: pct >= 80,
      galaUnlocked: pct >= 80,
      immortalUnlocked: pct >= 100,
      verdictUnlocked: pct >= 100,
      voiceClipsUnlocked: false,
    };
  }
  if (isDirector) {
    return {
      quoteUnlocked: pct >= 20,
      curiosity1Unlocked: pct >= 40,
      skinsUnlocked: pct >= 40,
      timelineUnlocked: pct >= 60,
      curiosities23Unlocked: pct >= 80,
      galaUnlocked: pct >= 80,
      immortalUnlocked: pct >= 90,
      verdictUnlocked: pct >= 90,
      voiceClipsUnlocked: false,
    };
  }
  if (isDublador) {
    return {
      quoteUnlocked: pct >= 15,
      curiosity1Unlocked: pct >= 30,
      skinsUnlocked: pct >= 45,
      curiosities23Unlocked: false,
      timelineUnlocked: pct >= 75,
      galaUnlocked: pct >= 90,
      immortalUnlocked: pct >= 90,
      verdictUnlocked: false,
      voiceClipsUnlocked: pct >= 60,
    };
  }
  if (isCollectivePrototype) {
    return {
      quoteUnlocked: pct >= 15,
      skinsUnlocked: pct >= 30,
      curiosity1Unlocked: pct >= 45,
      curiosities23Unlocked: pct >= 60,
      timelineUnlocked: pct >= 75,
      galaUnlocked: pct >= 90,
      immortalUnlocked: pct >= 90,
      verdictUnlocked: false,
      voiceClipsUnlocked: false,
    };
  }
  return {
    quoteUnlocked: pct >= 15,
    curiosity1Unlocked: pct >= 30,
    skinsUnlocked: pct >= 45,
    curiosities23Unlocked: pct >= 60,
    timelineUnlocked: pct >= 75,
    galaUnlocked: pct >= 90,
    immortalUnlocked: pct >= 90,
    verdictUnlocked: false,
    voiceClipsUnlocked: false,
  };
}

function buildSimulatedDecades(films) {
  const map = new Map();
  for (const f of films) {
    const y = Number(f.releaseYear);
    if (!Number.isFinite(y) || y < 1900) continue;
    const dec = Math.floor(y / 10) * 10;
    const entry = map.get(dec) || {
      count: 0,
      ratings: [],
      topTitle: f.title,
      topPosterUrl: f.posterUrl || null,
      topRating: -1,
    };
    entry.count++;
    if (typeof f.userRating === 'number') {
      entry.ratings.push(f.userRating);
      if (f.userRating > entry.topRating) {
        entry.topRating = f.userRating;
        entry.topTitle = f.title;
        entry.topPosterUrl = f.posterUrl || null;
      }
    }
    map.set(dec, entry);
  }
  const decades = [...map.entries()]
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
      ? [...decades].sort((a, b) => b.count - a.count || (b.avgRating ?? -1) - (a.avgRating ?? -1))[0]
      : null;
  return { decades, favoriteDecade };
}

export function resolveEffectiveImmortalAura(rawAuraId, extraStars = 0) {
  const preset = IMMORTAL_AURA_PRESETS[rawAuraId] || IMMORTAL_AURA_PRESETS.prism;
  if ((Number(extraStars) || 0) >= preset.requiredStars) {
    return preset;
  }
  return IMMORTAL_AURA_PRESETS.prism;
}

/**
 * Calcula o mínimo de filmes assistidos cuja porcentagem arredondada atinge `targetPct`.
 */
export function minFilmsForWalkPct(ceiling, targetPct) {
  const safeCeiling = Math.max(1, Number(ceiling) || 1);
  if (targetPct <= 0) return 0;
  for (let k = 1; k <= safeCeiling + 1; k += 1) {
    if (Math.min(100, Math.round((k / safeCeiling) * 100)) >= targetPct) {
      return k;
    }
  }
  return safeCeiling;
}

/**
 * Aplica uma simulação não destrutiva de marco (0%–100%+★) sobre uma estrela para testes visuais.
 */
export function applySimulatedMilestoneToStar(star, simPct, simExtraStars = null, simOverrides = null) {
  if (!star) return star;
  const isDir = isDirectorStar(star);
  const isDub = isDubladorStar(star);
  const isCollective = isCollectiveUnitShowcaseStar(star);
  const isNewEraVisionary = isDir && Boolean(star.isNewEraVisionary);
  const pct = simPct != null ? simPct : star.percentage;
  const tierKey = isNewEraVisionary
    ? pct >= 100
      ? 'diamond'
      : pct >= 80
      ? 'mythic'
      : pct >= 40
      ? 'silver'
      : pct > 0
      ? 'carving'
      : 'cement'
    : tierKeyForPct(pct, isDir);
  const theme = isNewEraVisionary
    ? getRisingStarTheme(tierKey)
    : getThemeForTier(tierKey, isDir);
  const ceiling = Number(star.ceiling || 20);
  const extraStars =
    simExtraStars != null ? simExtraStars : simPct != null ? (pct >= 100 ? 2 : 0) : Number(star.extraStars || 0);
  const simWatchedCount =
    simPct != null
      ? pct >= 100
        ? ceiling + extraStars * WALK_FILMS_PER_EXTRA_STAR
        : pct === 0
        ? 0
        : minFilmsForWalkPct(ceiling, pct)
      : star.watchedCount;

  const unlocks = resolveUnlocksForPct(pct, isDir, isNewEraVisionary, isDub, isCollective);
  const featuredMemberName =
    simOverrides?.featuredMemberName !== undefined
      ? simOverrides.featuredMemberName
      : star.featuredMemberName || null;
  const featuredMemberObj =
    Array.isArray(star.groupMembers) && star.groupMembers.length > 0
      ? star.groupMembers.find((m) => m.name === featuredMemberName) || star.groupMembers[0]
      : null;
  const resolvedBasePhoto = featuredMemberObj?.photoUrl || star.photoUrl;

  const customSkinUrl =
    simOverrides?.customSkinUrl !== undefined
      ? simOverrides.customSkinUrl
      : star.customSkinUrl || null;
  const customSkinLabel =
    simOverrides?.customSkinLabel !== undefined
      ? simOverrides.customSkinLabel
      : star.customSkinLabel || 'Minha Foto Customizada';
  const switchingProtagonistOnly =
    simOverrides?.featuredMemberName !== undefined &&
    simOverrides?.selectedSkinUrl === undefined &&
    simOverrides?.customSkinUrl === undefined;
  const selectedSkinUrl = switchingProtagonistOnly
    ? null
    : simOverrides?.selectedSkinUrl !== undefined
    ? simOverrides.selectedSkinUrl
    : star.selectedSkinUrl || null;
  const selectedSkinLabel = switchingProtagonistOnly
    ? null
    : simOverrides?.selectedSkinLabel !== undefined
    ? simOverrides.selectedSkinLabel
    : star.selectedSkinLabel || null;

  let nextSkinOptions = Array.isArray(star.skinOptions) ? [...star.skinOptions] : [];
  if (isDir) {
    nextSkinOptions = nextSkinOptions.filter(
      (s) => s.id === 'default_portrait' || s.kind === 'custom'
    );
  }
  if (customSkinUrl) {
    nextSkinOptions = nextSkinOptions.filter((s) => s.id !== 'custom_user_skin');
    nextSkinOptions.push({
      id: 'custom_user_skin',
      label: customSkinLabel || 'Minha Foto Customizada',
      sublabel: 'Prévia Personalizada (Lab)',
      imageUrl: customSkinUrl,
      kind: 'custom',
    });
  }

  const requestedAura = unlocks.immortalUnlocked
    ? simOverrides?.immortalAura || star.immortalAura || 'prism'
    : 'prism';
  const immortalAura = unlocks.immortalUnlocked
    ? resolveEffectiveImmortalAura(requestedAura, extraStars).id
    : 'prism';

  // Para testar a Linha do Tempo, Estrela em Abertura e Mesa Secreta (90%+) com dados ricos:
  let effectiveWatchedFilms = Array.isArray(star.watchedFilms) ? [...star.watchedFilms] : [];
  if (simPct != null) {
    if (pct === 0) {
      effectiveWatchedFilms = [];
    } else if (simWatchedCount < effectiveWatchedFilms.length) {
      effectiveWatchedFilms = effectiveWatchedFilms.slice(0, simWatchedCount);
    } else if (
      (pct >= (isDir ? 60 : 75) ||
        (isDir && simWatchedCount > effectiveWatchedFilms.length) ||
        (isCollective && simWatchedCount > effectiveWatchedFilms.length)) &&
      Array.isArray(star.pendingFilms)
    ) {
      const targetFilmTotal =
        star.kind === 'director'
          ? Math.min(ceiling + Math.max(0, extraStars) * 2, Math.max(simWatchedCount, pct >= 90 ? ceiling : simWatchedCount))
          : Math.max(6, simWatchedCount);
      const existingNorm = new Set(effectiveWatchedFilms.map((f) => String(f.title || '').toLowerCase()));
      const fillers = star.pendingFilms.filter((p) => p?.title && !existingNorm.has(p.title.toLowerCase()));
      const synthScores = [9.5, 5.1, 8.9, 6.2, 9.8, 4.7, 8.3, 7.1, 9.1, 5.6, 8.6, 7.8];
      const baseYear = 2024;
      const allGroupNames = Array.isArray(star.groupMembers)
        ? star.groupMembers.map((m) => m.name).filter(Boolean)
        : [];
      const needed = Math.max(0, targetFilmTotal - effectiveWatchedFilms.length);
      fillers.slice(0, needed).forEach((pf, idx) => {
        effectiveWatchedFilms.push({
          movieId: -(idx + 101),
          title: pf.title,
          originalTitle: pf.title,
          releaseYear: pf.releaseYear || 2005 + idx * 3,
          posterUrl: pf.posterUrl || null,
          backdropUrl: null,
          userRating: synthScores[idx % synthScores.length],
          imdbRating: typeof pf.imdbRating === 'number' ? pf.imdbRating : 7.4,
          viewId: idx + 1,
          watchedAt: new Date(baseYear, idx, 10 + idx).toISOString(),
          monthSeen: (idx % 12) + 1,
          yearSeen: 2023 + Math.floor(idx / 3),
          character: pf.character || 'Papel Icônico',
          roleType: pf.roleType || (star.kind === 'director' ? 'director' : null),
          memberNames:
            Array.isArray(pf.memberNames) && pf.memberNames.length > 0
              ? pf.memberNames
              : allGroupNames,
          source: 'sim_timeline',
          isSimulatedDemo: true,
        });
      });
    }
  }

  const simDirectorStats =
    star.kind === 'director' && star.directorStats
      ? (() => {
          const bothCount = effectiveWatchedFilms.filter((f) => f.roleType === 'both').length;
          const directedOnlyCount = effectiveWatchedFilms.filter((f) => f.roleType === 'director').length;
          const writtenOnlyCount = effectiveWatchedFilms.filter((f) => f.roleType === 'writer').length;
          return {
            ...star.directorStats,
            bothCount,
            directedOnlyCount,
            writtenOnlyCount,
            totalDirectedWatched: bothCount + directedOnlyCount,
            totalWrittenWatched: bothCount + writtenOnlyCount,
          };
        })()
      : star.directorStats || null;

  const ratedEffective = effectiveWatchedFilms
    .filter((f) => typeof f.userRating === 'number')
    .sort((a, b) => Number(b.userRating) - Number(a.userRating) || (b.releaseYear || 0) - (a.releaseYear || 0));
  const simAvgRating =
    ratedEffective.length > 0
      ? Number((ratedEffective.reduce((acc, f) => acc + f.userRating, 0) / ratedEffective.length).toFixed(1))
      : pct === 0
      ? null
      : star.avgUserRating;
  const topUserFilm = ratedEffective.length > 0 ? ratedEffective[0] : effectiveWatchedFilms[0] || (pct === 0 ? null : star.topUserFilm) || null;
  const worstUserFilm = ratedEffective.length > 0 ? ratedEffective[ratedEffective.length - 1] : (pct === 0 ? null : star.worstUserFilm) || null;

  const chosenSigId =
    simOverrides?.signatureMovieId !== undefined
      ? simOverrides.signatureMovieId
      : star.signatureMovieId;
  const sigFilm =
    (chosenSigId && effectiveWatchedFilms.find((f) => Number(f.movieId) === Number(chosenSigId))) ||
    ratedEffective[0] ||
    effectiveWatchedFilms[0] ||
    star.signatureFilm ||
    null;

  const simDecadeBreakdown =
    effectiveWatchedFilms.length > (star.watchedFilms?.length || 0)
      ? buildSimulatedDecades(effectiveWatchedFilms)
      : star.decadeBreakdown;

  const rawBaseMilestones = Array.isArray(star.milestones) ? star.milestones : [];
  const baseMilestones = isCoupleStar(star)
    ? COUPLE_UNLOCK_ROADMAP.map((r) => ({
        thresholdPct: r.pct,
        tierKey: r.tierKey,
        label: r.title,
        icon: r.icon,
        xpReward: r.xpReward,
      }))
    : isCollective
    ? COLLECTIVE_UNLOCK_ROADMAP.map((r) => ({
        thresholdPct: r.pct,
        tierKey: r.tierKey,
        label: r.title,
        icon: r.icon,
        xpReward: r.xpReward,
      }))
    : isNewEraVisionary
    ? RISING_STAR_UNLOCK_ROADMAP.map((r) => ({
        thresholdPct: r.pct,
        id: `estrela_ascensao_${r.pct}`,
        tierKey: r.tierKey,
        label: r.title,
        icon: r.icon,
        accentHex: getRisingStarTheme(r.tierKey).accentHex,
        xpReward: r.xpReward,
      }))
    : isDir && rawBaseMilestones.length !== 5
    ? DIRECTOR_UNLOCK_ROADMAP.map((r) => ({
        thresholdPct: r.pct,
        tierKey: r.tierKey,
        label: r.title,
        icon: r.icon,
        xpReward: r.xpReward,
      }))
    : rawBaseMilestones;
  const nextMilestones = baseMilestones.map((m) => {
    const unlocked = pct >= m.thresholdPct;
    const targetCount = minFilmsForWalkPct(ceiling, m.thresholdPct);
    return {
      ...m,
      targetCount,
      unlocked,
      remainingFilms: unlocked ? 0 : Math.max(1, targetCount - simWatchedCount),
    };
  });

  const unlockFloor = isDir ? (isNewEraVisionary ? 40 : 20) : 15;
  const nextMilestone = nextMilestones.find((m) => !m.unlocked) || null;
  const simPotentialXp = computeWalkXpClient(
    Math.min(100, pct),
    extraStars,
    isDir,
    isNewEraVisionary
  );

  const simGroupMembers =
    isCollective && simPct != null && Array.isArray(star.groupMembers)
      ? star.groupMembers.map((gm) => {
          const memberFilms = effectiveWatchedFilms.filter(
            (f) => Array.isArray(f.memberNames) && f.memberNames.includes(gm.name)
          );
          const rated = memberFilms
            .filter((f) => typeof f.userRating === 'number')
            .sort(
              (a, b) => Number(b.userRating) - Number(a.userRating) || (b.releaseYear || 0) - (a.releaseYear || 0)
            );
          const avg =
            rated.length > 0
              ? Number((rated.reduce((s, f) => s + f.userRating, 0) / rated.length).toFixed(1))
              : null;
          return {
            ...gm,
            watchedCount: memberFilms.length,
            avgUserRating: avg,
            topUserFilm: rated[0] || memberFilms[0] || null,
            worstUserFilm: rated.length > 0 ? rated[rated.length - 1] : null,
          };
        })
      : star.groupMembers;

  return {
    ...star,
    groupMembers: simGroupMembers,
    percentage: Math.min(100, pct),
    watchedCount: simWatchedCount,
    extraStars,
    rpgRank: resolveWalkRpgRank(Math.min(100, pct), extraStars, isDir, isNewEraVisionary),
    rpgClassLabel: isCoupleStar(star) ? null : star.rpgClassLabel || star.rpgTitle || star.tagline,
    statusTierKey: tierKey,
    statusLabel: theme.label,
    statusIcon: theme.icon,
    accentHex: theme.accentHex,
    isStickerUnlocked: pct >= unlockFloor,
    isInaugurated: pct >= unlockFloor,
    isDiamond: isNewEraVisionary ? pct >= 100 : pct >= 90,
    isStuck: pct >= unlockFloor,
    stuckTier: pct >= unlockFloor ? tierKey : null,
    featuredMemberName: featuredMemberObj?.name || featuredMemberName,
    photoUrl: resolvedBasePhoto,
    skinOptions: nextSkinOptions,
    customSkinUrl,
    customSkinLabel,
    selectedSkinUrl,
    selectedSkinLabel,
    activePhotoUrl: unlocks.skinsUnlocked && selectedSkinUrl ? selectedSkinUrl : resolvedBasePhoto,
    immortalAura,
    signatureMovieId: sigFilm ? Number(sigFilm.movieId) : null,
    signatureFilm: sigFilm
      ? {
          movieId: Number(sigFilm.movieId),
          title: sigFilm.title,
          releaseYear: sigFilm.releaseYear || null,
          userRating: sigFilm.userRating ?? null,
          character: sigFilm.character || null,
        }
      : null,
    watchedFilms: effectiveWatchedFilms,
    directorStats: simDirectorStats,
    directorObsessions:
      Array.isArray(star.directorObsessions) && star.directorObsessions.length > 0
        ? star.directorObsessions
        : isDirectorStar(star)
        ? [
            {
              icon: '🎬',
              title: 'Assinatura Visual de Enquadramento',
              description: 'Planos sequência, enquadramentos simétricos e ritmo de montagem inconfundível.',
            },
            {
              icon: '✍️',
              title: 'Subtexto & Virada no Terceiro Ato',
              description: 'Camadas ocultas nos diálogos que mudam de sentido perto do desfecho.',
            },
            {
              icon: '🔊',
              title: 'Clima Sonoro Tenso',
              description: 'Silêncios calculados e trilha musical usada como armadilha narrativa.',
            },
          ]
        : [],
    avgUserRating: simAvgRating,
    topUserFilm,
    worstUserFilm,
    potentialXp: simPotentialXp,
    rpgXp: star.isSimulated ? simPotentialXp : star.claimedXp ?? simPotentialXp,
    decadeBreakdown: simDecadeBreakdown,
    unlocks,
    voiceClipsUnlocked: Boolean(unlocks.voiceClipsUnlocked),
    milestones: nextMilestones,
    nextMilestone,
    rpgStats: undefined,
    isSimulated: simPct != null || simExtraStars != null || Boolean(simOverrides),
  };
}

function getWalkTierPctBand(tierKey, isDirector = false, isNewEraVisionary = false) {
  if (isDirector && isNewEraVisionary) {
    if (tierKey === 'diamond') return [100, 100];
    if (tierKey === 'mythic' || tierKey === 'gold') return [80, 99];
    if (tierKey === 'silver' || tierKey === 'bronze' || tierKey === 'epic') return [40, 79];
    return [0, 39];
  }
  if (isDirector) {
    if (tierKey === 'diamond') return [90, 100];
    if (tierKey === 'mythic') return [80, 89];
    if (tierKey === 'gold') return [60, 79];
    if (tierKey === 'silver') return [40, 59];
    if (tierKey === 'bronze') return [20, 39];
    return [0, 19];
  }
  if (tierKey === 'diamond') return [90, 100];
  if (tierKey === 'mythic') return [75, 89];
  if (tierKey === 'gold') return [60, 74];
  if (tierKey === 'epic') return [45, 59];
  if (tierKey === 'silver') return [30, 44];
  if (tierKey === 'bronze') return [15, 29];
  return [0, 14];
}

/**
 * Mascara o estado visual/progresso de uma estrela enquanto houver pacotinho misterioso lacrado (`pending`),
 * evitando spoilers e bloqueando botões de colar/atualizar por cima antes da abertura do pacote.
 */
export function maskStarUntilPackOpened(star) {
  if (!star || star.isSimulated || !star.pendingPackId) return star;

  const isDir = isDirectorStar(star);
  const isDub = isDubladorStar(star);
  const isNewEraVisionary = isDir && Boolean(star.isNewEraVisionary);
  const unlockFloor = isDir ? (isNewEraVisionary ? 40 : 20) : 15;
  const ceiling = Math.max(1, Number(star.ceiling || 20));
  const rawFromTier = star.pendingPackFromTier || (isDir ? 'carving' : 'cement');
  const baselineTier =
    star.isStuck && star.stuckTier ? star.stuckTier : rawFromTier;
  const baselineIsLocked =
    !star.isStuck &&
    (star.pendingPackType === 'new_sticker' ||
      baselineTier === 'cement' ||
      baselineTier === 'carving');

  const [bandMin, bandMax] = getWalkTierPctBand(baselineTier, isDir, isNewEraVisionary);
  const rawCandidatePct =
    Number(star.pendingPackFromPct || 0) > 0
      ? Number(star.pendingPackFromPct)
      : Number(star.claimedXpPct || 0);

  let maskedPct;
  if (baselineIsLocked) {
    const fallbackPrevPct = Math.round(
      (Math.max(0, Number(star.watchedCount || 0) - 1) / ceiling) * 100
    );
    maskedPct = Math.max(
      0,
      Math.min(bandMax, rawCandidatePct > 0 ? rawCandidatePct : fallbackPrevPct)
    );
  } else {
    maskedPct =
      rawCandidatePct > 0
        ? Math.max(bandMin, Math.min(bandMax, rawCandidatePct))
        : bandMin;
  }

  const maskedExtraStars = star.isStuck
    ? Math.max(0, Number(star.stuckExtraStars || 0))
    : star.pendingPackType === 'extra_star'
    ? Math.max(0, Number(star.extraStars || 0) - 1)
    : 0;

  let maskedWatched;
  if (baselineIsLocked) {
    const minUnlockFilms = minFilmsForWalkPct(ceiling, unlockFloor);
    maskedWatched = Math.min(
      Math.max(0, Number(star.watchedCount || 0) - 1),
      Math.max(0, minUnlockFilms - 1)
    );
  } else if (maskedPct >= 100) {
    maskedWatched = Math.min(
      Number(star.watchedCount || 0),
      ceiling + maskedExtraStars * WALK_FILMS_PER_EXTRA_STAR
    );
  } else {
    maskedWatched = Math.min(
      Number(star.watchedCount || 0),
      minFilmsForWalkPct(ceiling, maskedPct)
    );
  }

  const maskedTheme = isNewEraVisionary
    ? getRisingStarTheme(baselineTier)
    : getThemeForTier(baselineTier, isDir);
  const maskedUnlocks = resolveUnlocksForPct(
    maskedPct,
    isDir,
    isNewEraVisionary,
    isDub,
    isCollectiveUnitShowcaseStar(star)
  );
  const rawMilestones = Array.isArray(star.milestones) ? star.milestones : [];
  const maskedMilestones = rawMilestones.map((m) => {
    const unlocked = maskedPct >= m.thresholdPct;
    const targetCount = minFilmsForWalkPct(ceiling, m.thresholdPct);
    return {
      ...m,
      targetCount,
      unlocked,
      remainingFilms: unlocked ? 0 : Math.max(1, targetCount - maskedWatched),
    };
  });
  const maskedNextMilestone = maskedMilestones.find((m) => !m.unlocked) || null;
  const maskedRpgRank = resolveWalkRpgRank(
    maskedPct,
    maskedExtraStars,
    isDir,
    isNewEraVisionary
  );

  return {
    ...star,
    percentage: maskedPct,
    watchedCount: maskedWatched,
    extraStars: maskedExtraStars,
    rpgRank: maskedRpgRank,
    statusTierKey: baselineTier,
    statusLabel: maskedTheme.label,
    statusIcon: maskedTheme.icon,
    accentHex: maskedTheme.accentHex,
    isStickerUnlocked: !baselineIsLocked && maskedPct >= unlockFloor,
    isInaugurated: !baselineIsLocked && maskedPct >= unlockFloor,
    isDiamond: isNewEraVisionary ? maskedPct >= 100 : maskedPct >= 90,
    hasRarityUpgradeToStick: false,
    signatureFilm:
      maskedUnlocks.galaUnlocked || maskedUnlocks.immortalUnlocked
        ? star.signatureFilm
        : null,
    immortalAura: maskedUnlocks.immortalUnlocked ? star.immortalAura : 'prism',
    activePhotoUrl: maskedUnlocks.skinsUnlocked
      ? star.activePhotoUrl
      : star.photoUrl,
    unlocks: maskedUnlocks,
    voiceClipsUnlocked: Boolean(maskedUnlocks.voiceClipsUnlocked),
    milestones: maskedMilestones,
    nextMilestone: maskedNextMilestone,
  };
}

export const COLLECTIVE_UNIT_SHOWCASE_IDS = new Set(['cf_infancia_ouro_br']);

export function isCollectiveUnitShowcaseStar(star) {
  if (!star) return false;
  if (COLLECTIVE_UNIT_SHOWCASE_IDS.has(star.id)) return true;
  return (
    star.alameda === 'grupos' &&
    Array.isArray(star.groupMembers) &&
    star.groupMembers.length >= 2
  );
}

function parseBrDateNumeric(dateStr) {
  const match = String(dateStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  return Number(`${match[3]}${match[2]}${match[1]}`);
}

function resolveCollectiveMemberBirthYear(member) {
  const dob = parseBrDateNumeric(member?.birthdayBr);
  if (dob !== null) return Math.floor(dob / 10000);
  const yearMatch = String(member?.lifespanLabel || '').match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch) return Number(yearMatch[1]);
  if (!member?.isDeceased && typeof member?.age === 'number') {
    return new Date().getFullYear() - member.age;
  }
  return null;
}

export function sortCollectiveMembersOldestFirst(members) {
  const list = Array.isArray(members) ? [...members] : [];
  return list.sort((a, b) => {
    const dobA = parseBrDateNumeric(a?.birthdayBr);
    const dobB = parseBrDateNumeric(b?.birthdayBr);
    if (dobA !== null && dobB !== null && dobA !== dobB) {
      return dobA - dobB;
    }

    const birthYearA = resolveCollectiveMemberBirthYear(a);
    const birthYearB = resolveCollectiveMemberBirthYear(b);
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
  });
}

export function sortCollectiveMembersForRanking(members) {
  const list = Array.isArray(members) ? [...members] : [];
  return list.sort((a, b) => {
    const watchedDiff = Number(b?.watchedCount || 0) - Number(a?.watchedCount || 0);
    if (watchedDiff !== 0) return watchedDiff;

    const ageA = typeof a?.age === 'number' ? a.age : null;
    const ageB = typeof b?.age === 'number' ? b.age : null;
    if (ageA !== null && ageB !== null && ageA !== ageB) {
      return ageA - ageB; // Desempate no mais jovem
    }
    if (ageA !== null && ageB === null) return -1;
    if (ageA === null && ageB !== null) return 1;

    const dobA = parseBrDateNumeric(a?.birthdayBr);
    const dobB = parseBrDateNumeric(b?.birthdayBr);
    if (dobA !== null && dobB !== null && dobA !== dobB) {
      return dobB - dobA; // Data de nascimento mais recente = mais jovem
    }

    const ratingDiff =
      Number(b?.avgUserRating ?? -1) - Number(a?.avgUserRating ?? -1);
    if (ratingDiff !== 0) return ratingDiff;

    return String(a?.name || '').localeCompare(String(b?.name || ''), 'pt-BR');
  });
}

export function resolveCollectiveMvpMember(members) {
  const ranked = sortCollectiveMembersForRanking(members);
  return ranked.find((m) => Number(m?.watchedCount || 0) > 0) || null;
}

const COLLECTIVE_MEMBER_FEATURE_FILM_FALLBACK = {
  // Turma de Hawkins (Stranger Things)
  'Millie Bobby Brown': 'Enola Holmes (2020)',
  'Finn Wolfhard': 'It: A Coisa (2017)',
  'Sadie Sink': 'A Baleia (2022)',
  'Gaten Matarazzo': 'Honor Society (2022)',
  'Caleb McLaughlin': 'Alma de Cowboy (2020)',
  'Noah Schnapp': 'Ponte dos Espiões (2015)',
  // Clã Skarsgård
  'Stellan Skarsgård': 'Duna (2021)',
  'Alexander Skarsgård': 'O Homem do Norte (2022)',
  'Gustaf Skarsgård': 'Oppenheimer (2023)',
  'Bill Skarsgård': 'It: A Coisa (2017)',
  'Valter Skarsgård': 'Lords of Chaos (2018)',
  'Ossian Skarsgård': 'A Esposa (2017)',
  'Kolbjörn Skarsgård': null,
  // Infância de Ouro do Brasil
  'Vinícius de Oliveira': 'Central do Brasil (1998)',
  'Douglas Silva': 'Cidade de Deus (2002)',
  'Michel Joelsas': 'O Ano em que Meus Pais Saíram de Férias (2006)',
  'Guilherme Silveira': 'Ainda Estou Aqui (2024)',
  'Cícero Lucas': 'Marte Um (2022)',
  'Yuri Gomes': 'Feito Pipa (2026)',
  // Família Adams Foster
  'Teri Polo': 'Entrando Numa Fria (2000)',
  'Sherri Saum': 'Uma Incrível História de Adoção (2003)',
  'Maia Mitchell': 'Teen Beach Movie (2013)',
  'Hayden Byerly': '11/11/11 (2011)',
  'David Lambert': 'A Salva-Vidas (2013)',
  'Cierra Ramirez': 'Garota em Progresso (2012)',
  'Noah Centineo': 'Para Todos os Garotos que Já Amei (2018)',
  'Jake T. Austin': 'Rio (2011)',
  // Corações de Truham (Heartstopper)
  'Kit Connor': 'Robô Selvagem (2024)',
  'Joe Locke': null,
  'Yasmin Finney': null,
  'William Gao': null,
  'Olivia Colman': 'A Favorita (2018)',
  'Hayley Atwell': 'Capitão América: O Primeiro Vingador (2011)',
  // Lendas da Mansão X
  'Halle Berry': 'X-Men: O Filme (2000)',
  'Famke Janssen': 'X-Men: O Filme (2000)',
  'Alan Cumming': 'X-Men 2 (2003)',
  'Anna Paquin': 'O Piano (1993)',
  'Rebecca Romijn': 'X-Men: O Filme (2000)',
  'Shawn Ashmore': 'X-Men: O Filme (2000)',
  // Grey's Anatomy
  'Ellen Pompeo': 'Prenda-me se For Capaz (2002)',
  'Patrick Dempsey': 'Encantada (2007)',
  'Sandra Oh': 'Red: Crescer é uma Fera (2022)',
  'Eric Dane': 'Marley & Eu (2008)',
  'Katherine Heigl': 'Ligeiramente Grávidos (2007)',
  'Kate Walsh': 'As Vantagens de Ser Invisível (2012)',
  'Greg Germann': 'Bolt: Supercão (2008)',
  'Martin Henderson': 'O Chamado (2002)',
  // Golpe da Garça (Karatê Kid)
  'Ralph Macchio': 'Karatê Kid: A Hora da Verdade (1984)',
  'William Zabka': 'Karatê Kid: A Hora da Verdade (1984)',
  'Yuji Okumoto': 'Karatê Kid II (1986)',
  'Hilary Swank': 'Menina de Ouro (2004)',
  'Jaden Smith': 'Karatê Kid (2010)',
  'Ben Wang': 'Karatê Kid: Lendas (2025)',
  // Irmandade Ninja
  'Alan Ritchson': 'As Tartarugas Ninja (2014)',
  'Corey Feldman': 'Os Goonies (1985)',
  'Brian Tochi': 'As Tartarugas Ninja (1990)',
  'Brady Noon': 'As Tartarugas Ninja: Caos Mutante (2023)',
  'Max Elliott Slade': '3 Ninjas (1992)',
  'Michael Treanor': '3 Ninjas (1992)',
  // Esquadrão Morfar
  'Dacre Montgomery': 'Power Rangers (2017)',
  'Naomi Scott': 'Aladdin (2019)',
  'Ludi Lin': 'Power Rangers (2017)',
  'Bill Hader': 'Divertida Mente (2015)',
  'David Yost': 'Power Rangers: O Filme (1995)',
  'Johnny Yong Bosch': 'Power Rangers: O Filme (1995)',
  // Meninos Que Nunca Crescem (Peter Pan)
  'Betty Bronson': 'Peter Pan (1924)',
  'Bobby Driscoll': 'Peter Pan (1953)',
  'Blayne Weaver': 'De Volta à Terra do Nunca (2002)',
  'Jeremy Sumpter': 'Peter Pan (2003)',
  'Levi Miller': 'Peter Pan (2015)',
  'Jordan A. Nash': 'Alice e Peter: Onde Nascem os Sonhos (2020)',
  'Alexander Molony': 'Peter Pan & Wendy (2023)',
  'Freddie Highmore': 'Em Busca da Terra do Nunca (2004)',
  // Quintetos, Quartetos, Trios & Duplas restantes de Elencos
  'Jensen Ackles': 'Dia dos Namorados Macabro 3D (2009)',
  'Jared Padalecki': 'A Casa de Cera (2005)',
  'Misha Collins': 'Garota, Interrompida (1999)',
  'Vera Farmiga': 'Invocação do Mal (2013)',
  'Patrick Wilson': 'Invocação do Mal (2013)',
  'Christopher Judge': null,
  'Sunny Suljic': 'Anos 90 (2018)',
  'Meryl Streep': 'O Diabo Veste Prada (2006)',
  'Viola Davis': 'Um Limite Entre Nós (2016)',
  'Regina Casé': 'Que Horas Ela Volta? (2015)',
  'Adriana Esteves': 'Benzinho (2018)',
  'Murilo Benício': 'O Homem do Ano (2003)',
  'Glória Pires': 'Se Eu Fosse Você (2006)',
  'Gael García Bernal': 'Diários de Motocicleta (2004)',
  'Diego Luna': 'Rogue One: Uma História Star Wars (2016)',
  'Ken Watanabe': 'O Último Samurai (2003)',
  'Hiroyuki Sanada': 'John Wick 4: Baba Yaga (2023)',
  'Cillian Murphy': 'Oppenheimer (2023)',
  'Saoirse Ronan': 'Lady Bird: A Hora de Voar (2017)',
  'Andrew Scott': 'Todos Nós Desconhecidos (2023)',
  'Jessie Buckley': 'A Filha Perdida (2021)',
  'Brendan Fraser': 'A Baleia (2022)',
  'Michelle Yeoh': 'Tudo em Todo o Lugar ao Mesmo Tempo (2022)',
  'Ke Huy Quan': 'Tudo em Todo o Lugar ao Mesmo Tempo (2022)',
  'River Phoenix': 'Conta Comigo (1986)',
  'Joaquin Phoenix': 'Coringa (2019)',
  'Sir Patrick Stewart': 'Logan (2017)',
  'Sir Ian McKellen': 'Deuses e Monstros (1998)',
  'Dakota Fanning': 'Guerra dos Mundos (2005)',
  'Elle Fanning': 'Malévola (2014)',
  'Eden Dambrine': 'Close (2022)',
  'Lou Goossens': 'Corações Jovens (2024)',
  'Soya Kurokawa': 'Monster (2023)',
  'Yuya Yagira': 'Ninguém Pode Saber (2004)',
  'Sônia Braga': 'Bacurau (2019)',
  'Alice Braga': 'Cidade de Deus (2002)',
  'Macaulay Culkin': 'Esqueceram de Mim (1990)',
  'Elijah Wood': 'O Senhor dos Anéis: A Sociedade do Anel (2001)',
  'Simu Liu': 'Shang-Chi e a Lenda dos Dez Anéis (2021)',
  'Gemma Chan': 'Podres de Ricos (2018)',
  'Henry Golding': 'Podres de Ricos (2018)',
  'Matheus Nachtergaele': 'O Auto da Compadecida (2000)',
  'Ingrid Guimarães': 'De Pernas pro Ar (2010)',
  'Fábio Porchat': 'Meu Passado Me Condena (2013)',
  'Humberto Carrão': 'Ainda Estou Aqui (2024)',
  'Gregório Duvivier': 'A Vida Invisível (2019)',
  'Adam Driver': 'História de um Casamento (2019)',
  'Samara Weaving': 'Casamento Sangrento (2019)',
  'Christopher Abbott': 'Pobres Criaturas (2023)',
  'Inde Navarrette': 'Wander Darkly (2020)',
  'Maya Boyd': null,
  'Elliot Page': 'Juno (2007)',
  'Emma Corrin': 'Deadpool & Wolverine (2024)',
  'Janelle Monáe': 'Moonlight: Sob a Luz do Luar (2016)',
  'Daniel Radcliffe': 'Harry Potter e a Pedra Filosofal (2001)',
  'Emma Watson': 'Adoráveis Mulheres (2019)',
  'Rupert Grint': 'Batem à Porta (2023)',
  'Haley Joel Osment': 'O Sexto Sentido (1999)',
  'Taylor Lautner': 'As Aventuras de Sharkboy e Lavagirl (2005)',
  'Cayden Boyd': 'As Aventuras de Sharkboy e Lavagirl (2005)',
  'Daryl Sabara': 'Pequenos Espiões (2001)',
  'Alexa PenaVega': 'Pequenos Espiões (2001)',
  'Grace Kelly': 'Janela Indiscreta (1954)',
  'Ray Milland': 'Farrapo Humano (1945)',
  'Farley Granger': 'Festim Diabólico (1948)',
  'Chris Tucker': 'A Hora do Rush (1998)',
  'Martin Lawrence': 'Bad Boys (1995)',
  'Hailee Steinfeld': 'Bumblebee (2018)',
  'Megan Fox': 'Transformers (2007)',
  'John Turturro': 'Batman (2022)',
  'Josh Duhamel': 'Transformers (2007)',
  'Tyrese Gibson': 'Transformers (2007)',
  'Dira Paes': '2 Filhos de Francisco (2005)',
  'Irandhir Santos': 'Tropa de Elite 2 (2010)',
  'Seu Jorge': 'Cidade de Deus (2002)',
  'Owen Cooper': 'O Morro dos Ventos Uivantes (2026)',
  'Woody Norman': 'Sempre em Frente (2021)',
  'Roman Griffin Davis': 'Jojo Rabbit (2019)',
  'Dafne Keen': 'Logan (2017)',
  'Mason Thames': 'Como Treinar o Seu Dragão (2025)',
  'Nico Parker': 'Como Treinar o Seu Dragão (2025)',
  'Julian Dennison': 'Deadpool 2 (2018)',
  'Benjamin Evan Ainsworth': 'Pinóquio (2022)',
  'Bo Bragason': 'Os Radleys (2024)',
  'Cary Christopher': 'A Hora do Mal (2025)',
  'Luke Speakman': 'A Hora do Mal (2025)',
  'Bruna Marquezine': 'Besouro Azul (2023)',
  'Maisa Silva': 'Carrossel: O Filme (2015)',
  'Larissa Manoela': 'O Palhaço (2011)',
  'Donald Sutherland': 'Jogos Vorazes (2012)',
  'Kiefer Sutherland': 'Conta Comigo (1986)',
  'Jaeden Martell': 'It: A Coisa (2017)',
  'Sophia Lillis': 'It: A Coisa (2017)',
  'Jackson Robert Scott': 'It: A Coisa (2017)',
  // Dinastia Hawke
  'Ethan Hawke': 'Sociedade dos Poetas Mortos (1989)',
  'Maya Hawke': 'Divertida Mente 2 (2024)',
  // Mestres da Transformação
  'Andy Serkis': 'O Senhor dos Anéis: A Sociedade do Anel (2001)',
  'Doug Jones': 'O Labirinto do Fauno (2006)',
  'Javier Botet': 'REC (2007)',
  // Dupla Cornetto
  'Simon Pegg': 'Todo Mundo Quase Morto (2004)',
  'Nick Frost': 'Chumbo Grosso (2007)',
  // Onda Coreana: Hallyu de Ouro
  'Gong Yoo': 'Invasão Zumbi (2016)',
  'Ma Dong-seok': 'Invasão Zumbi (2016)',
  'Choi Woo-shik': 'Parasita (2019)',
  'Bae Doona': 'O Hospedeiro (2006)',
  // Por Trás da Máscara (Jason)
  'Kane Hodder': 'Terror no Pântano (2006)',
  'Derek Mears': 'Sexta-Feira 13 (2009)',
  'Ted White': 'Sexta-Feira 13 - Parte IV: O Capítulo Final (1984)',
  'Ken Kirzinger': 'Freddy vs. Jason (2003)',
  'Ari Lehman': 'Sexta-Feira 13 (1980)',
  'Steve Dash': 'Sexta-Feira 13 - Parte 2 (1981)',
  // Divas do Microfone ao Oscar
  'Cher': 'Feitiço da Lua (1987)',
  'Lady Gaga': 'Nasce Uma Estrela (2018)',
  'Barbra Streisand': 'Funny Girl: A Garota Genial (1968)',
  'Rihanna': 'Oito Mulheres e um Segredo (2018)',
  'Jennifer Hudson': 'Dreamgirls: Em Busca de um Sonho (2006)',
  // Da Rima Para as Telonas
  'Queen Latifah': 'Chicago (2002)',
  'Ludacris': 'Velozes & Furiosos 5: Operação Rio (2011)',
  'Common': 'John Wick: Um Novo Dia para Matar (2017)',
  'Kid Cudi': 'X: A Marca da Morte (2022)',
  'LL Cool J': 'Do Fundo do Mar (1999)',
  'Awkwafina': 'Shang-Chi e a Lenda dos Dez Anéis (2021)',
  // Infância Sombria
  'Mckenna Grace': 'Annabelle 3: De Volta para Casa (2019)',
  'Isabelle Fuhrman': 'A Órfã (2009)',
  'Christina Ricci': 'A Família Addams (1991)',
  'Abigail Breslin': 'Sinais (2002)',
  // Infância da Sessão da Tarde
  'Drew Barrymore': 'E.T.: O Extraterrestre (1982)',
  'Sean Astin': 'O Senhor dos Anéis: A Sociedade do Anel (2001)',
  'Mara Wilson': 'Matilda (1996)',
  'Anna Chlumsky': 'Meu Primeiro Amor (1991)',
  "Jerry O'Connell": 'Conta Comigo (1986)',
};

export function extractMemberPrincipalFilm(member) {
  if (!member) return null;
  if (member?.topUserFilm?.title) {
    return member.topUserFilm.releaseYear
      ? `${member.topUserFilm.title} (${member.topUserFilm.releaseYear})`
      : member.topUserFilm.title;
  }
  if (member?.principalFeatureFilm?.title) {
    return member.principalFeatureFilm.releaseYear
      ? `${member.principalFeatureFilm.title} (${member.principalFeatureFilm.releaseYear})`
      : member.principalFeatureFilm.title;
  }
  if (Object.prototype.hasOwnProperty.call(COLLECTIVE_MEMBER_FEATURE_FILM_FALLBACK, member.name)) {
    return COLLECTIVE_MEMBER_FEATURE_FILM_FALLBACK[member.name] || null;
  }
  return null;
}

const COLLECTIVE_THEME_PRESETS_BY_ID = {
  cf_infancia_ouro_br: {
    shortLabel: 'INFÂNCIA DE OURO',
    headerBadge: '🇧🇷 TEMA • INFÂNCIA DE OURO DO BRASIL',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-amber-950/90 to-emerald-950/90 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#081d14] via-[#131006] to-[#0a1318]',
    innerLineColor: 'rgba(251, 191, 36, 0.38)',
  },
  cf_stranger_things_kids: {
    shortLabel: 'TURMA DE HAWKINS',
    headerBadge: '🚲 TEMA • HAWKINS & MUNDO INVERTIDO',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-rose-950/90 via-indigo-950/90 to-zinc-950 border-rose-400/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1b0910] via-[#0e0c1a] to-[#09121a]',
    innerLineColor: 'rgba(244, 63, 94, 0.38)',
  },
  cf_cla_skarsgard: {
    shortLabel: 'CLÃ SKARSGÅRD',
    headerBadge: '🇸🇪 TEMA • DINASTIA SKARSGÅRD',
    accentTextClass: 'text-sky-300',
    badgeBgClass: 'bg-gradient-to-r from-sky-950/90 via-amber-950/80 to-indigo-950/90 border-sky-400/55 text-sky-200',
    panelBgClass: 'bg-gradient-to-br from-[#081322] via-[#111019] to-[#191307]',
    innerLineColor: 'rgba(56, 189, 248, 0.36)',
  },
  cf_familia_adams_foster: {
    shortLabel: 'ADAMS FOSTER',
    headerBadge: '🏡 TEMA • FAMÍLIA ADAMS FOSTER',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-teal-950/90 via-rose-950/85 to-zinc-950 border-teal-400/55 text-teal-200',
    panelBgClass: 'bg-gradient-to-br from-[#091b1a] via-[#130f17] to-[#1a0e13]',
    innerLineColor: 'rgba(45, 212, 191, 0.35)',
  },
  cf_heartstopper_nelson_truham: {
    shortLabel: 'TRUHAM & NELSON',
    headerBadge: '🍂 TEMA • CORAÇÕES DE TRUHAM',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-teal-950/85 to-indigo-950/90 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#0a1b1c] via-[#15130a] to-[#0b131d]',
    innerLineColor: 'rgba(251, 191, 36, 0.36)',
  },
  cf_lendas_mansao_x_2000: {
    shortLabel: 'LENDAS MANSÃO X',
    headerBadge: '🧬 TEMA • SEXTETO DA MANSÃO X',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-blue-950/90 via-amber-950/85 to-slate-950 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#081324] via-[#0e101b] to-[#191306]',
    innerLineColor: 'rgba(250, 204, 21, 0.38)',
  },
  cf_greys_anatomy: {
    shortLabel: 'PLANTÃO SEATTLE',
    headerBadge: '🩺 TEMA • GREY SLOAN MEMORIAL',
    accentTextClass: 'text-cyan-300',
    badgeBgClass: 'bg-gradient-to-r from-cyan-950/90 via-slate-900 to-teal-950/90 border-cyan-400/55 text-cyan-200',
    panelBgClass: 'bg-gradient-to-br from-[#071821] via-[#0d131a] to-[#0f171d]',
    innerLineColor: 'rgba(34, 211, 238, 0.36)',
  },
  cf_golpe_da_garca: {
    shortLabel: 'FAIXA ETERNA',
    headerBadge: '🥋 TEMA • DOJO & FAIXA ETERNA',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-red-950/90 via-amber-950/85 to-zinc-950 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#1d0b09] via-[#13100b] to-[#1a1207]',
    innerLineColor: 'rgba(245, 158, 11, 0.36)',
  },
  cf_irmandade_ninja: {
    shortLabel: 'IRMANDADE NINJA',
    headerBadge: '🥷 TEMA • IRMANDADE & TATAME',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-red-950/80 to-zinc-950 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#081b12] via-[#0f1215] to-[#1a0b0e]',
    innerLineColor: 'rgba(52, 211, 153, 0.36)',
  },
  cf_esquadrao_morfar: {
    shortLabel: 'ESQUADRÃO RANGER',
    headerBadge: '⚡ TEMA • HORA DE MORFAR',
    accentTextClass: 'text-cyan-300',
    badgeBgClass: 'bg-gradient-to-r from-blue-950/90 via-purple-950/85 to-amber-950/85 border-cyan-400/55 text-cyan-200',
    panelBgClass: 'bg-gradient-to-br from-[#091224] via-[#120b1f] to-[#1a1306]',
    innerLineColor: 'rgba(56, 189, 248, 0.38)',
  },
  cf_meninos_nunca_crescem: {
    shortLabel: 'TERRA DO NUNCA',
    headerBadge: '✨ TEMA • RUMO À TERRA DO NUNCA',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-indigo-950/85 to-amber-950/85 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#071d18] via-[#0a1220] to-[#161306]',
    innerLineColor: 'rgba(16, 185, 129, 0.38)',
  },
  cf_pilares_tela_verde_amarela: {
    shortLabel: 'TELA VERDE-AMARELA',
    headerBadge: '🇧🇷 TEMA • PILARES DO BRASIL',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-amber-950/85 to-sky-950/90 border-emerald-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#071c12] via-[#131206] to-[#08121f]',
    innerLineColor: 'rgba(52, 211, 153, 0.36)',
  },
  cf_nova_era_mutante_2028: {
    shortLabel: 'NOVA ERA X-2028',
    headerBadge: '🧬 TEMA • NOVA ERA MUTANTE',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-blue-950/90 via-indigo-950/85 to-amber-950/85 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#091224] via-[#100e1c] to-[#181207]',
    innerLineColor: 'rgba(250, 204, 21, 0.36)',
  },
  cf_tubaroes_espioes_videntes: {
    shortLabel: 'CLÁSSICOS DA SESSÃO',
    headerBadge: '🦈 TEMA • TUBARÕES, ESPIÕES & VIDENTES',
    accentTextClass: 'text-cyan-300',
    badgeBgClass: 'bg-gradient-to-r from-cyan-950/90 via-fuchsia-950/85 to-zinc-950 border-cyan-400/55 text-cyan-200',
    panelBgClass: 'bg-gradient-to-br from-[#081822] via-[#150b1c] to-[#101018]',
    innerLineColor: 'rgba(34, 211, 238, 0.35)',
  },
  cf_aliados_autobots: {
    shortLabel: 'SETOR 7',
    headerBadge: '🤖 TEMA • ALIADOS DOS AUTOBOTS',
    accentTextClass: 'text-sky-300',
    badgeBgClass: 'bg-gradient-to-r from-sky-950/90 via-amber-950/85 to-zinc-950 border-sky-400/55 text-sky-200',
    panelBgClass: 'bg-gradient-to-br from-[#081320] via-[#111319] to-[#181207]',
    innerLineColor: 'rgba(56, 189, 248, 0.36)',
  },
  cf_realeza_novelas_br: {
    shortLabel: 'HORÁRIO NOBRE',
    headerBadge: '📺 TEMA • REALEZA BRASILEIRA',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-rose-950/85 to-emerald-950/90 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#191108] via-[#140a14] to-[#081911]',
    innerLineColor: 'rgba(251, 191, 36, 0.36)',
  },
  cf_quarteto_irlanda: {
    shortLabel: 'TREVO DA IRLANDA',
    headerBadge: '☘️ TEMA • QUARTETO DA IRLANDA',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-zinc-900 to-amber-950/85 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#061d14] via-[#0d1414] to-[#161307]',
    innerLineColor: 'rgba(16, 185, 129, 0.36)',
  },
  cf_futuro_fora_eua: {
    shortLabel: 'SEM FRONTEIRAS',
    headerBadge: '🌍 TEMA • FUTURO FORA DOS EUA',
    accentTextClass: 'text-sky-300',
    badgeBgClass: 'bg-gradient-to-r from-sky-950/90 via-rose-950/80 to-amber-950/85 border-sky-400/55 text-sky-200',
    panelBgClass: 'bg-gradient-to-br from-[#091522] via-[#160b14] to-[#171206]',
    innerLineColor: 'rgba(56, 189, 248, 0.36)',
  },
  cf_nova_onda_britanica: {
    shortLabel: 'NOVA ONDA UK',
    headerBadge: '🇬🇧 TEMA • NOVA ONDA BRITÂNICA',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-blue-950/90 via-rose-950/85 to-zinc-950 border-rose-400/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#091124] via-[#190b12] to-[#0c111a]',
    innerLineColor: 'rgba(244, 63, 94, 0.35)',
  },
  cf_supernatural_trio: {
    shortLabel: 'IMPALA 67',
    headerBadge: '🚘 TEMA • SUPERNATURAL',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-zinc-900 to-sky-950/85 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#161006] via-[#0e0f15] to-[#08121d]',
    innerLineColor: 'rgba(245, 158, 11, 0.35)',
  },
  cf_grande_volta_por_cima: {
    shortLabel: 'VOLTA TRIUNFAL',
    headerBadge: '🏆 TEMA • A GRANDE VOLTA',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-yellow-950/80 to-zinc-950 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#1a1206] via-[#12100d] to-[#0a131a]',
    innerLineColor: 'rgba(251, 191, 36, 0.38)',
  },
  cf_dragoes_sem_fronteiras: {
    shortLabel: 'DRAGÕES',
    headerBadge: '🐉 TEMA • DRAGÕES SEM FRONTEIRAS',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-amber-950/85 to-red-950/80 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#071c15] via-[#171106] to-[#1a090d]',
    innerLineColor: 'rgba(16, 185, 129, 0.35)',
  },
  cf_trio_prisma_lgbt: {
    shortLabel: 'PRISMA QUEER',
    headerBadge: '🏳️‍🌈 TEMA • TRIO PRISMA',
    accentTextClass: 'text-fuchsia-300',
    badgeBgClass: 'bg-gradient-to-r from-rose-950/90 via-violet-950/85 to-sky-950/90 border-fuchsia-400/55 text-fuchsia-200',
    panelBgClass: 'bg-gradient-to-br from-[#1c0916] via-[#120b20] to-[#071722]',
    innerLineColor: 'rgba(217, 70, 239, 0.36)',
  },
  cf_trio_hogwarts: {
    shortLabel: 'TRIO DE OURO',
    headerBadge: '⚡ TEMA • TRIO DE HOGWARTS',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-red-950/90 via-amber-950/85 to-zinc-950 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#1c090a] via-[#151107] to-[#0b0e17]',
    innerLineColor: 'rgba(251, 191, 36, 0.38)',
  },
  cf_triade_hitchcock: {
    shortLabel: 'TRÍADE CLÁSSICA',
    headerBadge: '🎞️ TEMA • ERA DOURADA',
    accentTextClass: 'text-zinc-200',
    badgeBgClass: 'bg-gradient-to-r from-zinc-900 via-amber-950/75 to-zinc-900 border-amber-300/45 text-amber-100',
    panelBgClass: 'bg-gradient-to-br from-[#141417] via-[#18140d] to-[#0d0d12]',
    innerLineColor: 'rgba(212, 212, 216, 0.32)',
  },
  cf_raizes_cinema_br: {
    shortLabel: 'RAÍZES DO BRASIL',
    headerBadge: '🇧🇷 TEMA • RAÍZES DO CINEMA BR',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-amber-950/85 to-zinc-950 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#071d12] via-[#151307] to-[#0a131a]',
    innerLineColor: 'rgba(52, 211, 153, 0.36)',
  },
  cf_cavaleiros_de_berk: {
    shortLabel: 'BERK & DRAGÕES',
    headerBadge: '🐉 TEMA • CAVALEIROS DE BERK',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-sky-950/85 to-amber-950/80 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#081c18] via-[#091522] to-[#171206]',
    innerLineColor: 'rgba(16, 185, 129, 0.36)',
  },
  cf_estrelas_teen_br: {
    shortLabel: 'ESTRELAS TEEN BR',
    headerBadge: '✨ TEMA • ESTRELAS TEEN BR',
    accentTextClass: 'text-pink-300',
    badgeBgClass: 'bg-gradient-to-r from-pink-950/90 via-amber-950/85 to-emerald-950/85 border-pink-400/55 text-pink-200',
    panelBgClass: 'bg-gradient-to-br from-[#1d0917] via-[#161208] to-[#071a13]',
    innerLineColor: 'rgba(244, 114, 182, 0.36)',
  },
  cf_trio_de_derry: {
    shortLabel: 'TRIO DE DERRY',
    headerBadge: '🎈 TEMA • CLUBE DOS OTÁRIOS',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-red-950/90 via-zinc-900 to-amber-950/85 border-rose-400/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1e080c] via-[#111014] to-[#171207]',
    innerLineColor: 'rgba(244, 63, 94, 0.38)',
  },
  cf_casal_warren: {
    shortLabel: 'DUPLA WARREN',
    headerBadge: '🕯️ TEMA • ARQUIVOS WARREN',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-stone-900 via-rose-950/85 to-zinc-950 border-amber-400/50 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#170e10] via-[#121014] to-[#0d1016]',
    innerLineColor: 'rgba(245, 158, 11, 0.34)',
  },
  cf_god_of_war: {
    shortLabel: 'KRATOS & ATREUS',
    headerBadge: '🪓 TEMA • REINO NÓRDICO',
    accentTextClass: 'text-sky-300',
    badgeBgClass: 'bg-gradient-to-r from-sky-950/90 via-red-950/85 to-zinc-950 border-sky-400/55 text-sky-200',
    panelBgClass: 'bg-gradient-to-br from-[#091522] via-[#180a0b] to-[#0d1218]',
    innerLineColor: 'rgba(56, 189, 248, 0.36)',
  },
  cf_lendas_femininas_ouro: {
    shortLabel: 'LENDAS DE OURO',
    headerBadge: '🏆 TEMA • RAINHAS DA ACADEMIA',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-yellow-950/80 to-zinc-950 border-amber-400/60 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#1a1306] via-[#14100d] to-[#0e0c14]',
    innerLineColor: 'rgba(251, 191, 36, 0.4)',
  },
  cf_gael_diego: {
    shortLabel: 'CHAROLASTRAS',
    headerBadge: '🇲🇽 TEMA • CHAROLASTRAS DO MÉXICO',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-red-950/80 to-zinc-950 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#071c12] via-[#121112] to-[#1b090c]',
    innerLineColor: 'rgba(16, 185, 129, 0.36)',
  },
  cf_watanabe_sanada: {
    shortLabel: 'SAMURAIS IMORTAIS',
    headerBadge: '🇯🇵 TEMA • LÂMINA & HONRA',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-red-950/90 via-zinc-900 to-amber-950/80 border-rose-400/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1b080d] via-[#111014] to-[#171207]',
    innerLineColor: 'rgba(244, 63, 94, 0.35)',
  },
  cf_irmaos_phoenix: {
    shortLabel: 'IRMÃOS PHOENIX',
    headerBadge: '🕊️ TEMA • IRMANDADE PHOENIX',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-zinc-900 to-indigo-950/85 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#171107] via-[#111015] to-[#0b1020]',
    innerLineColor: 'rgba(251, 191, 36, 0.35)',
  },
  cf_stewart_mckellen: {
    shortLabel: 'DUPLA REAL UK',
    headerBadge: '👑 TEMA • SIRS DO TEATRO & X-MEN',
    accentTextClass: 'text-sky-300',
    badgeBgClass: 'bg-gradient-to-r from-indigo-950/90 via-amber-950/80 to-zinc-950 border-sky-400/55 text-sky-200',
    panelBgClass: 'bg-gradient-to-br from-[#0a1224] via-[#121018] to-[#181207]',
    innerLineColor: 'rgba(56, 189, 248, 0.36)',
  },
  cf_irmas_fanning: {
    shortLabel: 'IRMÃS FANNING',
    headerBadge: '🌟 TEMA • IRMÃS FANNING',
    accentTextClass: 'text-pink-300',
    badgeBgClass: 'bg-gradient-to-r from-pink-950/90 via-purple-950/85 to-zinc-950 border-pink-400/55 text-pink-200',
    panelBgClass: 'bg-gradient-to-br from-[#1b0a17] via-[#140c1f] to-[#0e1018]',
    innerLineColor: 'rgba(244, 114, 182, 0.36)',
  },
  cf_alice_sonia_braga: {
    shortLabel: 'DINASTIA BRAGA',
    headerBadge: '🇧🇷 TEMA • DINASTIA BRAGA',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-amber-950/85 to-zinc-950 border-emerald-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#071c12] via-[#151206] to-[#0b1318]',
    innerLineColor: 'rgba(16, 185, 129, 0.36)',
  },
  cf_culkin_wood: {
    shortLabel: 'PRODÍGIOS ANOS 90',
    headerBadge: '📼 TEMA • CLÁSSICOS DOS ANOS 90',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-sky-950/85 to-zinc-950 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#171106] via-[#0d121a] to-[#091522]',
    innerLineColor: 'rgba(251, 191, 36, 0.36)',
  },
  cf_tucker_lawrence: {
    shortLabel: 'HORA DO RUSH',
    headerBadge: '🚓 TEMA • BAD BOYS & RUSH HOUR',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-blue-950/90 via-rose-950/80 to-amber-950/85 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#0a1324] via-[#190a10] to-[#171206]',
    innerLineColor: 'rgba(251, 191, 36, 0.36)',
  },
  cf_herois_de_hyrule: {
    shortLabel: 'HERÓIS DE HYRULE',
    headerBadge: '🛡️ TEMA • LINK & ZELDA',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-amber-950/85 to-sky-950/85 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#061d14] via-[#161306] to-[#081522]',
    innerLineColor: 'rgba(16, 185, 129, 0.38)',
  },
  cf_pequenos_pesadelos: {
    shortLabel: 'PEQUENOS PESADELOS',
    headerBadge: '🕯️ TEMA • NOVA SAFRA DO TERROR',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-rose-950/90 via-zinc-900 to-amber-950/80 border-rose-400/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1b080e] via-[#0f0e13] to-[#161107]',
    innerLineColor: 'rgba(244, 63, 94, 0.36)',
  },
  cf_donald_kiefer_sutherland: {
    shortLabel: 'PAI & FILHO',
    headerBadge: '🎭 TEMA • LEGADO SUTHERLAND',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-zinc-900 via-amber-950/85 to-sky-950/85 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#141210] via-[#171207] to-[#091320]',
    innerLineColor: 'rgba(245, 158, 11, 0.36)',
  },
  cf_ethan_maya_hawke: {
    shortLabel: 'DINASTIA HAWKE',
    headerBadge: '🎬 TEMA • PAI & FILHA',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-indigo-950/85 to-rose-950/85 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#171108] via-[#0e101c] to-[#190b12]',
    innerLineColor: 'rgba(251, 191, 36, 0.36)',
  },
  cf_dupla_cornetto: {
    shortLabel: 'TRILOGIA CORNETTO',
    headerBadge: '🍦 TEMA • TRILOGIA CORNETTO',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-rose-950/90 via-sky-950/85 to-emerald-950/85 border-rose-400/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1b090e] via-[#091320] to-[#071a12]',
    innerLineColor: 'rgba(244, 63, 94, 0.36)',
  },
  cf_mestres_transformacao: {
    shortLabel: 'TRANSFORMAÇÃO',
    headerBadge: '🎭 TEMA • CRIATURAS & MOCAP',
    accentTextClass: 'text-emerald-300',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950/90 via-zinc-900 to-purple-950/85 border-emerald-400/55 text-emerald-200',
    panelBgClass: 'bg-gradient-to-br from-[#071b16] via-[#101016] to-[#160b20]',
    innerLineColor: 'rgba(16, 185, 129, 0.36)',
  },
  cf_onda_coreana: {
    shortLabel: 'ONDA COREANA',
    headerBadge: '🇰🇷 TEMA • HALLYU DE OURO',
    accentTextClass: 'text-sky-300',
    badgeBgClass: 'bg-gradient-to-r from-sky-950/90 via-rose-950/80 to-zinc-950 border-sky-400/55 text-sky-200',
    panelBgClass: 'bg-gradient-to-br from-[#081524] via-[#180b12] to-[#0c0e14]',
    innerLineColor: 'rgba(56, 189, 248, 0.38)',
  },
  cf_mascara_jason: {
    shortLabel: 'CRYSTAL LAKE',
    headerBadge: '🏒 TEMA • SEXTA-FEIRA 13',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-red-950/90 via-zinc-900 to-stone-900 border-rose-500/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1d070a] via-[#100f12] to-[#0b1312]',
    innerLineColor: 'rgba(244, 63, 94, 0.38)',
  },
  cf_divas_microfone_oscar: {
    shortLabel: 'DIVAS & OSCAR',
    headerBadge: '🎤 TEMA • MICROFONE AO OSCAR',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-fuchsia-950/85 to-rose-950/85 border-amber-400/60 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#1b1207] via-[#1a091b] to-[#190910]',
    innerLineColor: 'rgba(251, 191, 36, 0.4)',
  },
  cf_da_rima_telonas: {
    shortLabel: 'DA RIMA AO CINEMA',
    headerBadge: '🎧 TEMA • RIMA & TELONAS',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-purple-950/85 to-zinc-950 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#181107] via-[#150b20] to-[#0b0e14]',
    innerLineColor: 'rgba(245, 158, 11, 0.36)',
  },
  cf_infancia_sombria: {
    shortLabel: 'INFÂNCIA SOMBRIA',
    headerBadge: '🩸 TEMA • TERROR MIRIM',
    accentTextClass: 'text-rose-300',
    badgeBgClass: 'bg-gradient-to-r from-rose-950/90 via-zinc-950 to-purple-950/85 border-rose-500/55 text-rose-200',
    panelBgClass: 'bg-gradient-to-br from-[#1d070c] via-[#0e0c12] to-[#15081d]',
    innerLineColor: 'rgba(244, 63, 94, 0.38)',
  },
  cf_infancia_sessao_tarde: {
    shortLabel: 'SESSÃO DA TARDE',
    headerBadge: '🚲 TEMA • NOSTALGIA 80s/90s',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-sky-950/85 to-emerald-950/80 border-amber-400/55 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-[#181207] via-[#081522] to-[#081a13]',
    innerLineColor: 'rgba(251, 191, 36, 0.38)',
  },
};

export const COLLECTIVE_MEMBER_PHOTO_FALLBACK = {
  'Ossian Skarsgård': '/images/walk-of-fame/ossian-skarsgard.jpg',
  'Kolbjörn Skarsgård': '/images/walk-of-fame/kolbjorn-skarsgard.jpg',
};

export function resolveCollectiveMemberPhotoUrl(member) {
  if (!member) return null;
  return resolveWalkMediaUrl(
    member.photoUrl || COLLECTIVE_MEMBER_PHOTO_FALLBACK[member.name] || null
  );
}

export function resolveFullResWalkMediaUrl(url) {
  const resolved = resolveWalkMediaUrl(url);
  if (!resolved) return null;
  if (/^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\//i.test(resolved)) {
    return resolved.replace(/\/t\/p\/w\d+\//i, '/t/p/original/');
  }
  return resolved;
}

const CRISP_PREVIEW_CACHE = new Map();

export function isSameOriginCanvasReadableUrl(src) {
  if (!src || typeof src !== 'string') return false;
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) {
    return true;
  }
  try {
    return typeof window !== 'undefined' && src.startsWith(window.location.origin);
  } catch {
    return false;
  }
}

/**
 * Reduz imagens locais muito grandes (ex.: ilustrações 1664x2496) em etapas suaves
 * via Canvas com imageSmoothingQuality='high' para eliminar aspecto serrilhado/pixelado
 * causado pela redução direta em 1 passo no navegador.
 */
export function buildCrispImagePreviewUrl(src, maxWidth = 760) {
  if (!src || typeof document === 'undefined' || !isSameOriginCanvasReadableUrl(src)) {
    return Promise.resolve({ previewUrl: src, naturalWidth: null, naturalHeight: null });
  }
  const cacheKey = `${src}::${maxWidth}`;
  if (CRISP_PREVIEW_CACHE.has(cacheKey)) {
    return Promise.resolve(CRISP_PREVIEW_CACHE.get(cacheKey));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const nw = Number(img.naturalWidth || 0);
      const nh = Number(img.naturalHeight || 0);
      if (!nw || !nh || nw <= maxWidth * 1.2) {
        const res = { previewUrl: src, naturalWidth: nw || null, naturalHeight: nh || null };
        CRISP_PREVIEW_CACHE.set(cacheKey, res);
        resolve(res);
        return;
      }
      try {
        let currCanvas = document.createElement('canvas');
        currCanvas.width = nw;
        currCanvas.height = nh;
        let currCtx = currCanvas.getContext('2d');
        if (!currCtx) {
          resolve({ previewUrl: src, naturalWidth: nw, naturalHeight: nh });
          return;
        }
        currCtx.imageSmoothingEnabled = true;
        currCtx.imageSmoothingQuality = 'high';
        currCtx.drawImage(img, 0, 0, nw, nh);

        let w = nw;
        let h = nh;
        while (w * 0.5 >= maxWidth) {
          const nextW = Math.max(maxWidth, Math.round(w * 0.5));
          const nextH = Math.max(1, Math.round((h * nextW) / w));
          const stepCanvas = document.createElement('canvas');
          stepCanvas.width = nextW;
          stepCanvas.height = nextH;
          const stepCtx = stepCanvas.getContext('2d');
          if (!stepCtx) break;
          stepCtx.imageSmoothingEnabled = true;
          stepCtx.imageSmoothingQuality = 'high';
          stepCtx.drawImage(currCanvas, 0, 0, w, h, 0, 0, nextW, nextH);
          currCanvas = stepCanvas;
          w = nextW;
          h = nextH;
        }

        if (w > maxWidth) {
          const finalW = maxWidth;
          const finalH = Math.max(1, Math.round((nh * finalW) / nw));
          const finalCanvas = document.createElement('canvas');
          finalCanvas.width = finalW;
          finalCanvas.height = finalH;
          const finalCtx = finalCanvas.getContext('2d');
          if (finalCtx) {
            finalCtx.imageSmoothingEnabled = true;
            finalCtx.imageSmoothingQuality = 'high';
            finalCtx.drawImage(currCanvas, 0, 0, w, h, 0, 0, finalW, finalH);
            currCanvas = finalCanvas;
          }
        }

        currCanvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve({ previewUrl: src, naturalWidth: nw, naturalHeight: nh });
              return;
            }
            const blobUrl = URL.createObjectURL(blob);
            const res = { previewUrl: blobUrl, naturalWidth: nw, naturalHeight: nh };
            if (CRISP_PREVIEW_CACHE.size > 40) {
              const firstKey = CRISP_PREVIEW_CACHE.keys().next().value;
              CRISP_PREVIEW_CACHE.delete(firstKey);
            }
            CRISP_PREVIEW_CACHE.set(cacheKey, res);
            resolve(res);
          },
          'image/webp',
          0.94
        );
      } catch {
        resolve({ previewUrl: src, naturalWidth: nw || null, naturalHeight: nh || null });
      }
    };
    img.onerror = () => {
      resolve({ previewUrl: src, naturalWidth: null, naturalHeight: null });
    };
    img.src = src;
  });
}

export function getCollectiveThemePreset(star) {
  if (star?.id && COLLECTIVE_THEME_PRESETS_BY_ID[star.id]) {
    return COLLECTIVE_THEME_PRESETS_BY_ID[star.id];
  }
  return {
    shortLabel: star?.name || 'ELENCO',
    headerBadge: '👥 ALIANÇA DO ELENCO',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'bg-zinc-900/90 border-amber-400/45 text-amber-200',
    panelBgClass: 'bg-gradient-to-br from-emerald-950/80 via-zinc-950 to-amber-950/50',
    innerLineColor: 'rgba(245, 158, 11, 0.3)',
  };
}
