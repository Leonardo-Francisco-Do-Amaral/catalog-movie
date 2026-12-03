import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
} from 'lucide-react';
import WalkOfFameDossierModal from '../components/WalkOfFameDossierModal';
import WalkOfFameStickerCard from '../components/WalkOfFameStickerCard';
import WalkOfFamePackModal from '../components/WalkOfFamePackModal';
import WalkOfFameTimelineModal from '../components/WalkOfFameTimelineModal';
import WalkOfFameDirectorVerdictModal from '../components/WalkOfFameDirectorVerdictModal';
import { dispatchHarlequinWorldEvent } from '../utils/harlequinEvents';
import {
  STICKER_TIER_THEMES,
  DIRECTOR_TIER_THEMES,
  RISING_STAR_THEME,
  getThemeForTier,
  WALK_UNLOCK_ROADMAP,
  DUBLADOR_UNLOCK_ROADMAP,
  DIRECTOR_UNLOCK_ROADMAP,
  getUnlockRoadmapForStar,
  isDirectorStar,
  isDubladorStar,
  IMMORTAL_AURA_LIST,
  resolveEffectiveImmortalAura,
  applySimulatedMilestoneToStar,
  resolveWalkMediaUrl,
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
  { label: '3 Curiosidades', pct: 30, badge: '30%' },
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
    desc: 'Teto 20–25 filmes • 30% Todas as Curiosidades • 60% Vozes Marcantes',
    match: (s) =>
      String(s.nationalityCode || '').toLowerCase() === 'br' ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() === 'br')),
  },
  {
    id: 'us',
    label: 'EUA',
    icon: '🇺🇸',
    desc: 'Teto 15 filmes • Vozes originais de Hollywood • 30% Curiosidades • 60% Vozes Marcantes',
    match: (s) =>
      String(s.nationalityCode || '').toLowerCase() === 'us' ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() === 'us')),
  },
  {
    id: 'jp',
    label: 'Japão',
    icon: '🇯🇵',
    desc: 'Teto 15 filmes • Seiyuus dos animes & cinema • 30% Curiosidades • 60% Vozes Marcantes',
    match: (s) =>
      String(s.nationalityCode || '').toLowerCase() === 'jp' ||
      (Array.isArray(s.nationalityCodes) &&
        s.nationalityCodes.some((c) => String(c).toLowerCase() === 'jp')),
  },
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
  { key: 'lock_30', label: '30% Bastidores', desc: 'Marco 30%: 3 Curiosidades (+30 XP)', fromTier: 'bronze', toTier: 'silver', fromPct: 15, toPct: 30, extraStarsUnlocked: 0, packType: 'rarity_up' },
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
  'cf_zendaya_holland',
  'cf_michael_keaton',
  'cf_idris_elba',
  'cf_andy_serkis',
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
]);

const XMEN_MUTANTES_IDS = new Set([
  'cf_stewart_mckellen',
  'cf_hugh_jackman',
  'cf_james_mcavoy',
  'cf_lendas_mansao_x_2000',
  'cf_nova_era_mutante_2028',
  'cf_reynolds_lively',
  'cf_anya_taylor_joy',
  'cf_futuro_fora_eua',
  'cf_stranger_things_kids',
  'cf_heartstopper_nelson_truham',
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
  'cf_jared_leto',
  'cf_dwayne_johnson',
  'cf_will_smith',
  'cf_supernatural_trio',
  'cf_infancia_ouro_br',
  'cf_jack_dylan_grazer',
]);

const LGBTQ_PRIDE_IDS = new Set([
  'cf_paulo_gustavo',
  'cf_jim_parsons',
  'cf_chloe_grace_moretz',
  'cf_harris_burtka',
  'cf_paulson_taylor',
  'cf_marco_pigossi_calvani',
  'cf_matt_bomer_simon_halls',
  'cf_stewart_mckellen',
  'cf_heartstopper_nelson_truham',
  'cf_stranger_things_kids',
  'cf_quarteto_irlanda',
  'cf_lendas_mansao_x_2000',
  'cf_familia_adams_foster',
]);

const TERROR_SUSPENSE_IDS = new Set([
  'cf_casal_warren',
  'cf_supernatural_trio',
  'cf_toni_collette',
  'cf_ethan_hawke',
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
  'cf_haley_joel_osment',
  'cf_chloe_grace_moretz',
  'cf_stranger_things_kids',
  'cf_robert_pattinson',
  'cf_nova_era_mutante_2028',
  'cf_mads_mikkelsen',
  'cf_keanu_reeves',
  'cf_irmas_fanning',
  'cf_brad_renfro',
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
  'cf_tais_lazaro',
  'cf_realeza_novelas_br',
  'cf_pilares_tela_verde_amarela',
  'cf_infancia_ouro_br',
  'cf_familia_russell_hawn',
  'cf_michael_keaton',
  'cf_jacob_tremblay',
  'cf_emma_stone',
  'cf_margot_robbie',
  'cf_dragoes_sem_fronteiras',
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
    icon: '⚡',
    desc: 'Heróis, vilões e aliados ligados aos Vingadores e ao MCU',
    activeClass:
      'bg-gradient-to-r from-rose-500/25 via-red-500/20 to-amber-500/20 border-rose-400/60 text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.2)]',
    match: (s) => VINGADORES_MCU_IDS.has(s.id),
  },
  {
    id: 'xmen',
    label: 'X-Men & Mutantes',
    icon: '🧬',
    desc: 'Da Mansão X clássica de 2000 a Deadpool, Novos Mutantes e X-Men 2028',
    activeClass:
      'bg-gradient-to-r from-yellow-500/25 via-amber-500/20 to-sky-500/20 border-yellow-400/60 text-yellow-100 shadow-[0_0_14px_rgba(250,204,21,0.2)]',
    match: (s) => XMEN_MUTANTES_IDS.has(s.id),
  },
  {
    id: 'super_herois',
    label: 'Super-Heróis & HQs',
    icon: '🦸',
    desc: 'Universos Marvel, DC, Gotham, Aranhaverso e adaptações de quadrinhos',
    activeClass:
      'bg-gradient-to-r from-indigo-500/25 via-blue-500/20 to-violet-500/20 border-indigo-400/60 text-indigo-100 shadow-[0_0_14px_rgba(99,102,241,0.22)]',
    match: (s) => SUPER_HEROIS_HQ_IDS.has(s.id),
  },
  {
    id: 'jovens_sub30',
    label: 'Jovens (< 30 anos)',
    icon: '🌱',
    desc: 'Estrelas solo ou elencos com novos talentos abaixo de 30 anos',
    activeClass:
      'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-lime-500/20 border-emerald-400/60 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.2)]',
    match: (s) =>
      s.id === 'cf_infancia_ouro_br' ||
      (!s.isDeceased && typeof s.age === 'number' && s.age < 30) ||
      (Array.isArray(s.groupMembers) &&
        s.groupMembers.some((m) => !m.isDeceased && typeof m.age === 'number' && m.age < 30)),
  },
  {
    id: 'lgbtq',
    label: 'LGBTQ+',
    icon: '🏳️‍🌈',
    desc: 'Artistas, casais reais e elencos que celebram o orgulho LGBTQ+',
    activeClass:
      'bg-gradient-to-r from-pink-500/25 via-purple-500/20 to-cyan-500/20 border-pink-400/60 text-pink-100 shadow-[0_0_14px_rgba(236,72,153,0.22)]',
    match: (s) => LGBTQ_PRIDE_IDS.has(s.id),
  },
  {
    id: 'oscar',
    label: 'Vencedores do Oscar',
    icon: '🏆',
    desc: 'Ganhadores da estatueta dourada em cartas solo ou grupos premiados',
    activeClass:
      'bg-gradient-to-r from-amber-500/30 via-yellow-400/20 to-orange-500/20 border-amber-400/70 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.25)]',
    match: (s) => Number(s.oscarWins || 0) > 0,
  },
  {
    id: 'terror_suspense',
    label: 'Terror & Suspense',
    icon: '🕯️',
    desc: 'Clássicos de horror, thrillers psicológicos e mestres do arrepio',
    activeClass:
      'bg-gradient-to-r from-purple-500/25 via-fuchsia-500/20 to-rose-900/30 border-purple-400/60 text-purple-100 shadow-[0_0_14px_rgba(168,85,247,0.22)]',
    match: (s) => TERROR_SUSPENSE_IDS.has(s.id),
  },
  {
    id: 'comedia_animacao',
    label: 'Comédia & Animações',
    icon: '🎭',
    desc: 'Gênios do humor, musicais, vozes icônicas e sessões em família',
    activeClass:
      'bg-gradient-to-r from-cyan-500/25 via-sky-500/20 to-teal-500/20 border-cyan-400/60 text-cyan-100 shadow-[0_0_14px_rgba(6,182,212,0.2)]',
    match: (s) => COMEDIA_ANIMACAO_IDS.has(s.id),
  },
  {
    id: 'cinema_global',
    label: 'Cinema Sem Fronteiras',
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
    icon: '🕊️',
    desc: 'Homenagens eternas a artistas inesquecíveis que nos deixaram',
    activeClass:
      'bg-gradient-to-r from-slate-400/20 via-zinc-500/20 to-amber-500/20 border-amber-300/50 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.16)]',
    match: (s) => Boolean(s.isDeceased),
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

export default function WalkOfFamePage({
  albumScope = 'actors',
  initialScope,
  onScopeChange,
  onOpenAddMovieForStar,
  onPacksChanged,
}) {
  const [activeScope, setActiveScope] = useState(
    initialScope || albumScope || 'actors'
  );
  useEffect(() => {
    const next = initialScope || albumScope;
    if (next && next !== activeScope) {
      setActiveScope(next);
    }
  }, [initialScope, albumScope]);

  const isDirectorsPage = activeScope === 'directors';
  const isDubladoresPage = activeScope === 'dubladores';
  const handleSwitchScope = useCallback(
    (nextScope) => {
      if (nextScope === activeScope) return;
      setActiveScope(nextScope);
      setSelectedAlameda('all');
      setSelectedTheme('all');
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

  const [selectedAlameda, setSelectedAlameda] = useState('all');
  const [selectedTheme, setSelectedTheme] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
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
        const res = await axios.post(`${API_BASE_URL}/walk-of-fame/packs/${pack.packId}/open`, {
          stickImmediately: true,
          compact: true,
        });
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
    return raw.filter((s) => !isDirectorStar(s) && !isDubladorStar(s));
  }, [payload]);

  const allDubladorStars = useMemo(() => {
    const raw = payload?.stars || [];
    return raw.filter((s) => !isDirectorStar(s) && isDubladorStar(s));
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
        : allActorStars,
    [isDirectorsPage, isDubladoresPage, allDirectorStars, allDubladorStars, allActorStars]
  );

  const alamedas = useMemo(() => {
    if (isDirectorsPage || isDubladoresPage) return [];
    return (payload?.alamedas || []).filter((a) => a.id !== 'diretores' && a.id !== 'vozes');
  }, [payload, isDirectorsPage, isDubladoresPage]);

  const pendingPacks = useMemo(() => payload?.pendingPacks || [], [payload]);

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
    if (!simApplyToGrid || simPct == null) return stars;
    return stars.map((s) =>
      applySimulatedMilestoneToStar(
        s,
        simPct,
        effectiveLabStars,
        simOverridesByStar[s.id] || null
      )
    );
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
    if (selectedDossier.fromLab && testStarSimulated && testStarSimulated.id === selectedDossier.starId) {
      return testStarSimulated;
    }
    return (
      displayStars.find((s) => s.id === selectedDossier.starId) ||
      (payload?.stars || []).find((s) => s.id === selectedDossier.starId) ||
      null
    );
  }, [selectedDossier, testStarSimulated, displayStars, payload]);

  const activeTimelineStar = useMemo(() => {
    if (!timelineStar?.starId) return null;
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
  const activeLabPackPresets = isDirectorsPage
    ? isRisingBase
      ? RISING_STAR_PACK_TEST_PRESETS
      : DIRECTOR_PACK_TEST_PRESETS
    : isDubladoresPage
    ? DUBLADOR_PACK_TEST_PRESETS
    : PACK_TEST_PRESETS;
  const activeLabMilestonePresets = isDirectorsPage
    ? isRisingBase
      ? RISING_STAR_TEST_MILESTONE_PRESETS
      : DIRECTOR_TEST_MILESTONE_PRESETS
    : isDubladoresPage
    ? DUBLADOR_TEST_MILESTONE_PRESETS
    : TEST_MILESTONE_PRESETS;
  const activeLabRoadmap = testStarSimulated
    ? getUnlockRoadmapForStar(testStarSimulated)
    : isDirectorsPage
    ? DIRECTOR_UNLOCK_ROADMAP
    : isDubladoresPage
    ? DUBLADOR_UNLOCK_ROADMAP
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
        const localUrl = file ? URL.createObjectURL(file) : String(url || '').trim();
        if (!localUrl) {
          showPrefError('Selecione uma imagem ou informe um link válido.');
          return;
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
        return;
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
        } else {
          showPrefError(res.data?.error || 'Não foi possível salvar a foto personalizada.');
        }
      } catch (err) {
        showPrefError(
          err?.response?.data?.error || err.message || 'Erro ao enviar foto personalizada.'
        );
      }
    },
    [applyPayload, showPrefError, simApplyToGrid, simPct]
  );

  const resetAlbumFilters = useCallback(() => {
    setSelectedAlameda('all');
    setSelectedTheme('all');
    setStatusFilter('all');
    setSearchQuery('');
  }, []);

  const hasActiveAlbumFilters =
    selectedAlameda !== 'all' ||
    selectedTheme !== 'all' ||
    statusFilter !== 'all' ||
    Boolean(searchQuery.trim());

  const alamedaScopedStars = useMemo(() => {
    if (isDirectorsPage || isDubladoresPage) return stars;
    if (selectedAlameda === 'brasil') return stars.filter(isBrazilianWalkStar);
    if (selectedAlameda !== 'all') return stars.filter((s) => s.alameda === selectedAlameda);
    return stars;
  }, [stars, isDirectorsPage, isDubladoresPage, selectedAlameda]);

  const themeCountsById = useMemo(() => {
    const map = {};
    for (const theme of ACTOR_THEME_TABS) {
      map[theme.id] = alamedaScopedStars.filter(theme.match).length;
    }
    return map;
  }, [alamedaScopedStars]);

  const activeActorTheme = useMemo(() => {
    if (isDirectorsPage || isDubladoresPage) return null;
    return ACTOR_THEME_TABS.find((t) => t.id === selectedTheme) || ACTOR_THEME_TABS[0];
  }, [isDirectorsPage, isDubladoresPage, selectedTheme]);

  const filteredStars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeDirectorTab = isDirectorsPage
      ? DIRECTOR_FILTER_TABS.find((t) => t.id === selectedAlameda) || DIRECTOR_FILTER_TABS[0]
      : null;
    const activeDubladorTab = isDubladoresPage
      ? DUBLADOR_COUNTRY_TABS.find((t) => t.id === selectedAlameda) || DUBLADOR_COUNTRY_TABS[0]
      : null;
    const list = displayStars.filter((s) => {
      if (isDirectorsPage) {
        if (activeDirectorTab && !activeDirectorTab.match(s)) return false;
      } else if (isDubladoresPage) {
        if (activeDubladorTab && !activeDubladorTab.match(s)) return false;
      } else {
        if (selectedAlameda === 'brasil') {
          if (!isBrazilianWalkStar(s)) return false;
        } else if (selectedAlameda !== 'all' && s.alameda !== selectedAlameda) {
          return false;
        }
        if (activeActorTheme && activeActorTheme.id !== 'all' && !activeActorTheme.match(s)) {
          return false;
        }
      }
      if (statusFilter === 'unlocked' && !s.isStickerUnlocked) return false;
      if (statusFilter === 'diamond' && !s.isDiamond) return false;
      if (statusFilter === 'progress_locked' && (s.watchedCount === 0 || s.isStickerUnlocked))
        return false;
      if (statusFilter === 'zero' && s.watchedCount > 0) return false;
      if (q) {
        const membersText = Array.isArray(s.groupMembers)
          ? s.groupMembers.map((m) => `${m.name || ''} ${m.roleLabel || ''}`).join(' ')
          : '';
        const hay = `${s.name} ${s.tagline} ${s.knownFor} ${membersText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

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
    return sorted;
  }, [
    displayStars,
    isDirectorsPage,
    isDubladoresPage,
    selectedAlameda,
    activeActorTheme,
    statusFilter,
    searchQuery,
    sortBy,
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
    const toStick = stars.filter((s) => (s.isStickerUnlocked && !s.isStuck) || s.hasRarityUpgradeToStick);
    if (toStick.length === 0) return;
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
    (s) => setSelectedDossier({ starId: s.id, fromLab: isSimGridActive }),
    [isSimGridActive]
  );

  const handleGridOpenTimeline = useCallback(
    (s) => setTimelineStar({ starId: s.id, fromLab: isSimGridActive }),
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
      preset.extraStarsUnlocked ?? 0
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
          {/* Seletor unificado interno (3 álbuns): Atores vs Dubladores vs Diretores */}
          <div className="flex flex-wrap items-center gap-2 pb-1">
            {[
              {
                id: 'actors',
                icon: '🎭',
                label: 'Atores, Casais & Elencos',
                list: allActorStars,
              },
              {
                id: 'dubladores',
                icon: '🎙️',
                label: 'Dubladores',
                list: allDubladorStars,
              },
              {
                id: 'directors',
                icon: '🎬',
                label: 'Diretores & Roteiristas',
                list: allDirectorStars,
              },
            ].map((tab) => {
              const isSelected = activeScope === tab.id;
              const tabStuck = tab.list.filter((s) => s.isStuck).length;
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
                          : 'bg-rose-500/30 text-rose-100'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {tabStuck}/{tab.list.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono">
                  {isDirectorsPage
                    ? `CALÇADA DA FAMA • DIRETORES & ROTEIRISTAS #001–#${String(stars.length || 47).padStart(3, '0')}`
                    : isDubladoresPage
                    ? `CALÇADA DA FAMA • DUBLADORES #001–#${String(stars.length || 20).padStart(3, '0')}`
                    : `CALÇADA DA FAMA • ATORES, CASAIS & ELENCOS #001–#${String(stars.length || 67).padStart(3, '0')}`}
                </span>
                {isDubladoresPage ? (
                  <span className="text-[10px] font-mono text-zinc-400">
                    🇧🇷 Teto 20–25 Brasil • 🇺🇸🇯🇵 Teto 15 EUA &amp; Japão • 30% Curiosidades • 60% 🎙️ Vozes Marcantes
                  </span>
                ) : null}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
                {isDirectorsPage
                  ? '🎬✍️ Álbum da Fama — Diretores & Roteiristas'
                  : isDubladoresPage
                  ? '🎙️ Álbum da Fama — Dubladores'
                  : '📖 Álbum de Figurinhas — Atores, Casais & Elencos'}
              </h1>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {payload?.summary && (
                <div className="flex items-center gap-2 text-xs font-mono bg-zinc-900/90 border border-zinc-800 rounded-xl px-3 py-2">
                  <span className="text-amber-300 font-black">
                    📖 {stuckCount}/{stars.length} coladas
                  </span>
                  <span className="text-zinc-600">|</span>
                  <span className="text-emerald-300 font-bold">
                    🔓 {unlockedCount} liberadas ({isDirectorsPage ? '≥20% • Rank X: 40%' : '≥15%'})
                  </span>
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
          {payload?.summary && (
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
              {isDirectorsPage || isDubladoresPage ? (
                pendingPacks.length > 0 ? (
                  <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/15 via-zinc-900 to-cyan-500/10 border border-amber-400/50 rounded-2xl px-4 py-2.5 flex-1">
                    <Gift className="w-5 h-5 text-amber-300 animate-pulse shrink-0" />
                    <div className="text-xs">
                      <strong className="text-amber-200 block">
                        Você tem {pendingPacks.length} pacotinho(s) misterioso(s) aguardando na aba Atores!
                      </strong>
                      <span className="text-zinc-300">
                        Os pacotes ficam todos juntos em Atores, Casais &amp; Elencos para manter o mistério se vem ator, dublador, casal ou diretor.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSwitchScope('actors')}
                      className="ml-auto px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow cursor-pointer shrink-0"
                    >
                      Abrir na Aba Atores
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-zinc-400 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span>
                      Todo pacotinho lacrado (de atores, dubladores ou diretores!) aparece como pacote misterioso na aba{' '}
                      <strong className="text-amber-300">Atores, Casais &amp; Elencos</strong> para manter a surpresa ao abrir.
                    </span>
                  </div>
                )
              ) : pendingPacks.length > 0 ? (
                <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-400/60 rounded-2xl px-4 py-2.5 flex-1">
                  <Gift className="w-5 h-5 text-amber-300 animate-bounce shrink-0" />
                  <div className="text-xs">
                    <strong className="text-amber-200 block">
                      Você tem {pendingPacks.length} pacotinho(s) misterioso(s) aguardando abertura!
                    </strong>
                    <span className="text-zinc-300">
                      Abre 1 pacote misterioso por vez — rasgue para revelar se saiu ator, dublador, casal ou diretor e resgatar o XP!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSinglePackModal(pendingPacks[0])}
                    className="ml-auto px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow cursor-pointer shrink-0"
                  >
                    Abrir Pacote!
                  </button>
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

            {!isDirectorsPage && !isDubladoresPage && nextPackChoiceCount > 0 && pendingPacks.length > 0 && !activePackModal && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-zinc-900 to-amber-950/60 border border-emerald-400/50 px-4 py-2.5 shadow-lg">
                <div className="flex items-center gap-2.5 text-xs">
                  <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="text-emerald-100">
                    <strong>Pacote finalizado!</strong> Ainda resta(m){' '}
                    <strong className="text-amber-300">{pendingPacks.length} pacote(s)</strong> pendente(s). Quer abrir o próximo agora?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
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
          CONTROLES E FILTROS DO ÁLBUM
         ===================================================================== */}
      {!loading && (
        <div className="rounded-2xl bg-zinc-950/85 border border-zinc-800/90 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {isDirectorsPage ? (
                DIRECTOR_FILTER_TABS.map((tab) => {
                  const count = stars.filter(tab.match).length;
                  const active = selectedAlameda === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedAlameda(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {tab.icon} {tab.label} ({count})
                    </button>
                  );
                })
              ) : isDubladoresPage ? (
                DUBLADOR_COUNTRY_TABS.map((tab) => {
                  const count = stars.filter(tab.match).length;
                  const active = selectedAlameda === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedAlameda(tab.id)}
                      title={tab.desc}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {tab.icon} {tab.label} ({count})
                    </button>
                  );
                })
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedAlameda('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedAlameda === 'all'
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    🌐 Todas ({stars.length})
                  </button>
                  {alamedas.map((a) => {
                    const count =
                      a.id === 'brasil'
                        ? stars.filter(isBrazilianWalkStar).length
                        : stars.filter((s) => s.alameda === a.id).length;
                    const active = selectedAlameda === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelectedAlameda(a.id)}
                        title={
                          a.id === 'brasil'
                            ? 'Artistas solo, casais e elencos brasileiros (inclui composições em Casais e Elencos & Duplas)'
                            : a.subtitle
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? a.id === 'brasil'
                              ? 'bg-gradient-to-r from-emerald-500/25 via-amber-500/20 to-emerald-500/25 border-emerald-400/60 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                              : 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {a.icon} {a.label} ({count})
                      </button>
                    );
                  })}
                </>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {!isDirectorsPage && !isDubladoresPage && (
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
                    ? '🧪 Lab Diretores'
                    : '🧪 Lab de Testes'}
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

          {!isDirectorsPage && !isDubladoresPage && (
            <div className="rounded-xl bg-zinc-900/55 border border-zinc-800/80 px-3 py-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300/90">
                  <Sparkles className="w-3 h-3" />
                  Coleções & Universos Temáticos
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {activeActorTheme && activeActorTheme.id !== 'all' && (
                    <span className="text-[11px] text-zinc-400">{activeActorTheme.desc}</span>
                  )}
                  {hasActiveAlbumFilters && (
                    <button
                      type="button"
                      onClick={resetAlbumFilters}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 text-[10px] font-bold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Limpar filtros ({filteredStars.length}/{stars.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {ACTOR_THEME_TABS.map((theme) => {
                  const count = themeCountsById[theme.id] ?? 0;
                  const active = selectedTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      title={theme.desc}
                      onClick={() => setSelectedTheme(theme.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? theme.activeClass
                          : count === 0
                          ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-600 opacity-55 hover:opacity-80'
                          : 'bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
                      }`}
                    >
                      <span>{theme.icon}</span>
                      <span>{theme.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono font-black ${
                          active ? 'bg-black/30 text-white' : 'bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isDirectorsPage
                    ? 'Buscar diretor, roteirista ou filme famoso...'
                    : 'Buscar ator, dublador, integrante, casal ou filme...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="all">Todos os Estados</option>
                <option value="unlocked">
                  🔓 Liberadas ({isDirectorsPage ? '≥ 20% • Rank X: 40%' : '≥ 15%'})
                </option>
                <option value="diamond">
                  💎 {isDirectorsPage ? 'Take 5 Cânone / Rank X' : 'Cracked Ice (≥ 90%)'}
                </option>
                <option value="progress_locked">
                  ⏳ Bloqueadas em Progresso
                </option>
                <option value="zero">🔒 Bloqueadas (0%)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="progress">Ordenar: Maior %</option>
                <option value="watched">Ordenar: Mais Filmes</option>
                <option value="album">
                  Ordenar: Nº Álbum (#001–#{String(stars.length || (isDirectorsPage ? 47 : isDubladoresPage ? 20 : 67)).padStart(3, '0')})
                </option>
                <option value="az">Ordenar: A–Z</option>
              </select>
            </div>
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
      {!loading && isTestLabOpen && testStarSimulated && (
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
                Usa {isDirectorsPage ? 'o cineasta' : isDubladoresPage ? 'o dublador' : 'o artista'} selecionado acima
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
                  {/* Obra-Prima Favorita (Diretores 80%+ / Atores 90%+) */}
                  <div className="sm:col-span-8">
                    <select
                      disabled={
                        !(isDirectorsPage
                          ? testStarSimulated.unlocks?.galaUnlocked ||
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
                      title={`Obra-Prima fixada na figurinha (${isDirectorsPage ? '80%+' : '90%+'})`}
                    >
                      {(testStarSimulated.watchedFilms || []).map((f) => (
                        <option key={f.movieId} value={f.movieId}>
                          🏆 {f.title} {typeof f.userRating === 'number' ? `(★${f.userRating.toFixed(1)})` : ''}
                        </option>
                      ))}
                      {(!testStarSimulated.watchedFilms ||
                        testStarSimulated.watchedFilms.length === 0) && (
                        <option value="">Obra-Prima (simule ≥{isDirectorsPage ? '80%' : '90%'})</option>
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
          GRADE PRINCIPAL DO ÁLBUM (#001 – #023)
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
      ) : filteredStars.length === 0 ? (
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
      ) : (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filteredStars.map((star) => (
            <WalkOfFameStickerCard
              key={star.id}
              star={star}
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
              onSelectProtagonist={handleGridSelectProtagonist}
              onSelect={handleGridSelect}
              onOpenTimeline={!isDirectorsPage ? handleGridOpenTimeline : undefined}
              onOpenDirectorVerdict={isDirectorsPage ? handleGridOpenDirectorVerdict : undefined}
            />
          ))}
        </div>
      )}

      {/* Legenda Oficial dos Marcos */}
      <footer className="rounded-2xl bg-zinc-950/70 border border-zinc-800/80 p-4 flex flex-wrap items-center justify-center gap-2.5 text-xs">
        <span className="text-zinc-500 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1">
          <Layers className="w-3.5 h-3.5" /> Acabamentos Oficiais:
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-300">
          🔒 <span className="font-mono text-zinc-400">0%–{isDirectorsPage ? '19' : '14'}%</span> Bloqueada
        </span>
        {(isDirectorsPage
          ? ['bronze', 'silver', 'gold', 'mythic', 'diamond']
          : ['bronze', 'silver', 'epic', 'gold', 'mythic', 'diamond']
        ).map((k) => {
          const t = isDirectorsPage
            ? getThemeForTier(k, true)
            : STICKER_TIER_THEMES[k] || DIRECTOR_TIER_THEMES[k];
          return (
            <span
              key={k}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border text-[11px] font-bold"
              style={{ borderColor: `${t.accentHex}55`, color: '#e4e4e7' }}
            >
              <span>{t.icon}</span>
              <span className="font-mono" style={{ color: t.accentHex }}>
                {t.pctHint}
              </span>
              <span>{t.label}</span>
            </span>
          );
        })}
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
                <strong className="text-white">Bryan Singer e Joss Whedon:</strong> Ambos acumulam denúncias sérias de abuso, assédio e criação de ambientes tóxicos nos bastidores, o que resultou no afastamento definitivo de grandes estúdios.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Ezra Miller e Jonathan Majors:</strong> Envolveram-se em episódios graves de prisões, agressões e condenações judiciais que tornam qualquer homenagem incompatível com a proposta deste espaço.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Jeremy Renner (Gavião Arqueiro / Clint Barton):</strong> Apesar de sua presença marcante nos Vingadores e de dois filmes indicados ao Oscar, as graves acusações de comportamento abusivo e ameaças surgidas entre 2019 e 2020 — somadas a novas denúncias recentes em 2025 — entram em conflito direto com os valores e o respeito exigidos para ganhar espaço permanente neste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Johnny Depp:</strong> O histórico de processos judiciais pesados e acusações de comportamento abusivo afastou a figura pública do carinho que eu tinha pelos personagens.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Michael Fassbender (Magneto jovem):</strong> Embora tenha entregado atuações intensas na saga X-Men e em dramas renomados, as graves denúncias de violência física e comportamento abusivo relatadas por sua ex-companheira — somadas a vídeos e reportagens resgatando essas acusações que voltaram a repercutir — vão contra o respeito e os valores exigidos para figurinha neste álbum.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Morgan Freeman:</strong> Foi alvo de diversos relatos públicos de assédio verbal e conduta inadequada em sets de filmagem e entrevistas.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Tom Cruise:</strong> Apesar do peso no cinema de ação, sua posição de liderança na Cientologia — organização cercada por denúncias graves de controle abusivo e ruptura familiar — vai contra os meus princípios.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Lee Byung-hun:</strong> Protagonizou um escândalo público de infidelidade enquanto sua esposa estava grávida, atitude que rompe com os valores pessoais desta coleção.
              </li>
              <li className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 p-3">
                <strong className="text-white">Charlie Chaplin:</strong> Apesar de sua importância histórica inegável em clássicos como Tempos Modernos, seu histórico pessoal de relacionamentos com adolescentes e escândalos da época não condiz com o espaço de admiração pessoal deste álbum.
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
        onStick={isSimGridActive ? undefined : handleStick}
        onUnstick={isSimGridActive ? undefined : handleUnstick}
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
        pack={activePackModal}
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
