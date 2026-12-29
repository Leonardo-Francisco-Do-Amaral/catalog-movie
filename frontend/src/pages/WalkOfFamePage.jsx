import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import axios from 'axios';
import {
  Search,
  RefreshCw,
  Sparkles,
  Award,
  Layers,
  Eye,
  RotateCcw,
  Gift,
  FlaskConical,
  Palette,
  Star,
  Trophy,
  Clock,
  Upload,
  Link2,
  Info,
  X,
  BarChart3,
  ChevronDown,
  Users,
} from 'lucide-react';
import WalkOfFameDossierModal from '../components/WalkOfFameDossierModal';
import WalkOfFameStickerCard from '../components/WalkOfFameStickerCard';
import WalkOfFameCollectiveShowcase from '../components/WalkOfFameCollectiveShowcase';
import WalkOfFamePackModal from '../components/WalkOfFamePackModal';
import WalkOfFameTimelineModal from '../components/WalkOfFameTimelineModal';
import WalkOfFameDirectorVerdictModal from '../components/WalkOfFameDirectorVerdictModal';
import WalkOfFameRecentMoviesSpotlight from '../components/WalkOfFameRecentMoviesSpotlight';
import { triggerApiRefreshToast } from '../components/ApiRefreshToastContainer';
import { dispatchHarlequinWorldEvent } from '../utils/harlequinEvents';
import {
  STICKER_TIER_THEMES,
  DIRECTOR_TIER_THEMES,
  RISING_STAR_THEME,
  WALK_RANK_DISPLAY_META,
  getThemeForTier,
  WALK_UNLOCK_ROADMAP,
  COUPLE_UNLOCK_ROADMAP,
  DUBLADOR_UNLOCK_ROADMAP,
  DIRECTOR_UNLOCK_ROADMAP,
  getUnlockRoadmapForStar,
  getCoupleRomanceData,
  isCollectiveUnitShowcaseStar,
  isCoupleStar,
  isDirectorStar,
  isDubladorStar,
  isComposerStar,
  IMMORTAL_AURA_LIST,
  resolveEffectiveImmortalAura,
  applySimulatedMilestoneToStar,
  maskStarUntilPackOpened,
  resolveWalkMediaUrl,
  resolveWalkRpgRank,
  computeWalkXpClient,
} from '../utils/walkOfFameStickers';
import { triggerXPGainToast, dispatchXpStatusUpdate } from '../utils/xpSystem';
import { API_BASE_URL } from '../utils/apiConfig';

const TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Bloqueada', pct: 0, badge: '0%' },
  { label: 'Frase Marcante', pct: 15, badge: '15%' },
  { label: 'Curiosidade #1', pct: 30, badge: '30%' },
  { label: '5 Skins + Foto', pct: 45, badge: '45%' },
  { label: 'Curios. #2–#3', pct: 60, badge: '60%' },
  { label: 'Linha do Tempo', pct: 75, badge: '75%' },
  { label: 'Ed. Assinada', pct: 90, badge: '90%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const DUBLADOR_TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Bloqueada', pct: 0, badge: '0%' },
  { label: 'Frase Marcante', pct: 15, badge: '15%' },
  { label: 'Curiosidade', pct: 30, badge: '30%' },
  { label: '5 Skins + Foto', pct: 45, badge: '45%' },
  { label: 'Vozes Marcantes', pct: 60, badge: '60%' },
  { label: 'Linha do Tempo', pct: 75, badge: '75%' },
  { label: 'Ed. Assinada', pct: 90, badge: '90%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const DUBLADOR_COUNTRY_TABS = [
  {
    id: 'all',
    label: 'Todos os Dubladores',
    icon: '🌐',
    desc: 'Todas as vozes imortais da dublagem mundial',
    match: () => true,
  },
  {
    id: 'br',
    label: 'Brasil',
    icon: '🇧🇷',
    desc: 'Teto 20–30 filmes • 30% Curiosidade • 60% Vozes Marcantes',
    match: (s) =>
      String(s.nationalityCode || '').toLowerCase() === 'br' ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() === 'br')),
  },
  {
    id: 'us',
    label: 'EUA',
    icon: '🇺🇸',
    desc: 'Teto 15 filmes • Vozes originais de Hollywood • 30% Curiosidade • 60% Vozes Marcantes',
    match: (s) =>
      String(s.nationalityCode || '').toLowerCase() === 'us' ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() === 'us')),
  },
  {
    id: 'jp',
    label: 'Japão',
    icon: '🇯🇵',
    desc: 'Teto 15 filmes • Seiyuus dos animes & cinema • 30% Curiosidade • 60% Vozes Marcantes',
    match: (s) =>
      String(s.nationalityCode || '').toLowerCase() === 'jp' ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() === 'jp')),
  },
];

const COMPOSER_FILTER_TABS = [
  {
    id: 'all',
    label: 'Todos os Compositores',
    icon: '🎼',
    desc: 'Orquestra • Disco Vivo + Agulha, Spotify, Assinatura Sonora, Equalizador & Partitura',
    match: () => true,
  },
];

const COMPOSER_FOOTER_MILESTONES = [
  { key: 'bronze', icon: '🎼', pctHint: '15%+', label: '1º Compasso • Prelúdio', accentHex: '#cd7f32' },
  { key: 'silver', icon: '🎧', pctHint: '30%+', label: 'Fita Demo • Estúdio', accentHex: '#cbd5e1' },
  { key: 'epic', icon: '🎹', pctHint: '45%+', label: 'Disco Prateado • Timbre', accentHex: '#a855f7' },
  { key: 'gold', icon: '🎚️', pctHint: '60%+', label: 'Ouro Sinfônico • Equalizador', accentHex: '#fbbf24' },
  { key: 'mythic', icon: '💿', pctHint: '75%+', label: 'Vinil de Platina • Partitura', accentHex: '#22d3ee' },
  { key: 'diamond', icon: '💎', pctHint: '90%+', label: 'Maestro Imortal • Orquestra', accentHex: '#38bdf8' },
];

const COMPOSER_TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Bloqueada', pct: 0, badge: '0%' },
  { label: 'Frase + Vinil', pct: 15, badge: '15%' },
  { label: 'Spotify + Curios.', pct: 30, badge: '30%' },
  { label: 'Assinatura + Skins', pct: 45, badge: '45%' },
  { label: 'Equalizador EQ', pct: 60, badge: '60%' },
  { label: 'Partitura + LP', pct: 75, badge: '75%' },
  { label: 'Maestro Imortal', pct: 90, badge: '90%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const COMPOSER_PACK_TEST_PRESETS = [
  { key: 'lock_15', label: '15% Prelúdio', desc: 'Marco 15%: Frase do Maestro (+20 XP)', fromTier: null, toTier: 'bronze', fromPct: 0, toPct: 15, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'lock_30', label: '30% Estúdio', desc: 'Marco 30%: Spotify + Curios. (+30 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 15, toPct: 30, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_45', label: '45% Timbre', desc: 'Marco 45%: Assinatura + Skins (+40 XP)', fromTier: 'silver', toTier: 'epic', fromPct: 30, toPct: 45, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_60', label: '60% Equalizador', desc: 'Marco 60%: Mesa Equalizadora (+55 XP)', fromTier: 'epic', toTier: 'gold', fromPct: 45, toPct: 60, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_75', label: '75% Partitura', desc: 'Marco 75%: Partitura + Disco (+75 XP)', fromTier: 'gold', toTier: 'mythic', fromPct: 60, toPct: 75, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_90', label: '90% Orquestra', desc: 'Marco 90%: Maestro Imortal (+105 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 75, toPct: 90, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'all_6', label: 'Jornada 15→90%', desc: 'Sequência (+385 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 90, extraStarsUnlocked: 1, packType: 'new_sticker' },
  { key: 'extra_star', label: '★ Estrela Bônus', desc: 'Nova Aura (+60 XP)', fromTier: 'diamond', toTier: 'diamond', fromPct: 90, toPct: 100, extraStarsUnlocked: 1, packType: 'extra_star' },
];

const DIRECTOR_TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Claquete Fechada', pct: 0, badge: '0%' },
  { label: 'Take 1 • Claquete', pct: 20, badge: '20%' },
  { label: 'Take 2 • Corte', pct: 40, badge: '40%' },
  { label: 'Take 3 • DNA Autoral', pct: 60, badge: '60%' },
  { label: 'Take 4 • Gala 70mm', pct: 80, badge: '80%' },
  { label: 'Take 5 • Cânone', pct: 90, badge: '90%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const PACK_TEST_PRESETS = [
  { key: 'lock_15', label: '15% Estreia', desc: 'Marco 15%: Frase (+20 XP)', fromTier: null, toTier: 'bronze', fromPct: 0, toPct: 15, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'lock_30', label: '30% Cena', desc: 'Marco 30%: Curios. #1 (+30 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 15, toPct: 30, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_45', label: '45% Holofote', desc: 'Marco 45%: 5 Skins (+40 XP)', fromTier: 'silver', toTier: 'epic', fromPct: 30, toPct: 45, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_60', label: '60% Estrela', desc: 'Marco 60%: Curios. #2–3 (+55 XP)', fromTier: 'epic', toTier: 'gold', fromPct: 45, toPct: 60, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_75', label: '75% Lenda', desc: 'Marco 75%: Timeline (+75 XP)', fromTier: 'gold', toTier: 'mythic', fromPct: 60, toPct: 75, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_90', label: '90% Assinada', desc: 'Marco 90%: Assinatura (+105 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 75, toPct: 90, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'all_6', label: 'Jornada 15→90%', desc: 'Sequência (+385 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 90, extraStarsUnlocked: 1, packType: 'new_sticker' },
  { key: 'extra_star', label: '★ Estrela Bônus', desc: 'Nova Aura (+60 XP)', fromTier: 'diamond', toTier: 'diamond', fromPct: 90, toPct: 100, extraStarsUnlocked: 1, packType: 'extra_star' },
];

const DUBLADOR_PACK_TEST_PRESETS = [
  { key: 'lock_15', label: '15% Estreia', desc: 'Marco 15%: Frase (+20 XP)', fromTier: null, toTier: 'bronze', fromPct: 0, toPct: 15, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'lock_30', label: '30% Bastidores', desc: 'Marco 30%: Curiosidade (+30 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 15, toPct: 30, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_45', label: '45% Holofote', desc: 'Marco 45%: 5 Skins (+40 XP)', fromTier: 'silver', toTier: 'epic', fromPct: 30, toPct: 45, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_60', label: '60% Vozes', desc: 'Marco 60%: Vozes Marcantes (+55 XP)', fromTier: 'epic', toTier: 'gold', fromPct: 45, toPct: 60, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_75', label: '75% Lenda', desc: 'Marco 75%: Timeline (+75 XP)', fromTier: 'gold', toTier: 'mythic', fromPct: 60, toPct: 75, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_90', label: '90% Assinada', desc: 'Marco 90%: Assinatura (+105 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 75, toPct: 90, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'all_6', label: 'Jornada 15→90%', desc: 'Sequência (+385 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 90, extraStarsUnlocked: 1, packType: 'new_sticker' },
  { key: 'extra_star', label: '★ Estrela Bônus', desc: 'Nova Aura (+60 XP)', fromTier: 'diamond', toTier: 'diamond', fromPct: 90, toPct: 100, extraStarsUnlocked: 1, packType: 'extra_star' },
];

const DIRECTOR_PACK_TEST_PRESETS = [
  { key: 'dir_20', label: '20% Take 1', desc: 'Take 1: Claquete + Frase de Set (+25 XP)', fromTier: null, toTier: 'bronze', fromPct: 0, toPct: 20, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'dir_40', label: '40% Take 2', desc: 'Take 2: Curios. #1 + Foto Própria (+45 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 20, toPct: 40, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'dir_60', label: '60% Take 3', desc: 'Take 3: DNA Autoral & Manias (+65 XP)', fromTier: 'silver', toTier: 'gold', fromPct: 40, toPct: 60, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'dir_80', label: '80% Take 4', desc: 'Take 4: Curios. #2–#3 + Gala 70mm (+85 XP)', fromTier: 'gold', toTier: 'mythic', fromPct: 60, toPct: 80, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'dir_90', label: '90% Take 5', desc: 'Take 5: Show Cartazes + Auras (+125 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 80, toPct: 90, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'all_5', label: 'Jornada 20→90%', desc: 'Todos 5 Takes (+345 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 90, extraStarsUnlocked: 1, packType: 'new_sticker' },
  { key: 'extra_star', label: '★ Estrela Bônus', desc: 'Nova Aura (+60 XP)', fromTier: 'diamond', toTier: 'diamond', fromPct: 90, toPct: 100, extraStarsUnlocked: 1, packType: 'extra_star' },
];

const RISING_STAR_PACK_TEST_PRESETS = [
  { key: 'rx_40', label: '40% Rank X', desc: 'Estágio 1: Figurinha + Marco 40% (+70 XP)', fromTier: null, toTier: 'silver', fromPct: 0, toPct: 40, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'rx_80', label: '80% Rank X+', desc: 'Estágio 2: Marcos 60% & 80% (+150 XP)', fromTier: 'silver', toTier: 'mythic', fromPct: 40, toPct: 80, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'rx_100', label: '100% Rank X++', desc: 'Estágio 3: Show Cartazes + Auras (+125 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 80, toPct: 100, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'rx_all', label: 'Jornada 40→100%', desc: 'Todos 3 Degraus (+345 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 100, extraStarsUnlocked: 1, packType: 'new_sticker' },
  { key: 'extra_star', label: '★ Estrela Bônus', desc: 'Nova Aura (+60 XP)', fromTier: 'diamond', toTier: 'diamond', fromPct: 100, toPct: 100, extraStarsUnlocked: 1, packType: 'extra_star' },
];

const RISING_STAR_TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Bloqueada', pct: 0, badge: '0%' },
  { label: 'Rank X (Figurinha)', pct: 40, badge: '40%' },
  { label: 'Rank X+ (60%+80%)', pct: 80, badge: '80%' },
  { label: 'Rank X++ (Tudo)', pct: 100, badge: '100%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const COUPLE_TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Bloqueada', pct: 0, badge: '0%' },
  { label: 'Frase Casal', pct: 15, badge: '15%' },
  { label: 'Curiosidade', pct: 30, badge: '30%' },
  { label: '5 Skins + Foto', pct: 45, badge: '45%' },
  { label: 'História Casal', pct: 60, badge: '60%' },
  { label: 'Linha do Tempo', pct: 75, badge: '75%' },
  { label: 'Ed. Assinada', pct: 90, badge: '90%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const COLLECTIVE_TEST_MILESTONE_PRESETS = [
  { label: 'Dados Reais', pct: null, badge: 'Real' },
  { label: 'Bloqueada', pct: 0, badge: '0%' },
  { label: 'Frase Aliança', pct: 15, badge: '15%' },
  { label: 'Capa PC (Rank C)', pct: 30, badge: '30%' },
  { label: 'Curiosidade (Rank B)', pct: 45, badge: '45%' },
  { label: 'Síntese & Radar (Rank A)', pct: 60, badge: '60%' },
  { label: 'Linha do Tempo', pct: 75, badge: '75%' },
  { label: 'Ed. Assinada', pct: 90, badge: '90%' },
  { label: '100% +★', pct: 100, badge: '100%+★' },
];

const COLLECTIVE_PACK_TEST_PRESETS = [
  { key: 'lock_15', label: '15% Aliança', desc: 'Marco 15%: Frase + Elenco (+20 XP)', fromTier: null, toTier: 'bronze', fromPct: 0, toPct: 15, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'lock_30', label: '30% Capa PC', desc: 'Marco 30%: Foto do PC na Capa (+30 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 15, toPct: 30, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_45', label: '45% Curiosidade', desc: 'Marco 45%: Curiosidade do Elenco (+40 XP)', fromTier: 'silver', toTier: 'epic', fromPct: 30, toPct: 45, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_60', label: '60% Síntese', desc: 'Marco 60%: Síntese & Radar (+55 XP)', fromTier: 'epic', toTier: 'gold', fromPct: 45, toPct: 60, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_75', label: '75% Timeline', desc: 'Marco 75%: Linha do Tempo (+75 XP)', fromTier: 'gold', toTier: 'mythic', fromPct: 60, toPct: 75, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_90', label: '90% Assinada', desc: 'Marco 90%: Assinatura + Auras (+105 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 75, toPct: 90, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'all_6', label: 'Jornada 15→90%', desc: 'Sequência (+385 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 90, extraStarsUnlocked: 1, packType: 'new_sticker' },
  { key: 'extra_star', label: '★ Estrela Bônus', desc: 'Nova Aura (+60 XP)', fromTier: 'diamond', toTier: 'diamond', fromPct: 90, toPct: 100, extraStarsUnlocked: 1, packType: 'extra_star' },
];

const COUPLE_PACK_TEST_PRESETS = [
  { key: 'lock_15', label: '15% Frase Casal', desc: 'Marco 15%: Frase do Casal (+20 XP)', fromTier: null, toTier: 'bronze', fromPct: 0, toPct: 15, extraStarsUnlocked: 0, packType: 'new_sticker' },
  { key: 'lock_30', label: '30% Curiosidade', desc: 'Marco 30%: Curios. do Casal (+30 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 15, toPct: 30, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_45', label: '45% Skins Casal', desc: 'Marco 45%: 5 Skins (+40 XP)', fromTier: 'silver', toTier: 'epic', fromPct: 30, toPct: 45, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_60', label: '60% História Casal', desc: 'Marco 60%: História & Amor (+55 XP)', fromTier: 'epic', toTier: 'gold', fromPct: 45, toPct: 60, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_75', label: '75% Timeline', desc: 'Marco 75%: Timeline (+75 XP)', fromTier: 'gold', toTier: 'mythic', fromPct: 60, toPct: 75, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'lock_90', label: '90% Assinada', desc: 'Marco 90%: Tema Assinado (+105 XP)', fromTier: 'mythic', toTier: 'diamond', fromPct: 75, toPct: 90, extraStarsUnlocked: 0, packType: 'rarity_up' },
  { key: 'all_6', label: 'Jornada 15→90%', desc: 'Sequência (+385 XP)', fromTier: null, toTier: 'diamond', fromPct: 0, toPct: 90, extraStarsUnlocked: 1, packType: 'new_sticker' },
];

const DIRECTOR_FILTER_TABS = [
  { id: 'all', label: 'Todos os Cineastas', icon: '🌟', match: () => true },
  {
    id: 'visionarios',
    label: 'Estrela em Ascensão Rank X',
    icon: '🌟',
    match: (s) => s.directorTier === 'visionario_7' || Boolean(s.isNewEraVisionary),
  },
  {
    id: 'autores_8',
    label: 'Autores Consolidados',
    icon: '🎬',
    match: (s) => s.directorTier === 'autor_8',
  },
  {
    id: 'mestres_12',
    label: 'Mestres Consagrados',
    icon: '🏛️',
    match: (s) => s.directorTier === 'mestre_12',
  },
  {
    id: 'hollywood',
    label: 'Hollywood',
    icon: '🇺🇸',
    match: (s) =>
      s.nationalityCode === 'us' ||
      (Array.isArray(s.nationalityCodes) && s.nationalityCodes.includes('us')),
  },
];

const JOURNEY_BUCKET_CONFIG = {
  zero: {
    key: 'zero',
    badge: 'E',
    shortLabel: '0% Zeradas',
    tooltip: 'Rank E • 0% (nenhum filme assistido da lista ainda)',
    icon: '🔒',
    barClass: 'bg-zinc-800',
    badgeClass: 'bg-zinc-900 text-zinc-400 border-zinc-700',
  },
  progress_locked: {
    key: 'progress_locked',
    badge: '⏳',
    shortLabel: 'Iniciadas',
    tooltip: 'Rank E • Já possui filmes assistidos, mas ainda não atingiu o corte mínimo',
    icon: '⏳',
    barClass: 'bg-amber-900/80',
    badgeClass: 'bg-amber-950/75 text-amber-200 border-amber-500/50',
  },
  D: {
    key: 'D',
    badge: 'D',
    shortLabel: '15% Bronze',
    tooltip: 'Rank D • 15%–29% Teste de Elenco (Bronze Forjado)',
    icon: '🎟️',
    barClass: 'bg-[#cd7f32]',
    badgeClass: WALK_RANK_DISPLAY_META.D.badgeClass,
  },
  C: {
    key: 'C',
    badge: 'C',
    shortLabel: '30% Platina',
    directorShortLabel: '20% Take 1',
    tooltip: 'Rank C • Etapa Platina / Take 1',
    icon: '🎬',
    barClass: 'bg-slate-300',
    badgeClass: WALK_RANK_DISPLAY_META.C.badgeClass,
  },
  B: {
    key: 'B',
    badge: 'B',
    shortLabel: '45% Aurora',
    directorShortLabel: '40% Take 2',
    tooltip: 'Rank B • Etapa Aurora / Take 2',
    icon: '🌌',
    barClass: 'bg-purple-500',
    badgeClass: WALK_RANK_DISPLAY_META.B.badgeClass,
  },
  A: {
    key: 'A',
    badge: 'A',
    shortLabel: '60% Ouro',
    directorShortLabel: '60% Take 3',
    tooltip: 'Rank A • Etapa Calçada Ouro / Take 3',
    icon: '🏆',
    barClass: 'bg-amber-400',
    badgeClass: WALK_RANK_DISPLAY_META.A.badgeClass,
  },
  'A+': {
    key: 'A+',
    badge: 'A+',
    shortLabel: '75% Lenda',
    directorShortLabel: '80% Take 4',
    tooltip: 'Rank A+ • Etapa Lenda / Take 4',
    icon: '📟',
    barClass: 'bg-rose-500',
    badgeClass: WALK_RANK_DISPLAY_META['A+'].badgeClass,
  },
  S: {
    key: 'S',
    badge: 'S',
    shortLabel: '90% Imortal',
    directorShortLabel: '90% Take 5',
    tooltip: 'Rank S • 90%+ Cracked Ice / Take 5 Cânone',
    icon: '💎',
    barClass: 'bg-sky-400',
    badgeClass: WALK_RANK_DISPLAY_META.S.badgeClass,
  },
  SS: {
    key: 'SS',
    badge: 'SS',
    shortLabel: '90%+ ★ Aura',
    tooltip: 'Rank SS • 90%+ com Estrela Bônus / Aura Imortal',
    icon: '✨',
    barClass: 'bg-gradient-to-r from-amber-300 to-sky-300',
    badgeClass: WALK_RANK_DISPLAY_META.SS.badgeClass,
  },
  X: {
    key: 'X',
    badge: 'X',
    shortLabel: '40% Ascensão',
    tooltip: 'Estrela em Ascensão (≤7 filmes) • Rank X (40%–79%)',
    icon: '🌟',
    barClass: 'bg-cyan-400',
    badgeClass: WALK_RANK_DISPLAY_META.X.badgeClass,
  },
  'X+': {
    key: 'X+',
    badge: 'X+',
    shortLabel: '80% Ascensão',
    tooltip: 'Estrela em Ascensão (≤7 filmes) • Rank X+ (80%–99%)',
    icon: '⚡',
    barClass: 'bg-indigo-400',
    badgeClass: WALK_RANK_DISPLAY_META['X+'].badgeClass,
  },
  'X++': {
    key: 'X++',
    badge: 'X++',
    shortLabel: '100% Cânone',
    tooltip: 'Estrela em Ascensão (≤7 filmes) • Rank X++ (100%)',
    icon: '👑',
    barClass: 'bg-fuchsia-400',
    badgeClass: WALK_RANK_DISPLAY_META['X++'].badgeClass,
  },
};

const ACTOR_JOURNEY_KEYS = ['zero', 'progress_locked', 'D', 'C', 'B', 'A', 'A+', 'S', 'SS'];
const DIRECTOR_JOURNEY_KEYS = ['zero', 'progress_locked', 'C', 'B', 'A', 'A+', 'S', 'SS', 'X', 'X+', 'X++'];
const BAR_PRIORITY_ORDER = ['SS', 'X++', 'S', 'X+', 'A+', 'A', 'X', 'B', 'C', 'D', 'progress_locked', 'zero'];

function resolveStarEffectiveRank(star) {
  if (!star) return 'E';
  const isDir = isDirectorStar(star);
  const isRising = isDir && Boolean(star.isNewEraVisionary);
  return (
    star.rpgRank ||
    resolveWalkRpgRank(Number(star.percentage || 0), Number(star.extraStars || 0), isDir, isRising)
  );
}

function getStarJourneyBucketKey(star) {
  if (!star) return 'zero';
  if (!star.isStickerUnlocked) {
    return Number(star.watchedCount || 0) > 0 ? 'progress_locked' : 'zero';
  }
  const rank = resolveStarEffectiveRank(star);
  return JOURNEY_BUCKET_CONFIG[rank] ? rank : 'progress_locked';
}

function matchesWalkStatusOrRankFilter(star, statusFilter) {
  if (!statusFilter || statusFilter === 'all') return true;
  if (statusFilter === 'unlocked') return Boolean(star.isStickerUnlocked);
  if (statusFilter === 'diamond') return Boolean(star.isDiamond);
  if (statusFilter === 'progress_locked') {
    return Number(star.watchedCount || 0) > 0 && !star.isStickerUnlocked;
  }
  if (statusFilter === 'zero') return Number(star.watchedCount || 0) === 0;
  return resolveStarEffectiveRank(star) === statusFilter;
}

function summarizeStarsByJourney(list, isDirector = false) {
  const keys = isDirector ? DIRECTOR_JOURNEY_KEYS : ACTOR_JOURNEY_KEYS;
  const counts = {};
  for (const k of keys) counts[k] = 0;
  let unlocked = 0;
  let locked = 0;
  for (const s of list) {
    if (s.isStickerUnlocked) unlocked += 1;
    else locked += 1;
    const key = getStarJourneyBucketKey(s);
    counts[key] = (counts[key] || 0) + 1;
  }
  return { keys, counts, total: list.length, unlocked, locked };
}

function isBrazilianWalkStar(s) {
  if (!s) return false;
  if (s.alameda === 'brasil') return true;
  if (String(s.nationalityCode || '').toLowerCase() === 'br') return true;
  if (
    Array.isArray(s.nationalityCodes) &&
    s.nationalityCodes.some((c) => String(c).toLowerCase() === 'br')
  ) {
    return true;
  }
  if (
    Array.isArray(s.groupMembers) &&
    s.groupMembers.some(
      (m) =>
        String(m?.nationalityCode || '').toLowerCase() === 'br' ||
        (Array.isArray(m?.nationalityCodes) &&
          m.nationalityCodes.some((c) => String(c).toLowerCase() === 'br'))
    )
  ) {
    return true;
  }
  return false;
}

const VINGADORES_MCU_IDS = new Set([
  'cf_robert_downey_jr',
  'cf_chris_evans',
  'cf_mark_ruffalo',
  'cf_chris_hemsworth',
  'cf_scarlett_johansson',
  'cf_benedict_cumberbatch',
  'cf_paul_rudd',
  'cf_elizabeth_olsen',
  'cf_tom_hiddleston',
  'cf_chadwick_boseman',
  'cf_brie_larson',
  'cf_samuel_l_jackson',
  'cf_natalie_portman',
  'cf_dave_bautista',
  'cf_bradley_cooper',
  'cf_zendaya_holland',
  'cf_michael_keaton',
  'cf_idris_elba',
  'cf_mestres_transformacao',
  'cf_owen_wilson',
  'cf_christian_bale',
  'cf_pedro_pascal',
  'cf_dragoes_sem_fronteiras',
  'cf_familia_russell_hawn',
  'cf_heartstopper_nelson_truham',
  'cf_reynolds_lively',
  'cf_hugh_jackman',
  'cf_lendas_mansao_x_2000',
  'cf_tobey_maguire',
  'cf_andrew_garfield',
  'cf_willem_dafoe',
  'cf_tilda_swinton',
  'cf_benedict_wong',
  'cf_anthony_hopkins',
  'cf_jake_gyllenhaal',
  'cf_julia_louis_dreyfus',
  'cf_charlize_theron',
  'cf_florence_pugh',
  'cf_casal_warren',
  'cf_stranger_things_kids',
  'cf_ethan_maya_hawke',
  'cf_lupita_nyongo',
  'cf_mads_mikkelsen',
  'cf_daniel_kaluuya',
  'cf_cla_skarsgard',
  'cf_gael_diego',
  'cf_watanabe_sanada',
  'cf_grande_volta_por_cima',
  'cf_emily_blunt_krasinski',
  'cf_stewart_mckellen',
  'cf_angelina_jolie',
  'cf_matt_damon',
  'cf_sigourney_weaver',
  'cf_denzel_washington',
  'cf_nova_onda_britanica',
  'cf_trio_prisma_lgbt',
  'cf_aliados_autobots',
  'cf_ben_kingsley',
  'cf_kevin_bacon_kyra_sedgwick',
  'cf_onda_coreana',
  'cf_da_rima_telonas',
  'cf_infancia_sombria',
]);

const XMEN_MUTANTES_IDS = new Set([
  'cf_stewart_mckellen',
  'cf_hugh_jackman',
  'cf_james_mcavoy',
  'cf_lendas_mansao_x_2000',
  'cf_nova_era_mutante_2028',
  'cf_reynolds_lively',
  'cf_anya_taylor_joy',
  'cf_nova_onda_britanica',
  'cf_stranger_things_kids',
  'cf_heartstopper_nelson_truham',
  'cf_trio_prisma_lgbt',
  'cf_cla_skarsgard',
  'cf_watanabe_sanada',
  'cf_matt_damon',
  'cf_alice_sonia_braga',
  'cf_greys_anatomy',
  'cf_tubaroes_espioes_videntes',
]);

const SUPER_HEROIS_HQ_IDS = new Set([
  ...VINGADORES_MCU_IDS,
  ...XMEN_MUTANTES_IDS,
  'cf_emma_stone',
  'cf_nicolas_cage',
  'cf_heath_ledger',
  'cf_robert_pattinson',
  'cf_colin_farrell',
  'cf_margot_robbie',
  'cf_gosling_mendes',
  'cf_dwayne_johnson',
  'cf_will_smith',
  'cf_supernatural_trio',
  'cf_cavaleiros_de_berk',
  'cf_estrelas_teen_br',
  'cf_jack_dylan_grazer',
  'cf_ben_affleck',
  'cf_matt_damon',
  'cf_anne_hathaway',
  'cf_milla_jovovich',
  'cf_rodrigo_santoro',
  'cf_keanu_reeves',
  'cf_lendas_femininas_ouro',
  'cf_quarteto_irlanda',
  'cf_harris_burtka',
  'cf_paulson_taylor',
  'cf_marco_pigossi_calvani',
  'cf_kirsten_dunst_plemons',
  'cf_matt_bomer_simon_halls',
  'cf_jim_carrey',
  'cf_irmaos_phoenix',
  'cf_elizabeth_banks',
  'cf_jamie_bell',
  'cf_chloe_grace_moretz',
  'cf_familia_adams_foster',
  'cf_culkin_wood',
  'cf_kevin_costner',
  'cf_danny_trejo',
  'cf_irmandade_ninja',
  'cf_esquadrao_morfar',
  'cf_logan_lerman',
  'cf_colman_raul_domingo',
  'cf_lily_tomlin_jane_wagner',
  'cf_paul_dano_zoe_kazan',
  'cf_divas_microfone_oscar',
  'cf_infancia_sessao_tarde',
]);

const LGBTQ_PRIDE_IDS = new Set([
  'cf_paulo_gustavo',
  'cf_jim_parsons',
  'cf_angelina_jolie',
  'cf_chloe_grace_moretz',
  'cf_jack_dylan_grazer',
  'cf_harris_burtka',
  'cf_paulson_taylor',
  'cf_marco_pigossi_calvani',
  'cf_matt_bomer_simon_halls',
  'cf_stranger_things_kids',
  'cf_quarteto_irlanda',
  'cf_stewart_mckellen',
  'cf_familia_adams_foster',
  'cf_alice_sonia_braga',
  'cf_heartstopper_nelson_truham',
  'cf_pilares_tela_verde_amarela',
  'cf_lendas_mansao_x_2000',
  'cf_trio_prisma_lgbt',
  'cf_jodie_foster_hedison',
  'cf_colman_raul_domingo',
  'cf_lily_tomlin_jane_wagner',
  'cf_andrew_rannells_tuc_watkins',
  'cf_nathan_lane_devlin_elliott',
  'cf_george_brad_takei',
  'cf_divas_microfone_oscar',
  'cf_da_rima_telonas',
  'cf_infancia_sessao_tarde',
  'cf_jaboukie_young_white',
  'cf_tilda_swinton',
  'cf_nova_era_mutante_2028',
  'cf_triade_hitchcock',
  'cf_aliados_autobots',
  'cf_raizes_cinema_br',
  'cf_esquadrao_morfar',
]);

const TERROR_SUSPENSE_IDS = new Set([
  'cf_casal_warren',
  'cf_supernatural_trio',
  'cf_toni_collette',
  'cf_ethan_maya_hawke',
  'cf_milla_jovovich',
  'cf_anya_taylor_joy',
  'cf_jack_dylan_grazer',
  'cf_cla_skarsgard',
  'cf_daniel_kaluuya',
  'cf_lupita_nyongo',
  'cf_emily_blunt_krasinski',
  'cf_kirsten_dunst_plemons',
  'cf_natalie_portman',
  'cf_christian_bale',
  'cf_willem_dafoe',
  'cf_james_mcavoy',
  'cf_chloe_grace_moretz',
  'cf_stranger_things_kids',
  'cf_robert_pattinson',
  'cf_nova_era_mutante_2028',
  'cf_mads_mikkelsen',
  'cf_keanu_reeves',
  'cf_irmas_fanning',
  'cf_brad_renfro',
  'cf_trio_prisma_lgbt',
  'cf_ben_affleck',
  'cf_matt_damon',
  'cf_tilda_swinton',
  'cf_benedict_wong',
  'cf_jodie_foster_hedison',
  'cf_anthony_hopkins',
  'cf_jake_gyllenhaal',
  'cf_charlize_theron',
  'cf_sigourney_weaver',
  'cf_jamie_lee_curtis',
  'cf_florence_pugh',
  'cf_denzel_washington',
  'cf_trio_hogwarts',
  'cf_will_smith',
  'cf_jacob_tremblay',
  'cf_nicolas_cage',
  'cf_samuel_l_jackson',
  'cf_pedro_pascal',
  'cf_timothee_chalamet',
  'cf_emma_stone',
  'cf_leonardo_dicaprio',
  'cf_lendas_femininas_ouro',
  'cf_song_kang_ho',
  'cf_gael_diego',
  'cf_watanabe_sanada',
  'cf_quarteto_irlanda',
  'cf_paulson_taylor',
  'cf_tais_lazaro',
  'cf_matt_bomer_simon_halls',
  'cf_elizabeth_olsen',
  'cf_irmaos_phoenix',
  'cf_stewart_mckellen',
  'cf_elizabeth_banks',
  'cf_hugh_jackman',
  'cf_idris_elba',
  'cf_colin_farrell',
  'cf_octavia_spencer',
  'cf_tom_hiddleston',
  'cf_mark_ruffalo',
  'cf_jack_black',
  'cf_robin_williams',
  'cf_dave_bautista',
  'cf_michael_keaton',
  'cf_bradley_cooper',
  'cf_gabriel_leone',
  'cf_noah_jupe',
  'cf_nova_onda_britanica',
  'cf_cavaleiros_de_berk',
  'cf_herois_de_hyrule',
  'cf_pequenos_pesadelos',
  'cf_alice_sonia_braga',
  'cf_culkin_wood',
  'cf_familia_russell_hawn',
  'cf_pilares_tela_verde_amarela',
  'cf_lendas_mansao_x_2000',
  'cf_greys_anatomy',
  'cf_kevin_costner',
  'cf_laura_dern',
  'cf_danny_trejo',
  'cf_tubaroes_espioes_videntes',
  'cf_golpe_da_garca',
  'cf_irmandade_ninja',
  'cf_triade_hitchcock',
  'cf_aliados_autobots',
  'cf_raizes_cinema_br',
  'cf_esquadrao_morfar',
  'cf_realeza_espanha',
  'cf_meninos_nunca_crescem',
  'cf_ben_kingsley',
  'cf_logan_lerman',
  'cf_colman_raul_domingo',
  'cf_nathan_lane_devlin_elliott',
  'cf_gellar_prinze',
  'cf_paul_dano_zoe_kazan',
  'cf_kevin_bacon_kyra_sedgwick',
  'cf_dupla_cornetto',
  'cf_mestres_transformacao',
  'cf_onda_coreana',
  'cf_mascara_jason',
  'cf_da_rima_telonas',
  'cf_infancia_sombria',
  'cf_infancia_sessao_tarde',
]);

const COMEDIA_ANIMACAO_IDS = new Set([
  'cf_paulo_gustavo',
  'cf_leandro_hassum',
  'cf_jim_carrey',
  'cf_will_smith',
  'cf_jack_black',
  'cf_paul_rudd',
  'cf_owen_wilson',
  'cf_whoopi_goldberg',
  'cf_robin_williams',
  'cf_dwayne_johnson',
  'cf_elizabeth_banks',
  'cf_jim_parsons',
  'cf_reynolds_lively',
  'cf_gosling_mendes',
  'cf_tais_lazaro',
  'cf_realeza_novelas_br',
  'cf_pilares_tela_verde_amarela',
  'cf_infancia_ouro_br',
  'cf_estrelas_teen_br',
  'cf_familia_russell_hawn',
  'cf_michael_keaton',
  'cf_tom_hanks',
  'cf_bradley_cooper',
  'cf_jacob_tremblay',
  'cf_emma_stone',
  'cf_margot_robbie',
  'cf_dragoes_sem_fronteiras',
  'cf_ben_stiller',
  'cf_adam_sandler',
  'cf_jaboukie_young_white',
  'cf_julia_louis_dreyfus',
  'cf_anne_hathaway',
  'cf_sigourney_weaver',
  'cf_jamie_lee_curtis',
  'cf_florence_pugh',
  'cf_trio_hogwarts',
  'cf_fernanda_torres',
  'cf_fernanda_montenegro',
  'cf_wagner_moura',
  'cf_robert_downey_jr',
  'cf_benedict_cumberbatch',
  'cf_nicolas_cage',
  'cf_samuel_l_jackson',
  'cf_anya_taylor_joy',
  'cf_pedro_pascal',
  'cf_stranger_things_kids',
  'cf_selton_mello',
  'cf_timothee_chalamet',
  'cf_scarlett_johansson',
  'cf_toni_collette',
  'cf_zendaya_holland',
  'cf_leonardo_dicaprio',
  'cf_lupita_nyongo',
  'cf_chris_hemsworth',
  'cf_mads_mikkelsen',
  'cf_daniel_kaluuya',
  'cf_rodrigo_santoro',
  'cf_keanu_reeves',
  'cf_tobey_maguire',
  'cf_kate_winslet',
  'cf_lendas_femininas_ouro',
  'cf_song_kang_ho',
  'cf_gael_diego',
  'cf_watanabe_sanada',
  'cf_quarteto_irlanda',
  'cf_grande_volta_por_cima',
  'cf_harris_burtka',
  'cf_emily_blunt_krasinski',
  'cf_kirsten_dunst_plemons',
  'cf_matt_bomer_simon_halls',
  'cf_irmaos_phoenix',
  'cf_hugh_jackman',
  'cf_chloe_grace_moretz',
  'cf_idris_elba',
  'cf_colin_farrell',
  'cf_irmas_fanning',
  'cf_jack_dylan_grazer',
  'cf_octavia_spencer',
  'cf_chris_evans',
  'cf_dave_bautista',
  'cf_matt_damon',
  'cf_tilda_swinton',
  'cf_benedict_wong',
  'cf_charlize_theron',
  'cf_cavaleiros_de_berk',
  'cf_nova_onda_britanica',
  'cf_herois_de_hyrule',
  'cf_culkin_wood',
  'cf_heartstopper_nelson_truham',
  'cf_lendas_mansao_x_2000',
  'cf_nova_era_mutante_2028',
  'cf_greys_anatomy',
  'cf_trio_prisma_lgbt',
  'cf_kevin_costner',
  'cf_laura_dern',
  'cf_charlie_day',
  'cf_jason_sudeikis',
  'cf_danny_trejo',
  'cf_tubaroes_espioes_videntes',
  'cf_golpe_da_garca',
  'cf_irmandade_ninja',
  'cf_triade_hitchcock',
  'cf_tucker_lawrence',
  'cf_aliados_autobots',
  'cf_raizes_cinema_br',
  'cf_esquadrao_morfar',
  'cf_realeza_espanha',
  'cf_meninos_nunca_crescem',
  'cf_ben_kingsley',
  'cf_logan_lerman',
  'cf_lily_tomlin_jane_wagner',
  'cf_andrew_rannells_tuc_watkins',
  'cf_nathan_lane_devlin_elliott',
  'cf_gellar_prinze',
  'cf_george_brad_takei',
  'cf_ethan_maya_hawke',
  'cf_dupla_cornetto',
  'cf_divas_microfone_oscar',
  'cf_da_rima_telonas',
  'cf_infancia_sombria',
  'cf_infancia_sessao_tarde',
]);

const ACTOR_THEME_TABS = [
  {
    id: 'all',
    label: 'Todos os Temas',
    icon: '✨',
    desc: 'Exibe todas as coleções e universos do álbum',
    activeClass:
      'bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-amber-500/25 border-amber-400/60 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.18)]',
    match: () => true,
  },
  {
    id: 'vingadores',
    label: 'Vingadores & MCU',
    shortLabel: 'MCU & Vingadores',
    icon: '⚡',
    desc: 'Heróis, vilões e aliados ligados aos Vingadores e ao MCU',
    activeClass:
      'bg-gradient-to-r from-rose-500/25 via-red-500/20 to-amber-500/20 border-rose-400/60 text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.2)]',
    match: (s) => VINGADORES_MCU_IDS.has(s.id),
  },
  {
    id: 'xmen',
    label: 'X-Men & Mutantes',
    shortLabel: 'X-Men',
    icon: '🧬',
    desc: 'Da Mansão X clássica de 2000 a Deadpool, Novos Mutantes e X-Men 2028',
    activeClass:
      'bg-gradient-to-r from-yellow-500/25 via-amber-500/20 to-sky-500/20 border-yellow-400/60 text-yellow-100 shadow-[0_0_14px_rgba(250,204,21,0.2)]',
    match: (s) => XMEN_MUTANTES_IDS.has(s.id),
  },
  {
    id: 'super_herois',
    label: 'Super-Heróis & HQs',
    shortLabel: 'HQs & Heróis',
    icon: '🦸',
    desc: 'Universos Marvel, DC, Gotham, Aranhaverso e adaptações de quadrinhos',
    activeClass:
      'bg-gradient-to-r from-indigo-500/25 via-blue-500/20 to-violet-500/20 border-indigo-400/60 text-indigo-100 shadow-[0_0_14px_rgba(99,102,241,0.22)]',
    match: (s) => SUPER_HEROIS_HQ_IDS.has(s.id),
  },
  {
    id: 'jovens_sub30',
    label: 'Jovens (< 30 anos)',
    shortLabel: '< 30 anos',
    icon: '🌱',
    desc: 'Estrelas solo ou elencos com novos talentos abaixo de 30 anos',
    activeClass:
      'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-lime-500/20 border-emerald-400/60 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.2)]',
    match: (s) =>
      s.id === 'cf_infancia_ouro_br' ||
      s.id === 'cf_pequenos_pesadelos' ||
      (!s.isDeceased && typeof s.age === 'number' && s.age < 30) ||
      (Array.isArray(s.groupMembers) &&
        s.groupMembers.some((m) => !m.isDeceased && typeof m.age === 'number' && m.age < 30)),
  },
  {
    id: 'lgbtq',
    label: 'LGBTQ+',
    shortLabel: 'LGBTQ+',
    icon: '🏳️‍🌈',
    desc: 'Artistas, casais reais e elencos que celebram o orgulho LGBTQ+',
    activeClass:
      'bg-gradient-to-r from-pink-500/25 via-purple-500/20 to-cyan-500/20 border-pink-400/60 text-pink-100 shadow-[0_0_14px_rgba(236,72,153,0.22)]',
    match: (s) => LGBTQ_PRIDE_IDS.has(s.id),
  },
  {
    id: 'oscar',
    label: 'Vencedores do Oscar',
    shortLabel: 'Oscar',
    icon: '🏆',
    desc: 'Ganhadores da estatueta dourada em cartas solo ou grupos premiados',
    activeClass:
      'bg-gradient-to-r from-amber-500/30 via-yellow-400/20 to-orange-500/20 border-amber-400/70 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.25)]',
    match: (s) => Number(s.oscarWins || 0) > 0,
  },
  {
    id: 'terror_suspense',
    label: 'Terror & Suspense',
    shortLabel: 'Terror & Suspense',
    icon: '🕯️',
    desc: 'Clássicos de horror, thrillers psicológicos e mestres do arrepio',
    activeClass:
      'bg-gradient-to-r from-purple-500/25 via-fuchsia-500/20 to-rose-900/30 border-purple-400/60 text-purple-100 shadow-[0_0_14px_rgba(168,85,247,0.22)]',
    match: (s) => TERROR_SUSPENSE_IDS.has(s.id),
  },
  {
    id: 'comedia_animacao',
    label: 'Comédia & Animações',
    shortLabel: 'Comédia & Anim.',
    icon: '🎭',
    desc: 'Gênios do humor, musicais, vozes icônicas e sessões em família',
    activeClass:
      'bg-gradient-to-r from-cyan-500/25 via-sky-500/20 to-teal-500/20 border-cyan-400/60 text-cyan-100 shadow-[0_0_14px_rgba(6,182,212,0.2)]',
    match: (s) => COMEDIA_ANIMACAO_IDS.has(s.id),
  },
  {
    id: 'cinema_global',
    label: 'Cinema Sem Fronteiras',
    shortLabel: 'Sem Fronteiras',
    icon: '🌍',
    desc: 'Raízes fora do eixo padrão dos EUA: Brasil, Europa, Ásia e América Latina',
    activeClass:
      'bg-gradient-to-r from-orange-500/25 via-amber-500/20 to-emerald-500/20 border-orange-400/60 text-orange-100 shadow-[0_0_14px_rgba(249,115,22,0.2)]',
    match: (s) =>
      isBrazilianWalkStar(s) ||
      (Boolean(s.nationalityCode) && String(s.nationalityCode).toLowerCase() !== 'us') ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() !== 'us')),
  },
  {
    id: 'em_memoria',
    label: 'Em Memória',
    shortLabel: 'Em Memória',
    icon: '🕊️',
    desc: 'Homenagens eternas a artistas inesquecíveis que nos deixaram',
    activeClass:
      'bg-gradient-to-r from-slate-400/20 via-zinc-500/20 to-amber-500/20 border-amber-300/50 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.16)]',
    match: (s) =>
      Boolean(s.isDeceased) ||
      (Array.isArray(s.groupMembers) && s.groupMembers.some((m) => Boolean(m.isDeceased))),
  },
];

const COUPLE_DURATION_FILTER_TABS = [
  {
    id: 'all',
    label: 'Todos',
    icon: '💑',
    desc: 'Exibe todos os casais da aba',
    match: () => true,
  },
  {
    id: 'up_to_10',
    label: 'Até 10 anos juntos',
    icon: '💕',
    desc: 'Casais com até 10 anos de história juntos',
    match: (s) => {
      const d = getCoupleRomanceData(s)?.duration;
      return Boolean(d && d.totalYears <= 10);
    },
  },
  {
    id: '11_to_19',
    label: '11 a 19 anos juntos',
    icon: '🥂',
    desc: 'Casais entre 11 e 19 anos juntos',
    match: (s) => {
      const d = getCoupleRomanceData(s)?.duration;
      return Boolean(d && d.totalYears >= 11 && d.totalYears <= 19);
    },
  },
  {
    id: '20_plus',
    label: '20+ anos juntos',
    icon: '👑',
    desc: 'Histórias de duas décadas ou mais juntos',
    match: (s) => {
      const d = getCoupleRomanceData(s)?.duration;
      return Boolean(d && d.totalYears >= 20);
    },
  },
  {
    id: 'with_children',
    label: 'Com Filhos',
    icon: '👶',
    desc: 'Casais com filhos',
    match: (s) => {
      const d = getCoupleRomanceData(s)?.duration;
      return Boolean(d && d.childrenCount > 0);
    },
  },
];

function buildSimulatedWalkXpGain(pack) {
  const toPct = Number(pack?.toPct ?? pack?.toPercentage ?? 15);
  const fromPct = Number(pack?.fromPct ?? pack?.fromPercentage ?? 0);
  const extraAfter = Number(pack?.extraStarsUnlocked ?? 0);
  const isDir = pack?.star?.kind === 'director' || pack?.star?.alameda === 'diretores';
  const isRising = isDir && Boolean(pack?.star?.isNewEraVisionary);
  const computedXp = Math.max(
    0,
    computeWalkXpClient(toPct, extraAfter, isDir, isRising) -
      computeWalkXpClient(fromPct, 0, isDir, isRising)
  );
  const packXp = Math.max(5, Number(pack?.packXp ?? computedXp) || 15);
  const prevInLevel = 273;
  const levelCap = 400;
  const totalNextInLevel = prevInLevel + packXp;
  const levelsGained = Math.floor(totalNextInLevel / levelCap);
  const xpInCurrentLevel = totalNextInLevel % levelCap;
  return {
    gainedXp: packXp,
    prevTotalXp: 7300,
    nextTotalXp: 7300 + packXp,
    prevLevel: 21,
    newLevel: 21 + levelsGained,
    prevPercentage: Math.round((prevInLevel / levelCap) * 100),
    newPercentage: Math.round((xpInCurrentLevel / levelCap) * 100),
    leveledUp: levelsGained > 0,
    levelsGained,
    prevTitle: 'Quantas Armadilhas Você Fez para Chegar Aqui?',
    newTitle: 'Quantas Armadilhas Você Fez para Chegar Aqui?',
    titleChanged: false,
    xpInCurrentLevel,
    xpNeededForNextLevel: levelCap,
    xpRemaining: levelCap - xpInCurrentLevel,
    tags: [
      {
        type: 'walk_of_fame',
        icon: '🌟',
        label: `+${packXp} XP Calçada (${pack?.star?.name || 'Figurinha'})`,
        xp: packXp,
      },
    ],
  };
}

function normalizeWalkInitialScope(rawScope) {
  if (
    rawScope === 'directors' ||
    rawScope === 'dubladores' ||
    rawScope === 'composers' ||
    rawScope === 'recent3'
  ) {
    return { scope: rawScope, category: null };
  }
  if (rawScope === 'casais') {
    return { scope: 'actors', category: 'casais' };
  }
  if (rawScope === 'duplas') {
    return { scope: 'actors', category: 'duplas' };
  }
  if (rawScope === 'trios') {
    return { scope: 'actors', category: 'trios' };
  }
  if (rawScope === 'grupos' || rawScope === 'elencos') {
    return { scope: 'actors', category: 'elencos' };
  }
  return { scope: 'actors', category: null };
}

export default function WalkOfFamePage({
  albumScope = 'actors',
  initialScope,
  onScopeChange,
  onOpenAddMovieForStar,
  onPacksChanged,
}) {
  const initialScopeState = normalizeWalkInitialScope(initialScope || albumScope || 'actors');
  const [activeScope, setActiveScope] = useState(initialScopeState.scope);
  const [selectedAlameda, setSelectedAlameda] = useState(initialScopeState.category || 'all');
  const [focusedShowcaseId, setFocusedShowcaseId] = useState(null);

  const isDirectorsPage = activeScope === 'directors';
  const isDubladoresPage = activeScope === 'dubladores';
  const isComposersPage = activeScope === 'composers';
  const isRecent3Page = activeScope === 'recent3';
  const isActorsAlbumPage =
    !isDirectorsPage && !isDubladoresPage && !isComposersPage && !isRecent3Page;
  const showCategoryBar = !isActorsAlbumPage && !isRecent3Page;

  useEffect(() => {
    const resolved = normalizeWalkInitialScope(initialScope || albumScope || 'actors');
    setActiveScope((curr) => (curr === resolved.scope ? curr : resolved.scope));
    if (resolved.category) {
      setSelectedAlameda(resolved.category);
    }
    if (
      (initialScope === 'casais' ||
        initialScope === 'duplas' ||
        initialScope === 'trios' ||
        initialScope === 'grupos' ||
        initialScope === 'elencos') &&
      onScopeChange
    ) {
      onScopeChange('actors');
    }
  }, [initialScope, albumScope, onScopeChange]);

  const handleSwitchScope = useCallback(
    (nextScope) => {
      if (nextScope === activeScope) return;
      setActiveScope(nextScope);
      setSelectedAlameda('all');
      setFocusedShowcaseId(null);
      setSelectedTheme('all');
      setCoupleDurationFilter('all');
      setStatusFilter('all');
      setSearchQuery('');
      setTestStarId('');
      setSimPct(null);
      setSimApplyToGrid(false);
      onScopeChange?.(nextScope);
    },
    [activeScope, onScopeChange]
  );
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [prefError, setPrefError] = useState(null);

  const [selectedTheme, setSelectedTheme] = useState('all');
  const [coupleDurationFilter, setCoupleDurationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCategoryRankMatrix, setShowCategoryRankMatrix] = useState(false);
  const [collapsedShowcaseIds, setCollapsedShowcaseIds] = useState({});
  const toggleShowcaseCollapsed = useCallback((id) => {
    setCollapsedShowcaseIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('progress');
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [timelineStar, setTimelineStar] = useState(null);
  const [directorVerdictStar, setDirectorVerdictStar] = useState(null);

  const [justStuckId, setJustStuckId] = useState(null);
  const [previewAllStickers, setPreviewAllStickers] = useState(false);
  const [activePackModal, setActivePackModal] = useState(null);
  const [nextPackChoiceCount, setNextPackChoiceCount] = useState(0);
  const [isCurationModalOpen, setIsCurationModalOpen] = useState(false);

  useEffect(() => {
    if (!isCurationModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsCurationModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCurationModalOpen]);

  // Laboratório de Testes (escondido por padrão, abre pelo botão quando precisar)
  const [isTestLabOpen, setIsTestLabOpen] = useState(false);
  const [testStarId, setTestStarId] = useState('');
  const [simPct, setSimPct] = useState(null);
  const [simExtraStars, setSimExtraStars] = useState(2);
  const [simApplyToGrid, setSimApplyToGrid] = useState(false);
  const [simOverridesByStar, setSimOverridesByStar] = useState({});
  const [labCustomUrl, setLabCustomUrl] = useState('');
  const [labCustomLabel, setLabCustomLabel] = useState('');
  const [labUploadingSkin, setLabUploadingSkin] = useState(false);
  const [dublagemSyncing, setDublagemSyncing] = useState(false);
  const [lastDublagemSyncReport, setLastDublagemSyncReport] = useState(null);
  const [openingAllPacks, setOpeningAllPacks] = useState(false);

  const applyPayload = useCallback(
    (nextPayload) => {
      if (nextPayload?.compact && Array.isArray(nextPayload.updatedStars)) {
        const updatedById = new Map(nextPayload.updatedStars.map((s) => [s.id, s]));
        setPayload((prev) => {
          if (!prev || !Array.isArray(prev.stars)) return prev;
          return {
            ...prev,
            alamedas: nextPayload.alamedas || prev.alamedas,
            milestones: nextPayload.milestones || prev.milestones,
            directorMilestones: nextPayload.directorMilestones || prev.directorMilestones,
            summary: nextPayload.summary || prev.summary,
            pendingPacks: nextPayload.pendingPacks ?? prev.pendingPacks,
            recentMoviesActivity:
              nextPayload.recentMoviesActivity ?? prev.recentMoviesActivity,
            stars: prev.stars.map((s) => updatedById.get(s.id) || s),
          };
        });
      } else {
        setPayload(nextPayload);
      }
      onPacksChanged?.(nextPayload?.pendingPacks || []);
    },
    [onPacksChanged]
  );

  const fetchWalkOfFame = useCallback(
    async (forceRefresh = false) => {
      try {
        if (forceRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const url = forceRefresh
          ? `${API_BASE_URL}/walk-of-fame/refresh`
          : `${API_BASE_URL}/walk-of-fame`;
        const res = forceRefresh ? await axios.post(url) : await axios.get(url);

        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
        } else {
          throw new Error(res.data?.error || 'Resposta inválida ao carregar Álbum da Calçada da Fama.');
        }
      } catch (err) {
        setError(err?.response?.data?.error || err.message || 'Erro ao carregar dados.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [applyPayload]
  );

  useEffect(() => {
    fetchWalkOfFame(false);
  }, [fetchWalkOfFame]);

  const handleSyncDublagemApi = useCallback(async () => {
    if (dublagemSyncing) return;
    try {
      setDublagemSyncing(true);
      const res = await axios.post(`${API_BASE_URL}/walk-of-fame/dubladores/refresh-api`);
      if (res.data?.success && res.data?.payload) {
        applyPayload(res.data.payload);
        const report = res.data?.data || {};
        setLastDublagemSyncReport(report);
        triggerApiRefreshToast({
          isDublagemBatch: true,
          ...report,
        });
      } else {
        throw new Error(res.data?.error || 'Erro ao sincronizar dubladores pela API Fandom.');
      }
    } catch (err) {
      triggerApiRefreshToast({
        title: 'Atualização API Dubladores',
        error: err?.response?.data?.error || err.message || 'Falha na conexão com dublagem.fandom.com.',
      });
    } finally {
      setDublagemSyncing(false);
    }
  }, [dublagemSyncing, applyPayload]);

  const triggerCardPasteAnim = useCallback((starId) => {
    setJustStuckId(starId);
    setTimeout(() => setJustStuckId((curr) => (curr === starId ? null : curr)), 2450);
  }, []);

  const publishWalkMutationEffects = useCallback((mutationData, { allowEmptyStatsToast = false } = {}) => {
    if (!mutationData) return;
    const hasDelta = Boolean(
      mutationData.xpGain &&
        (allowEmptyStatsToast ||
          mutationData.xpGain.gainedXp > 0 ||
          (mutationData.xpGain.goldGained || 0) > 0 ||
          (mutationData.xpGain.statGains?.length || 0) > 0)
    );
    if (hasDelta) {
      triggerXPGainToast(mutationData.xpGain, mutationData.xpStatus || null, true);
    } else if (mutationData.xpStatus) {
      dispatchXpStatusUpdate(mutationData.xpStatus, { commitBaseline: true });
    }
    window.dispatchEvent(new CustomEvent('cine-bingo-sync'));
  }, []);

  const handleStick = useCallback(
    async (starId) => {
      try {
        const res = await axios.post(`${API_BASE_URL}/walk-of-fame/stickers/${starId}/stick`, {
          compact: true,
        });
        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
          triggerCardPasteAnim(starId);
          publishWalkMutationEffects(res.data.data);
        }
      } catch (err) {
        console.warn('[WalkOfFame] Não foi possível colar:', err?.response?.data?.error || err.message);
      }
    },
    [applyPayload, triggerCardPasteAnim, publishWalkMutationEffects]
  );

  const handleUnstick = useCallback(
    async (starId) => {
      try {
        const res = await axios.post(`${API_BASE_URL}/walk-of-fame/stickers/${starId}/unstick`, {
          compact: true,
        });
        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
          if (res.data.data.xpStatus) {
            dispatchXpStatusUpdate(res.data.data.xpStatus, { commitBaseline: true });
          }
        }
      } catch (err) {
        console.warn('[WalkOfFame] Falha ao descolar:', err?.message);
      }
    },
    [applyPayload]
  );

  const openSinglePackModal = useCallback((pack) => {
    setNextPackChoiceCount(0);
    setActivePackModal(pack || null);
  }, []);

  const handleStickPack = useCallback(
    async (pack) => {
      if (pack.isDemo) {
        setActivePackModal(null);
        setNextPackChoiceCount(0);
        if (pack.star?.id) triggerCardPasteAnim(pack.star.id);
        triggerXPGainToast(pack.demoXpGain || buildSimulatedWalkXpGain(pack), null, true);
        return;
      }
      try {
        const [res] = await Promise.all([
          axios.post(`${API_BASE_URL}/walk-of-fame/packs/${pack.packId}/open`, {
            stickImmediately: true,
            compact: true,
          }),
          new Promise((resolve) => setTimeout(resolve, 750)),
        ]);
        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
          triggerCardPasteAnim(pack.star.id);
          publishWalkMutationEffects(res.data.data, { allowEmptyStatsToast: true });
          if (pack?.star?.id) {
            dispatchHarlequinWorldEvent('walk_of_fame_pack', { starId: pack.star.id });
          }
          const remaining = res.data.data.pendingPacks || [];
          setActivePackModal(null);
          setNextPackChoiceCount(remaining.length);
        } else {
          setActivePackModal(null);
          setNextPackChoiceCount(0);
        }
      } catch {
        setActivePackModal(null);
        setNextPackChoiceCount(0);
      }
    },
    [applyPayload, triggerCardPasteAnim, publishWalkMutationEffects]
  );

  const handleSavePackForLater = useCallback(
    async (pack) => {
      if (pack.isDemo) {
        setActivePackModal(null);
        setNextPackChoiceCount(0);
        triggerXPGainToast(pack.demoXpGain || buildSimulatedWalkXpGain(pack), null, true);
        return;
      }
      try {
        const res = await axios.post(`${API_BASE_URL}/walk-of-fame/packs/${pack.packId}/open`, {
          stickImmediately: false,
          compact: true,
        });
        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
          publishWalkMutationEffects(res.data.data, { allowEmptyStatsToast: true });
          if (pack?.star?.id) {
            dispatchHarlequinWorldEvent('walk_of_fame_pack', { starId: pack.star.id });
          }
          const remaining = res.data.data.pendingPacks || [];
          setActivePackModal(null);
          setNextPackChoiceCount(remaining.length);
        } else {
          setActivePackModal(null);
          setNextPackChoiceCount(0);
        }
      } catch {
        setActivePackModal(null);
        setNextPackChoiceCount(0);
      }
    },
    [applyPayload, publishWalkMutationEffects]
  );

  const allActorStars = useMemo(() => {
    const raw = payload?.stars || [];
    return raw.filter((s) => !isDirectorStar(s) && !isDubladorStar(s) && !isComposerStar(s));
  }, [payload]);

  const allDubladorStars = useMemo(() => {
    const raw = payload?.stars || [];
    return raw.filter((s) => !isDirectorStar(s) && isDubladorStar(s));
  }, [payload]);

  const allComposerStars = useMemo(() => {
    const raw = payload?.stars || [];
    return raw.filter((s) => !isDirectorStar(s) && !isDubladorStar(s) && isComposerStar(s));
  }, [payload]);

  const allDirectorStars = useMemo(() => {
    const raw = payload?.stars || [];
    return raw.filter((s) => isDirectorStar(s));
  }, [payload]);

  const stars = useMemo(
    () =>
      isDirectorsPage
        ? allDirectorStars
        : isDubladoresPage
        ? allDubladorStars
        : isComposersPage
        ? allComposerStars
        : allActorStars,
    [
      isDirectorsPage,
      isDubladoresPage,
      isComposersPage,
      allDirectorStars,
      allDubladorStars,
      allComposerStars,
      allActorStars,
    ]
  );


  const pendingPacks = useMemo(() => payload?.pendingPacks || [], [payload]);
  const recentMoviesActivity = useMemo(
    () => payload?.recentMoviesActivity || [],
    [payload]
  );
  const recentTabSummary = useMemo(() => {
    let totalImpacts = 0;
    let totalUnlocks = 0;
    for (const m of recentMoviesActivity) {
      totalImpacts += Number(m?.summary?.totalAffectedStars || 0);
      totalUnlocks +=
        Number(m?.summary?.unlockedStickersCount || 0) +
        Number(m?.summary?.upgradedRarityCount || 0) +
        Number(m?.summary?.extraStarsGainedCount || 0);
    }
    return {
      totalImpacts,
      totalUnlocks,
      moviesCount: recentMoviesActivity.length,
    };
  }, [recentMoviesActivity]);
  const allPayloadStarsById = useMemo(
    () => new Map((payload?.stars || []).map((s) => [s.id, s])),
    [payload]
  );

  const handleSelectRecentMovieStar = useCallback(
    (item) => {
      if (!item?.starId) return;
      if (
        item.subCategory === 'duplas' ||
        item.subCategory === 'trios' ||
        item.subCategory === 'elencos'
      ) {
        if (activeScope !== 'actors') {
          setActiveScope('actors');
          onScopeChange?.('actors');
        }
        setSelectedAlameda(item.subCategory);
        setCollapsedShowcaseIds((prev) =>
          prev[item.starId] ? { ...prev, [item.starId]: false } : prev
        );
        setFocusedShowcaseId(item.starId);
        return;
      }
      setSelectedDossier({ starId: item.starId, fromLab: false });
    },
    [activeScope, onScopeChange]
  );

  const handleOpenAllPendingPacks = useCallback(async () => {
    if (openingAllPacks || pendingPacks.length === 0) return;
    try {
      setOpeningAllPacks(true);
      const res = await axios.post(`${API_BASE_URL}/walk-of-fame/packs/open-all`, {
        compact: true,
      });
      if (res.data?.success && res.data?.data) {
        applyPayload(res.data.data);
        publishWalkMutationEffects(res.data.data, { allowEmptyStatsToast: true });
        setActivePackModal(null);
        setNextPackChoiceCount(0);
        const firstStuck = res.data.data.stuckStarIds?.[0];
        if (firstStuck) {
          triggerCardPasteAnim(firstStuck);
          dispatchHarlequinWorldEvent('walk_of_fame_pack', { starId: firstStuck });
        }
      }
    } catch (err) {
      console.warn(
        '[WalkOfFame] Não foi possível abrir e colar todos os pacotes:',
        err?.response?.data?.error || err.message
      );
    } finally {
      setOpeningAllPacks(false);
    }
  }, [openingAllPacks, pendingPacks.length, applyPayload, publishWalkMutationEffects, triggerCardPasteAnim]);

  const sampleStars = useMemo(() => {
    const withPhoto = stars.filter((s) => s.photoUrl);
    return withPhoto.length > 0 ? withPhoto : stars;
  }, [stars]);

  useEffect(() => {
    if (!testStarId && stars.length > 0) {
      const preferred =
        stars.find((s) => s.photoUrl && Array.isArray(s.skinOptions) && s.skinOptions.length >= 2) ||
        stars.find((s) => s.photoUrl) ||
        stars[0];
      if (preferred?.id) setTestStarId(preferred.id);
    }
  }, [stars, testStarId]);

  const testBaseStar = useMemo(() => {
    if (stars.length === 0) return null;
    return stars.find((s) => s.id === testStarId) || stars.find((s) => s.photoUrl) || stars[0];
  }, [stars, testStarId]);

  const effectiveLabStars = simPct != null ? (simPct >= 90 ? simExtraStars : 0) : null;

  const testStarSimulated = useMemo(() => {
    if (!testBaseStar) return null;
    if (simPct == null) return testBaseStar;
    return applySimulatedMilestoneToStar(
      testBaseStar,
      simPct,
      effectiveLabStars,
      simOverridesByStar[testBaseStar.id] || null
    );
  }, [testBaseStar, simPct, effectiveLabStars, simOverridesByStar]);

  const displayStars = useMemo(() => {
    if (simApplyToGrid && simPct != null) {
      return stars.map((s) =>
        applySimulatedMilestoneToStar(
          s,
          simPct,
          effectiveLabStars,
          simOverridesByStar[s.id] || null
        )
      );
    }
    return stars.map((s) => (s.pendingPackId ? maskStarUntilPackOpened(s) : s));
  }, [stars, simApplyToGrid, simPct, effectiveLabStars, simOverridesByStar]);

  const topWatchedPodium = useMemo(() => {
    return [...displayStars]
      .filter((s) => s.watchedCount > 0)
      .sort(
        (a, b) =>
          b.watchedCount - a.watchedCount ||
          (b.avgUserRating ?? -1) - (a.avgUserRating ?? -1) ||
          b.percentage - a.percentage ||
          a.albumNumber - b.albumNumber
      )
      .slice(0, 3)
      .map((s, idx) => ({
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
  }, [displayStars]);

  const selectedStar = useMemo(() => {
    if (!selectedDossier?.starId) return null;
    if (selectedDossier.simulatedStar && selectedDossier.simulatedStar.id === selectedDossier.starId) {
      const simBase = selectedDossier.simulatedStar;
      const ov = simOverridesByStar[simBase.id];
      if (!ov) return simBase;
      const nextCustomUrl = ov.customSkinUrl !== undefined ? ov.customSkinUrl : simBase.customSkinUrl || null;
      const nextCustomLabel = ov.customSkinLabel !== undefined ? ov.customSkinLabel : simBase.customSkinLabel || null;
      const nextSelUrl = ov.selectedSkinUrl !== undefined ? ov.selectedSkinUrl : simBase.selectedSkinUrl || null;
      const nextSelLabel = ov.selectedSkinLabel !== undefined ? ov.selectedSkinLabel : simBase.selectedSkinLabel || null;
      const nextAura = ov.immortalAura !== undefined ? ov.immortalAura : simBase.immortalAura || 'prism';
      const nextSigId = ov.signatureMovieId !== undefined ? ov.signatureMovieId : simBase.signatureMovieId;
      const nextSigFilm =
        ov.signatureMovieId !== undefined && Array.isArray(simBase.watchedFilms)
          ? simBase.watchedFilms.find((f) => Number(f.movieId) === Number(ov.signatureMovieId)) ||
            simBase.signatureFilm
          : simBase.signatureFilm;
      return {
        ...simBase,
        customSkinUrl: nextCustomUrl,
        customSkinLabel: nextCustomLabel,
        selectedSkinUrl: nextSelUrl,
        selectedSkinLabel: nextSelLabel,
        immortalAura: nextAura,
        signatureMovieId: nextSigId,
        signatureFilm: nextSigFilm,
        activePhotoUrl:
          simBase.unlocks?.skinsUnlocked && (nextSelUrl || nextCustomUrl)
            ? nextSelUrl || nextCustomUrl
            : simBase.photoUrl,
      };
    }
    if (selectedDossier.fromLab && testStarSimulated && testStarSimulated.id === selectedDossier.starId) {
      return testStarSimulated;
    }
    return (
      displayStars.find((s) => s.id === selectedDossier.starId) ||
      (payload?.stars || []).find((s) => s.id === selectedDossier.starId) ||
      null
    );
  }, [selectedDossier, simOverridesByStar, testStarSimulated, displayStars, payload]);

  const activeTimelineStar = useMemo(() => {
    if (!timelineStar?.starId) return null;
    if (timelineStar.simulatedStar && timelineStar.simulatedStar.id === timelineStar.starId) {
      return timelineStar.simulatedStar;
    }
    if (timelineStar.fromLab && testStarSimulated && testStarSimulated.id === timelineStar.starId) {
      return testStarSimulated;
    }
    return (
      displayStars.find((s) => s.id === timelineStar.starId) ||
      (payload?.stars || []).find((s) => s.id === timelineStar.starId) ||
      null
    );
  }, [timelineStar, testStarSimulated, displayStars, payload]);

  const activeDirectorVerdictStar = useMemo(() => {
    if (!directorVerdictStar?.starId) return null;
    if (
      directorVerdictStar.fromLab &&
      testStarSimulated &&
      testStarSimulated.id === directorVerdictStar.starId
    ) {
      return testStarSimulated;
    }
    return (
      displayStars.find((s) => s.id === directorVerdictStar.starId) ||
      (payload?.stars || []).find((s) => s.id === directorVerdictStar.starId) ||
      null
    );
  }, [directorVerdictStar, testStarSimulated, displayStars, payload]);

  const isRisingBase = Boolean(testBaseStar?.kind === 'director' && testBaseStar?.isNewEraVisionary);
  const isCoupleLabBase = Boolean(isActorsAlbumPage && testBaseStar && isCoupleStar(testBaseStar));
  const isCollectiveLabBase = Boolean(
    isActorsAlbumPage && testBaseStar && isCollectiveUnitShowcaseStar(testBaseStar)
  );
  const activeLabPackPresets = isDirectorsPage
    ? isRisingBase
      ? RISING_STAR_PACK_TEST_PRESETS
      : DIRECTOR_PACK_TEST_PRESETS
    : isDubladoresPage
    ? DUBLADOR_PACK_TEST_PRESETS
    : isComposersPage
    ? COMPOSER_PACK_TEST_PRESETS
    : isCoupleLabBase
    ? COUPLE_PACK_TEST_PRESETS
    : isCollectiveLabBase
    ? COLLECTIVE_PACK_TEST_PRESETS
    : PACK_TEST_PRESETS;
  const activeLabMilestonePresets = isDirectorsPage
    ? isRisingBase
      ? RISING_STAR_TEST_MILESTONE_PRESETS
      : DIRECTOR_TEST_MILESTONE_PRESETS
    : isDubladoresPage
    ? DUBLADOR_TEST_MILESTONE_PRESETS
    : isComposersPage
    ? COMPOSER_TEST_MILESTONE_PRESETS
    : isCoupleLabBase
    ? COUPLE_TEST_MILESTONE_PRESETS
    : isCollectiveLabBase
    ? COLLECTIVE_TEST_MILESTONE_PRESETS
    : TEST_MILESTONE_PRESETS;
  const activeLabRoadmap = testStarSimulated
    ? getUnlockRoadmapForStar(testStarSimulated)
    : isDirectorsPage
    ? DIRECTOR_UNLOCK_ROADMAP
    : isDubladoresPage
    ? DUBLADOR_UNLOCK_ROADMAP
    : isCoupleLabBase
    ? COUPLE_UNLOCK_ROADMAP
    : WALK_UNLOCK_ROADMAP;

  const showPrefError = useCallback((msg) => {
    setPrefError(msg);
    setTimeout(() => setPrefError((curr) => (curr === msg ? null : curr)), 4500);
  }, []);

  const handleUpdatePreferences = useCallback(
    async (starId, prefs, isSimulated = false) => {
      setPrefError(null);
      if (isSimulated || (simApplyToGrid && simPct != null)) {
        setSimOverridesByStar((prev) => ({
          ...prev,
          [starId]: {
            ...(prev[starId] || {}),
            ...prefs,
          },
        }));
        return;
      }

      try {
        const res = await axios.post(
          `${API_BASE_URL}/walk-of-fame/stickers/${starId}/preferences`,
          { ...prefs, compact: true }
        );
        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
        } else {
          showPrefError(res.data?.error || 'Não foi possível salvar preferência.');
        }
      } catch (err) {
        showPrefError(
          err?.response?.data?.error || err.message || 'Erro ao salvar preferência da estrela.'
        );
      }
    },
    [applyPayload, showPrefError, simApplyToGrid, simPct]
  );

  const handleUploadCustomSkin = useCallback(
    async (starId, { file = null, url = '', label = 'Foto Personalizada' }, isSimulated = false) => {
      setPrefError(null);
      if (isSimulated || (simApplyToGrid && simPct != null)) {
        let localUrl = String(url || '').trim();
        if (file) {
          localUrl = await new Promise((resolve) => {
            try {
              const reader = new FileReader();
              reader.onload = () =>
                resolve(typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file));
              reader.onerror = () => resolve(URL.createObjectURL(file));
              reader.readAsDataURL(file);
            } catch {
              resolve(URL.createObjectURL(file));
            }
          });
        }
        if (!localUrl) {
          const msg = 'Selecione uma imagem ou informe um link válido.';
          showPrefError(msg);
          return { ok: false, error: msg };
        }
        const cleanLabel = String(label || 'Minha Foto').trim() || 'Minha Foto';
        setSimOverridesByStar((prev) => ({
          ...prev,
          [starId]: {
            ...(prev[starId] || {}),
            customSkinUrl: localUrl,
            customSkinLabel: cleanLabel,
            selectedSkinUrl: localUrl,
            selectedSkinLabel: cleanLabel,
          },
        }));
        return { ok: true, localUrl };
      }

      try {
        let res;
        if (file) {
          const form = new FormData();
          form.append('skin_file', file);
          form.append('skin_label', label || 'Minha Foto');
          form.append('compact', 'true');
          res = await axios.post(
            `${API_BASE_URL}/walk-of-fame/stickers/${starId}/custom-skin`,
            form
          );
        } else {
          res = await axios.post(
            `${API_BASE_URL}/walk-of-fame/stickers/${starId}/custom-skin`,
            { skinUrl: url, skinLabel: label || 'Foto via Link', compact: true }
          );
        }
        if (res.data?.success && res.data?.data) {
          applyPayload(res.data.data);
          return { ok: true };
        } else {
          const msg = res.data?.error || 'Não foi possível salvar a foto personalizada.';
          showPrefError(msg);
          return { ok: false, error: msg };
        }
      } catch (err) {
        const msg = err?.response?.data?.error || err.message || 'Erro ao enviar foto personalizada.';
        showPrefError(msg);
        return { ok: false, error: msg };
      }
    },
    [applyPayload, showPrefError, simApplyToGrid, simPct]
  );

  const resetAlbumFilters = useCallback(() => {
    setSelectedAlameda('all');
    setSelectedTheme('all');
    setCoupleDurationFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
  }, []);

  const isCouplesFilterActive = isActorsAlbumPage && selectedAlameda === 'casais';

  const hasActiveAlbumFilters =
    selectedAlameda !== 'all' ||
    (isCouplesFilterActive && coupleDurationFilter !== 'all') ||
    selectedTheme !== 'all' ||
    statusFilter !== 'all' ||
    Boolean(searchQuery.trim());

  const categoryDefinitions = useMemo(() => {
    if (isDirectorsPage) return DIRECTOR_FILTER_TABS;
    if (isDubladoresPage) return DUBLADOR_COUNTRY_TABS;
    if (isComposersPage) return COMPOSER_FILTER_TABS;
    return [
      {
        id: 'all',
        icon: '🌐',
        label: 'Todas',
        subtitle: 'Visualização completa #001–#168 — clique em Duplas, Trios ou Elencos para abrir sua página',
        match: () => true,
      },
      {
        id: 'solo',
        icon: '🌟',
        label: 'Solo',
        subtitle: 'Atores e atrizes apenas em cartas solo',
        match: (s) => !isCoupleStar(s) && s.alameda !== 'grupos',
      },
      {
        id: 'casais',
        icon: '💑',
        label: 'Casais',
        subtitle: 'Duplas românticas na vida real e nas telas',
        match: (s) => isCoupleStar(s),
      },
      {
        id: 'duplas',
        icon: '🎭',
        label: 'Duplas',
        subtitle: 'Duplas icônicas (2 integrantes • Junto & Separado)',
        match: (s) =>
          !isCoupleStar(s) &&
          s.alameda === 'grupos' &&
          Array.isArray(s.groupMembers) &&
          s.groupMembers.length === 2,
      },
      {
        id: 'trios',
        icon: '⚜️',
        label: 'Trios',
        subtitle: 'Trios icônicos (3 integrantes • Junto & Separado)',
        match: (s) =>
          !isCoupleStar(s) &&
          s.alameda === 'grupos' &&
          Array.isArray(s.groupMembers) &&
          s.groupMembers.length === 3,
      },
      {
        id: 'elencos',
        icon: '👥',
        label: 'Elencos',
        subtitle: 'Elencos completos (4+ integrantes • Junto & Separado)',
        match: (s) =>
          !isCoupleStar(s) &&
          s.alameda === 'grupos' &&
          Array.isArray(s.groupMembers) &&
          s.groupMembers.length >= 4,
      },
    ];
  }, [isDirectorsPage, isDubladoresPage, isComposersPage]);

  const activeCategoryDef = useMemo(
    () => categoryDefinitions.find((c) => c.id === selectedAlameda) || categoryDefinitions[0],
    [categoryDefinitions, selectedAlameda]
  );

  const alamedaScopedStars = useMemo(() => {
    return displayStars.filter(activeCategoryDef.match);
  }, [displayStars, activeCategoryDef]);

  const themeCountsById = useMemo(() => {
    const map = {};
    for (const theme of ACTOR_THEME_TABS) {
      map[theme.id] = alamedaScopedStars.filter(theme.match).length;
    }
    return map;
  }, [alamedaScopedStars]);

  const coupleDurationCountsById = useMemo(() => {
    const map = {};
    if (!isCouplesFilterActive) return map;
    for (const dur of COUPLE_DURATION_FILTER_TABS) {
      map[dur.id] = alamedaScopedStars.filter(dur.match).length;
    }
    return map;
  }, [alamedaScopedStars, isCouplesFilterActive]);

  const activeCoupleDurationTab = useMemo(
    () => COUPLE_DURATION_FILTER_TABS.find((d) => d.id === coupleDurationFilter) || COUPLE_DURATION_FILTER_TABS[0],
    [coupleDurationFilter]
  );

  const activeActorTheme = useMemo(() => {
    if (isDirectorsPage || isDubladoresPage || isComposersPage) return null;
    return ACTOR_THEME_TABS.find((t) => t.id === selectedTheme) || ACTOR_THEME_TABS[0];
  }, [isDirectorsPage, isDubladoresPage, isComposersPage, selectedTheme]);

const GREYS_MULTIVERSE_SEARCH_ALIASES = [
  'Nilce Moretto',
  'Leon Martins',
  'Coisa de Nerd',
  'Cadê a Chave?',
  'Terra 365',
  'BRKsEDU',
  'Viniccius13',
  'Alanzoka',
  'Átila Iamarino',
  'Jazzghost',
  'Davi',
];

function normalizeWalkSearchText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function findStarSearchMatch(star, normalizedQuery) {
  if (!normalizedQuery) return { matched: true, memberHint: null };
  const memberMatch = Array.isArray(star.groupMembers)
    ? star.groupMembers.find((m) =>
        normalizeWalkSearchText(`${m?.name || ''} ${m?.roleLabel || ''} ${m?.nationalityLabel || ''}`).includes(
          normalizedQuery
        )
      )
    : null;
  const aliasMatch =
    star.id === 'cf_greys_anatomy'
      ? GREYS_MULTIVERSE_SEARCH_ALIASES.find((alias) =>
          normalizeWalkSearchText(alias).includes(normalizedQuery)
        )
      : null;

  const baseMatched = normalizeWalkSearchText(
    `${star.name || ''} ${star.tagline || ''} ${star.knownFor || ''} ${star.rpgTitle || ''} ${star.nationalityLabel || ''}`
  ).includes(normalizedQuery);

  const filmMatched =
    !baseMatched &&
    !memberMatch &&
    !aliasMatch &&
    [...(star.watchedFilms || []), ...(star.pendingFilms || [])].some((f) =>
      normalizeWalkSearchText(`${f?.title || ''} ${f?.character || ''}`).includes(normalizedQuery)
    );

  if (!baseMatched && !memberMatch && !aliasMatch && !filmMatched) {
    return { matched: false, memberHint: null };
  }

  let memberHint = null;
  if (memberMatch && !normalizeWalkSearchText(star.name).includes(normalizedQuery)) {
    memberHint = memberMatch.name;
  } else if (aliasMatch && !normalizeWalkSearchText(star.name).includes(normalizedQuery)) {
    memberHint = aliasMatch;
  }
  return { matched: true, memberHint };
}

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const {
    filteredStars,
    searchMatchHintById,
    journeySummary,
    categoryCountsById,
    categoryRankMatrix,
  } = useMemo(() => {
    const q = normalizeWalkSearchText(deferredSearchQuery);
    const hintMap = {};
    const themeAndSearchList = displayStars.filter((s) => {
      if (isCouplesFilterActive && activeCoupleDurationTab && activeCoupleDurationTab.id !== 'all' && !activeCoupleDurationTab.match(s)) {
        return false;
      }
      if (activeActorTheme && activeActorTheme.id !== 'all' && !activeActorTheme.match(s)) {
        return false;
      }
      if (q) {
        const res = findStarSearchMatch(s, q);
        if (!res.matched) return false;
        if (res.memberHint) hintMap[s.id] = res.memberHint;
      }
      return true;
    });

    const catCounts = {};
    for (const cat of categoryDefinitions) {
      const baseCatList = themeAndSearchList.filter(cat.match);
      catCounts[cat.id] = {
        total: displayStars.filter(cat.match).length,
        matchingStatus: baseCatList.filter((s) => matchesWalkStatusOrRankFilter(s, statusFilter))
          .length,
        unlocked: baseCatList.filter((s) => s.isStickerUnlocked).length,
      };
    }

    const scopedBeforeRank = themeAndSearchList.filter(activeCategoryDef.match);
    const jSummary = summarizeStarsByJourney(scopedBeforeRank, isDirectorsPage);

    const matrixRows = showCategoryRankMatrix
      ? categoryDefinitions.map((cat) => {
          const catStars = themeAndSearchList.filter(cat.match);
          return {
            id: cat.id,
            icon: cat.icon,
            label: cat.label,
            ...summarizeStarsByJourney(catStars, isDirectorsPage),
          };
        })
      : [];

    const list = scopedBeforeRank.filter((s) => matchesWalkStatusOrRankFilter(s, statusFilter));

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'progress') {
        const tierA = a.isStuck ? 2 : a.isStickerUnlocked ? 1 : 0;
        const tierB = b.isStuck ? 2 : b.isStickerUnlocked ? 1 : 0;
        return (
          tierB - tierA ||
          b.percentage - a.percentage ||
          (b.extraStars || 0) - (a.extraStars || 0) ||
          b.watchedCount - a.watchedCount ||
          a.albumNumber - b.albumNumber
        );
      }
      if (sortBy === 'watched') return b.watchedCount - a.watchedCount || b.percentage - a.percentage;
      if (sortBy === 'az') return a.name.localeCompare(b.name, 'pt-BR');
      return a.albumNumber - b.albumNumber;
    });
    return {
      filteredStars: sorted,
      searchMatchHintById: hintMap,
      journeySummary: jSummary,
      categoryCountsById: catCounts,
      categoryRankMatrix: matrixRows,
    };
  }, [
    displayStars,
    isDirectorsPage,
    categoryDefinitions,
    activeCategoryDef,
    activeActorTheme,
    isCouplesFilterActive,
    activeCoupleDurationTab,
    statusFilter,
    deferredSearchQuery,
    sortBy,
    showCategoryRankMatrix,
  ]);

  const unlockedCount = useMemo(
    () => displayStars.filter((s) => s.isStickerUnlocked).length,
    [displayStars]
  );
  const stuckCount = useMemo(
    () => displayStars.filter((s) => s.isStuck).length,
    [displayStars]
  );
  const realStuckCount = useMemo(() => stars.filter((s) => s.isStuck).length, [stars]);

  const handleStickAllUnlocked = async () => {
    const toStick = stars.filter(
      (s) => !s.pendingPackId && ((s.isStickerUnlocked && !s.isStuck) || s.hasRarityUpgradeToStick)
    );
    if (toStick.length === 0) {
      if (pendingPacks.length > 0) {
        showPrefError('Abra os pacotinhos misteriosos pendentes antes de colar no álbum!');
      }
      return;
    }
    try {
      const res = await axios.post(`${API_BASE_URL}/walk-of-fame/stickers/stick-batch`, {
        starIds: toStick.map((s) => s.id),
        compact: true,
      });
      if (res.data?.success && res.data?.data) {
        applyPayload(res.data.data);
        publishWalkMutationEffects(res.data.data);
      }
    } catch (err) {
      console.warn('[WalkOfFame] Não foi possível colar figurinhas em lote:', err?.response?.data?.error || err.message);
    }
  };

  const isSimGridActive = Boolean(simApplyToGrid && simPct != null);

  const isShowcaseCategoryActive =
    isActorsAlbumPage &&
    (selectedAlameda === 'duplas' || selectedAlameda === 'trios' || selectedAlameda === 'elencos');

  const showcaseGroupStars = useMemo(
    () => (isShowcaseCategoryActive ? filteredStars.filter((s) => isCollectiveUnitShowcaseStar(s)) : []),
    [isShowcaseCategoryActive, filteredStars]
  );

  const gridStars = useMemo(
    () => (isShowcaseCategoryActive ? filteredStars.filter((s) => !isCollectiveUnitShowcaseStar(s)) : filteredStars),
    [isShowcaseCategoryActive, filteredStars]
  );

  useEffect(() => {
    if (!focusedShowcaseId) return undefined;
    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`walk-showcase-${focusedShowcaseId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    const clearTimer = setTimeout(() => {
      setFocusedShowcaseId(null);
    }, 2400);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [focusedShowcaseId, selectedAlameda, filteredStars.length]);

  const handleGridStick = useCallback(
    (id) => (isSimGridActive ? triggerCardPasteAnim(id) : handleStick(id)),
    [isSimGridActive, triggerCardPasteAnim, handleStick]
  );

  const handleGridSelectProtagonist = useCallback(
    (id, memberName) =>
      handleUpdatePreferences(id, { featuredMemberName: memberName }, isSimGridActive),
    [handleUpdatePreferences, isSimGridActive]
  );

  const handleGridSelect = useCallback(
    (s) => {
      if (
        isActorsAlbumPage &&
        selectedAlameda === 'all' &&
        isCollectiveUnitShowcaseStar(s)
      ) {
        const count = Array.isArray(s.groupMembers) ? s.groupMembers.length : 0;
        const nextCat = count === 2 ? 'duplas' : count === 3 ? 'trios' : 'elencos';
        setSelectedAlameda(nextCat);
        setCollapsedShowcaseIds((prev) =>
          prev[s.id] ? { ...prev, [s.id]: false } : prev
        );
        setFocusedShowcaseId(s.id);
        return;
      }
      setSelectedDossier({
        starId: s.id,
        fromLab: Boolean(s.isSimulated || isSimGridActive),
        simulatedStar: s.isSimulated ? s : null,
      });
    },
    [isActorsAlbumPage, selectedAlameda, isSimGridActive]
  );

  const handleGridOpenTimeline = useCallback(
    (s) =>
      setTimelineStar({
        starId: s.id,
        fromLab: Boolean(s.isSimulated || isSimGridActive),
        simulatedStar: s.isSimulated ? s : null,
      }),
    [isSimGridActive]
  );

  const handleGridOpenDirectorVerdict = useCallback(
    (s) => setDirectorVerdictStar({ starId: s.id, fromLab: isSimGridActive }),
    [isSimGridActive]
  );

  const handleUnstickAll = async () => {
    const toUnstick = stars.filter((s) => s.isStuck);
    for (const s of toUnstick) {
      await handleUnstick(s.id);
    }
  };

  const buildDemoPackPayload = (preset) => {
    const base =
      testBaseStar ||
      sampleStars[preset.packType === 'new_sticker' ? 7 % Math.max(1, sampleStars.length) : 8 % Math.max(1, sampleStars.length)] ||
      stars[0];
    if (!base) return null;
    const isRisingBase = isDirectorsPage && Boolean(base.isNewEraVisionary);
    const effToPct =
      isRisingBase && preset.packType !== 'extra_star'
        ? Math.max(40, Number(preset.toPct || 40))
        : preset.toPct;
    const resolvedRisingTier =
      effToPct >= 100 ? 'diamond' : effToPct >= 80 ? 'mythic' : 'silver';
    const simulatedStar = applySimulatedMilestoneToStar(
      base,
      effToPct,
      preset.extraStarsUnlocked ?? 0,
      simOverridesByStar[base.id] || null
    );
    const packXp = Math.max(
      0,
      computeWalkXpClient(effToPct, preset.extraStarsUnlocked ?? 0, isDirectorsPage, isRisingBase) -
        computeWalkXpClient(preset.fromPct, 0, isDirectorsPage, isRisingBase)
    );
    const demoPack = {
      isDemo: true,
      packId: `demo_${preset.key}_${Date.now()}`,
      packType: preset.packType,
      fromTier: preset.fromTier,
      toTier: isRisingBase ? resolvedRisingTier : preset.toTier,
      fromPct: preset.fromPct,
      toPct: effToPct,
      fromPercentage: preset.fromPct,
      toPercentage: effToPct,
      extraStarsBefore: 0,
      extraStarsAfter: preset.extraStarsUnlocked ?? 0,
      extraStarsUnlocked: preset.extraStarsUnlocked ?? 0,
      packXp,
      triggerMovieTitle: simulatedStar.watchedFilms?.[0]?.title || `Teste: ${preset.label}`,
      star: simulatedStar,
    };
    demoPack.demoXpGain = buildSimulatedWalkXpGain(demoPack);
    return demoPack;
  };

  const openDemoPackPreset = (preset) => {
    const demoPack = buildDemoPackPayload(preset);
    if (demoPack) openSinglePackModal(demoPack);
  };

  const triggerDemoPackToast = (preset) => {
    const demoPack = buildDemoPackPayload(preset);
    if (!demoPack) return;
    window.dispatchEvent(new CustomEvent('cine-walk-pack-toast', { detail: [demoPack] }));
  };

  return (
    <div className="w-full flex flex-col gap-6 animate-fadeIn pb-16">
      {/* =====================================================================
          HERO DO ÁLBUM DE FIGURINHAS + PACOTINHOS PENDENTES
         ===================================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-zinc-900 via-zinc-950 to-zinc-950 border border-amber-500/30 p-5 sm:p-7 shadow-2xl">
        <div className="absolute -top-24 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-12 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-4">
          {/* Seletor unificado interno (4 álbuns): Atores, Casais & Elencos | Diretores | Compositores | Dubladores */}
          <div className="flex flex-wrap items-center gap-2 pb-1">
            {[
              {
                id: 'actors',
                icon: '🎭',
                label: 'Atores, Casais & Elencos',
                list: allActorStars,
              },
              {
                id: 'directors',
                icon: '🎬',
                label: 'Diretores & Roteiristas',
                list: allDirectorStars,
              },
              {
                id: 'composers',
                icon: '🎼',
                label: 'Compositores',
                list: allComposerStars,
              },
              {
                id: 'dubladores',
                icon: '🎙️',
                label: 'Dubladores',
                list: allDubladorStars,
              },
              {
                id: 'recent3',
                icon: '🎞️',
                label: 'Raio-X • 3 Filmes',
                isRecentTab: true,
                badgeText:
                  recentTabSummary.totalUnlocks > 0
                    ? `✨${recentTabSummary.totalUnlocks} • ${recentTabSummary.totalImpacts}`
                    : `${recentTabSummary.moviesCount} filmes`,
              },
            ].map((tab) => {
              const isSelected = activeScope === tab.id;
              const badgeContent = tab.isRecentTab
                ? tab.badgeText
                : `${tab.list.filter((s) => s.isStuck).length}/${tab.list.length}`;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchScope(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    isSelected
                      ? tab.id === 'directors'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.22)] ring-1 ring-cyan-400/40'
                        : tab.id === 'dubladores'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.25)] ring-1 ring-amber-400/40'
                        : tab.id === 'composers'
                        ? 'bg-indigo-500/25 border-indigo-400 text-indigo-100 shadow-[0_0_18px_rgba(129,140,248,0.26)] ring-1 ring-indigo-400/45'
                        : tab.id === 'recent3'
                        ? 'bg-teal-500/20 border-teal-400 text-teal-100 shadow-[0_0_18px_rgba(20,184,166,0.24)] ring-1 ring-teal-400/40'
                        : 'bg-rose-500/20 border-rose-400 text-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.22)] ring-1 ring-rose-400/40'
                      : 'bg-zinc-900/75 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 hover:border-zinc-700'
                  }`}
                >
                  <span className="text-base leading-none">{tab.icon}</span>
                  <span className="uppercase tracking-wider text-[11px] font-black">{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                      isSelected
                        ? tab.id === 'directors'
                          ? 'bg-cyan-500/30 text-cyan-100'
                          : tab.id === 'dubladores'
                          ? 'bg-amber-500/30 text-amber-100'
                          : tab.id === 'composers'
                          ? 'bg-indigo-500/35 text-indigo-100'
                          : tab.id === 'recent3'
                          ? 'bg-teal-500/30 text-teal-100'
                          : 'bg-rose-500/30 text-rose-100'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {badgeContent}
                  </span>
                </button>
              );
            })}
          </div>

          {isActorsAlbumPage && (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {categoryDefinitions.map((cat) => {
                const counts = categoryCountsById[cat.id] || {
                  total: 0,
                  matchingStatus: 0,
                  unlocked: 0,
                };
                const active = selectedAlameda === cat.id;
                const showFilteredRatio =
                  statusFilter !== 'all' || selectedTheme !== 'all' || Boolean(searchQuery.trim());
                const countText = showFilteredRatio
                  ? `${counts.matchingStatus}/${counts.total}`
                  : `${counts.total}`;
                const activeTone =
                  cat.id === 'casais'
                    ? 'bg-rose-500/20 border-rose-400 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.22)] ring-1 ring-rose-400/40'
                    : cat.id === 'duplas' || cat.id === 'trios'
                    ? 'bg-purple-500/20 border-purple-400 text-purple-100 shadow-[0_0_16px_rgba(168,85,247,0.22)] ring-1 ring-purple-400/40'
                    : cat.id === 'elencos'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.22)] ring-1 ring-emerald-400/40'
                    : 'bg-amber-500/25 border-amber-400 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.22)] ring-1 ring-amber-400/40';
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      const nextCat = active && cat.id !== 'all' ? 'all' : cat.id;
                      setSelectedAlameda(nextCat);
                      setFocusedShowcaseId(null);
                      if (nextCat !== 'casais') setCoupleDurationFilter('all');
                    }}
                    title={`${cat.subtitle || cat.label} • ${counts.unlocked}/${counts.total} liberadas`}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? activeTone
                        : showFilteredRatio && counts.matchingStatus === 0
                        ? 'bg-zinc-900/50 border-zinc-800/70 text-zinc-600 opacity-60 hover:opacity-90'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800/70 hover:border-zinc-700'
                    }`}
                  >
                    <span className="text-sm leading-none">{cat.icon}</span>
                    <span className="tracking-wide font-extrabold">{cat.label}</span>
                    <span
                      className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md ${
                        active ? 'bg-black/35 text-white' : 'bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      {countText}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono">
                  {isRecent3Page
                    ? 'CALÇADA DA FAMA • RAIO-X DOS 3 ÚLTIMOS FILMES'
                    : isDirectorsPage
                    ? `CALÇADA DA FAMA • DIRETORES & ROTEIRISTAS #001–#${String(stars.length || 85).padStart(3, '0')}`
                    : isDubladoresPage
                    ? `CALÇADA DA FAMA • DUBLADORES #001–#${String(stars.length || 32).padStart(3, '0')}`
                    : isComposersPage
                    ? `CALÇADA DA FAMA • COMPOSITORES & TRILHAS #001–#${String(stars.length || 30).padStart(3, '0')}`
                    : `CALÇADA DA FAMA • ATORES, CASAIS & ELENCOS #001–#${String(stars.length || 168).padStart(3, '0')}`}
                </span>
                {isRecent3Page ? (
                  <span className="text-[10px] font-mono text-teal-300/90">
                    🎞️ Liberações, subidas de raridade, evoluções em % e participação de casais, duplas &amp; elencos
                  </span>
                ) : isDubladoresPage ? (
                  <span className="text-[10px] font-mono text-zinc-400">
                    🇧🇷 Teto 20–30 Brasil • 🇺🇸🇯🇵 Teto 15 EUA &amp; Japão • 30% Curiosidade • 60% 🎙️ Vozes Marcantes
                  </span>
                ) : isComposersPage ? (
                  <span className="text-[10px] font-mono text-indigo-300/90">
                    🎼 Disco Vivo + Agulha • 30% Spotify &amp; Curiosidade • 45% Assinatura Sonora • 60% Equalizador de Climas • 75% Partitura das Eras
                  </span>
                ) : null}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
                {isRecent3Page
                  ? '🎞️ Raio-X dos 3 Últimos Filmes'
                  : isDirectorsPage
                  ? '🎬✍️ Álbum da Fama — Diretores & Roteiristas'
                  : isDubladoresPage
                  ? '🎙️ Álbum da Fama — Dubladores'
                  : isComposersPage
                  ? '🎼 Álbum da Fama — Compositores & Trilhas'
                  : '📖 Álbum de Figurinhas — Atores, Casais & Elencos'}
              </h1>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {payload?.summary && (
                <div className="flex items-center gap-2 text-xs font-mono bg-zinc-900/90 border border-zinc-800 rounded-xl px-3 py-2">
                  {isRecent3Page ? (
                    <>
                      <span className="text-teal-300 font-black">
                        🎞️ {recentTabSummary.moviesCount} último(s) filme(s)
                      </span>
                      <span className="text-zinc-600">|</span>
                      <span className="text-emerald-300 font-bold">
                        📖 {payload.summary.stuckCount}/{payload.summary.totalStars} coladas no álbum
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-amber-300 font-black">
                        📖 {stuckCount}/{stars.length} coladas
                      </span>
                      <span className="text-zinc-600">|</span>
                      <span className="text-emerald-300 font-bold">
                        🔓 {unlockedCount} liberadas ({isDirectorsPage ? '≥20% • Rank X: 40%' : '≥15%'})
                      </span>
                    </>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => fetchWalkOfFame(true)}
                disabled={refreshing || loading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-bold text-zinc-200 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Atualizando...' : 'Atualizar Bios'}</span>
              </button>
            </div>
          </div>

          {/* Pódio Top 3 Automático — Mais Filmes Assistidos */}
          {payload?.summary && !isRecent3Page && (
            <div className="pt-2 border-t border-zinc-800/80">
              <div className="rounded-2xl bg-zinc-900/75 border border-amber-500/25 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Pódio Top 3 • Mais Filmes Catalogados</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    Automático pelo seu catálogo
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[0, 1, 2].map((slotIdx) => {
                    const p = topWatchedPodium[slotIdx];
                    const medal = slotIdx === 0 ? '🥇' : slotIdx === 1 ? '🥈' : '🥉';
                    const slotBorder =
                      slotIdx === 0
                        ? 'border-amber-400/60 bg-gradient-to-br from-amber-500/15 via-zinc-950 to-yellow-500/5'
                        : slotIdx === 1
                        ? 'border-slate-300/45 bg-gradient-to-br from-slate-400/10 via-zinc-950 to-zinc-950'
                        : 'border-orange-500/45 bg-gradient-to-br from-orange-500/10 via-zinc-950 to-zinc-950';
                    if (!p) {
                      return (
                        <div
                          key={slotIdx}
                          className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 px-2.5 py-2 flex items-center gap-2 text-zinc-500"
                        >
                          <span className="text-base shrink-0 opacity-45">{medal}</span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold truncate">Lugar #{slotIdx + 1}</p>
                            <p className="text-[9px] text-zinc-600 truncate">Assista filmes da lista</p>
                          </div>
                        </div>
                      );
                    }
                    const photoSrc = resolveWalkMediaUrl(p.photoUrl);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedDossier({ starId: p.id, fromLab: simApplyToGrid })}
                        className={`rounded-xl border ${slotBorder} px-2.5 py-1.5 flex items-center gap-2 text-left hover:brightness-110 transition-all cursor-pointer`}
                      >
                        <div className="relative shrink-0">
                          {photoSrc ? (
                            <img
                              src={photoSrc}
                              alt={p.name}
                              className="w-8 h-8 rounded-full object-cover object-top border border-amber-300/70"
                            />
                          ) : (
                            <span className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm">
                              {p.icon}
                            </span>
                          )}
                          <span className="absolute -bottom-1 -right-1 text-[11px] leading-none">
                            {medal}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-black text-white truncate">{p.name}</span>
                          </div>
                          <p className="text-[9px] font-mono text-amber-300 truncate">
                            🎬 {p.watchedCount} filme{p.watchedCount === 1 ? '' : 's'}
                            {p.avgUserRating !== null ? ` • ★${p.avgUserRating.toFixed(1)}` : ''}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Banner de Pacotinhos Pendentes (unificado & misterioso na aba Atores) */}
          <div className="flex flex-col gap-3 pt-3 border-t border-zinc-800/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {isDirectorsPage || isDubladoresPage || isComposersPage || isRecent3Page ? (
                pendingPacks.length > 0 ? (
                  <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/15 via-zinc-900 to-cyan-500/10 border border-amber-400/50 rounded-2xl px-4 py-2.5 flex-1 flex-wrap">
                    <Gift className="w-5 h-5 text-amber-300 animate-pulse shrink-0" />
                    <div className="text-xs min-w-[200px] flex-1">
                      <strong className="text-amber-200 block">
                        Você tem {pendingPacks.length} pacotinho(s) misterioso(s) pendente(s)!
                      </strong>
                      <span className="text-zinc-300">
                        Abra 1 por vez na aba Atores para manter o mistério, ou cole todos de uma vez agora.
                      </span>
                    </div>
                    <div className="flex items-center gap-2 ml-auto shrink-0 flex-wrap">
                      {pendingPacks.length >= 2 && (
                        <button
                          type="button"
                          disabled={openingAllPacks}
                          onClick={handleOpenAllPendingPacks}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black text-xs shadow cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{openingAllPacks ? 'Colando Todos...' : `Colar Todos (${pendingPacks.length})`}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSwitchScope('actors')}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow cursor-pointer"
                      >
                        Abrir na Aba Atores
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-zinc-400 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span>
                      Todo pacotinho lacrado (de atores, casais, elencos, dubladores, diretores ou compositores!) aparece como pacote misterioso na aba{' '}
                      <strong className="text-amber-300">Atores / Casais / Elencos</strong> para manter a surpresa ao abrir.
                    </span>
                  </div>
                )
              ) : pendingPacks.length > 0 ? (
                <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-400/60 rounded-2xl px-4 py-2.5 flex-1 flex-wrap">
                  <Gift className="w-5 h-5 text-amber-300 animate-bounce shrink-0" />
                  <div className="text-xs min-w-[200px] flex-1">
                    <strong className="text-amber-200 block">
                      Você tem {pendingPacks.length} pacotinho(s) misterioso(s) aguardando abertura!
                    </strong>
                    <span className="text-zinc-300">
                      Abre 1 pacote misterioso por vez — ou cole todos os pendentes em lote para resgatar o XP na hora!
                    </span>
                  </div>
                  <div className="flex items-center gap-2 ml-auto shrink-0 flex-wrap">
                    {pendingPacks.length >= 2 && (
                      <button
                        type="button"
                        disabled={openingAllPacks}
                        onClick={handleOpenAllPendingPacks}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black text-xs shadow cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{openingAllPacks ? 'Colando Todos...' : `Colar Todos (${pendingPacks.length})`}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openSinglePackModal(pendingPacks[0])}
                      className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow cursor-pointer shrink-0"
                    >
                      Abrir Pacote!
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-zinc-400 flex items-center gap-2">
                  <Gift className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>
                    Ao cadastrar um filme que libere ou aumente a raridade de um artista, dublador ou diretor, você recebe um pacotinho misterioso aqui para abrir um por vez.
                  </span>
                </div>
              )}
            </div>

            {!isDirectorsPage && !isDubladoresPage && !isComposersPage && nextPackChoiceCount > 0 && pendingPacks.length > 0 && !activePackModal && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-zinc-900 to-amber-950/60 border border-emerald-400/50 px-4 py-2.5 shadow-lg">
                <div className="flex items-center gap-2.5 text-xs">
                  <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="text-emerald-100">
                    <strong>Pacote finalizado!</strong> Ainda resta(m){' '}
                    <strong className="text-amber-300">{pendingPacks.length} pacote(s)</strong> pendente(s). Quer abrir o próximo agora?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {pendingPacks.length >= 2 && (
                    <button
                      type="button"
                      disabled={openingAllPacks}
                      onClick={handleOpenAllPendingPacks}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black text-xs flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{openingAllPacks ? 'Colando Todos...' : `Colar Todos (${pendingPacks.length})`}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openSinglePackModal(pendingPacks[0])}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 font-black text-xs flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Abrir Novo Pacote ({pendingPacks.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextPackChoiceCount(0)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-xs cursor-pointer"
                  >
                    Depois
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          ABA RAIO-X DOS 3 ÚLTIMOS FILMES NA CALÇADA (EVOLUÇÕES, PACKS & ELENCOS)
         ===================================================================== */}
      {isRecent3Page && !loading && (
        recentMoviesActivity.length > 0 ? (
          <WalkOfFameRecentMoviesSpotlight
            recentMoviesActivity={recentMoviesActivity}
            activeScope={activeScope}
            starsById={allPayloadStarsById}
            pendingPacks={pendingPacks}
            onOpenPack={openSinglePackModal}
            onStickStar={handleStick}
            onSelectStar={handleSelectRecentMovieStar}
            isExpanded
          />
        ) : (
          <div className="rounded-3xl bg-zinc-950/85 border border-zinc-800 p-10 text-center text-sm text-zinc-400">
            Cadastre um filme para acompanhar aqui os impactos e liberações dos 3 últimos lançamentos na Calçada da Fama.
          </div>
        )
      )}

      {/* =====================================================================
          CONTROLES E FILTROS DO ÁLBUM
         ===================================================================== */}
      {!loading && !isRecent3Page && (
        <div className="rounded-2xl bg-zinc-950/85 border border-zinc-800/90 p-3.5 sm:p-4 flex flex-col gap-3">
          {/* Linha 1: Busca + Ordenação + Ações */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isDirectorsPage
                      ? 'Buscar diretor, roteirista ou filme famoso...'
                      : isComposersPage
                      ? 'Buscar compositor, trilha ou filme...'
                      : isDubladoresPage
                      ? 'Buscar dublador, voz ou animação...'
                      : 'Buscar ator, integrante de elenco/casal, dublador ou filme...'
                  }
                  className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    title="Limpar pesquisa"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 focus:outline-none cursor-pointer shrink-0"
              >
                <option value="progress">Ordenar: Maior %</option>
                <option value="watched">Ordenar: Mais Filmes</option>
                <option value="album">
                  Ordenar: Nº (#001–#{String(stars.length || (isDirectorsPage ? 85 : isDubladoresPage ? 32 : isComposersPage ? 30 : 168)).padStart(3, '0')})
                </option>
                <option value="az">Ordenar: A–Z</option>
              </select>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {isDubladoresPage && (
                <button
                  type="button"
                  disabled={dublagemSyncing}
                  onClick={handleSyncDublagemApi}
                  className="flex items-center gap-1.5 bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-500/40 hover:border-cyan-400/70 text-cyan-300 hover:text-cyan-200 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  title="Consulta dublagem.fandom.com/api.php para todos os dubladores brasileiros, atualizando filmes assistidos no catálogo, fotos e datas sem edição manual."
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${dublagemSyncing ? 'animate-spin' : ''}`} />
                  <span>{dublagemSyncing ? 'Atualizando API...' : 'Atualizar Dados da API'}</span>
                </button>
              )}
              {!isDirectorsPage && !isDubladoresPage && !isComposersPage && (
                <button
                  type="button"
                  disabled={pendingPacks.length === 0}
                  onClick={() => pendingPacks.length > 0 && openSinglePackModal(pendingPacks[0])}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 transition-all ${
                    pendingPacks.length > 0
                      ? 'bg-gradient-to-r from-rose-500/25 via-amber-500/25 to-yellow-500/20 border-amber-400/70 text-amber-200 hover:brightness-110 shadow-lg shadow-amber-500/15 cursor-pointer'
                      : 'bg-zinc-900/70 border-zinc-800 text-zinc-500 cursor-default opacity-70'
                  }`}
                  title={
                    pendingPacks.length > 0
                      ? `Abrir 1 dos ${pendingPacks.length} pacote(s) misterioso(s) pendente(s)`
                      : 'Nenhum pacote pendente no momento'
                  }
                >
                  <Gift className={`w-3.5 h-3.5 ${pendingPacks.length > 0 ? 'text-amber-300 animate-bounce' : 'text-zinc-500'}`} />
                  <span>Pacotes Misteriosos ({pendingPacks.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsTestLabOpen((o) => !o)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isTestLabOpen
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-lg shadow-cyan-500/10'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>
                  {isTestLabOpen
                    ? 'Ocultar Testes'
                    : isDirectorsPage
                    ? 'Lab Diretores'
                    : isComposersPage
                    ? 'Lab Compositores'
                    : isCouplesFilterActive
                    ? 'Lab Casais'
                    : 'Lab de Testes'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleStickAllUnlocked}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Colar Liberadas</span>
              </button>
            </div>
          </div>

          {isDubladoresPage && lastDublagemSyncReport && (
            <div className="mt-2.5 pt-2.5 border-t border-cyan-500/30 bg-cyan-950/20 rounded-xl p-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-black text-cyan-300">
                    🎙️ Relatório da Última Sincronização (dublagem.fandom.com API)
                  </p>
                  <p className="text-[11px] text-zinc-300 mt-0.5">
                    {lastDublagemSyncReport.processed} dubladores BR verificados •{' '}
                    <span className="text-emerald-400 font-bold">{lastDublagemSyncReport.updatedCount} atualizados</span> •{' '}
                    <span className="text-zinc-400">{lastDublagemSyncReport.unchangedCount} sem alteração</span> •{' '}
                    <span className="text-amber-300 font-bold">{lastDublagemSyncReport.totalNewFilmsLinked || 0} novo(s) filme(s) vinculado(s)</span>
                    {lastDublagemSyncReport.createdPacksCount > 0 && (
                      <span className="text-amber-200 font-bold"> • {lastDublagemSyncReport.createdPacksCount} pacote(s) gerado(s)</span>
                    )}
                    {lastDublagemSyncReport.errorCount > 0 && (
                      <span className="text-rose-400 font-bold"> • {lastDublagemSyncReport.errorCount} falha(s)</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLastDublagemSyncReport(null)}
                  className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800/70 transition-colors cursor-pointer"
                  title="Fechar resumo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {Array.isArray(lastDublagemSyncReport.updatedDubladores) &&
              lastDublagemSyncReport.updatedDubladores.length > 0 ? (
                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {lastDublagemSyncReport.updatedDubladores.map((item) => (
                    <div
                      key={item.starId}
                      className="rounded-lg bg-zinc-900/85 border border-zinc-800 p-2 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black text-amber-300 truncate">{item.name}</span>
                        <span className="text-[10px] font-mono font-bold text-emerald-300 shrink-0">
                          {item.beforeCount}/{item.ceiling} ({item.beforePct}%) → {item.afterCount}/{item.ceiling} ({item.afterPct}%)
                        </span>
                      </div>
                      {item.photoAdded && (
                        <span className="text-[10px] font-semibold text-cyan-300">📸 Foto adicionada da Fandom</span>
                      )}
                      {Array.isArray(item.addedFilms) && item.addedFilms.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.addedFilms.slice(0, 4).map((f, idx) => (
                            <span
                              key={`${item.starId}_r_${idx}`}
                              className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] text-emerald-200 truncate max-w-[190px]"
                            >
                              + {f.title}{f.releaseYear ? ` (${f.releaseYear})` : ''}
                            </span>
                          ))}
                          {item.addedFilms.length > 4 && (
                            <span className="text-[10px] text-zinc-400 font-mono">
                              +{item.addedFilms.length - 4} mais
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[11px] text-zinc-400">
                  Nenhuma diferença detectada em relação ao último estado salvo ({lastDublagemSyncReport.totalWorksIndexed || 0} obras consultadas na API).
                </p>
              )}
            </div>
          )}

          {/* Linha 2: Categorias (somente Diretores/Dubladores/Compositores) OU Universos Inline */}
          <div className="pt-2.5 border-t border-zinc-800/75 flex flex-col gap-2">
            {(showCategoryBar || hasActiveAlbumFilters) && (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                {showCategoryBar ? (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 mr-1">
                      Categoria:
                    </span>
                    {categoryDefinitions.map((cat) => {
                      const counts = categoryCountsById[cat.id] || {
                        total: 0,
                        matchingStatus: 0,
                        unlocked: 0,
                      };
                      const active = selectedAlameda === cat.id;
                      const showFilteredRatio =
                        statusFilter !== 'all' || selectedTheme !== 'all' || Boolean(searchQuery.trim());
                      const countText = showFilteredRatio
                        ? `${counts.matchingStatus}/${counts.total}`
                        : `${counts.total}`;
                      const activeTone = isDirectorsPage
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                        : !isDubladoresPage && cat.id === 'brasil'
                        ? 'bg-gradient-to-r from-emerald-500/25 via-amber-500/20 to-emerald-500/25 border-emerald-400/60 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                        : !isDubladoresPage && cat.id === 'casais'
                        ? 'bg-rose-500/20 border-rose-400/60 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.18)]'
                        : !isDubladoresPage && (cat.id === 'elencos' || cat.id === 'dupla_trio')
                        ? 'bg-purple-500/20 border-purple-400/60 text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.18)]'
                        : 'bg-amber-500/20 border-amber-500/50 text-amber-200';
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            const nextCat = active && cat.id !== 'all' ? 'all' : cat.id;
                            setSelectedAlameda(nextCat);
                            if (nextCat !== 'casais') setCoupleDurationFilter('all');
                          }}
                          title={`${cat.subtitle || cat.desc || cat.label} • ${counts.unlocked}/${counts.total} liberadas`}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                            active
                              ? activeTone
                              : showFilteredRatio && counts.matchingStatus === 0
                              ? 'bg-zinc-900/50 border-zinc-800/70 text-zinc-600 opacity-60 hover:opacity-90'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <span>{cat.icon}</span>
                          <span>{cat.label}</span>
                          <span
                            className={`text-[10px] font-mono font-black px-1.5 py-0.2 rounded-md ${
                              active ? 'bg-black/30 text-white' : 'bg-zinc-950 text-zinc-400'
                            }`}
                          >
                            {countText}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div />
                )}

                {hasActiveAlbumFilters && (
                  <button
                    type="button"
                    onClick={resetAlbumFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-amber-200 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Limpar filtros ({filteredStars.length}/{displayStars.length})
                  </button>
                )}
              </div>
            )}

            {isCouplesFilterActive && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-300/85 mr-1">
                  Tempo Juntos:
                </span>
                {COUPLE_DURATION_FILTER_TABS.filter((d) => d.id !== 'all').map((dur) => {
                  const count = coupleDurationCountsById[dur.id] ?? 0;
                  const active = coupleDurationFilter === dur.id;
                  return (
                    <button
                      key={dur.id}
                      type="button"
                      title={dur.desc}
                      onClick={() => setCoupleDurationFilter(active ? 'all' : dur.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-rose-500/25 via-pink-500/20 to-amber-500/20 border-rose-400/65 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                          : count === 0
                          ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-600 opacity-50 hover:opacity-80'
                          : 'bg-zinc-900/75 border-zinc-800 text-zinc-300 hover:border-rose-400/45 hover:text-white'
                      }`}
                    >
                      <span>{dur.icon}</span>
                      <span>{dur.label}</span>
                      <span
                        className={`px-1 rounded text-[10px] font-mono font-black ${
                          active ? 'bg-black/30 text-white' : 'bg-zinc-950/90 text-zinc-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
                {activeCoupleDurationTab && activeCoupleDurationTab.id !== 'all' && (
                  <span className="text-[10px] text-rose-200/80 italic ml-1">
                    {activeCoupleDurationTab.desc}
                  </span>
                )}
              </div>
            )}

            {!isDirectorsPage && !isDubladoresPage && !isComposersPage && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 mr-1">
                  Universos:
                </span>
                {ACTOR_THEME_TABS.filter((t) => t.id !== 'all').map((theme) => {
                  const count = themeCountsById[theme.id] ?? 0;
                  const active = selectedTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      title={theme.desc}
                      onClick={() => setSelectedTheme(active ? 'all' : theme.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? theme.activeClass
                          : count === 0
                          ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-600 opacity-50 hover:opacity-80'
                          : 'bg-zinc-900/75 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
                      }`}
                    >
                      <span>{theme.icon}</span>
                      <span>{theme.shortLabel || theme.label}</span>
                      <span
                        className={`px-1 rounded text-[10px] font-mono font-black ${
                          active ? 'bg-black/30 text-white' : 'bg-zinc-950/90 text-zinc-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
                {activeActorTheme && activeActorTheme.id !== 'all' && (
                  <span className="text-[10px] text-zinc-400 italic ml-1">
                    {activeActorTheme.desc}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Linha 3: Jornada da Calçada da Fama & Marcação por Rank / Categoria */}
          <div className="pt-2.5 border-t border-zinc-800/75 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300/95">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  Jornada da Calçada &amp; Ranks
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  <strong className="text-emerald-300">{journeySummary.unlocked}</strong>/
                  {journeySummary.total} liberadas (
                  {Math.round(
                    (journeySummary.unlocked / Math.max(1, journeySummary.total)) * 100
                  )}
                  %)
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter(statusFilter === 'unlocked' ? 'all' : 'unlocked')
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                    statusFilter === 'unlocked'
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span>🔓 Todas Liberadas</span>
                  <span className="font-mono text-[10px] font-black px-1 rounded bg-black/30">
                    {journeySummary.unlocked}
                  </span>
                </button>
                {showCategoryBar && (
                  <button
                    type="button"
                    onClick={() => setShowCategoryRankMatrix((o) => !o)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                      showCategoryRankMatrix
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Por Categoria</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        showCategoryRankMatrix ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Barra proporcional da Jornada */}
            {journeySummary.total > 0 && (
              <div className="h-2 w-full rounded-full overflow-hidden flex bg-zinc-900 border border-zinc-800/80">
                {BAR_PRIORITY_ORDER.filter((k) => (journeySummary.counts[k] || 0) > 0).map(
                  (k) => {
                    const cfg = JOURNEY_BUCKET_CONFIG[k];
                    const count = journeySummary.counts[k] || 0;
                    const pctWidth = (count / journeySummary.total) * 100;
                    const label =
                      isDirectorsPage && cfg.directorShortLabel
                        ? cfg.directorShortLabel
                        : cfg.shortLabel;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setStatusFilter(statusFilter === k ? 'all' : k)}
                        style={{ width: `${pctWidth}%` }}
                        title={`${cfg.badge} (${label}): ${count} figurinha${
                          count === 1 ? '' : 's'
                        } (${pctWidth.toFixed(1)}%) — clique para filtrar`}
                        className={`h-full ${cfg.barClass} transition-opacity hover:opacity-85 cursor-pointer ${
                          statusFilter !== 'all' && statusFilter !== k ? 'opacity-35' : ''
                        }`}
                      />
                    );
                  }
                )}
              </div>
            )}

            {/* Marcadores clicáveis de cada Rank / Etapa da Jornada */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {journeySummary.keys.map((key) => {
                const cfg = JOURNEY_BUCKET_CONFIG[key];
                const count = journeySummary.counts[key] ?? 0;
                const active = statusFilter === key;
                const stageLabel =
                  isDirectorsPage && cfg.directorShortLabel
                    ? cfg.directorShortLabel
                    : cfg.shortLabel;
                return (
                  <button
                    key={key}
                    type="button"
                    title={`${cfg.tooltip} — ${count} figurinha(s)`}
                    onClick={() => setStatusFilter(active ? 'all' : key)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400/75 text-white ring-1 ring-amber-400/40 shadow-sm'
                        : count === 0
                        ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-500 opacity-50 hover:opacity-85'
                        : 'bg-zinc-900/90 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className={`px-1.5 py-0.2 rounded border text-[9px] font-black leading-tight ${cfg.badgeClass}`}
                    >
                      {cfg.badge}
                    </span>
                    <span className="text-zinc-300">{stageLabel}</span>
                    <span
                      className={`font-mono text-[10px] font-black px-1 rounded ${
                        active
                          ? 'bg-black/35 text-amber-200'
                          : count > 0
                          ? 'bg-zinc-950 text-white'
                          : 'text-zinc-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Matriz Categoria × Rank (expandível com 1 clique) */}
            {showCategoryBar && showCategoryRankMatrix && categoryRankMatrix.length > 0 && (
              <div className="mt-1 rounded-xl bg-zinc-900/70 border border-zinc-800/90 p-2.5 overflow-x-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-400">
                      <th className="py-1 pr-3 font-black uppercase tracking-wider text-[10px]">
                        Categoria
                      </th>
                      <th className="py-1 px-2 text-right font-mono text-[10px]">Total</th>
                      <th className="py-1 px-2 text-right font-mono text-[10px] text-emerald-300">
                        🔓 Lib.
                      </th>
                      {journeySummary.keys.map((k) => {
                        const cfg = JOURNEY_BUCKET_CONFIG[k];
                        return (
                          <th
                            key={k}
                            className="py-1 px-1.5 text-center font-mono text-[10px]"
                            title={cfg.tooltip}
                          >
                            <span
                              className={`inline-block px-1 py-0.2 rounded border text-[9px] font-black ${cfg.badgeClass}`}
                            >
                              {cfg.badge}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {categoryRankMatrix.map((row) => {
                      const isRowActive = selectedAlameda === row.id;
                      return (
                        <tr
                          key={row.id}
                          className={`border-b border-zinc-800/50 last:border-b-0 ${
                            isRowActive ? 'bg-amber-500/10' : 'hover:bg-zinc-800/40'
                          }`}
                        >
                          <td className="py-1.5 pr-3 font-bold text-zinc-200 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAlameda(row.id);
                                setStatusFilter('all');
                              }}
                              className="inline-flex items-center gap-1.5 hover:text-amber-300 cursor-pointer"
                            >
                              <span>{row.icon}</span>
                              <span>{row.label}</span>
                            </button>
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono font-bold text-zinc-300">
                            {row.total}
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono font-bold">
                            <button
                              type="button"
                              disabled={row.unlocked === 0}
                              onClick={() => {
                                setSelectedAlameda(row.id);
                                setStatusFilter('unlocked');
                              }}
                              className={`${
                                row.unlocked > 0
                                  ? 'text-emerald-300 hover:underline cursor-pointer'
                                  : 'text-zinc-600 cursor-default'
                              }`}
                            >
                              {row.unlocked}
                            </button>
                          </td>
                          {journeySummary.keys.map((k) => {
                            const val = row.counts[k] ?? 0;
                            const isCellActive = isRowActive && statusFilter === k;
                            return (
                              <td key={k} className="py-1.5 px-1.5 text-center font-mono">
                                <button
                                  type="button"
                                  disabled={val === 0}
                                  onClick={() => {
                                    setSelectedAlameda(row.id);
                                    setStatusFilter(isCellActive ? 'all' : k);
                                  }}
                                  className={`min-w-[22px] px-1 rounded text-[11px] font-bold transition-colors ${
                                    isCellActive
                                      ? 'bg-amber-400 text-zinc-950 font-black cursor-pointer'
                                      : val > 0
                                      ? 'text-zinc-200 hover:bg-zinc-700 cursor-pointer'
                                      : 'text-zinc-700 cursor-default'
                                  }`}
                                >
                                  {val}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {prefError && (
            <div className="rounded-xl bg-red-950/60 border border-red-500/50 px-3 py-2 text-xs font-bold text-red-200">
              ⚠️ {prefError}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          LABORATÓRIO INTERATIVO DE TESTES (0% → 100% + 9 ★)
         ===================================================================== */}
      {!loading && !isRecent3Page && isTestLabOpen && testStarSimulated && (
        <section className="rounded-3xl bg-gradient-to-br from-cyan-950/35 via-zinc-950 to-purple-950/30 border border-cyan-500/40 p-5 shadow-2xl flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono">
                  🧪 MODO DE SIMULAÇÃO NÃO DESTRUTIVA
                </span>
                {simPct != null && (
                  <span className="text-[10px] font-mono font-bold text-amber-300">
                    Testando {simPct}% {simPct >= 90 ? `• ${effectiveLabStars}★ extras` : ''} • Nenhuma alteração salva no banco
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1 flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-cyan-400" />
                <span>
                  {isDirectorsPage
                    ? 'Laboratório de Diretores: Marca Registrada (75%), 10 Auras (★) & Mesa Secreta (90%+)'
                    : isComposersPage
                    ? 'Laboratório da Orquestra: Spotify (30%), Assinatura (45%), Equalizador (60%), Partitura (75%) & 10 Auras'
                    : 'Laboratório de Marcos, 10 Auras (★), 5 Skins & Linha do Tempo'}
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={testStarSimulated.id}
                onChange={(e) => setTestStarId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                {stars.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{String(s.albumNumber).padStart(3, '0')} — {s.name} ({s.percentage}% real{s.isNewEraVisionary ? ' • 🌟 Visionário' : ''})
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700/80 text-xs font-bold text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={simApplyToGrid}
                  onChange={(e) => setSimApplyToGrid(e.target.checked)}
                  disabled={simPct == null}
                  className="accent-cyan-400 cursor-pointer"
                />
                <span>Aplicar na grade</span>
              </label>

              <button
                type="button"
                onClick={() => setPreviewAllStickers((p) => !p)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                  previewAllStickers
                    ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{previewAllStickers ? 'Prévia Cheia: Ativa' : 'Destravar Todas'}</span>
              </button>

              {realStuckCount > 0 && (
                <button
                  type="button"
                  onClick={handleUnstickAll}
                  className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Descolar Tudo</span>
                </button>
              )}
            </div>
          </div>

          {/* Testador de Pacotes por Raridade */}
          <div className="rounded-2xl bg-zinc-950/75 border border-amber-500/35 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {isDirectorsPage
                    ? 'Testar Pacotes de Diretor (Desbloqueio Automático + Mesa Secreta em 90%)'
                    : 'Testar Pacotes por Raridade (Desbloqueio Automático + Assinatura ao Vivo em 90%)'}
                </span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                Usa {isDirectorsPage ? 'o cineasta' : isDubladoresPage ? 'o dublador' : isComposersPage ? 'o compositor' : 'o artista'} selecionado acima
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
              {activeLabPackPresets.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => openDemoPackPreset(preset)}
                  className={`p-2 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                    preset.key === 'lock_90' || preset.key === 'all_6'
                      ? 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/55 text-sky-100'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-amber-500/35 text-amber-100'
                  }`}
                >
                  <span className="font-mono text-[10px] font-black flex items-center gap-1">
                    <Gift className="w-3 h-3 shrink-0 text-amber-300" />
                    <span className="truncate">{preset.label}</span>
                  </span>
                  <span className="text-[9px] text-zinc-400 truncate">{preset.desc}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
              <span className="text-[10px] font-mono font-bold text-cyan-200">
                🔔 Simular Notificação do Pacotinho no Canto (XP só entra na barra após abrir):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(isDirectorsPage
                  ? isRisingBase
                    ? [
                        { key: 'rx_40', label: '🌟 Notif. 40% Rank X (+70 XP)' },
                        { key: 'rx_80', label: '⚡ Notif. 80% Rank X+ (+150 XP)' },
                        { key: 'rx_100', label: '👑 Notif. 100% Rank X++ (+125 XP)' },
                      ]
                    : [
                        { key: 'dir_20', label: '🎬 Notif. 20% Take 1 (+25 XP)' },
                        { key: 'dir_60', label: '🎯 Notif. 60% Take 3 (+65 XP)' },
                        { key: 'dir_90', label: '🌟 Notif. 90% Take 5 (+125 XP)' },
                      ]
                    : isComposersPage
                    ? [
                        { key: 'lock_15', label: '🎼 Notif. 15% Prelúdio (+20 XP)' },
                        { key: 'lock_60', label: '🎚️ Notif. 60% Equalizador (+55 XP)' },
                        { key: 'lock_90', label: '💎 Notif. 90% Orquestra (+105 XP)' },
                      ]
                    : [
                        { key: 'lock_15', label: '🎟️ Notif. 15% (+20 XP)' },
                        { key: 'lock_75', label: '🎞️ Notif. 75% Timeline (+75 XP)' },
                        { key: 'lock_90', label: '💎 Notif. 90% Assinada (+105 XP)' },
                      ]
                ).map((btn) => {
                  const preset = activeLabPackPresets.find((p) => p.key === btn.key);
                  if (!preset) return null;
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => triggerDemoPackToast(preset)}
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-[10px] font-black text-cyan-100 cursor-pointer transition-all"
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Seletor de Marcos 0% → 100%+★ */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeLabMilestonePresets.map((preset) => {
              const active = simPct === preset.pct;
              return (
                <button
                  key={String(preset.pct)}
                  type="button"
                  onClick={() => {
                    setSimPct(preset.pct);
                    if (preset.pct == null) setSimApplyToGrid(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-cyan-400 text-zinc-950 border-cyan-300 shadow-lg shadow-cyan-500/20'
                      : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-200'
                  }`}
                >
                  <span className="font-mono font-black">{preset.badge}</span>
                  <span className={active ? 'text-zinc-900' : 'text-zinc-400'}>• {preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Preview lado a lado: Card Ao Vivo + Controles Rápidos */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2 border-t border-zinc-800/80">
            {/* Carta ao Vivo */}
            <div className="lg:col-span-4 flex flex-col items-center gap-2.5">
              <div className="w-[220px] sm:w-[240px]">
                <WalkOfFameStickerCard
                  star={testStarSimulated}
                  isStuck={Boolean(
                    testStarSimulated.isStuck ||
                      (previewAllStickers && testStarSimulated.isStickerUnlocked)
                  )}
                  justStuck={justStuckId === testStarSimulated.id}
                  forceUnlocked={Boolean(
                    previewAllStickers ||
                      (simPct != null &&
                        simPct >=
                          (isDirectorsPage ? (testStarSimulated.isNewEraVisionary ? 40 : 20) : 15))
                  )}
                  onStick={(id) =>
                    simPct != null ? triggerCardPasteAnim(id) : handleStick(id)
                  }
                  onUnstick={simPct != null ? undefined : handleUnstick}
                  onSelectProtagonist={(id, memberName) =>
                    handleUpdatePreferences(id, { featuredMemberName: memberName }, simPct != null)
                  }
                  onSelect={() =>
                    setSelectedDossier({ starId: testStarSimulated.id, fromLab: true })
                  }
                  onOpenTimeline={
                    !isDirectorsPage
                      ? () => setTimelineStar({ starId: testStarSimulated.id, fromLab: true })
                      : undefined
                  }
                  onOpenDirectorVerdict={
                    isDirectorsPage
                      ? (s) => setDirectorVerdictStar({ starId: s.id, fromLab: true })
                      : undefined
                  }
                />
              </div>
              {isDirectorsPage ? (
                <div className="w-full max-w-[260px] flex flex-col gap-1.5">
                  {(() => {
                    const labVerdictOpen = Boolean(
                      testStarSimulated.unlocks?.verdictUnlocked ??
                        (!testStarSimulated.isNewEraVisionary &&
                          testStarSimulated.unlocks?.immortalUnlocked)
                    );
                    return (
                      <>
                        <button
                          type="button"
                          disabled={!labVerdictOpen}
                          onClick={() =>
                            setDirectorVerdictStar({ starId: testStarSimulated.id, fromLab: true })
                          }
                          className={`w-full py-2 px-3 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 transition-all ${
                            labVerdictOpen
                              ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 hover:brightness-110 text-zinc-950 shadow-lg cursor-pointer'
                              : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          <span>🃏 Testar Mesa Secreta (Oscar &amp; Framboesa)</span>
                        </button>
                        <p className="text-[10px] text-center text-indigo-200/85 leading-snug">
                          {testStarSimulated.isNewEraVisionary
                            ? '🌟 Estrela em Ascensão (≤7 filmes • Rank X → X++): 40% Figurinha + marco 40% • 80% marcos 60% & 80% • 100% tudo!'
                            : `🎯 ${testStarSimulated.directorStats?.ceilingTierLabel || 'Diretor & Roteirista'}`}
                        </p>
                        <p className="text-[10px] text-center text-zinc-400 leading-snug">
                          {testStarSimulated.isNewEraVisionary
                            ? labVerdictOpen
                              ? '👑 100% Rank X++: Cânone Total liberado! Clique em 🃏 Júri para virar as cartas!'
                              : testStarSimulated.unlocks?.galaUnlocked
                              ? '⚡ 80% Rank X+: Marcos de 60% e 80% liberados! Falta 100% para 🃏 Júri e 10 Auras.'
                              : testStarSimulated.isStickerUnlocked
                              ? '🌟 40% Rank X: Figurinha + marco 40% liberados! Atinja 80% para Rank X+.'
                              : '🔒 Atinja 40% para liberar Figurinha & marco 40% (Rank X), 80% para Rank X+ e 100% para Rank X++.'
                            : labVerdictOpen
                            ? '💡 Clique em 🃏 Júri na carta ou acima para virar as cartas secretas!'
                            : testStarSimulated.unlocks?.timelineUnlocked
                            ? '🎯 60% liberado! Abra 🎯 Marca / Dossiê para ver as Manias de Set (e atinja 90% para 🃏 Júri).'
                            : 'Atinja 60% para 🎯 Marca Registrada e 90% para 🃏 Mesa Secreta do Júri.'}
                        </p>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <p className="text-[11px] text-center text-zinc-400 max-w-[260px]">
                  {testStarSimulated.unlocks?.timelineUnlocked ? (
                    <span className="text-cyan-300 font-semibold">
                      💡 Clique em <strong>⏳ Linha</strong> no topo da carta para abrir a Linha do Tempo!
                    </span>
                  ) : (
                    <span>
                      Atinja <strong>75%</strong> no simulador acima para testar a{' '}
                      <strong>Linha do Tempo</strong> na carta.
                    </span>
                  )}
                </p>
              )}
            </div>

            {/* Controles de Skins, Poderes Imortais & Checklist */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* 45%+ : 5 Skins Alternativas */}
              <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-purple-400" />
                    <span>
                      {isDirectorsPage
                        ? testStarSimulated.isNewEraVisionary
                          ? 'Foto da Figurinha (Retrato Oficial + Foto Própria em 40% • Rank X)'
                          : 'Foto da Figurinha (Retrato Oficial + Opção de Foto Própria em 40%)'
                        : 'Skins Alternativas da Carta (Até 5 visuais • Libera em 45%)'}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    {testStarSimulated.unlocks?.skinsUnlocked
                      ? '✓ Liberado'
                      : `🔒 Bloqueado (<${isDirectorsPage ? '40%' : '45%'})`}
                  </span>
                </div>

                {!isDirectorsPage &&
                  (Array.isArray(testStarSimulated.skinOptions) &&
                  testStarSimulated.skinOptions.length > 0 ? (
                    <div className="grid gap-2 grid-cols-3 sm:grid-cols-6">
                      {testStarSimulated.skinOptions.map((sk) => {
                        const isSelected =
                          (testStarSimulated.selectedSkinUrl &&
                            testStarSimulated.selectedSkinUrl === sk.imageUrl) ||
                          (!testStarSimulated.selectedSkinUrl && sk.id === 'default_portrait');
                        const unlocked = Boolean(testStarSimulated.unlocks?.skinsUnlocked);
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              handleUpdatePreferences(
                                testStarSimulated.id,
                                {
                                  selectedSkinUrl:
                                    sk.id === 'default_portrait' ? null : sk.imageUrl,
                                  selectedSkinLabel:
                                    sk.id === 'default_portrait' ? null : sk.label,
                                },
                                simPct != null
                              )
                            }
                            className={`group relative rounded-xl overflow-hidden border-2 text-left transition-all ${
                              !unlocked
                                ? 'border-zinc-800 opacity-40 grayscale cursor-not-allowed'
                                : isSelected
                                ? 'border-purple-400 ring-2 ring-purple-400/50 cursor-pointer'
                                : 'border-zinc-700 hover:border-purple-300/70 cursor-pointer'
                            }`}
                          >
                            <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-950">
                              <img
                                src={resolveWalkMediaUrl(sk.imageUrl)}
                                alt={sk.label}
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div className="px-1.5 py-1 bg-zinc-950/95">
                              <p className="text-[10px] font-bold text-white truncate">{sk.label}</p>
                              <p className="text-[9px] text-zinc-400 truncate">{sk.sublabel}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      Clique em &quot;Atualizar Bios&quot; no topo se ainda não houver fotos extras em cache para esta estrela.
                    </p>
                  ))}

                {isDirectorsPage && (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="truncate">
                      Ativa:{' '}
                      <strong className="text-purple-200">
                        {testStarSimulated.selectedSkinLabel ||
                          (testStarSimulated.selectedSkinUrl ? 'Foto Personalizada' : 'Retrato Oficial')}
                      </strong>
                    </span>
                    {testStarSimulated.unlocks?.skinsUnlocked && testStarSimulated.selectedSkinUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdatePreferences(
                            testStarSimulated.id,
                            { selectedSkinUrl: null, selectedSkinLabel: null },
                            simPct != null
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-bold text-zinc-200 cursor-pointer shrink-0"
                      >
                        ↺ Retrato Oficial
                      </button>
                    )}
                  </div>
                )}

                {isDirectorsPage && !testStarSimulated.unlocks?.skinsUnlocked && (
                  <p className="text-[11px] text-zinc-400">
                    Alcance <strong className="text-purple-300">40%</strong> (Take 2: Corte do Diretor) para enviar uma foto do seu computador ou link!
                  </p>
                )}

                {/* Upload PC / Link URL rápido no Lab (45%+) */}
                {testStarSimulated.unlocks?.skinsUnlocked && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!labCustomUrl.trim()) return;
                      setLabUploadingSkin(true);
                      try {
                        await handleUploadCustomSkin(
                          testStarSimulated.id,
                          { url: labCustomUrl.trim(), label: labCustomLabel.trim() || 'Foto via Link' },
                          simPct != null
                        );
                        setLabCustomUrl('');
                        setLabCustomLabel('');
                      } finally {
                        setLabUploadingSkin(false);
                      }
                    }}
                    className="pt-2 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      value={labCustomLabel}
                      onChange={(e) => setLabCustomLabel(e.target.value)}
                      placeholder="Nome (ex: Bastidores)"
                      className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-purple-400"
                    />
                    <div className="sm:col-span-5 relative">
                      <Link2 className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="url"
                        value={labCustomUrl}
                        onChange={(e) => setLabCustomUrl(e.target.value)}
                        placeholder="Cole o link da foto (https://...)"
                        className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={labUploadingSkin || !labCustomUrl.trim()}
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-45 text-zinc-950 font-black text-[11px] cursor-pointer"
                    >
                      Usar Link
                    </button>
                    <label className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-dashed border-purple-400/50 text-[11px] font-bold text-purple-200 flex items-center justify-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{labUploadingSkin ? '...' : 'Foto PC'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={labUploadingSkin}
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setLabUploadingSkin(true);
                          try {
                            await handleUploadCustomSkin(
                              testStarSimulated.id,
                              {
                                file: f,
                                label: labCustomLabel.trim() || f.name.replace(/\.[^.]+$/, ''),
                              },
                              simPct != null
                            );
                          } finally {
                            setLabUploadingSkin(false);
                            e.target.value = '';
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                  </form>
                )}
              </div>

              {/* 75%+ & 90%+ : 10 Auras por ★ + Obra-Prima + Marco Especial + Dossiê */}
              <div className="rounded-2xl bg-zinc-900/75 border border-sky-500/30 p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                    {isDirectorsPage
                      ? testStarSimulated.isNewEraVisionary
                        ? '🌟 Estrela em Ascensão (40% Rank X • 80% Rank X+ • 100% Rank X++ Show de Cartazes & Auras)'
                        : '🌟 Testes dos Takes 3–5 (60% DNA • 80% Gala • 90% Show de Cartazes & 10 Auras)'
                      : isComposersPage
                      ? '🎼 Testes da Orquestra 75%+ / 90%+ (10 Auras por ★, Capa do LP & Partitura das Eras)'
                      : '💎 Testes de 75%+ / 90%+ (10 Auras por ★, Obra-Prima & Linha do Tempo)'}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {testStarSimulated.isDeceased && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono font-black text-amber-200">
                        🕊️ Em Memória
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-yellow-500/15 border border-yellow-400/40 text-[10px] font-mono font-black text-yellow-200">
                      ★ Atuais: {Number(testStarSimulated.extraStars || 0)}★
                    </span>
                  </div>
                </div>

                {/* Simulador de Estrelas Bônus 0★ → 9★ para testar as 10 Auras */}
                {simPct != null &&
                  (isDirectorsPage && testStarSimulated.isNewEraVisionary
                    ? simPct >= 100
                    : simPct >= 90) && (
                  <div className="flex items-center justify-between gap-2 flex-wrap rounded-xl bg-zinc-950/75 border border-zinc-800 px-3 py-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      Simular Estrelas Bônus (desbloqueia 1 cor por ★):
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSimExtraStars(n)}
                          className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-black border transition-all cursor-pointer ${
                            simExtraStars === n
                              ? 'bg-amber-400 text-zinc-950 border-amber-200 shadow'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:border-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          {n}★
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 10 Cores de Aura (Prisma em 90% + 1 por ★) */}
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {IMMORTAL_AURA_LIST.map((aura) => {
                    const testStarsCount = Number(testStarSimulated.extraStars || 0);
                    const effectiveAura = resolveEffectiveImmortalAura(
                      testStarSimulated.immortalAura || 'prism',
                      testStarsCount
                    );
                    const activeAura = effectiveAura.id === aura.id;
                    const unlocked =
                      Boolean(testStarSimulated.unlocks?.immortalUnlocked) &&
                      testStarsCount >= aura.requiredStars;
                    return (
                      <button
                        key={aura.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() =>
                          handleUpdatePreferences(
                            testStarSimulated.id,
                            { immortalAura: aura.id },
                            simPct != null
                          )
                        }
                        title={
                          unlocked
                            ? `${aura.label} (${aura.requiredStars === 0 ? '90%' : `${aura.requiredStars}★`})`
                            : `${aura.label} — requer ${
                                !testStarSimulated.unlocks?.immortalUnlocked
                                  ? '90%'
                                  : `${aura.requiredStars}★`
                              }`
                        }
                        className={`py-1.5 px-1 rounded-xl border flex flex-col items-center gap-0.5 transition-all ${
                          !unlocked
                            ? 'border-zinc-800 opacity-45 cursor-not-allowed bg-zinc-950 text-zinc-500'
                            : activeAura
                            ? 'border-white bg-zinc-800 text-white cursor-pointer shadow'
                            : 'border-zinc-700 bg-zinc-950/70 text-zinc-400 hover:border-zinc-500 cursor-pointer'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/40"
                          style={{ background: aura.swatch }}
                        />
                        <span className="text-[9px] font-bold truncate max-w-full">
                          {aura.shortLabel}
                        </span>
                        <span className="text-[8px] font-mono opacity-80">
                          {unlocked
                            ? aura.requiredStars === 0
                              ? '90%'
                              : `${aura.requiredStars}★`
                            : `🔒${aura.requiredStars}★`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                  {/* Obra-Prima Favorita (Composers 75%+ / Diretores 80%+ / Atores 90%+) */}
                  <div className="sm:col-span-8">
                    <select
                      disabled={
                        !(isDirectorsPage
                          ? testStarSimulated.unlocks?.galaUnlocked ||
                            testStarSimulated.unlocks?.immortalUnlocked
                          : isComposersPage
                          ? testStarSimulated.unlocks?.timelineUnlocked ||
                            testStarSimulated.unlocks?.immortalUnlocked
                          : testStarSimulated.unlocks?.immortalUnlocked) ||
                        !testStarSimulated.watchedFilms?.length
                      }
                      value={testStarSimulated.signatureMovieId || ''}
                      onChange={(e) =>
                        handleUpdatePreferences(
                          testStarSimulated.id,
                          { signatureMovieId: Number(e.target.value) },
                          simPct != null
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-bold text-zinc-100 disabled:opacity-45 focus:outline-none focus:border-amber-400 cursor-pointer"
                      title={
                        isComposersPage
                          ? 'Capa do Vinil LP fixada na figurinha (75%+)'
                          : `Obra-Prima fixada na figurinha (${isDirectorsPage ? '80%+' : '90%+'})`
                      }
                    >
                      {(testStarSimulated.watchedFilms || []).map((f) => (
                        <option key={f.movieId} value={f.movieId}>
                          {isComposersPage ? '💿' : '🏆'} {f.title} {typeof f.userRating === 'number' ? `(★${f.userRating.toFixed(1)})` : ''}
                        </option>
                      ))}
                      {(!testStarSimulated.watchedFilms ||
                        testStarSimulated.watchedFilms.length === 0) && (
                        <option value="">
                          {isComposersPage
                            ? 'Capa do Vinil LP (simule ≥75%)'
                            : `Obra-Prima (simule ≥${isDirectorsPage ? '80%' : '90%'})`}
                        </option>
                      )}
                    </select>
                  </div>

                  {/* Botão Ação 75% (Atores: Timeline) ou 90% (Diretores: Show de Cartazes) */}
                  {isDirectorsPage ? (
                    (() => {
                      const canOpenVerdict = Boolean(
                        testStarSimulated.unlocks?.verdictUnlocked ??
                          (!testStarSimulated.isNewEraVisionary &&
                            testStarSimulated.unlocks?.immortalUnlocked)
                      );
                      return (
                        <button
                          type="button"
                          disabled={!canOpenVerdict}
                          onClick={() =>
                            setDirectorVerdictStar({ starId: testStarSimulated.id, fromLab: true })
                          }
                          className={`sm:col-span-2 py-2 px-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all ${
                            !canOpenVerdict
                              ? 'bg-zinc-950 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                              : 'bg-gradient-to-r from-amber-400 to-rose-400 text-zinc-950 shadow-lg hover:brightness-110 cursor-pointer'
                          }`}
                          title={
                            testStarSimulated.isNewEraVisionary
                              ? 'Abrir Show de Cartazes: Cartas Viradas, Oscar & Framboesa (Rank X++ • 100%)'
                              : 'Abrir Show de Cartazes: Cartas Viradas, Oscar & Framboesa (90%+)'
                          }
                        >
                          <span>🃏</span>
                          <span>Show</span>
                        </button>
                      );
                    })()
                  ) : (
                    <button
                      type="button"
                      disabled={!testStarSimulated.unlocks?.timelineUnlocked}
                      onClick={() =>
                        setTimelineStar({ starId: testStarSimulated.id, fromLab: true })
                      }
                      className={`sm:col-span-2 py-2 px-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all ${
                        !testStarSimulated.unlocks?.timelineUnlocked
                          ? 'bg-zinc-950 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-sky-400 to-cyan-300 text-zinc-950 shadow-lg hover:brightness-110 cursor-pointer'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>Timeline</span>
                    </button>
                  )}

                  {/* Botão Dossiê */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDossier({ starId: testStarSimulated.id, fromLab: true })
                    }
                    className="sm:col-span-2 py-2 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs flex items-center justify-center gap-1 shadow cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Dossiê</span>
                  </button>
                </div>
              </div>

              {/* Resumo do Desbloqueio por Marco */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {activeLabRoadmap.map((step) => {
                  const unlocked = testStarSimulated.percentage >= step.pct;
                  return (
                    <div
                      key={step.pct}
                      className={`rounded-xl px-3 py-2 border text-xs flex items-center gap-2 transition-all ${
                        unlocked
                          ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-100'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-500'
                      }`}
                    >
                      <span className="text-base shrink-0">{unlocked ? step.icon : '🔒'}</span>
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] font-black block">
                          {step.pct}% • {unlocked ? 'LIBERADO' : 'BLOQUEADO'}
                        </span>
                        <span className="text-[11px] font-semibold truncate block">{step.short}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          GRADE PRINCIPAL DO ÁLBUM + DUPLAS, TRIOS & ELENCOS (JUNTO & SEPARADO)
         ===================================================================== */}
      {loading ? (
        <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800 p-12 flex flex-col items-center justify-center gap-3 text-center">
          <Award className="w-10 h-10 text-amber-400 animate-bounce" />
          <p className="text-sm font-bold text-zinc-200">
            Carregando Álbum da Calçada da Fama...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-red-950/40 border border-red-500/40 p-6 text-center">
          <p className="text-sm font-bold text-red-200">{error}</p>
          <button
            type="button"
            onClick={() => fetchWalkOfFame(false)}
            className="mt-3 px-4 py-2 rounded-xl bg-red-500/20 border border-red-400/50 text-xs font-bold text-red-100 hover:bg-red-500/30 cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      ) : isRecent3Page ? null : filteredStars.length === 0 ? (
        <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800 p-10 text-center text-sm text-zinc-400 flex flex-col items-center gap-3">
          <span>
            {isDubladoresPage && (selectedAlameda === 'us' || selectedAlameda === 'jp')
              ? `🎙️ Nenhum dublador (${selectedAlameda === 'us' ? '🇺🇸 EUA' : '🇯🇵 Japão'}) cadastrado nesta aba ainda — pronto para os próximos cadastros!`
              : 'Nenhuma figurinha encontrada com esses filtros combinados.'}
          </span>
          {hasActiveAlbumFilters && (
            <button
              type="button"
              onClick={resetAlbumFilters}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
            >
              Limpar filtros ativos
            </button>
          )}
        </div>
      ) : isShowcaseCategoryActive && showcaseGroupStars.length > 0 ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap px-1">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>
                {selectedAlameda === 'duplas'
                  ? `Duplas Legendárias (2 integrantes) • ${showcaseGroupStars.length}`
                  : selectedAlameda === 'trios'
                  ? `Trios Icônicos (3 integrantes) • ${showcaseGroupStars.length}`
                  : `Elencos Completos (Junto & Separado) • ${showcaseGroupStars.length}`}
              </span>
            </span>
            {showcaseGroupStars.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const allCollapsed = showcaseGroupStars.every((s) => collapsedShowcaseIds[s.id]);
                  const next = {};
                  showcaseGroupStars.forEach((s) => {
                    next[s.id] = !allCollapsed;
                  });
                  setCollapsedShowcaseIds((prev) => ({ ...prev, ...next }));
                }}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer transition-colors"
              >
                {showcaseGroupStars.every((s) => collapsedShowcaseIds[s.id])
                  ? 'Expandir todos'
                  : 'Recolher figurinhas de todos'}
              </button>
            )}
          </div>
          <div
            className={
              selectedAlameda === 'duplas'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch'
                : selectedAlameda === 'trios'
                ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch'
                : 'flex flex-col gap-4'
            }
          >
            {showcaseGroupStars.map((protoStar) => {
              const ov = simOverridesByStar[protoStar.id];
              const syncedCustomUrl =
                ov?.customSkinUrl !== undefined
                  ? ov.customSkinUrl
                  : ov?.selectedSkinUrl !== undefined
                  ? ov.selectedSkinUrl
                  : protoStar.customSkinUrl || protoStar.selectedSkinUrl || null;
              const syncedCustomLabel =
                ov?.customSkinLabel !== undefined
                  ? ov.customSkinLabel
                  : protoStar.customSkinLabel || protoStar.selectedSkinLabel || null;
              const matchedPendingPack = pendingPacks.find((p) => p.star?.id === protoStar.id) || null;
              return (
                <WalkOfFameCollectiveShowcase
                  key={protoStar.id}
                  sectionId={`walk-showcase-${protoStar.id}`}
                  highlighted={focusedShowcaseId === protoStar.id}
                  star={protoStar}
                  collapsed={Boolean(collapsedShowcaseIds[protoStar.id])}
                  onToggleCollapse={() => toggleShowcaseCollapsed(protoStar.id)}
                  onSelectStar={handleGridSelect}
                  onStick={handleGridStick}
                  onUnstick={isSimGridActive ? undefined : handleUnstick}
                  onOpenPendingPack={matchedPendingPack ? () => openSinglePackModal(matchedPendingPack) : undefined}
                  uploadedPhotoUrl={syncedCustomUrl}
                  uploadedPhotoLabel={syncedCustomLabel}
                  uploadError={prefError}
                  onUploadCustomPhoto={handleUploadCustomSkin}
                  onClearCustomPhoto={(starId, isSim) =>
                    handleUpdatePreferences(
                      starId,
                      {
                        customSkinUrl: null,
                        customSkinLabel: null,
                        selectedSkinUrl: null,
                        selectedSkinLabel: null,
                      },
                      isSim
                    )
                  }
                  isStuckOverride={Boolean(
                    protoStar.isStuck || (previewAllStickers && protoStar.isStickerUnlocked)
                  )}
                  justStuck={justStuckId === protoStar.id}
                  forceUnlocked={Boolean(
                    previewAllStickers ||
                      (simApplyToGrid && simPct != null && simPct >= 15)
                  )}
                />
              );
            })}
          </div>
        </div>
      ) : gridStars.length > 0 ? (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {gridStars.map((star) => {
            const isOverviewGroupCard = Boolean(
              isActorsAlbumPage &&
                selectedAlameda === 'all' &&
                isCollectiveUnitShowcaseStar(star)
            );
            return (
              <WalkOfFameStickerCard
                key={star.id}
                star={star}
                overviewGroupCard={isOverviewGroupCard}
                searchMatchLabel={searchMatchHintById[star.id] || null}
                isStuck={Boolean(star.isStuck || (previewAllStickers && star.isStickerUnlocked))}
                justStuck={justStuckId === star.id}
                forceUnlocked={Boolean(
                  previewAllStickers ||
                    (simApplyToGrid &&
                      simPct != null &&
                      simPct >= (isDirectorsPage ? (star.isNewEraVisionary ? 40 : 20) : 15))
                )}
                onStick={handleGridStick}
                onUnstick={isSimGridActive ? undefined : handleUnstick}
                onSelectProtagonist={isOverviewGroupCard ? undefined : handleGridSelectProtagonist}
                onSelect={handleGridSelect}
                onOpenTimeline={!isDirectorsPage && !isOverviewGroupCard ? handleGridOpenTimeline : undefined}
                onOpenDirectorVerdict={isDirectorsPage ? handleGridOpenDirectorVerdict : undefined}
              />
            );
          })}
        </div>
      ) : null}

      {/* Legenda Oficial dos Marcos */}
      {!isRecent3Page && (
        <footer className="rounded-2xl bg-zinc-950/70 border border-zinc-800/80 p-4 flex flex-wrap items-center justify-center gap-2.5 text-xs">
        <span className="text-zinc-500 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1">
          <Layers className="w-3.5 h-3.5" /> Acabamentos Oficiais:
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-300">
          🔒 <span className="font-mono text-zinc-400">0%–{isDirectorsPage ? '19' : '14'}%</span>{' '}
          {isComposersPage ? 'Silêncio • Partitura Fechada' : 'Bloqueada'}
        </span>
        {(isComposersPage
          ? COMPOSER_FOOTER_MILESTONES
          : (isDirectorsPage
              ? ['bronze', 'silver', 'gold', 'mythic', 'diamond']
              : ['bronze', 'silver', 'epic', 'gold', 'mythic', 'diamond']
            ).map((k) => {
              const t = isDirectorsPage
                ? getThemeForTier(k, true)
                : STICKER_TIER_THEMES[k] || DIRECTOR_TIER_THEMES[k];
              return { key: k, ...t };
            })
        ).map((t) => (
          <span
            key={t.key}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border text-[11px] font-bold"
            style={{ borderColor: `${t.accentHex}55`, color: '#e4e4e7' }}
          >
            <span>{t.icon}</span>
            <span className="font-mono" style={{ color: t.accentHex }}>
              {t.pctHint}
            </span>
            <span>{t.label}</span>
          </span>
        ))}
        {isDirectorsPage && (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border text-[11px] font-bold"
            style={{ borderColor: `${RISING_STAR_THEME.accentHex}55`, color: '#e4e4e7' }}
          >
            <span>{RISING_STAR_THEME.icon}</span>
            <span className="font-mono" style={{ color: RISING_STAR_THEME.accentHex }}>
              {RISING_STAR_THEME.pctHint}
            </span>
            <span>{RISING_STAR_THEME.label}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yellow-500/10 border border-yellow-400/40 text-[11px] font-bold text-yellow-200">
          <Star className="w-3 h-3 fill-yellow-300 text-yellow-300" /> +1 ★ / 2 filmes após o teto (+60 XP/★)
        </span>
        <div className="w-full pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => setIsCurationModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span className="underline decoration-zinc-700 underline-offset-4">
              Critérios de Curadoria
            </span>
          </button>
        </div>
      </footer>
      )}

      {isCurationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setIsCurationModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="walk-curation-modal-title"
            className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl p-6 sm:p-7 text-zinc-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-center text-zinc-300 shrink-0">
                  <Info className="w-4 h-4" />
                </span>
                <div>
                  <h2
                    id="walk-curation-modal-title"
                    className="text-base sm:text-lg font-black text-white tracking-tight"
                  >
                    Critérios de Curadoria
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Por que alguns artistas famosos não possuem figurinha no álbum
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCurationModalOpen(false)}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              O Álbum da Fama não é um ranking automático de popularidade ou bilheteria — é um espaço pessoal de homenagem e memória afetiva. Os filmes de todos os artistas abaixo continuam normalmente registrados no meu catálogo pelo seu valor artístico ou histórico, mas as figurinhas são reservadas a profissionais que despertam admiração dentro e fora das telas.
            </p>

            <p className="text-xs sm:text-sm font-semibold text-zinc-200">
              Por escolha própria de curadoria, alguns nomes muito conhecidos do cinema não recebem carta aqui:
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Alfred Hitchcock:</strong> Embora seja um dos cineastas mais influentes da história do cinema, os relatos de assédio sexual, perseguição obsessiva e retaliação profissional sofridos pela atriz Tippi Hedren durante e após as filmagens de Os Pássaros e Marnie, somados ao seu histórico de controle abusivo sobre suas protagonistas, tornam uma homenagem pessoal incompatível com a proposta deste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Bryan Singer e Joss Whedon:</strong> Ambos acumulam denúncias sérias de abuso, assédio e criação de ambientes tóxicos nos bastidores, o que resultou no afastamento definitivo de grandes estúdios.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Charlie Chaplin:</strong> Apesar de sua importância histórica inegável em clássicos como Tempos Modernos, seu histórico pessoal de relacionamentos com adolescentes e escândalos da época não condiz com o espaço de admiração pessoal deste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Ezra Miller e Jonathan Majors:</strong> Envolveram-se em episódios graves de prisões, agressões e condenações judiciais que tornam qualquer homenagem incompatível com a proposta deste espaço.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Harvey Weinstein:</strong> Apesar de décadas comandando produções premiadas em Hollywood, as reportagens investigativas publicadas em 2017 — estopim do movimento #MeToo — expuseram um histórico extenso de denúncias de assédio, agressão sexual e estupro feitas por dezenas de mulheres, levando a condenações criminais em Los Angeles e em Nova York, incluindo a sentença de 15 anos de prisão aplicada em setembro de 2026 após o novo julgamento.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Jackie Chan:</strong> Embora tenha marcado décadas no cinema de ação e artes marciais, episódios públicos graves envolvendo sua vida pessoal e política pesaram contra uma homenagem aqui — como o relacionamento extraconjugal que gerou sua filha Etta Ng (nascida em 1999) e o distanciamento que culminou no vídeo gravado por ela no Canadá em 2018 relatando estar sem-teto e sem amparo familiar, somados ao seu alinhamento explícito em apoio ao governo e ao Partido Comunista Chinês (incluindo atuação na CCPPC e críticas aos protestos pró-democracia em Hong Kong).
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">James Marsden:</strong> Apesar de ter marcado gerações como o Ciclope na franquia X-Men e em filmes populares como Sonic, o documentário Quiet on Set (2024) revelou que o ator escreveu em 2004 uma carta à Justiça pedindo clemência para Brian Peck — condenado pelo abuso sexual do então adolescente Drake Bell —, minimizando a gravidade do crime e defendendo-o enfaticamente. O peso desse apoio, somado à ausência de qualquer retratação ou pedido público de desculpas à vítima desde que o caso veio à tona, torna sua homenagem incompatível com os valores e o respeito exigidos neste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Jared Leto:</strong> Apesar do Oscar por Clube de Compras Dallas, os episódios ligados aos retiros exclusivos de sua banda em uma ilha privada — cercados por boatos de dinâmica de "seita" e estética messiânica — somados a reportagens investigativas recentes sobre acusações de conduta imprópria afastam o artista dos valores e do respeito exigidos neste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Jeremy Renner (Gavião Arqueiro / Clint Barton):</strong> Apesar de sua presença marcante nos Vingadores e de dois filmes indicados ao Oscar, as graves acusações de comportamento abusivo e ameaças surgidas entre 2019 e 2020 — somadas a novas denúncias recentes em 2025 — entram em conflito direto com os valores e o respeito exigidos para ganhar espaço permanente neste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Johnny Depp:</strong> O histórico de processos judiciais pesados e acusações de comportamento abusivo afastou a figura pública do carinho que eu tinha pelos personagens.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Lee Byung-hun:</strong> Protagonizou um escândalo público de infidelidade enquanto sua esposa estava grávida, atitude que rompe com os valores pessoais desta coleção.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Michael Fassbender (Magneto jovem):</strong> Embora tenha entregado atuações intensas na saga X-Men e em dramas renomados, as graves denúncias de violência física e comportamento abusivo relatadas por sua ex-companheira — somadas a vídeos e reportagens resgatando essas acusações que voltaram a repercutir — vão contra o respeito e os valores exigidos para figurinha neste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Morgan Freeman:</strong> Foi alvo de diversos relatos públicos de assédio verbal e conduta inadequada em sets de filmagem e entrevistas.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Roald Dahl:</strong> Embora suas histórias infantis tenham dado origem a adaptações cinematográficas icônicas como <em>A Fantástica Fábrica de Chocolate</em>, <em>Matilda</em> e <em>O Fantástico Sr. Raposo</em>, entrevistas concedidas pelo autor britânico em vida (como ao <em>New Statesman</em> em 1983 e ao <em>The Independent</em> em 1990) registraram declarações abertamente antissemitas — falas pelas quais sua própria família e a Roald Dahl Story Company publicaram um pedido formal de desculpas em dezembro de 2020 —, tornando uma homenagem pessoal incompatível com os valores deste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Roman Polanski:</strong> Embora tenha dirigido obras historicamente estudadas no cinema mundial, o cineasta declarou-se culpado em 1977 da acusação de relação sexual ilegal envolvendo uma adolescente de 13 anos na Califórnia e fugiu dos Estados Unidos para a França em 1978 às vésperas da sentença — permanecendo foragido da Justiça americana há décadas e alvo de pedidos internacionais de extradição, o que torna qualquer homenagem incompatível com os valores deste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Shia LaBeouf:</strong> Apesar de ter protagonizado franquias bilionárias como <em>Transformers</em> e dramas como <em>O Falcão Manteiga de Amendoim</em>, a ação judicial cível movida em dezembro de 2020 pela artista FKA twigs — acusando-o de agressão física, violência sexual e abuso psicológico — somada às próprias declarações públicas em que o ator admitiu ter sido abusivo com pessoas próximas e ao seu histórico recorrente de prisões e condutas violentas torna qualquer homenagem incompatível com os valores deste álbum (processo que levou anos na Justiça até acordos posteriores e anulação de cláusulas de sigilo em 2026).
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Tom Cruise:</strong> Apesar do peso no cinema de ação, sua posição de liderança na Cientologia — organização cercada por denúncias graves de controle abusivo e ruptura familiar — vai contra os meus princípios.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Vin Diesel:</strong> Apesar de seu protagonismo em Velozes &amp; Furiosos e de dar voz a Groot no MCU, o ator foi alvo de uma ação judicial cível movida em dezembro de 2023 por sua ex-assistente envolvendo acusações de suposta agressão sexual, assédio e demissão retaliatória durante a produção de Velozes &amp; Furiosos 5 (2010) — denúncias que ele negou publicamente e que, mesmo diante dos desdobramentos judiciais posteriores, entram em conflito com os valores e o respeito exigidos neste álbum.
              </li>
            </ul>

            <p className="text-xs sm:text-sm text-zinc-200 font-medium pt-1 border-t border-zinc-800/80 leading-relaxed">
              Em resumo: o cinema fica registrado no catálogo, mas a homenagem da figurinha é um reconhecimento reservado a quem também inspira respeito fora de cena.
            </p>
          </div>
        </div>
      )}

      <WalkOfFameDossierModal
        star={selectedStar}
        onClose={() => setSelectedDossier(null)}
        onStick={isSimGridActive || selectedStar?.isSimulated ? undefined : handleStick}
        onUnstick={isSimGridActive || selectedStar?.isSimulated ? undefined : handleUnstick}
        onAddMovie={(title, year) => {
          setSelectedDossier(null);
          onOpenAddMovieForStar?.(title, year);
        }}
        onUpdatePreferences={handleUpdatePreferences}
        onUploadCustomSkin={handleUploadCustomSkin}
        onOpenTimeline={
          !isDirectorsPage
            ? (s) =>
                setTimelineStar({
                  starId: s.id,
                  fromLab: Boolean(selectedDossier?.fromLab),
                })
            : undefined
        }
        onOpenDirectorVerdict={
          isDirectorsPage
            ? (s) =>
                setDirectorVerdictStar({
                  starId: s.id,
                  fromLab: Boolean(selectedDossier?.fromLab),
                })
            : undefined
        }
      />

      {!isDirectorsPage && (
        <WalkOfFameTimelineModal
          star={activeTimelineStar}
          onClose={() => setTimelineStar(null)}
        />
      )}

      <WalkOfFameDirectorVerdictModal
        star={activeDirectorVerdictStar}
        onClose={() => setDirectorVerdictStar(null)}
      />

      <WalkOfFamePackModal
        pack={
          activePackModal
            ? {
                ...activePackModal,
                star:
                  (!activePackModal.isDemo &&
                    activePackModal.star?.id &&
                    displayStars.find((s) => s.id === activePackModal.star.id)) ||
                  activePackModal.star,
              }
            : null
        }
        onStickPack={handleStickPack}
        onSaveForLater={handleSavePackForLater}
        onClose={() => setActivePackModal(null)}
        onOpenDirectorVerdict={(s) => {
          setActivePackModal(null);
          setDirectorVerdictStar({ starId: s.id, fromLab: Boolean(s.isSimulated) });
        }}
      />
    </div>
  );
}
