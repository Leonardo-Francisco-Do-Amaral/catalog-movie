import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Dna,
  Sparkles,
  FlaskConical,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Calendar,
  Globe,
  Film,
  Tag,
  Zap,
  Crown,
  Search,
  RefreshCw,
  X,
  AlertTriangle,
  BookOpen,
  Dices,
  Lock,
  CalendarClock,
  Pin,
  Unlock,
  Star,
  CheckCircle2,
} from 'lucide-react';
import ChimeraTargetPickerModal from '../components/ChimeraTargetPickerModal';
import { API_BASE_URL } from '../utils/apiConfig';
import { triggerXPGainToast, dispatchXpStatusUpdate } from '../utils/xpSystem';
import { dispatchHarlequinWorldEvent, dispatchHarlequinProfileSync } from '../utils/harlequinEvents';
import { getCycle15CountdownLabel, formatCycleKeyLabel } from '../utils/cycleCountdown';
import {
  playChimeraJackpotTickSound,
  playChimeraJackpotFanfareSound,
  playChimeraAwakenSound,
  playChimeraRunePickSound,
  playChimeraTarotFlipSound,
} from '../utils/trophyAudio';
import ChimeraForgeRitual, { TarotCardShowcaseModal } from '../components/ChimeraForgeRitual';
import PowerHelpButton from '../components/PowerHelpButton';
import {
  TAROT_BACK_IMAGE,
  TAROT_ARCANAS_LIST,
  getRuneTarotMeta,
} from '../utils/chimeraTarotCatalog';
import ChimeraAwakenCeremony from '../components/ChimeraAwakenCeremony';
import { ALL_CINEMA_CLASSES } from '../utils/analyticsEngine';
import {
  POWER_TIER_META,
  getClassPowers,
  getEquippedClassId,
  dispatchClassPowerSync,
} from '../utils/classPowersCatalog';

const LAB_D20_MODES = [
  { id: 'auto', label: '🎲 Rolagem Real (1–20)' },
  { id: 'nightmare', label: '💀 Forçar D20 Baixo (1–4 Difícil)' },
  { id: 'hard', label: '🔥 Forçar D20 Médio-Baixo (5–9)' },
  { id: 'blessed', label: '🌟 Forçar D20 Alto (17–20)' },
];

function dispatchChimeraSync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cine-chimera-sync', { detail: { source: 'chimera-page' } }));
  }
}

function ChimeraCycleRestDisplay({ cycleKey = '' }) {
  const spores = [
    { symbol: '🧬', pos: 'top-3 left-6', delay: '0s', size: 'text-sm text-emerald-300' },
    { symbol: '✨', pos: 'top-6 right-5', delay: '0.45s', size: 'text-xs text-amber-300' },
    { symbol: '🔮', pos: 'bottom-7 left-4', delay: '0.9s', size: 'text-xs text-teal-200' },
    { symbol: '🎲', pos: 'bottom-4 right-6', delay: '1.35s', size: 'text-xs text-amber-200' },
    { symbol: '⭐', pos: 'top-1/2 -left-1 -translate-y-1/2', delay: '0.6s', size: 'text-xs text-emerald-200' },
    { symbol: '⚗️', pos: 'top-1/2 -right-1 -translate-y-1/2', delay: '1.1s', size: 'text-xs text-teal-300' },
  ];

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-1">
      <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center">
        <div className="bingo-sanctum-aura pointer-events-none absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.32)_0%,rgba(245,158,11,0.14)_48%,transparent_74%)]" />

        <svg
          viewBox="0 0 200 200"
          className="bingo-sanctum-orbit pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="none"
            stroke="rgba(52, 211, 153, 0.42)"
            strokeWidth="1.5"
            strokeDasharray="7 7"
          />
          <circle cx="100" cy="8" r="3" fill="#6ee7b7" />
          <circle cx="192" cy="100" r="2.5" fill="#fde68a" />
          <circle cx="100" cy="192" r="3" fill="#6ee7b7" />
          <circle cx="8" cy="100" r="2.5" fill="#fde68a" />
        </svg>

        <div className="bingo-sanctum-orbit-reverse pointer-events-none absolute inset-5 rounded-full border border-dashed border-amber-400/40 shadow-[inset_0_0_24px_rgba(16,185,129,0.16)]" />

        {spores.map((sp, idx) => (
          <span
            key={idx}
            style={{ animationDelay: sp.delay }}
            className={`bingo-sanctum-sparkle pointer-events-none absolute ${sp.pos} ${sp.size} select-none`}
          >
            {sp.symbol}
          </span>
        ))}

        {/* Frasco Alquímico Selado com Hélice DNA Adormecida */}
        <div className="bingo-sanctum-grimoire-float relative z-10 w-32 h-32 flex items-center justify-center">
          <svg viewBox="0 0 140 140" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="chimFlaskGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef3c7" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <radialGradient id="chimGlassGlow" cx="45%" cy="55%" r="55%">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.48" />
                <stop offset="65%" stopColor="#065f46" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#042f2e" stopOpacity="0.96" />
              </radialGradient>
            </defs>

            {/* Tampa hermética dourada */}
            <rect x="55" y="18" width="30" height="11" rx="4" fill="url(#chimFlaskGold)" stroke="#451a03" strokeWidth="1.5" />
            <rect x="51" y="28" width="38" height="9" rx="3" fill="#0f766e" stroke="url(#chimFlaskGold)" strokeWidth="1.8" />

            {/* Corpo de cristal alquímico */}
            <path
              d="M58 37 L58 53 L32 95 C27 104 33 118 45 118 L95 118 C107 118 113 104 108 95 L82 53 L82 37 Z"
              fill="url(#chimGlassGlow)"
              stroke="url(#chimFlaskGold)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Poção estabilizada no fundo */}
            <path
              d="M39 92 Q70 84 101 92 L106 100 C108 108 102 115 94 115 L46 115 C38 115 32 108 34 100 Z"
              fill="rgba(16, 185, 129, 0.38)"
            />

            {/* Fita dupla de DNA em repouso */}
            <path
              d="M58 64 C78 72, 62 84, 82 94"
              fill="none"
              stroke="#fde68a"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M82 64 C62 72, 78 84, 58 94"
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <line x1="63" y1="69" x2="77" y2="69" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />
            <line x1="63" y1="79" x2="77" y2="79" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />
            <line x1="63" y1="89" x2="77" y2="89" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />

            {/* Selo central de lacre */}
            <circle cx="70" cy="105" r="8" fill="#064e3b" stroke="url(#chimFlaskGold)" strokeWidth="1.6" />
            <path
              d="M70 100 L71.6 103.3 L75.2 103.8 L72.6 106.3 L73.2 109.9 L70 108.2 L66.8 109.9 L67.4 106.3 L64.8 103.8 L68.4 103.3 Z"
              fill="#fef3c7"
            />
          </svg>

          <span className="absolute -top-1 -right-2 px-2 py-0.5 rounded-full text-[9.5px] font-black bg-gradient-to-r from-emerald-400 to-teal-300 text-zinc-950 border border-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.55)]">
            ⚗️ SELADA
          </span>
        </div>
      </div>

      <div className="px-3.5 py-1 rounded-full bg-emerald-950/75 border border-emerald-400/45 text-[10.5px] font-black uppercase tracking-widest text-emerald-200 shadow-inner">
        🧬 Forja de Quimeras • {formatCycleKeyLabel(cycleKey, { short: true, fallback: 'Ciclo Atual' })} • Em Repouso
      </div>
    </div>
  );
}

export default function ChimeraPage({
  onXpStatusChange = () => {},
  onOpenAddMovieForChimera = () => {},
  onStatusLoaded = () => {},
}) {
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoBanner, setInfoBanner] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [classPowerWallet, setClassPowerWallet] = useState(null);
  const [equippedClassId, setEquippedClassId] = useState(() => getEquippedClassId());
  const [selectedPowerChimeraId, setSelectedPowerChimeraId] = useState('');
  const [selectedPowerChoice, setSelectedPowerChoice] = useState('');
  const [actingClassPower, setActingClassPower] = useState(false);
  const [bazaarProfile, setBazaarProfile] = useState(null);
  const [actingBazaarPower, setActingBazaarPower] = useState(false);
  const [jackpotPickerChimeraId, setJackpotPickerChimeraId] = useState(null);

  // Cena D20 + Mesa das Cartas de Tarô Roguelike
  const [labD20Mode, setLabD20Mode] = useState('auto');
  const [labForceLegendary, setLabForceLegendary] = useState(false);
  const [showRuneCodex, setShowRuneCodex] = useState(false);
  const [codexViewMode, setCodexViewMode] = useState('rarity'); // 'rarity' | 'arcana'
  const [codexSelectedArcana, setCodexSelectedArcana] = useState('all');
  const [codexRevealAll, setCodexRevealAll] = useState(false);
  const [activeRitualContract, setActiveRitualContract] = useState(null);
  const [runeBusy, setRuneBusy] = useState(false);
  const [inspectedTarotRune, setInspectedTarotRune] = useState(null);

  // Modo Lab oculto por padrão (revelado via Alt+L ou duplo clique no selo Ciclo 15 Dias)
  const [showLabTools, setShowLabTools] = useState(() => {
    try {
      return window.localStorage.getItem('chimera_show_lab') === '1';
    } catch {
      return false;
    }
  });

  const toggleLabTools = useCallback((forcedNext) => {
    setShowLabTools((prev) => {
      const next = typeof forcedNext === 'boolean' ? forcedNext : !prev;
      try {
        window.localStorage.setItem('chimera_show_lab', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (!next) {
        setLabD20Mode('auto');
        setLabForceLegendary(false);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLabTools();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleLabTools]);

  // Cerimônia de Despertar & Colheita Dourada
  const [awakenContract, setAwakenContract] = useState(null);
  const [awakenRevealStep, setAwakenRevealStep] = useState(0);
  const [awakenClaiming, setAwakenClaiming] = useState(false);
  const [awakenClaimResult, setAwakenClaimResult] = useState(null);
  const [expandedTagsByChimera, setExpandedTagsByChimera] = useState({});
  const [expandedCountriesByChimera, setExpandedCountriesByChimera] = useState({});
  const [oracleBusyByChimera, setOracleBusyByChimera] = useState({});
  const [pinBusyChimeraId, setPinBusyChimeraId] = useState(null);
  const [pickerContract, setPickerContract] = useState(null);

  const timersRef = useRef([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  const applyServerStatus = useCallback(
    (data, xpStatus = null) => {
      if (data) {
        setStatusData(data);
        setActiveRitualContract((prev) => {
          if (!prev) return null;
          const stillActive = (data.activeChimeras || []).find((c) => Number(c.id) === Number(prev.id));
          return stillActive || null;
        });
        onStatusLoaded(data);
      }
      if (xpStatus) {
        onXpStatusChange(xpStatus);
        dispatchXpStatusUpdate(xpStatus);
      }
      dispatchChimeraSync();
    },
    [onStatusLoaded, onXpStatusChange]
  );

  const fetchStatus = useCallback(async () => {
    try {
      setErrorMsg('');
      const res = await axios.get(`${API_BASE_URL}/chimeras/status`, {
        params: { lab: showLabTools ? '1' : '0' },
      });
      if (res.data?.success && res.data?.data) {
        const nextData = res.data.data;
        setStatusData(nextData);
        setActiveRitualContract((prev) => {
          if (!prev) return null;
          const stillActive = (nextData.activeChimeras || []).find((c) => Number(c.id) === Number(prev.id));
          return stillActive || null;
        });
        onStatusLoaded(nextData);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao carregar a Quimera Cinéfila.');
    } finally {
      setLoading(false);
    }
  }, [onStatusLoaded, showLabTools]);

  const fetchClassPowerWallet = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/class-powers/status`);
      if (res.data?.success) {
        setClassPowerWallet(res.data.data);
      }
    } catch {
      // ignore wallet fetch error
    }
  }, []);

  const fetchBazaarProfile = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/guild-bazaar/status`);
      if (res.data?.success && res.data?.data) {
        setBazaarProfile(res.data.data);
      }
    } catch {
      // ignore bazaar profile fetch error
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchClassPowerWallet();
    fetchBazaarProfile();
  }, [fetchStatus, fetchClassPowerWallet, fetchBazaarProfile]);

  useEffect(() => {
    const onExternalSync = (e) => {
      if (e?.detail?.source === 'chimera-page') return;
      fetchStatus();
      fetchClassPowerWallet();
    };
    const onClassPowerSync = () => {
      setEquippedClassId(getEquippedClassId());
      setSelectedPowerChoice('');
      fetchClassPowerWallet();
    };
    const onProfileSync = (ev) => {
      if (ev?.detail) {
        setBazaarProfile(ev.detail);
      } else {
        fetchBazaarProfile();
      }
    };
    window.addEventListener('cine-chimera-sync', onExternalSync);
    window.addEventListener('cine-class-power-sync', onClassPowerSync);
    window.addEventListener('cine-harlequin-profile-sync', onProfileSync);
    return () => {
      window.removeEventListener('cine-chimera-sync', onExternalSync);
      window.removeEventListener('cine-class-power-sync', onClassPowerSync);
      window.removeEventListener('cine-harlequin-profile-sync', onProfileSync);
    };
  }, [fetchStatus, fetchClassPowerWallet, fetchBazaarProfile]);

  const handleUseChimeraBazaarPower = async (chimeraId, action, category = null) => {
    if ((!chimeraId && action !== 'arm_amulet') || actingBazaarPower || actionBusy) return;
    setActingBazaarPower(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/bazaar-power`, {
        chimeraId: chimeraId || null,
        action,
        category,
      });
      if (res.data?.success) {
        if (res.data.chimera && Number(activeRitualContract?.id) === Number(chimeraId)) {
          setActiveRitualContract(res.data.chimera);
        }
        if (res.data.data) {
          applyServerStatus(res.data.data);
        }
        if (res.data.bazaarStatus) {
          setBazaarProfile(res.data.bazaarStatus);
          dispatchHarlequinProfileSync(res.data.bazaarStatus);
        }
        setJackpotPickerChimeraId(null);
        setInfoBanner(res.data.message || '⚡ Poder do Bazar aplicado na Quimera!');
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.error || err?.message || 'Erro ao aplicar Poder do Bazar na Quimera.'
      );
    } finally {
      setActingBazaarPower(false);
    }
  };

  const handleForgeChimera = async () => {
    if (actionBusy || activeRitualContract) return;
    clearAllTimers();
    setErrorMsg('');
    setActionBusy(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/forge`, {
        ritualStyle: 'rogue_runes',
        labD20Mode: showLabTools ? labD20Mode : 'auto',
        labForceLegendary: showLabTools ? labForceLegendary : false,
        labMode: Boolean(showLabTools),
      });
      const forged = res.data?.forged || null;
      const nextData = res.data?.data || null;
      if (forged) {
        setActiveRitualContract(forged);
        dispatchHarlequinWorldEvent('chimera_forged', { chimera: forged });
      }
      if (nextData) {
        applyServerStatus(nextData);
      } else {
        fetchStatus();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Não foi possível forjar uma nova Quimera.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSelectFateRune = async (chimeraId, runeId) => {
    if (runeBusy || !chimeraId || !runeId) return;
    setRuneBusy(true);
    setErrorMsg('');
    playChimeraTarotFlipSound('common');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/pick-rune`, { chimeraId, runeId });
      const recipeAfter = res.data?.chimera?.recipe;
      const pickedRune =
        recipeAfter?.fateRunes?.find((r) => r.id === runeId) || recipeAfter?.chosenFateRune;

      if (res.data?.bazaarStatus) {
        setBazaarProfile(res.data.bazaarStatus);
        dispatchHarlequinProfileSync(res.data.bazaarStatus);
      }

      if (res.data?.chimera?.status === 'discarded') {
        if (Number(activeRitualContract?.id) === Number(chimeraId)) {
          clearAllTimers();
          setActiveRitualContract(null);
        }
        if (pickedRune) {
          setInspectedTarotRune(pickedRune);
        }
        setInfoBanner(
          `🤪 Capricho do Louco ativado! Quimera #${chimeraId} auto-declinada e +1 Ficha de Forja entregue!`
        );
      } else if (res.data?.chimera && Number(activeRitualContract?.id) === Number(chimeraId)) {
        setActiveRitualContract(res.data.chimera);
        if (pickedRune?.blockedByAmulet) {
          setInspectedTarotRune(pickedRune);
          setInfoBanner(
            `🛡️ Escudo do Arlequim estilhaçou! A maldição "${pickedRune.runeName}" foi 100% anulada e você ganhou +1 escolha limpa!`
          );
        }
      } else if (pickedRune) {
        setInspectedTarotRune(pickedRune);
        setInfoBanner(
          pickedRune.blockedByAmulet
            ? `🛡️ Escudo do Arlequim estilhaçou e bloqueou "${pickedRune.runeName}" na Quimera #${chimeraId}!`
            : `🔮 Carta de Tarô "${pickedRune.icon || '✨'} ${pickedRune.runeName}" selada na Quimera #${chimeraId}!`
        );
      }
      if (res.data?.data) {
        applyServerStatus(res.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao selar Carta de Tarô.');
    } finally {
      setRuneBusy(false);
    }
  };

  const handleApplyPillarAction = async (chimeraId, pillar, actionType) => {
    if (actionBusy || !chimeraId || !pillar || !actionType) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/pillar-action`, {
        chimeraId,
        pillar,
        actionType,
      });
      playChimeraRunePickSound(actionType === 'transmute' ? 'rare' : 'common');
      if (res.data?.chimera && activeRitualContract?.id === chimeraId) {
        setActiveRitualContract(res.data.chimera);
      }
      if (res.data?.data) {
        applyServerStatus(res.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao aplicar poder de categoria.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleFinishRitual = () => {
    clearAllTimers();
    setActiveRitualContract(null);
    fetchStatus();
  };

  const handleDeclineChimera = async (chimeraId) => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/decline`, { chimeraId });
      if (Number(activeRitualContract?.id) === Number(chimeraId)) {
        clearAllTimers();
        setActiveRitualContract(null);
        setInspectedTarotRune(null);
      }
      applyServerStatus(res.data?.data);
      setInfoBanner(`🪶 Quimera #${chimeraId} declinada! +1 Ficha de Forja estornada.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao declinar Quimera.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDiscardChimera = async (chimeraId) => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/discard`, { chimeraId });
      if (Number(activeRitualContract?.id) === Number(chimeraId)) {
        clearAllTimers();
        setActiveRitualContract(null);
        setInspectedTarotRune(null);
      }
      applyServerStatus(res.data?.data);
      setInfoBanner(`🗑️ Quimera #${chimeraId} deletada no Laboratório.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao descartar Quimera.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRefreshChimeraSuggestions = async (chimeraId, mode = 'balanced') => {
    if (!chimeraId || oracleBusyByChimera[chimeraId]) return;
    setOracleBusyByChimera((prev) => ({ ...prev, [chimeraId]: mode }));
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/refresh-suggestions`, {
        chimeraId,
        mode,
      });
      if (res.data?.data) {
        applyServerStatus(res.data.data);
      }
      window.dispatchEvent(new CustomEvent('cine-chimera-sync'));
      const modeLabel =
        mode === 'taste'
          ? 'Melhor p/ Seu Gosto'
          : mode === 'synergy'
            ? 'Máximo Combo (Álbum + Missões)'
            : mode === 'hidden_gem'
              ? 'Joias Escondidas'
              : 'Equilibrado';
      setInfoBanner(`🧠 Oráculo atualizou apenas os filmes da Quimera #${chimeraId} (${modeLabel}) sem alterar os pilares!`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao recalcular sugestões da Quimera.');
    } finally {
      setOracleBusyByChimera((prev) => {
        const next = { ...prev };
        delete next[chimeraId];
        return next;
      });
    }
  };

  const handlePinChimeraTarget = async (chimeraId, target) => {
    if (!chimeraId || !target?.title) return;
    setPinBusyChimeraId(chimeraId);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/pin-target`, {
        chimeraId,
        target,
      });
      if (res.data?.data) {
        applyServerStatus(res.data.data);
      }
      window.dispatchEvent(new CustomEvent('cine-chimera-sync'));
      setInfoBanner(`📌 "${target.title}" travado como alvo da Quimera #${chimeraId} e enviado para a aba Principal!`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao travar filme como alvo da Quimera.');
      throw err;
    } finally {
      setPinBusyChimeraId(null);
    }
  };

  const handleUnpinChimeraTarget = async (chimeraId) => {
    if (!chimeraId || pinBusyChimeraId === chimeraId) return;
    setPinBusyChimeraId(chimeraId);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/unpin-target`, { chimeraId });
      if (res.data?.data) {
        applyServerStatus(res.data.data);
      }
      window.dispatchEvent(new CustomEvent('cine-chimera-sync'));
      setInfoBanner(`🔓 Alvo da Quimera #${chimeraId} destravado.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao destravar filme alvo.');
    } finally {
      setPinBusyChimeraId(null);
    }
  };

  const handleStartAwakenCeremony = (contract) => {
    if (!contract || awakenClaiming) return;
    clearAllTimers();
    setAwakenContract(contract);
    setAwakenClaimResult(null);
    setAwakenRevealStep(0);

    const details = contract.matchDetails || {};
    const stepDelays = [320, 680, 1040, 1400, 1800];
    stepDelays.forEach((ms, idx) => {
      const id = setTimeout(() => {
        setAwakenRevealStep(idx + 1);
        const hitFlags = [
          details.hitJackpotYear,
          details.hitJackpotCountry,
          details.hitJackpotGenre,
          details.hitJackpotTag,
          details.hitSpecialBonus,
        ];
        if (hitFlags[idx]) {
          playChimeraJackpotTickSound(idx);
        }
      }, ms);
      timersRef.current.push(id);
    });

    const finaleId = setTimeout(() => {
      playChimeraAwakenSound(details.jackpotsHitCount || 0);
    }, 1920);
    timersRef.current.push(finaleId);
  };

  const handleConfirmClaimXp = async () => {
    if (!awakenContract || awakenClaiming) return;
    setAwakenClaiming(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/claim`, {
        chimeraId: awakenContract.id,
      });
      setAwakenClaimResult(res.data);
      if (res.data?.xpGain) {
        triggerXPGainToast(res.data.xpGain, res.data.xpStatus);
      }
      applyServerStatus(res.data?.data, res.data?.xpStatus);
      window.dispatchEvent(new CustomEvent('cine-bingo-sync'));
      if (res.data?.bazaarStatus) {
        dispatchHarlequinProfileSync(res.data.bazaarStatus);
      }
      const gainedGold = Number(res.data?.claimed?.goldAwarded || 0);
      if (gainedGold > 0) {
        setInfoBanner(`🪙 +${gainedGold} Moedas de Ouro depositadas direto no Bazar do Arlequim!`);
      }
      playChimeraJackpotFanfareSound(res.data?.claimed?.matchDetails?.jackpotsHitCount || 0);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao colher o XP da Quimera.');
    } finally {
      setAwakenClaiming(false);
    }
  };

  const handleCloseAwakenModal = () => {
    clearAllTimers();
    setAwakenContract(null);
    setAwakenClaimResult(null);
    setAwakenRevealStep(0);
  };

  const handleLabGrantChip = async (chipType = 'forge') => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const normalizedType = chipType === 'decline' ? 'decline' : chipType === 'slot' ? 'slot' : 'forge';
      const res = await axios.post(`${API_BASE_URL}/chimeras/lab/grant-chip`, {
        amount: 1,
        type: normalizedType,
      });
      applyServerStatus(res.data?.data);
      if (normalizedType === 'slot') {
        setInfoBanner('🧬 +2 Slots extras de Quimera ativados no Lab!');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao recarregar ficha no Lab.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLabSimulateMatch = async (chimeraId, mode) => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/lab/simulate-match`, {
        chimeraId,
        mode,
      });
      if (Number(activeRitualContract?.id) === Number(chimeraId)) {
        clearAllTimers();
        setActiveRitualContract(null);
      }
      applyServerStatus(res.data?.data);
      playChimeraJackpotTickSound(mode === 'full_jackpot' ? 3 : 1);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao simular captura no Lab.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLabReset = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/lab/reset`);
      clearAllTimers();
      setActiveRitualContract(null);
      setInspectedTarotRune(null);
      applyServerStatus(res.data?.data, res.data?.xpStatus);
      setInfoBanner('🧪 Laboratório resetado com sucesso!');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Erro ao resetar Quimeras no Lab.');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
          Aquecendo a Forja da Quimera Cinéfila...
        </span>
      </div>
    );
  }

  const wallet = statusData?.wallet || {
    chipsRemaining: 0,
    weeklyAllowance: 2,
    maxChipsBank: 8,
    cycleDays: 15,
    declineChipsRemaining: 0,
    maxDeclineBank: 2,
    nextBlessedRolls: 0,
    chipsUsedThisWeek: 0,
    nextResetLabel: 'Dias 1 e 15 do mês (Brasília)',
  };
  const maxChipsBank = Number(wallet.maxChipsBank || 8);
  const maxDeclineBank = Number(wallet.maxDeclineBank || 2);
  const baseActiveLimit = Number(statusData?.baseActiveLimit ?? 2);
  const labActiveLimit = Number(statusData?.labActiveLimit ?? statusData?.activeLimit ?? baseActiveLimit);
  const activeLimit = showLabTools ? labActiveLimit : baseActiveLimit;
  const readyChimeras = statusData?.readyChimeras || [];
  const activeChimeras = statusData?.activeChimeras || [];
  const claimedHistory = statusData?.claimedHistory || [];
  const xpSummary = statusData?.xpSummary || { claimedCount: 0, totalXp: 0, totalJackpotsHit: 0 };
  const runeCatalog = statusData?.runeCatalog || [];
  const tarotCountsById = statusData?.tarotCardStats?.countsById || {};
  const totalTarotDrawn = Number(statusData?.tarotCardStats?.totalDrawn || 0);
  const discoveredTarotCount = runeCatalog.filter(
    (r) => Number(tarotCountsById[r.id] || 0) > 0
  ).length;
  const slotsUsed = activeChimeras.length + readyChimeras.length;

  const activePowerClass =
    ALL_CINEMA_CLASSES.find((c) => c.id === equippedClassId) || ALL_CINEMA_CLASSES[0];
  const activePowerSpec = getClassPowers(activePowerClass?.id)?.powers?.chimera;
  const activePowerTier =
    POWER_TIER_META[activePowerSpec?.tier] || POWER_TIER_META.support;
  const chimeraPowerCharges = Number(classPowerWallet?.chimeraCharges ?? 0);
  const maxChimeraPowerCharges = Number(classPowerWallet?.maxChimeraCharges ?? 2);
  const targetPowerChimeraId =
    selectedPowerChimeraId && activeChimeras.some((c) => Number(c.id) === Number(selectedPowerChimeraId))
      ? Number(selectedPowerChimeraId)
      : activeChimeras[0]?.id
        ? Number(activeChimeras[0].id)
        : undefined;

  const chimeraChoiceOptions = (() => {
    const req = activePowerSpec?.requiresChoice;
    if (!req) return [];
    if (req === 'country_block') {
      return (statusData?.classPowerOptions?.countries || []).map((c) => ({
        value: c.iso,
        label: `${c.name} (${c.blockLabel})`,
      }));
    }
    if (req === 'genre') {
      return (statusData?.classPowerOptions?.genres || []).map((g) => ({
        value: g,
        label: g,
      }));
    }
    if (req === 'tag') {
      return (statusData?.classPowerOptions?.tags || []).map((t) => ({
        value: t,
        label: t,
      }));
    }
    if (req === 'pillar') {
      return [
        { value: 'year', label: '📅 Ano' },
        { value: 'country', label: '🌍 País / Bloco' },
        { value: 'genre', label: '🎭 Gênero' },
        { value: 'tag', label: '🏷️ Tag' },
      ];
    }
    return [];
  })();

  const handleActivateChimeraClassPower = async () => {
    if (!activePowerClass || actingClassPower || actionBusy) return;
    if (!targetPowerChimeraId) {
      setErrorMsg('Forje uma Quimera ativa primeiro antes de aplicar o poder de classe.');
      return;
    }
    if (activePowerSpec?.requiresChoice && !selectedPowerChoice) {
      setErrorMsg('Escolha a opção do poder no seletor antes de ativar.');
      return;
    }
    setActingClassPower(true);
    setErrorMsg('');
    setInfoBanner('');
    try {
      const res = await axios.post(`${API_BASE_URL}/chimeras/class-power`, {
        classId: activePowerClass.id,
        chimeraId: targetPowerChimeraId,
        choiceValue: activePowerSpec?.requiresChoice ? selectedPowerChoice : undefined,
      });
      if (res.data?.success && res.data?.data) {
        const payload = res.data.data;
        if (payload.chimera && Number(activeRitualContract?.id) === Number(targetPowerChimeraId)) {
          setActiveRitualContract(payload.chimera);
        }
        if (payload.data) applyServerStatus(payload.data);
        if (payload.classWallet) setClassPowerWallet(payload.classWallet);
        setInfoBanner(payload.message || 'Poder da classe ativado na Quimera!');
        setSelectedPowerChoice('');
        dispatchClassPowerSync();
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || err?.message || 'Erro ao ativar poder na Quimera.');
    } finally {
      setActingClassPower(false);
    }
  };

  const handleLabGrantClassPower = async () => {
    if (actingClassPower || actionBusy) return;
    setActingClassPower(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/class-powers/lab/grant`, {
        mode: 'chimera',
      });
      if (res.data?.success && res.data?.data) {
        setClassPowerWallet(res.data.data);
        setInfoBanner('⚡ +1 Carga de Poder da Classe (Quimera) adicionada no Lab!');
        dispatchClassPowerSync();
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || err?.message || 'Erro ao conceder carga de classe.');
    } finally {
      setActingClassPower(false);
    }
  };
  const ritualInProgress = Boolean(activeRitualContract);
  const canForge = wallet.chipsRemaining > 0 && slotsUsed < activeLimit && !ritualInProgress;
  const isChimeraCycleExhausted =
    !ritualInProgress && slotsUsed === 0 && Number(wallet.chipsRemaining || 0) <= 0;
  const nextChimeraCountdownLabel = isChimeraCycleExhausted ? getCycle15CountdownLabel() : null;

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-6 pb-16">
      {/* Cabeçalho Alquímico + KPIs */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-zinc-950 via-emerald-950/25 to-amber-950/20 p-5 sm:p-7 shadow-[0_0_50px_rgba(16,185,129,0.12)]">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              {showLabTools ? (
                <button
                  type="button"
                  onClick={() => toggleLabTools(false)}
                  title="Clique para ocultar ferramentas de Laboratório (atalho: Alt+L)"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 text-[10px] font-black uppercase tracking-widest cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-cyan-300" />
                  Modo Lab Ativo • Ocultar
                </button>
              ) : (
                <span
                  onDoubleClick={() => toggleLabTools(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-black uppercase tracking-widest select-none"
                >
                  <Dna className="w-3.5 h-3.5" />
                  Dias 1 e 15 • {wallet.weeklyAllowance || 2} Fichas (máx. {maxChipsBank}) •{' '}
                  {wallet.declineChipsRemaining ?? 0} Declínio{(wallet.declineChipsRemaining ?? 0) === 1 ? '' : 's'}{' '}
                  disp. (máx. {maxDeclineBank})
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider ${
                  wallet.nextRewardMode === 'gold'
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                    : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                }`}
                title="As forjas alternam automaticamente entre Quimera de XP e Quimera de Ouro do Bazar."
              >
                {wallet.nextRewardMode === 'gold'
                  ? '🪙 Próxima Forja: Quimera de Ouro'
                  : '⚡ Próxima Forja: Quimera de XP'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[10px] font-bold">
                ⏳ Recarga: {wallet.nextResetLabel}
              </span>
              {(wallet.nextBlessedRolls || 0) > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-300/60 text-cyan-100 text-[10px] font-black animate-pulse">
                  ✨ Bênção D20 Ativa (Próx. Forja 14–20!)
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white flex items-center gap-3">
              <span>🧬 Quimera Cinéfila</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300/90 leading-relaxed">
              Sorteie uma criatura cinematográfica única combinando{' '}
              <strong className="text-emerald-300">Época</strong>,{' '}
              <strong className="text-sky-300">Bloco Regional</strong>,{' '}
              <strong className="text-purple-300">2 Gêneros</strong> e{' '}
              <strong className="text-amber-300">5 Tags Temáticas</strong>, mais 1 de{' '}
              <strong className="text-purple-200">5 Cartas de Tarô ocultas na Mesa</strong> ({runeCatalog.length || 49} no Códice!). As forjas alternam entre{' '}
              <strong className="text-emerald-300">Quimeras de XP</strong> e{' '}
              <strong className="text-amber-300">Quimeras de Ouro 🪙</strong>. Cumpra{' '}
              <strong className="text-white">1 de cada critério</strong> para ganhar o espólio Base e empilhe{' '}
              <strong className="text-amber-300">Jackpots independentes</strong>!
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-zinc-950/80 border border-emerald-500/30 px-3 py-2.5 text-center">
              <div className="text-[10px] uppercase font-black tracking-wider text-emerald-300/80">
                Fichas (1º/15)
              </div>
              <div className="text-xl font-black font-mono text-emerald-300 mt-0.5">
                {wallet.chipsRemaining}
                <span className="text-xs text-zinc-500">/{maxChipsBank}</span>
              </div>
            </div>
            <div
              title={`Ganha +1 Declínio nos dias 1 e 15 do mês (acumula até ${maxDeclineBank}). Declinar devolve +1 Ficha de Forja!`}
              className="rounded-2xl bg-zinc-950/80 border border-sky-500/30 px-3 py-2.5 text-center"
            >
              <div className="text-[10px] uppercase font-black tracking-wider text-sky-300/80">
                Declínios
              </div>
              <div className="text-xl font-black font-mono text-sky-300 mt-0.5">
                {wallet.declineChipsRemaining ?? 0}
                <span className="text-xs text-zinc-500">/{maxDeclineBank}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800 px-3 py-2.5 text-center">
              <div className="text-[10px] uppercase font-black tracking-wider text-zinc-400">Slots Ativos</div>
              <div className="text-xl font-black font-mono text-white mt-0.5">
                {slotsUsed}
                <span className="text-xs text-zinc-500">/{activeLimit}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-zinc-950/80 border border-amber-500/30 px-3 py-2.5 text-center">
              <div className="text-[10px] uppercase font-black tracking-wider text-amber-300/80">Jackpots</div>
              <div className="text-xl font-black font-mono text-amber-300 mt-0.5">
                {xpSummary.totalJackpotsHit || 0}
              </div>
            </div>
            <div className="rounded-2xl bg-zinc-950/80 border border-purple-500/30 px-3 py-2.5 text-center col-span-2 sm:col-span-1">
              <div className="text-[10px] uppercase font-black tracking-wider text-purple-300/80">XP Colhido</div>
              <div className="text-xl font-black font-mono text-purple-300 mt-0.5">
                +{(xpSummary.totalXp || 0).toLocaleString('pt-BR')}
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Ação: Botão Forjar + Toggle Modo Lab */}
        <div className="relative mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleForgeChimera}
              disabled={!canForge || actionBusy}
              className={`inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider transition-all cursor-pointer ${
                canForge && !actionBusy
                  ? 'bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 text-zinc-950 shadow-[0_0_28px_rgba(16,185,129,0.4)] hover:scale-[1.02] active:scale-[0.98]'
                  : 'bg-zinc-900 text-zinc-500 border border-zinc-800 cursor-not-allowed'
              }`}
            >
              <Dices className={`w-4 h-4 ${ritualInProgress ? 'animate-spin' : ''}`} />
              {ritualInProgress
                ? 'Dado D20 em Jogo...'
                : isChimeraCycleExhausted
                ? `🔒 Recarrega ${wallet.nextResetLabel}`
                : wallet.chipsRemaining <= 0
                ? 'Fichas de Forja Esgotadas'
                : slotsUsed >= activeLimit
                ? `Limite de ${activeLimit} Slots Ativos`
                : wallet.nextRewardMode === 'gold'
                ? '🪙 Lançar D20 • Quimera de Ouro'
                : '🎲 Lançar D20 • Quimera de XP'}
            </button>

            <button
              type="button"
              onClick={() => onOpenAddMovieForChimera({})}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-amber-400" />
              Catalogar Filme Manualmente
            </button>

            <button
              type="button"
              onClick={() => setShowRuneCodex(true)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-purple-950/50 hover:bg-purple-900/60 border border-purple-400/40 text-purple-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-purple-300" />
              Códice das {runeCatalog.length || 49} Cartas de Tarô ({discoveredTarotCount}/{runeCatalog.length || 49})
            </button>
          </div>
        </div>

        {/* Painel Lab Expansível (Calibração do Dado D20 + Cartas Lendárias + Simulações) */}
        {showLabTools && (
          <div className="relative mt-4 rounded-2xl border border-cyan-500/35 bg-cyan-950/20 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-cyan-100">
                <FlaskConical className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  <strong>Sandbox Lab:</strong> Force o D20 baixo (Pesadelo 1–4) ou alto (Bênção 17–20), garanta
                  Cartas de Tarô Lendárias na mesa e simule capturas douradas à vontade!
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLabGrantChip('forge')}
                  disabled={actionBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  +1 Ficha Lab
                </button>
                <button
                  type="button"
                  onClick={() => handleLabGrantChip('decline')}
                  disabled={actionBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  +1 Declínio Lab
                </button>
                <button
                  type="button"
                  onClick={handleLabGrantClassPower}
                  disabled={actionBusy || actingClassPower}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  title="Adicionar +1 carga de Poder de Classe para a Quimera"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  +1 Poder Classe
                </button>
                <button
                  type="button"
                  onClick={() => handleLabGrantChip('slot')}
                  disabled={actionBusy || Number(wallet?.labExtraSlots || 0) >= 8}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  title={`Liberar +2 Slots extras de Quimera no Lab (bônus atual: +${Number(wallet?.labExtraSlots || 0)}/8)`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {Number(wallet?.labExtraSlots || 0) >= 8
                    ? 'Slots Lab Máx (+8)'
                    : `+2 Slots Lab${Number(wallet?.labExtraSlots || 0) > 0 ? ` (+${Number(wallet?.labExtraSlots || 0)})` : ''}`}
                </button>
                <button
                  type="button"
                  onClick={handleLabReset}
                  disabled={actionBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Lab
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-cyan-400/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300/90 mr-1">
                  Teste de Dado D20:
                </span>
                {LAB_D20_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setLabD20Mode(m.id)}
                    className={`px-3 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
                      labD20Mode === m.id
                        ? 'bg-gradient-to-r from-amber-400 to-emerald-300 text-zinc-950 border-amber-200 shadow'
                        : 'bg-zinc-950/75 border-cyan-500/30 text-cyan-100 hover:border-amber-400/50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLabForceLegendary((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
                  labForceLegendary
                    ? 'bg-amber-400/25 border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                    : 'bg-zinc-950/75 border-cyan-500/30 text-zinc-300 hover:border-amber-400/40'
                }`}
              >
                👑 {labForceLegendary ? 'Baralho c/ Lendária FORÇADO' : 'Forçar Carta Lendária no Tarô'}
              </button>
            </div>

            {(activeChimeras.length > 0 || readyChimeras.length > 0) && (
              <div className="pt-2.5 border-t border-cyan-400/20 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-black uppercase tracking-widest text-cyan-300/90">
                  <span>
                    🧬 Fila de Quimeras Ativas ({slotsUsed}/{activeLimit}) — Declinar ou Remover pelo Lab:
                  </span>
                  <span className="text-sky-300 font-mono">
                    Declínios: {wallet.declineChipsRemaining ?? 0} • Fichas: {wallet.chipsRemaining ?? 0}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    ...readyChimeras.map((c) => ({ ...c, _queueStage: 'Pronta' })),
                    ...activeChimeras.map((c) => ({ ...c, _queueStage: 'Em Caça' })),
                  ].map((ch) => (
                    <div
                      key={`lab-q-${ch.id}`}
                      className="rounded-xl border border-cyan-500/25 bg-zinc-950/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                            ch._queueStage === 'Pronta'
                              ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                              : 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-200'
                          }`}
                        >
                          #{ch.id} • {ch._queueStage}
                        </span>
                        <span className="text-xs font-bold text-zinc-100 truncate">
                          {ch.recipe?.creatureTitle || `Quimera #${ch.id}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeclineChimera(ch.id)}
                          disabled={actionBusy || (wallet.declineChipsRemaining ?? 0) <= 0}
                          title="Declinar Quimera (+1 Ficha de Forja)"
                          className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 text-sky-200 text-[10px] font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          🪶 Declinar (+1 Ficha • {wallet.declineChipsRemaining ?? 0})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDiscardChimera(ch.id)}
                          disabled={actionBusy}
                          title="Remover Quimera pelo Lab (sem estornar ficha)"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/45 text-rose-200 text-[10px] font-black cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remover
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* PAINEL DE PODER DA CLASSE NA QUIMERA */}
      {activePowerSpec && (
        <section className={`rounded-2xl border p-4 flex flex-col gap-3 ${activePowerTier.cardTone}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-black/50 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                {activePowerSpec.icon}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    ⚡ Poder da Classe • Quimera Cinéfila
                  </span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${activePowerTier.badgeTone}`}>
                    {activePowerTier.badge}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-md border ${
                      chimeraPowerCharges > 0
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                    }`}
                    title={classPowerWallet?.nextReset15Label ? `Recarga: ${classPowerWallet.nextReset15Label}` : undefined}
                  >
                    ⚡ Cargas: {chimeraPowerCharges}/{maxChimeraPowerCharges} (dias 1 e 15)
                  </span>
                </div>
                <div className="text-sm font-black text-white flex flex-wrap items-center gap-2">
                  <span>{activePowerSpec.title}</span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-950/90 border border-zinc-700 text-xs font-bold text-emerald-200">
                    <span>{activePowerClass?.classIcon}</span>
                    <span>{activePowerClass?.className}</span>
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{activePowerSpec.desc}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeChimeras.length > 1 && (
                <select
                  value={targetPowerChimeraId ? String(targetPowerChimeraId) : ''}
                  onChange={(e) => setSelectedPowerChimeraId(e.target.value)}
                  aria-label="Selecionar Quimera alvo"
                  className="px-3 py-2 rounded-xl bg-zinc-950/90 border border-zinc-700 text-xs font-bold text-emerald-200 focus:outline-none focus:border-emerald-400"
                >
                  {activeChimeras.map((ch) => (
                    <option key={ch.id} value={String(ch.id)}>
                      🧬 Quimera #{ch.id} ({ch.recipe?.targetYear || ch.recipe?.yearRange || 'Ativa'})
                    </option>
                  ))}
                </select>
              )}

              {activePowerSpec.requiresChoice && (
                <select
                  value={selectedPowerChoice}
                  onChange={(e) => setSelectedPowerChoice(e.target.value)}
                  aria-label="Escolher alvo específico do poder na Quimera"
                  className="px-3 py-2 rounded-xl bg-zinc-950/90 border border-amber-400/50 text-xs font-bold text-amber-200 max-w-[230px] focus:outline-none focus:border-amber-300"
                >
                  <option value="">
                    {activePowerSpec.requiresChoice === 'country_block'
                      ? 'Selecione o País...'
                      : activePowerSpec.requiresChoice === 'genre'
                        ? 'Selecione o Gênero...'
                        : activePowerSpec.requiresChoice === 'tag'
                          ? 'Selecione a Tag...'
                          : 'Selecione o Pilar...'}
                  </option>
                  {chimeraChoiceOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={
                    actionBusy ||
                    actingClassPower ||
                    chimeraPowerCharges <= 0 ||
                    activeChimeras.length === 0 ||
                    Boolean(activePowerSpec.requiresChoice && !selectedPowerChoice)
                  }
                  onClick={handleActivateChimeraClassPower}
                  className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-emerald-400 to-amber-300 hover:from-emerald-300 hover:to-amber-200 text-slate-950 shadow-lg cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {actingClassPower ? 'Ativando...' : 'Ativar Poder na Quimera'}
                </button>
                <PowerHelpButton
                  help={{
                    icon: activePowerSpec.icon,
                    title: `${activePowerSpec.title} (${activePowerClass?.className || ''})`,
                    subtitle: 'Poder da Classe RPG • Quimera Cinéfila',
                    description: activePowerSpec.desc,
                    rule: `Recarrega ${maxChimeraPowerCharges}× nos dias 1 e 15 (além de recarga no Bazar).`,
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Mochila do Bazar & Relíquias na Quimera */}
      {(() => {
        const ch = bazaarProfile?.tacticalCharges || {};
        const relics = bazaarProfile?.ownedRelics || [];
        const armedAmulet = Boolean(bazaarProfile?.armedSecretFlags?.amuletArmed);
        const chimeraStocks = [
          Number(ch.chimera_oracle_2 || 0) > 0 && {
            key: 'chimera_oracle_2',
            label: `🔮 Oráculo Bis: ${ch.chimera_oracle_2}×`,
          },
          Number(ch.chimera_oracle_3 || 0) > 0 && {
            key: 'chimera_oracle_3',
            label: `👑 Oráculo Triplo: ${ch.chimera_oracle_3}×`,
          },
          Number(ch.chimera_tarot_reroll || 0) > 0 && {
            key: 'chimera_tarot_reroll',
            label: `🎲 Novo Corte Tarô: ${ch.chimera_tarot_reroll}×`,
          },
          Number(ch.chimera_invert_essence || 0) > 0 && {
            key: 'chimera_invert_essence',
            label: `⚗️ Alquimia Inversa: ${ch.chimera_invert_essence}×`,
          },
          Number(ch.chimera_golden_jackpot || 0) > 0 && {
            key: 'chimera_golden_jackpot',
            label: `💎 Selo Jackpot: ${ch.chimera_golden_jackpot}×`,
          },
        ].filter(Boolean);
        const hasRelics = relics.includes('vip_seat') || relics.includes('golden_loupe');
        const hasAmulet = armedAmulet || Number(ch.secret_amulet || 0) > 0;
        if (!hasRelics && !hasAmulet && chimeraStocks.length === 0) return null;

        return (
          <section className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#170f08]/95 via-zinc-950/90 to-[#140e1a]/95 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black uppercase tracking-wider text-amber-200">
                🎒 Mochila do Bazar:
              </span>
              {relics.includes('vip_seat') && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/60 text-[10px] font-black text-amber-200">
                  🛋️ Poltrona VIP (+1 Vaga → {activeLimit})
                  <PowerHelpButton helpKey="vip_seat" size="xs" />
                </span>
              )}
              {relics.includes('golden_loupe') && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-500/20 border border-yellow-300/60 text-[10px] font-black text-yellow-200">
                  🔍 Lupa Eterna (+10% 🪙)
                  <PowerHelpButton helpKey="golden_loupe" size="xs" />
                </span>
              )}
              {armedAmulet ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/75 text-[10.5px] font-black text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                  🛡️ Escudo Anti-Maldição ARMADO
                  <PowerHelpButton helpKey="secret_amulet" size="xs" />
                </span>
              ) : Number(ch.secret_amulet || 0) > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={actionBusy || actingBazaarPower}
                    onClick={() => handleUseChimeraBazaarPower(null, 'arm_amulet')}
                    className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-400/65 text-[10.5px] font-black text-emerald-100 cursor-pointer disabled:opacity-45"
                  >
                    🛡️ Armar Escudo Anti-Maldição ({ch.secret_amulet}×)
                  </button>
                  <PowerHelpButton helpKey="secret_amulet" size="xs" />
                </span>
              ) : null}
              {chimeraStocks.map((st) => (
                <span
                  key={st.key}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 border border-white/15 text-[10.5px] font-bold text-amber-100"
                >
                  {st.label}
                  <PowerHelpButton helpKey={st.key} size="xs" />
                </span>
              ))}
            </div>
            {chimeraStocks.length > 0 && (
              <span className="text-[10.5px] text-zinc-400">
                Use direto no card da Quimera desejada abaixo • clique em ? para detalhes
              </span>
            )}
          </section>
        );
      })()}

      {infoBanner && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/35 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{infoBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setInfoBanner('')}
            className="text-emerald-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/35 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-rose-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cena D20 + Mesa de Tarô Roguelike (4 Categorias na ordem livre) */}
      {activeRitualContract && (
        <ChimeraForgeRitual
          contract={activeRitualContract}
          onSelectFateRune={handleSelectFateRune}
          runeBusy={runeBusy}
          actionBusy={actionBusy}
          onFinishRitual={handleFinishRitual}
          onDeclineChimera={handleDeclineChimera}
          onDiscardChimera={handleDiscardChimera}
          declineChipsRemaining={wallet.declineChipsRemaining ?? 0}
          showLabTools={showLabTools}
          bazaarProfile={bazaarProfile}
          actingBazaarPower={actingBazaarPower}
          onUseBazaarPower={handleUseChimeraBazaarPower}
        />
      )}

      {/* 1. QUIMERAS DOURADAS (PRONTAS PARA DESPERTAR & COLHER XP) */}
      {readyChimeras.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400 animate-bounce" />
              Captura Dourada — Prontas para Despertar ({readyChimeras.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {readyChimeras.map((contract) => {
              const r = contract.recipe;
              const movie = contract.matchedMovie;
              const md = contract.matchDetails || {};
              const isGoldMode =
                md.effectiveRewardMode === 'gold' ||
                r.effectiveRewardMode === 'gold' ||
                r.rewardMode === 'gold' ||
                Number(r.emperorMidasBonusRate || 0) > 0;
              const goldRate = Number(
                md.goldRate || 0.85 * (1 + Number(r.emperorMidasBonusRate || 0) + Number(r.emperorGoldCartelBoostRate || 0))
              );
              const fmtReadyPts = (pts) =>
                isGoldMode ? `${Math.round(Number(pts || 0) * goldRate)} 🪙` : `${Number(pts || 0)} XP`;
              const totalClaimGold = Number(md.totalClaimableGold || 0);
              const totalClaimXp = isGoldMode ? 0 : Number(md.totalClaimableXp || r.totalBaseXp || 0);

              return (
                <div
                  key={contract.id}
                  className={`rounded-3xl p-5 sm:p-6 transition-all ${
                    isGoldMode ? 'chimera-card-gold' : 'chimera-card-xp'
                  }`}
                >
                  <div
                    className={`mb-3.5 -mt-1 px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[10px] font-black uppercase tracking-[0.16em] ${
                      isGoldMode
                        ? 'bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-transparent border-amber-300/60 text-amber-200'
                        : 'bg-gradient-to-r from-emerald-500/25 via-cyan-500/15 to-transparent border-emerald-400/55 text-emerald-200'
                    }`}
                  >
                    <span>
                      {isGoldMode
                        ? '🪙 QUIMERA DE OURO — RECOMPENSA EM MOEDAS DO BAZAR'
                        : '⚡ QUIMERA DE XP — EVOLUÇÃO RPG'}
                    </span>
                    <span>Capturada • #{contract.id}</span>
                  </div>
                  <div className="flex flex-col lg:flex-row gap-5 justify-between">
                    {/* Poster + Filme Capturado */}
                    <div className="flex gap-4 items-start">
                      <div
                        className={`w-20 sm:w-24 aspect-[2/3] rounded-2xl overflow-hidden border-2 bg-zinc-900 shrink-0 shadow-lg ${
                          isGoldMode ? 'border-amber-400/80' : 'border-emerald-400/75'
                        }`}
                      >
                        {movie?.posterUrl ? (
                          <img
                            src={movie.posterUrl}
                            alt={movie.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-amber-300">
                            <Film className="w-7 h-7" />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                          {movie?.title || 'Filme Compatível'}
                          {movie?.releaseYear ? (
                            <span className="text-amber-300 font-mono text-base ml-2">
                              ({movie.releaseYear})
                            </span>
                          ) : null}
                        </h3>
                        {r.creatureTitle && (
                          <div className="text-xs font-bold text-zinc-300/90">
                            👾 {r.creatureTitle}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-300">
                          {(movie?.countries || []).map((c) => (
                            <span
                              key={c}
                              className="px-2 py-0.5 rounded-md bg-zinc-900/90 border border-zinc-700"
                            >
                              {c}
                            </span>
                          ))}
                          {(movie?.genres || []).map((g) => (
                            <span
                              key={g}
                              className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-400/30 text-purple-200"
                            >
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Checklist dos 4 Pilares + Botão Colher XP */}
                    <div className="flex flex-col justify-between gap-4 lg:min-w-[360px]">
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div
                          className={`rounded-xl px-3 py-2 border ${
                            md.baseYearOk === false
                              ? 'border-zinc-700/70 bg-zinc-900/60 text-zinc-400'
                              : md.hitJackpotYear
                              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          <div className="font-black">
                            {md.baseYearOk === false
                              ? '♾️ Ano Dispensado'
                              : md.hitJackpotYear
                              ? '🎰 JACKPOT Ano Exato!'
                              : '✅ Ano na Faixa'}
                          </div>
                          <div className="font-mono text-[10px] opacity-90">
                            +{md.baseYearOk === false ? fmtReadyPts(0) : fmtReadyPts(md.hitJackpotYear ? r.baseYearXp + (md.jackpotYearXp || 0) : r.baseYearXp)}
                          </div>
                        </div>

                        <div
                          className={`rounded-xl px-3 py-2 border ${
                            md.baseCountryOk === false
                              ? 'border-zinc-700/70 bg-zinc-900/60 text-zinc-400'
                              : md.hitJackpotCountry
                              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          <div className="font-black">
                            {md.baseCountryOk === false
                              ? '🧭 País Dispensado'
                              : md.hitJackpotCountry
                              ? '🎰 JACKPOT País!'
                              : '✅ Bloco Regional'}
                          </div>
                          <div className="font-mono text-[10px] opacity-90">
                            +{md.baseCountryOk === false ? fmtReadyPts(0) : fmtReadyPts(md.hitJackpotCountry ? r.baseCountryXp + (md.jackpotCountryXp || 0) : r.baseCountryXp)}
                          </div>
                        </div>

                        <div
                          className={`rounded-xl px-3 py-2 border ${
                            md.baseGenreOk === false
                              ? 'border-zinc-700/70 bg-zinc-900/60 text-zinc-400'
                              : md.hitJackpotGenre
                              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          <div className="font-black">
                            {md.baseGenreOk === false
                              ? '🕊️ Gênero Dispensado'
                              : md.hitJackpotGenre
                              ? '🎰 JACKPOT Gêneros!'
                              : '✅ Gênero Compatível'}
                          </div>
                          <div className="font-mono text-[10px] opacity-90">
                            +{md.baseGenreOk === false ? fmtReadyPts(0) : fmtReadyPts(md.hitJackpotGenre ? r.baseGenreXp + (md.jackpotGenreXp || 0) : r.baseGenreXp)}
                          </div>
                        </div>

                        <div
                          className={`rounded-xl px-3 py-2 border ${
                            md.baseTagOk === false
                              ? 'border-zinc-700/70 bg-zinc-900/60 text-zinc-400'
                              : md.hitJackpotTag
                              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          <div className="font-black">
                            {md.baseTagOk === false
                              ? '🌑 Tag Dispensada'
                              : md.hitJackpotTag
                              ? '👑 JACKPOT Tag Ouro!'
                              : `✅ 1/${(r.tags || []).length || 5} Tags`}
                          </div>
                          <div className="font-mono text-[10px] opacity-90">
                            +{md.baseTagOk === false ? fmtReadyPts(0) : fmtReadyPts(md.hitJackpotTag ? r.baseTagXp + (md.jackpotTagXp || 0) : r.baseTagXp)}
                          </div>
                        </div>
                      </div>

                      {md.hitSpecialBonus && r.specialRule && (
                        <div className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3 py-2 text-[11px] font-bold text-cyan-200 flex items-center justify-between">
                          <span>{r.specialRule.icon} Bônus Especial: {r.specialRule.label}</span>
                          <span className="font-mono text-cyan-100">+{fmtReadyPts(md.specialBonusXp)}</span>
                        </div>
                      )}

                      {md.hitDubbingBonus && (md.dubbingBonusXp || 0) > 0 && (
                        <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-[11px] font-bold text-emerald-200 flex items-center justify-between">
                          <span>🎙️ Bônus Áudio Dublado</span>
                          <span className="font-mono text-emerald-100">+{fmtReadyPts(md.dubbingBonusXp)}</span>
                        </div>
                      )}

                      {md.hitSubbingBonus && (md.subbingBonusXp || 0) > 0 && (
                        <div className="rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-[11px] font-bold text-sky-200 flex items-center justify-between">
                          <span>💬 Bônus Filme Legendado</span>
                          <span className="font-mono text-sky-100">+{fmtReadyPts(md.subbingBonusXp)}</span>
                        </div>
                      )}

                      {(md.categoryBoostXp || 0) > 0 && (
                        <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-[11px] font-bold text-amber-200 flex items-center justify-between">
                          <span>🗼 Sobrecarga da Torre (+{Math.round((r.categoryXpMultiplierBonusRate || 0.25) * 100)}%/Cat)</span>
                          <span className="font-mono text-amber-100">+{fmtReadyPts(md.categoryBoostXp)}</span>
                        </div>
                      )}

                      {((md.jackpotFlatGold || 0) > 0 || (md.emperorCartelGold || 0) > 0) && (
                        <div className="rounded-xl border border-amber-300/60 bg-amber-500/20 px-3 py-2 text-[11px] font-bold text-amber-100 flex items-center justify-between">
                          <span>👑 Tributo do Imperador (Jackpots / Cartel)</span>
                          <span className="font-mono text-amber-200">
                            +{Number(md.jackpotFlatGold || 0) + Number(md.emperorCartelGold || 0)} 🪙
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleStartAwakenCeremony(contract)}
                        className={`w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl text-zinc-950 font-black uppercase text-xs sm:text-sm tracking-wider hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer ${
                          isGoldMode
                            ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.45)]'
                            : 'bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 shadow-[0_0_30px_rgba(16,185,129,0.42)]'
                        }`}
                      >
                        <Sparkles className="w-5 h-5" />
                        {isGoldMode
                          ? `Despertar Quimera & Colher +${totalClaimGold} 🪙`
                          : totalClaimGold > 0
                          ? `Despertar Quimera & Colher +${totalClaimXp} XP & +${totalClaimGold} 🪙`
                          : `Despertar Quimera & Colher +${totalClaimXp} XP`}
                      </button>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {Number(bazaarProfile?.tacticalCharges?.chimera_invert_essence || 0) > 0 && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={actionBusy || actingBazaarPower}
                              onClick={() => handleUseChimeraBazaarPower(contract.id, 'invert_essence')}
                              title="Alquimia Inversa: inverte esta Quimera entre XP e Ouro (🪙)"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-300/60 text-amber-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-45"
                            >
                              ⚗️ Alquimia Inversa ({isGoldMode ? '🪙 → ⚡ XP' : '⚡ XP → 🪙'}) (
                              {bazaarProfile.tacticalCharges.chimera_invert_essence}×)
                            </button>
                            <PowerHelpButton helpKey="chimera_invert_essence" size="xs" />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeclineChimera(contract.id)}
                          disabled={actionBusy || (wallet.declineChipsRemaining ?? 0) <= 0}
                          title={
                            (wallet.declineChipsRemaining ?? 0) <= 0
                              ? `Sem Declínios disponíveis (1 nos dias 1 e 15 do mês, máx. ${maxDeclineBank}).`
                              : 'Gasta 1 Declínio para cancelar esta Quimera e DEVOLVER +1 Ficha de Forja!'
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          🪶 Declinar (+1 Ficha • {wallet.declineChipsRemaining ?? 0} disp.)
                        </button>

                        {showLabTools && (
                          <button
                            type="button"
                            onClick={() => handleDiscardChimera(contract.id)}
                            disabled={actionBusy}
                            title="Remover / deletar esta Quimera da fila no Lab (sem estornar ficha de forja)"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/45 text-rose-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remover Quimera (Lab)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. QUIMERAS ATIVAS EM CAÇA */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-emerald-300 flex items-center gap-2">
            <Dna className="w-5 h-5 text-emerald-400" />
            Receitas Ativas ({activeChimeras.length})
          </h2>
        </div>

        {activeChimeras.length === 0 && readyChimeras.length === 0 ? (
          isChimeraCycleExhausted ? (
            <div className="chimera-sanctum-card rounded-3xl border-2 border-emerald-400/45 p-7 sm:p-10 text-center flex flex-col items-center gap-5 shadow-2xl">
              <ChimeraCycleRestDisplay cycleKey={wallet.cycleKey || wallet.weekKey} />

              <div className="max-w-xl flex flex-col items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
                  Você já concluiu todas as Quimeras desse ciclo — volte na próxima recarga!
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
                  Os alquimistas apagaram os fornos de{' '}
                  <strong className="text-emerald-300">{formatCycleKeyLabel(wallet.cycleKey || wallet.weekKey, { fallback: 'temporada' })}</strong>: não há mais Quimeras ativas na caçada nem fichas de D20 restantes no momento. Aguarde a virada do ciclo para despertar novas criaturas!
                </p>
              </div>

              <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                <div className="rounded-2xl border border-emerald-400/35 bg-black/45 px-3.5 py-2.5 flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-base shrink-0">
                    🎟️
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90">
                      Fichas de Forja
                    </div>
                    <div className="text-xs font-black text-white truncate">
                      0/{maxChipsBank} (+{wallet.weeklyAllowance || 2} dias 1 e 15)
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-400/35 bg-black/45 px-3.5 py-2.5 flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-base shrink-0">
                    👑
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                      Histórico Total
                    </div>
                    <div className="text-xs font-black text-amber-200 truncate">
                      {xpSummary.claimedCount || claimedHistory.length} Desperta(s) • {xpSummary.totalJackpotsHit || 0} Jackpot(s)
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-sky-400/35 bg-black/45 px-3.5 py-2.5 flex items-center gap-2.5">
                  <CalendarClock className="w-8 h-8 p-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90">
                      Próxima Recarga
                    </div>
                    <div className="text-[11px] font-black text-sky-100 truncate" title={wallet.nextResetLabel}>
                      {wallet.nextResetLabel}
                    </div>
                  </div>
                </div>
              </div>

              <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/65 text-xs font-bold text-emerald-200 shadow-inner">
                <Lock className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>
                  Forja em descanso •{' '}
                  {nextChimeraCountdownLabel ? (
                    <strong className="text-amber-200">{nextChimeraCountdownLabel}</strong>
                  ) : (
                    <>
                      Recarga em <strong className="text-amber-200">{wallet.nextResetLabel}</strong>
                    </>
                  )}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-950/60 p-10 text-center flex flex-col items-center gap-3">
              <Dna className="w-10 h-10 text-emerald-400/60" />
              <div className="text-base font-black text-zinc-200">
                Nenhuma Quimera forjada no momento
              </div>
              <p className="text-xs text-zinc-400 max-w-md">
                Clique em <strong className="text-emerald-300">🎲 Lançar D20 do Destino</strong> acima para sortear
                sua nova criatura com 4 pilares + Jackpots secretos.
              </p>
            </div>
          )
        ) : activeChimeras.length === 0 ? (
          <div className="rounded-2xl border border-amber-500/25 bg-amber-950/15 p-4 text-xs text-amber-200/90 text-center">
            Desperte sua Quimera dourada acima para liberar espaço e forjar uma nova criatura!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {activeChimeras.map((contract) => {
              const r = contract.recipe;
              const isGoldMode =
                r.effectiveRewardMode === 'gold' ||
                r.rewardMode === 'gold' ||
                Number(r.emperorMidasBonusRate || 0) > 0;
              const actGoldRate =
                0.85 * (1 + Number(r.emperorMidasBonusRate || 0) + Number(r.emperorGoldCartelBoostRate || 0));
              const fmtActPts = (pts) =>
                isGoldMode ? `${Math.round(Number(pts || 0) * actGoldRate)} 🪙` : `${Number(pts || 0)} XP`;
              const maxPossibleXp = isGoldMode ? 0 : (r.totalBaseXp || 0) + (r.maxJackpotBonusXp || 0);
              const maxPossibleGold = (r.totalBaseGold || 0) + (r.maxJackpotBonusGold || 0);
              const chosenRunes =
                Array.isArray(r.chosenFateRunes) && r.chosenFateRunes.length > 0
                  ? r.chosenFateRunes
                  : r.chosenFateRune
                  ? [r.chosenFateRune]
                  : [];
              const runePicksLeft = Number(
                r.runePicksRemaining ?? (chosenRunes.length > 0 ? 0 : Array.isArray(r.fateRunes) && r.fateRunes.length > 0 ? 1 : 0)
              );
              const pendingPillarAction =
                Array.isArray(r.pendingPillarActions) && r.pendingPillarActions.length > 0
                  ? r.pendingPillarActions[0]
                  : r.pendingPillarAction || null;
              const sacSet = new Set(r.sacrificedPillars || []);
              const optSet = new Set(r.optionalPillars || []);

              const usedTarotPower =
                r.bazaarTarotPowerUsed ||
                ((r.bazaarNotes || []).some((n) => /Oráculo|Novo Corte/i.test(String(n)))
                  ? 'used'
                  : null);
              const hasUnpickedTarot = (r.fateRunes || []).some((x) => !x.chosen);
              const canUseTarotBazaarPower = !usedTarotPower && hasUnpickedTarot;

              const rawCompactBazaarTags = [];
              let addedInvertedBadge = false;
              for (const n of r.bazaarNotes || []) {
                const s = String(n || '');
                if (/Oráculo|Novo Corte/i.test(s)) continue;
                if (/Alquimia Inversa/i.test(s)) {
                  if (!addedInvertedBadge) {
                    rawCompactBazaarTags.push(isGoldMode ? '⚗️ Essência → Ouro' : '⚗️ Essência → XP');
                    addedInvertedBadge = true;
                  }
                  continue;
                }
                const shortJackpot = s.replace(/^💎 Selo de Jackpot Dourado \([^)]+\):\s*/i, '💎 ').replace(/\s*virou Jackpot Dourado!?$/i, '');
                rawCompactBazaarTags.push(shortJackpot);
              }
              const extraRuleNotes = [
                ...(r.foolNotes || []),
                ...(r.emperorNotes || []),
                ...(r.cursedNotes || []),
              ].filter(Boolean);

              return (
                <article
                  key={contract.id}
                  className={`rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col gap-4 transition-all ${
                    isGoldMode ? 'chimera-card-gold' : 'chimera-card-xp'
                  }`}
                >
                  {/* Faixa Superior Clara: OURO vs XP */}
                  <div
                    className={`-mt-1 px-3.5 py-2 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
                      isGoldMode
                        ? 'bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-transparent border-amber-300/65 text-amber-100'
                        : 'bg-gradient-to-r from-emerald-500/25 via-cyan-500/15 to-transparent border-emerald-400/55 text-emerald-100'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-black uppercase tracking-[0.16em]">
                      <span>{isGoldMode ? '🪙 QUIMERA DE OURO' : '⚡ QUIMERA DE XP'}</span>
                      <span className="opacity-50">•</span>
                      <span>#{contract.id}</span>
                      {r.d20Roll != null && (
                        <>
                          <span className="opacity-50">•</span>
                          <span>
                            🎲 D20: {r.d20Roll}
                            {r.isCriticalD20 ? ' (Crítico)' : ''}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-xs font-mono font-black">
                      {isGoldMode
                        ? `Base +${r.totalBaseGold || 0} 🪙 • Máx +${maxPossibleGold} 🪙`
                        : `Base +${r.totalBaseXp} XP • Máx +${maxPossibleXp} XP${
                            maxPossibleGold > 0 ? ` (+${maxPossibleGold} 🪙)` : ''
                          }`}
                    </div>
                  </div>

                  {/* Título da Criatura + Categorias Separadas (Arcanas / Efeitos & Bônus / Poderes & Ações) */}
                  <div className="flex flex-col gap-3">
                    {r.creatureTitle && (
                      <div className="text-base sm:text-lg font-black text-white flex flex-wrap items-center gap-2">
                        <span>👾 {r.creatureTitle}</span>
                        {r.creatureSubtitle && (
                          <span className="text-[11px] font-semibold text-zinc-300/80">
                            — {r.creatureSubtitle}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Bloco Categorizado: Arcanas + Efeitos & Bônus */}
                    {(() => {
                      const hasSpecialRule = Boolean(r.specialRule);
                      const cleanSpecialLabel = r.specialRule
                        ? String(r.specialRule.label || '')
                            .replace(/^Especial:\s*/i, '')
                            .replace(/\s*\(\+\d+\s*(?:XP|🪙)\)$/i, '')
                            .trim()
                        : '';
                      const hasEffects =
                        (r.emperorJackpotGoldPerHit || 0) > 0 ||
                        rawCompactBazaarTags.length > 0 ||
                        (r.requiresDubbedBonusXp || 0) > 0 ||
                        (r.requiresSubbedBonusXp || 0) > 0 ||
                        (r.categoryXpMultiplierBonusRate || 0) > 0 ||
                        hasSpecialRule ||
                        extraRuleNotes.length > 0;

                      if (chosenRunes.length === 0 && !hasEffects) return null;

                      return (
                        <div className="rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 flex flex-col gap-2">
                          {chosenRunes.length > 0 && (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5">
                              <span className="sm:w-32 shrink-0 text-[10px] font-black uppercase tracking-wider text-purple-300/90">
                                🔮 Arcanas ({chosenRunes.length}):
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {chosenRunes.map((cr) => {
                                  const tarot = getRuneTarotMeta(cr);
                                  const isShielded = Boolean(cr.blockedByAmulet);
                                  const crBadgeCls = isShielded
                                    ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-300/70 text-emerald-200'
                                    : cr.rarity === 'cursed'
                                    ? 'bg-rose-950/60 hover:bg-rose-900/70 border-rose-500/65 text-rose-200'
                                    : cr.rarity === 'legendary'
                                    ? 'bg-amber-500/20 hover:bg-amber-400/30 border-amber-300/60 text-amber-100'
                                    : cr.rarity === 'rare'
                                    ? 'bg-sky-500/20 hover:bg-sky-400/30 border-sky-400/55 text-sky-100'
                                    : 'bg-purple-500/20 hover:bg-purple-400/30 border-purple-400/45 text-purple-200';
                                  return (
                                    <button
                                      key={cr.id}
                                      type="button"
                                      onClick={() => setInspectedTarotRune(cr)}
                                      title={`Clique para ampliar Arcano ${tarot.roman} (${tarot.name}) — ${cr.label}`}
                                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${crBadgeCls}`}
                                    >
                                      <span className="font-mono text-[10px] opacity-80">{tarot.roman} •</span>
                                      <span>
                                        {isShielded ? '🛡️' : cr.icon} {cr.runeName}
                                        {isShielded ? ' (Bloqueada)' : ''}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {chosenRunes.length > 0 && hasEffects && (
                            <div className="h-px bg-white/10" />
                          )}

                          {hasEffects && (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5">
                              <span className="sm:w-32 shrink-0 text-[10px] font-black uppercase tracking-wider text-amber-300/90">
                                ✨ Bônus &amp; Regras:
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {r.specialRule && (
                                  <span className="inline-flex items-center gap-1">
                                    <span
                                      title={r.specialRule.hint}
                                      className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Zap className="w-3 h-3 text-cyan-300 shrink-0" />
                                      <span>
                                        {cleanSpecialLabel} (+{fmtActPts(r.specialRule.bonusXp)})
                                      </span>
                                    </span>
                                    {r.specialRule.hint && (
                                      <PowerHelpButton
                                        size="xs"
                                        help={{
                                          icon: r.specialRule.icon || '⚡',
                                          title: cleanSpecialLabel || 'Modificador Especial Sorteado',
                                          subtitle: 'Modificador Especial da Quimera',
                                          description: r.specialRule.hint,
                                          rule: `Concede +${fmtActPts(r.specialRule.bonusXp)} extras ao cumprir a condição no filme capturado.`,
                                        }}
                                      />
                                    )}
                                  </span>
                                )}
                                {(r.emperorJackpotGoldPerHit || 0) > 0 && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/60 text-amber-100 text-[11px] font-bold">
                                    🪙 +{r.emperorJackpotGoldPerHit} 🪙 / Jackpot
                                  </span>
                                )}
                                {rawCompactBazaarTags.map((tagText, tIdx) => (
                                  <span
                                    key={`bz-tag-${tIdx}`}
                                    className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-300/50 text-amber-100 text-[11px] font-bold"
                                  >
                                    {tagText}
                                  </span>
                                ))}
                                {(r.requiresDubbedBonusXp || 0) > 0 && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-[11px] font-bold">
                                    🎙️ Dublado (+{fmtActPts(r.requiresDubbedBonusXp)})
                                  </span>
                                )}
                                {(r.requiresSubbedBonusXp || 0) > 0 && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/45 text-sky-200 text-[11px] font-bold">
                                    💬 Legendado (+{fmtActPts(r.requiresSubbedBonusXp)})
                                  </span>
                                )}
                                {(r.categoryXpMultiplierBonusRate || 0) > 0 && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200 text-[11px] font-bold">
                                    🗼 +{Math.round(r.categoryXpMultiplierBonusRate * 100)}% {isGoldMode ? 'Ouro' : 'XP'}/Cat
                                  </span>
                                )}
                                {extraRuleNotes.length > 0 && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/40 text-purple-200 text-[10.5px] font-bold">
                                    <span>📜 {extraRuleNotes.length} Regra{extraRuleNotes.length > 1 ? 's' : ''} do Tarô</span>
                                    <PowerHelpButton
                                      size="xs"
                                      help={{
                                        icon: '📜',
                                        title: `Regras & Efeitos • Quimera #${contract.id}`,
                                        subtitle: 'Detalhes Completos dos Arcanos & Regras',
                                        description: extraRuleNotes.join(' • '),
                                        rule: 'Clique em qualquer chip de Arcano na linha acima para abrir a carta ilustrada.',
                                      }}
                                    />
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Linha Separada: Poderes do Bazar & Ações da Quimera */}
                    {(() => {
                      const hasAnyBazaarActionBtn =
                        Number(bazaarProfile?.tacticalCharges?.chimera_invert_essence || 0) > 0 ||
                        Number(bazaarProfile?.tacticalCharges?.chimera_golden_jackpot || 0) > 0 ||
                        (canUseTarotBazaarPower &&
                          (Number(bazaarProfile?.tacticalCharges?.chimera_tarot_reroll || 0) > 0 ||
                            Number(bazaarProfile?.tacticalCharges?.chimera_oracle_2 || 0) > 0 ||
                            Number(bazaarProfile?.tacticalCharges?.chimera_oracle_3 || 0) > 0));

                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {hasAnyBazaarActionBtn && (
                              <span className="text-[10px] font-black uppercase tracking-wider text-yellow-300/90 mr-0.5">
                                ⚡ Usar Poder:
                              </span>
                            )}
                            {Number(bazaarProfile?.tacticalCharges?.chimera_invert_essence || 0) > 0 && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={actionBusy || actingBazaarPower}
                                  onClick={() => handleUseChimeraBazaarPower(contract.id, 'invert_essence')}
                                  title="Alquimia Inversa: inverte esta Quimera entre XP e Ouro (🪙)"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-300/60 text-amber-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-45"
                                >
                                  ⚗️ {isGoldMode ? 'Inverter 🪙 → ⚡ XP' : 'Inverter ⚡ XP → 🪙'} (
                                  {bazaarProfile.tacticalCharges.chimera_invert_essence}×)
                                </button>
                                <PowerHelpButton helpKey="chimera_invert_essence" size="xs" />
                              </div>
                            )}
                            {Number(bazaarProfile?.tacticalCharges?.chimera_golden_jackpot || 0) > 0 && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={actionBusy || actingBazaarPower}
                                  onClick={() =>
                                    setJackpotPickerChimeraId((prev) =>
                                      Number(prev) === Number(contract.id) ? null : contract.id
                                    )
                                  }
                                  title="Selo de Jackpot Dourado: escolha Ano, País ou Tag para dourar +1 fator interno!"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-500/20 hover:bg-yellow-500/35 border border-yellow-300/65 text-yellow-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-45"
                                >
                                  💎 Selo Jackpot ({bazaarProfile.tacticalCharges.chimera_golden_jackpot}×)
                                </button>
                                <PowerHelpButton helpKey="chimera_golden_jackpot" size="xs" />
                              </div>
                            )}
                            {canUseTarotBazaarPower && Number(bazaarProfile?.tacticalCharges?.chimera_tarot_reroll || 0) > 0 && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={actionBusy || actingBazaarPower}
                                  onClick={() => handleUseChimeraBazaarPower(contract.id, 'tarot_reroll')}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/55 text-sky-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-45"
                                >
                                  🎲 Novo Corte Tarô ({bazaarProfile.tacticalCharges.chimera_tarot_reroll}×)
                                </button>
                                <PowerHelpButton helpKey="chimera_tarot_reroll" size="xs" />
                              </div>
                            )}
                            {canUseTarotBazaarPower && Number(bazaarProfile?.tacticalCharges?.chimera_oracle_2 || 0) > 0 && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={actionBusy || actingBazaarPower}
                                  onClick={() => handleUseChimeraBazaarPower(contract.id, 'oracle_2')}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/30 border border-purple-400/55 text-purple-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-45"
                                >
                                  🔮 Oráculo Bis +1 ({bazaarProfile.tacticalCharges.chimera_oracle_2}×)
                                </button>
                                <PowerHelpButton helpKey="chimera_oracle_2" size="xs" />
                              </div>
                            )}
                            {canUseTarotBazaarPower && Number(bazaarProfile?.tacticalCharges?.chimera_oracle_3 || 0) > 0 && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={actionBusy || actingBazaarPower}
                                  onClick={() => handleUseChimeraBazaarPower(contract.id, 'oracle_3')}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-300/65 text-amber-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-45"
                                >
                                  👑 Oráculo Triplo +2 ({bazaarProfile.tacticalCharges.chimera_oracle_3}×)
                                </button>
                                <PowerHelpButton helpKey="chimera_oracle_3" size="xs" />
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleDeclineChimera(contract.id)}
                              disabled={
                                actionBusy ||
                                Boolean(r.cursedDeclineLocked) ||
                                (wallet.declineChipsRemaining ?? 0) <= 0
                              }
                              title={
                                r.cursedDeclineLocked
                                  ? '🔔 Maldição Trava dos Guizos (Arcano 0): O Louco proibiu Declinar esta Quimera!'
                                  : (wallet.declineChipsRemaining ?? 0) <= 0
                                  ? `Sem Declínios disponíveis (1 nos dias 1 e 15 do mês, máx. ${maxDeclineBank}).`
                                  : 'Gasta 1 Declínio para cancelar esta Quimera e DEVOLVER +1 Ficha de Forja!'
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {r.cursedDeclineLocked
                                ? '🔔 Bloqueado pelo Louco'
                                : `🪶 Declinar (+1 Ficha • ${wallet.declineChipsRemaining ?? 0} disp.)`}
                            </button>

                            {showLabTools && (
                              <button
                                type="button"
                                onClick={() => handleDiscardChimera(contract.id)}
                                disabled={actionBusy}
                                title="Remover / deletar esta Quimera da fila no Lab (sem estornar ficha de forja)"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/45 text-rose-200 text-[11px] font-black transition-colors cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remover Quimera (Lab)
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {Number(jackpotPickerChimeraId) === Number(contract.id) && (
                      <div className="rounded-xl border border-yellow-400/55 bg-yellow-950/40 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-yellow-100 font-bold">
                          💎 Escolha a categoria (Ano, País ou Tag) para sortear +1 Jackpot interno{' '}
                          <span className="text-zinc-400 font-normal">(Gênero excluído por ter apenas 2)</span>:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { key: 'year', label: '📅 Ano' },
                            { key: 'country', label: '🌍 País' },
                            { key: 'tag', label: '🏷️ Tag' },
                          ]
                            .filter((cat) => !sacSet.has(cat.key) && !(r.cursedJackpotPillars || []).includes(cat.key))
                            .map((cat) => (
                              <button
                                key={cat.key}
                                type="button"
                                disabled={actingBazaarPower}
                                onClick={() =>
                                  handleUseChimeraBazaarPower(contract.id, 'golden_jackpot', cat.key)
                                }
                                className="px-2.5 py-1 rounded-lg bg-amber-400/25 hover:bg-amber-400/45 border border-amber-300/70 text-[11px] font-black text-amber-100 cursor-pointer"
                              >
                                {cat.label}
                              </button>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Cartas de Tarô pendentes se usuário fechou ou ganhou escolhas extras */}
                  {Array.isArray(r.fateRunes) && r.fateRunes.length > 0 && runePicksLeft > 0 && (
                    <div className="rounded-2xl border border-purple-400/45 bg-purple-950/20 p-3.5 flex flex-col gap-3">
                      <span className="text-xs font-bold text-purple-200">
                        🔮 Mesa de Tarô — Escolha{' '}
                        <strong>
                          {runePicksLeft} Carta{runePicksLeft > 1 ? 's' : ''} restante{runePicksLeft > 1 ? 's' : ''}
                        </strong>{' '}
                        da Mesa{r.revealRemainingRarities ? ' (👁️ Raridades Reveladas!)' : ''}:
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {r.fateRunes.map((rune, rIdx) => {
                          const isSealed = Boolean(rune.chosen) || chosenRunes.some((cr) => cr.id === rune.id);
                          const tarot = getRuneTarotMeta(rune);
                          const rarityHint =
                            r.revealRemainingRarities && !isSealed
                              ? rune.rarity === 'cursed'
                                ? String(rune.id || '').startsWith('emperor_')
                                  ? '🔱 Maldição IV'
                                  : String(rune.id || '').startsWith('fool_curse_')
                                  ? '🔔 Maldição 0'
                                  : '💀 Maldição XIII'
                                : rune.rarity === 'legendary'
                                ? '👑 Lendária'
                                : rune.rarity === 'rare'
                                ? '💠 Rara'
                                : '⚪ Comum'
                              : '';
                          return (
                            <button
                              key={rune.id}
                              type="button"
                              disabled={runeBusy}
                              onClick={() =>
                                isSealed ? setInspectedTarotRune(rune) : handleSelectFateRune(contract.id, rune.id)
                              }
                              className={`p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer disabled:opacity-50 ${
                                isSealed
                                  ? rune.rarity === 'cursed'
                                    ? 'border-rose-500/70 bg-rose-950/55 hover:bg-rose-900/55 text-rose-100'
                                    : 'border-emerald-400/55 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100'
                                  : r.revealRemainingRarities && rune.rarity === 'cursed'
                                  ? 'border-rose-500 bg-rose-950/55 hover:bg-rose-900/65 text-rose-100'
                                  : r.revealRemainingRarities && rune.rarity === 'legendary'
                                  ? 'border-amber-400 bg-amber-500/20 hover:bg-amber-400/30 text-amber-100'
                                  : r.revealRemainingRarities && rune.rarity === 'rare'
                                  ? 'border-sky-400 bg-sky-500/20 hover:bg-sky-400/30 text-sky-100'
                                  : 'border-purple-400/50 bg-purple-500/20 hover:border-amber-300 hover:bg-amber-400/20 text-purple-100'
                              }`}
                            >
                              <div className="w-10 aspect-[2/3] rounded-lg overflow-hidden shrink-0 border border-white/15 bg-black">
                                <img
                                  src={isSealed ? tarot.image : TAROT_BACK_IMAGE}
                                  alt={isSealed ? `${tarot.roman} - ${tarot.name}` : `Carta fechada ${rIdx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1 flex flex-col">
                                <span className="text-[10px] font-black uppercase tracking-wider opacity-75">
                                  {isSealed ? `Arcano ${tarot.roman}` : `Arcano #${rIdx + 1}`}
                                </span>
                                <span className="text-[11px] font-black leading-tight truncate">
                                  {isSealed ? `${rune.icon} ${rune.runeName}` : 'Carta Oculta'}
                                </span>
                                <span className="text-[10px] opacity-85 truncate mt-0.5">
                                  {isSealed ? 'Ver carta' : rarityHint || 'Despertar'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Seletor Interativo para Poderes de Pilar (Alquimia / Sacrifício) */}
                  {pendingPillarAction && (
                    <div className="chimera-jackpot-pop rounded-2xl border border-amber-400/55 bg-gradient-to-r from-amber-950/40 via-purple-950/35 to-zinc-950 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-amber-100">
                        {pendingPillarAction === 'transmute' ? (
                          <span>
                            🔀 <strong>Alquimia de Categoria Ativa!</strong> Escolha 1 categoria abaixo para{' '}
                            <strong className="text-amber-300">rerrolar com D20 alto (10–20)</strong>:
                          </span>
                        ) : (
                          <span>
                            🗡️ <strong>Sacrifício de Pilar Ativo!</strong> Escolha 1 categoria para{' '}
                            <strong className="text-rose-300">dispensar completamente</strong> (abre mão apenas do XP dela):
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { key: 'year', label: '📅 Época', baseXp: r.baseYearXp },
                          { key: 'country', label: '🌍 Bloco', baseXp: r.baseCountryXp },
                          { key: 'genre', label: '🎭 Gêneros', baseXp: r.baseGenreXp },
                          { key: 'tag', label: '🏷️ Tags', baseXp: r.baseTagXp },
                        ]
                          .filter((p) => !sacSet.has(p.key))
                          .map((p) => (
                            <button
                              key={p.key}
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleApplyPillarAction(contract.id, p.key, pendingPillarAction)}
                              className={`px-3 py-1.5 rounded-xl border text-[11px] font-black cursor-pointer disabled:opacity-50 ${
                                pendingPillarAction === 'transmute'
                                  ? 'bg-sky-500/20 hover:bg-sky-400/30 border-sky-400/55 text-sky-100'
                                  : 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/55 text-rose-100'
                              }`}
                            >
                              {pendingPillarAction === 'transmute'
                                ? `🔀 Rerrolar ${p.label}`
                                : `🗡️ Sacrificar ${p.label} (-${p.baseXp} XP)`}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Os 4 Pilares (refletem mutações de Runas Comuns, Raras & Lendárias) */}
                  {(() => {
                    const legSet = new Set(r.legendaryJackpotPillars || []);
                    const cursedSet = new Set(r.cursedJackpotPillars || []);
                    const allBlockCountries = Array.from(
                      new Set([...(r.blockCountries || []), ...(r.extraBlockCountries || [])])
                    );
                    const allGoldTags = Array.from(new Set([r.jackpotTag, ...(r.extraJackpotTags || [])].filter(Boolean)));
                    const allGoldTagSet = new Set(allGoldTags);
                    const allGoldGenres = new Set(r.extraJackpotGenres || []);
                    const allJackpotCountries = Array.from(
                      new Set([r.jackpotCountry, ...(r.extraJackpotCountries || []).map((ej) => ej.name)].filter(Boolean))
                    );

                    const orderedCountries = [
                      ...allBlockCountries.filter((c) => legSet.has('country') || allJackpotCountries.includes(c)),
                      ...allBlockCountries.filter((c) => !legSet.has('country') && !allJackpotCountries.includes(c)),
                    ];
                    const countriesExpanded = Boolean(expandedCountriesByChimera[contract.id]);
                    const countryLimit = Math.max(8, allJackpotCountries.length);
                    const visibleCountries =
                      countriesExpanded || orderedCountries.length <= countryLimit
                        ? orderedCountries
                        : orderedCountries.slice(0, countryLimit);
                    const hiddenCountryCount = Math.max(0, orderedCountries.length - visibleCountries.length);

                    const rawTags = Array.from(new Set(Array.isArray(r.tags) ? r.tags : []));
                    const orderedTags = [
                      ...rawTags.filter((t) => legSet.has('tag') || allGoldTagSet.has(t)),
                      ...rawTags.filter((t) => !legSet.has('tag') && !allGoldTagSet.has(t)),
                    ];
                    const tagsExpanded = Boolean(expandedTagsByChimera[contract.id]);
                    const tagLimit = Math.max(6, allGoldTags.length);
                    const visibleTags =
                      tagsExpanded || orderedTags.length <= tagLimit
                        ? orderedTags
                        : orderedTags.slice(0, tagLimit);
                    const hiddenTagCount = Math.max(0, orderedTags.length - visibleTags.length);

                    const renderSacrificedContent = (titleLabel, freeDesc) => (
                      <div className="flex-1 flex flex-col items-center justify-center gap-2 py-4 text-center">
                        <span className="w-9 h-9 rounded-full bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-base">
                          🗡️
                        </span>
                        <div className="text-xs text-rose-300 font-black tracking-wide">
                          {titleLabel}
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-black/45 border border-zinc-700/80 text-[10px] text-zinc-400">
                          {freeDesc} ({isGoldMode ? '+0 🪙' : '+0 XP'})
                        </span>
                      </div>
                    );

                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 items-stretch">
                        {/* Pilar 1: Ano / Época */}
                        <div
                          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${
                            sacSet.has('year')
                              ? 'border-zinc-800 bg-zinc-950/60 opacity-75'
                              : legSet.has('year')
                              ? 'chimera-rune-legendary border-amber-300 bg-amber-950/35'
                              : 'border-emerald-500/30 bg-emerald-950/15'
                          }`}
                        >
                          {sacSet.has('year') ? (
                            renderSacrificedContent('1. Época Sacrificada', 'Qualquer ano aceito')
                          ) : (
                            <>
                              <div>
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-emerald-300">
                                  <span className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5" /> 1. Época
                                  </span>
                                  <span className="font-mono">+{fmtActPts(r.baseYearXp)}</span>
                                </div>
                                <div className="text-xl font-black font-mono text-white mt-2">
                                  {r.minYear} — {r.maxYear}
                                  {r.allowPost2000 && (
                                    <span className="ml-2 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10px] font-black align-middle">
                                      🚀 ou 2000+
                                    </span>
                                  )}
                                  {(r.extraYearRanges || []).map((rng, idx) => (
                                    <span
                                      key={`opp-yr-active-${idx}`}
                                      className="ml-2 px-2 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/55 text-fuchsia-200 text-[10px] font-black align-middle"
                                    >
                                      🙃 ou {rng.minYear}–{rng.maxYear}
                                    </span>
                                  ))}
                                </div>
                                <div className="text-[11px] text-emerald-200/75 mt-0.5">
                                  {r.eraLabel} • Faixa de {r.windowSize} anos
                                </div>
                                {optSet.has('year') && (
                                  <div className="mt-2 inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 text-[10px] font-bold">
                                    ♾️ Opcional (Completa sem bônus se fora)
                                  </div>
                                )}
                              </div>
                              <div
                                className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-1 ${
                                  cursedSet.has('year')
                                    ? 'bg-rose-950/45 border-rose-500/45 text-rose-200'
                                    : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                                }`}
                              >
                                <span>
                                  {cursedSet.has('year') ? (
                                    <strong>{Number(r.emperorCurseTaxMultiplier || 1) < 1 ? '🔱 Ceifado pelo Imperador' : '💀 Ceifado pela Morte'}</strong>
                                  ) : legSet.has('year') ? (
                                    <strong>👑 CATEGORIA 100% JACKPOT!</strong>
                                  ) : r.extraTargetYears?.length ? (
                                    <>🎰 Alvos: <strong>{r.targetYear} / {r.extraTargetYears.join(' / ')}</strong></>
                                  ) : (
                                    <>🎰 Jackpot Exato: <strong>{r.targetYear}</strong></>
                                  )}
                                </span>
                                <span className="font-mono font-black shrink-0">
                                  {cursedSet.has('year') ? `+0 ${isGoldMode ? '🪙' : 'XP'}` : `+${fmtActPts(r.jackpotYearXp)}`}
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Pilar 2: Bloco Regional */}
                        <div
                          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${
                            sacSet.has('country')
                              ? 'border-zinc-800 bg-zinc-950/60 opacity-75'
                              : legSet.has('country')
                              ? 'chimera-rune-legendary border-amber-300 bg-amber-950/35'
                              : 'border-sky-500/30 bg-sky-950/15'
                          }`}
                        >
                          {sacSet.has('country') ? (
                            renderSacrificedContent('2. Bloco Sacrificado', 'Qualquer país aceito')
                          ) : (
                            <>
                              <div>
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-sky-300">
                                  <span className="flex items-center gap-1.5">
                                    <Globe className="w-3.5 h-3.5" /> 2. Bloco Regional
                                  </span>
                                  <span className="font-mono">+{fmtActPts(r.baseCountryXp)}</span>
                                </div>
                                <div className="text-base font-black text-white mt-2">
                                  {r.blockIcon} {r.blockLabel}
                                  {r.extraBlockLabel ? ` + ${r.extraBlockLabel}` : ''}
                                </div>
                                {optSet.has('country') && (
                                  <div className="mt-1.5 inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 text-[10px] font-bold">
                                    🧭 Países Opcionais (Perde bônus se fora)
                                  </div>
                                )}
                                <div className={`flex flex-wrap gap-1 mt-2 ${countriesExpanded ? 'max-h-36 overflow-y-auto pr-0.5' : ''}`}>
                                  {visibleCountries.map((c) => {
                                    const isJackCountry = allJackpotCountries.includes(c);
                                    return (
                                      <span
                                        key={c}
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                          legSet.has('country') || isJackCountry
                                            ? 'bg-amber-400/15 border-amber-400/45 text-amber-200'
                                            : 'bg-zinc-900/90 border-zinc-700 text-zinc-300'
                                        }`}
                                      >
                                        {isJackCountry ? '🚩 ' : ''}
                                        {c}
                                      </span>
                                    );
                                  })}
                                </div>
                                {orderedCountries.length > countryLimit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedCountriesByChimera((prev) => ({
                                        ...prev,
                                        [contract.id]: !countriesExpanded,
                                      }))
                                    }
                                    className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-[10px] font-black cursor-pointer transition"
                                  >
                                    {countriesExpanded
                                      ? 'Recolher países ▲'
                                      : `🌍 +${hiddenCountryCount} países (${orderedCountries.length}) ▾`}
                                  </button>
                                )}
                              </div>
                              <div
                                className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-1 ${
                                  cursedSet.has('country')
                                    ? 'bg-rose-950/45 border-rose-500/45 text-rose-200'
                                    : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                                }`}
                              >
                                <span>
                                  {cursedSet.has('country') ? (
                                    <strong>{Number(r.emperorCurseTaxMultiplier || 1) < 1 ? '🔱 Ceifado pelo Imperador' : '💀 Ceifado pela Morte'}</strong>
                                  ) : legSet.has('country') ? (
                                    <strong>👑 BLOCO 100% JACKPOT!</strong>
                                  ) : allJackpotCountries.length > 1 ? (
                                    <>
                                      🎰 Jackpot{r.stackableCountryJackpots ? ' (Acumula)' : ''}:{' '}
                                      <strong>{allJackpotCountries.join(' / ')}</strong>
                                    </>
                                  ) : (
                                    <>🎰 País Jackpot: <strong>{r.jackpotCountry}</strong></>
                                  )}
                                </span>
                                <span className="font-mono font-black shrink-0">
                                  {cursedSet.has('country')
                                    ? `+0 ${isGoldMode ? '🪙' : 'XP'}`
                                    : `+${fmtActPts(r.jackpotCountryXp)}${r.stackableCountryJackpots ? '×' : ''}`}
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Pilar 3: Gêneros */}
                        <div
                          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${
                            sacSet.has('genre')
                              ? 'border-zinc-800 bg-zinc-950/60 opacity-75'
                              : legSet.has('genre')
                              ? 'chimera-rune-legendary border-amber-300 bg-amber-950/35'
                              : 'border-purple-500/30 bg-purple-950/15'
                          }`}
                        >
                          {sacSet.has('genre') ? (
                            renderSacrificedContent('3. Gêneros Sacrificados', 'Qualquer gênero aceito')
                          ) : (
                            <>
                              <div>
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-purple-300">
                                  <span className="flex items-center gap-1.5">
                                    <Film className="w-3.5 h-3.5" /> 3. Gêneros (1 de {(r.genres || []).length})
                                  </span>
                                  <span className="font-mono">+{fmtActPts(r.baseGenreXp)}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                                  {(r.genres || []).map((g, gIdx) => {
                                    const isGoldG = legSet.has('genre') || allGoldGenres.has(g);
                                    return (
                                      <React.Fragment key={g}>
                                        {gIdx > 0 && (
                                          <span className="text-[10px] font-black text-zinc-500 uppercase">OU</span>
                                        )}
                                        <span
                                          className={`px-2.5 py-1 rounded-xl border text-xs font-black ${
                                            isGoldG
                                              ? 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                                              : 'bg-purple-500/20 border-purple-400/45 text-purple-100'
                                          }`}
                                        >
                                          {isGoldG ? '👑 ' : ''}
                                          {g}
                                        </span>
                                      </React.Fragment>
                                    );
                                  })}
                                </div>
                                {optSet.has('genre') && (
                                  <div className="mt-2 inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 text-[10px] font-bold">
                                    🕊️ Gêneros Desativados (Sem bônus se fora)
                                  </div>
                                )}
                              </div>
                              <div
                                className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-1 ${
                                  cursedSet.has('genre')
                                    ? 'bg-rose-950/45 border-rose-500/45 text-rose-200'
                                    : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                                }`}
                              >
                                <span>
                                  {cursedSet.has('genre') ? (
                                    <strong>{Number(r.emperorCurseTaxMultiplier || 1) < 1 ? '🔱 Ceifado pelo Imperador' : '💀 Ceifado pela Morte'}</strong>
                                  ) : legSet.has('genre') ? (
                                    <strong>👑 GÊNEROS 100% JACKPOT!</strong>
                                  ) : r.emperorCartelGenres ? (
                                    <>🥃 Cartel Imperador: Todos acumulam (+{r.emperorCrimeBonusGoldPerGenre || 15} 🪙/gên.)!</>
                                  ) : r.extraJackpotGenres?.length ? (
                                    <>🌀 2+ Gên. ou Ouro ({r.extraJackpotGenres.join(' / ')}) acumulam!</>
                                  ) : (
                                    <>🎰 Quaisquer <strong>2 juntos</strong>!</>
                                  )}
                                </span>
                                <span className="font-mono font-black shrink-0">
                                  {cursedSet.has('genre')
                                    ? `+0 ${isGoldMode ? '🪙' : 'XP'}`
                                    : `+${fmtActPts(r.jackpotGenreXp)}${r.stackableGenreJackpots ? '×' : ''}`}
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Pilar 4: 5+ Tags Temáticas (compacto & expansível quando passa de 6 tags) */}
                        <div
                          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${
                            sacSet.has('tag')
                              ? 'border-zinc-800 bg-zinc-950/60 opacity-75'
                              : legSet.has('tag')
                              ? 'chimera-rune-legendary border-amber-300 bg-amber-950/35'
                              : 'border-amber-500/35 bg-amber-950/15'
                          }`}
                        >
                          {sacSet.has('tag') ? (
                            renderSacrificedContent('4. Tags Sacrificadas', 'Qualquer tag aceita')
                          ) : (
                            <>
                              <div>
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-amber-300">
                                  <span className="flex items-center gap-1.5">
                                    <Tag className="w-3.5 h-3.5" /> 4. Tags ({Number(r.minTagsRequired || 1)} de {orderedTags.length || 5})
                                  </span>
                                  <span className="font-mono">+{fmtActPts(r.baseTagXp)}</span>
                                </div>

                                <div
                                  className={`flex flex-wrap gap-1 mt-2 ${
                                    tagsExpanded ? 'max-h-40 overflow-y-auto pr-0.5' : ''
                                  }`}
                                >
                                  {visibleTags.map((t) => {
                                    const isJackpot = legSet.has('tag') || allGoldTagSet.has(t);
                                    return (
                                      <span
                                        key={t}
                                        className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 ${
                                          isJackpot
                                            ? 'bg-amber-400/20 border-amber-300/65 text-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.18)]'
                                            : 'bg-zinc-900/85 border-zinc-700/90 text-zinc-200'
                                        }`}
                                      >
                                        <span className="text-[10px] leading-none">
                                          {isJackpot ? '👑' : '🏷️'}
                                        </span>
                                        <span>{t}</span>
                                      </span>
                                    );
                                  })}
                                </div>

                                {orderedTags.length > tagLimit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedTagsByChimera((prev) => ({
                                        ...prev,
                                        [contract.id]: !tagsExpanded,
                                      }))
                                    }
                                    className="mt-1.5 w-full flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-xl border border-amber-400/45 bg-gradient-to-r from-fuchsia-500/15 via-amber-500/15 to-amber-400/15 hover:brightness-125 text-amber-200 text-[10.5px] font-black cursor-pointer transition"
                                  >
                                    {tagsExpanded
                                      ? 'Recolher tags ▲'
                                      : `🃏 Ver todas as ${orderedTags.length} tags (+${hiddenTagCount} ocultas) ▾`}
                                  </button>
                                )}

                                {Number(r.minTagsRequired || 1) > 1 && (
                                  <div className="mt-1.5 inline-flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full bg-fuchsia-500/25 border border-fuchsia-400/60 text-fuchsia-100 text-[10px] font-black">
                                    🃏 Exige ≥ {r.minTagsRequired} Tags (Sem Gêneros)
                                  </div>
                                )}
                                {optSet.has('tag') && (
                                  <div className="mt-1.5 inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 text-[10px] font-bold">
                                    🌑 Tags Opcionais (Sem bônus se não bater)
                                  </div>
                                )}
                              </div>
                              <div
                                className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-1 ${
                                  cursedSet.has('tag')
                                    ? 'bg-rose-950/45 border-rose-500/45 text-rose-200'
                                    : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                                }`}
                              >
                                <span>
                                  {cursedSet.has('tag') ? (
                                    <strong>{Number(r.emperorCurseTaxMultiplier || 1) < 1 ? '🔱 Ceifado pelo Imperador' : '💀 Ceifado pela Morte'}</strong>
                                  ) : legSet.has('tag') ? (
                                    <strong>👑 TODAS AS TAGS = JACKPOT!</strong>
                                  ) : allGoldTags.length > 1 ? (
                                    <>
                                      ☄️ Ouro{r.stackableTagJackpots ? ' (Acumula)' : ''}:{' '}
                                      <strong>{allGoldTags.join(' / ')}</strong>
                                    </>
                                  ) : (
                                    <>👑 Usar <strong>{r.jackpotTag}</strong></>
                                  )}
                                </span>
                                <span className="font-mono font-black shrink-0">
                                  {cursedSet.has('tag')
                                    ? `+0 ${isGoldMode ? '🪙' : 'XP'}`
                                    : `+${fmtActPts(r.jackpotTagXp)}${r.stackableTagJackpots ? '×' : ''}`}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Oráculo Inteligente & Alvo Travado (apenas os filmes da Quimera) */}
                  <div className="pt-3 border-t border-zinc-800/80 flex flex-col gap-3.5">
                    {/* Alvo Travado em Destaque */}
                    {r.pinnedTarget && (() => {
                      const pt = r.pinnedTarget;
                      const comp = pt.compatibility || {};
                      const pinBusy = pinBusyChimeraId === contract.id;
                      const isManualPin = pt.source === 'manual_title' && !pt.posterUrl;
                      return (
                        <div className="rounded-2xl border border-emerald-400/55 bg-gradient-to-br from-emerald-950/45 via-zinc-950 to-amber-950/20 p-3.5 sm:p-4 shadow-[0_0_28px_rgba(16,185,129,0.14)] flex flex-col sm:flex-row gap-3.5">
                          <div className="w-20 sm:w-24 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 border-2 border-emerald-400/60 shadow-lg shrink-0 relative">
                            {pt.posterUrl ? (
                              <img
                                src={pt.posterUrl}
                                alt={pt.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-zinc-900 to-amber-950/60 flex flex-col items-center justify-center p-2 text-center gap-1">
                                <Pin className="w-5 h-5 text-emerald-300" />
                                <span className="text-[9px] font-black uppercase tracking-wider text-amber-200 leading-tight">
                                  {isManualPin ? 'Título Próprio' : 'Alvo Selado'}
                                </span>
                              </div>
                            )}
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-emerald-400 text-slate-950 text-[8.5px] font-black uppercase tracking-wider shadow">
                              📌 Travado
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                            <div className="flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/55 text-emerald-200 text-[10px] font-black uppercase tracking-wider">
                                    <Pin className="w-3 h-3" />
                                    <span>Alvo Travado na Quimera ↔ Principal</span>
                                  </span>
                                  {pt.albumCount > 0 && (
                                    <span
                                      title={(pt.albumNames || []).join(', ')}
                                      className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/55 text-amber-200 text-[10px] font-black inline-flex items-center gap-0.5"
                                    >
                                      <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                                      <span>{pt.albumCount} {pt.albumCount === 1 ? 'Álbum' : 'Álbuns'}</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div>
                                <h4 className="text-base sm:text-lg font-black text-white leading-tight">
                                  {pt.title}
                                  {pt.releaseYear ? (
                                    <span className="text-zinc-400 font-mono text-sm font-bold ml-2">
                                      ({pt.releaseYear})
                                    </span>
                                  ) : null}
                                </h4>
                                <div className="text-[11px] text-zinc-400 mt-0.5">
                                  {[
                                    pt.runtime ? `${pt.runtime} min` : null,
                                    pt.countries?.length ? pt.countries.slice(0, 2).join(', ') : null,
                                    pt.directors?.length ? `Dir. ${pt.directors[0]}` : null,
                                    pt.genres?.length ? pt.genres.slice(0, 2).join(' • ') : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </div>
                              </div>

                              {pt.note && (
                                <div className="rounded-xl border border-amber-400/35 bg-amber-950/25 px-3 py-1.5 text-xs text-amber-100 italic">
                                  💭 &ldquo;{pt.note}&rdquo;
                                </div>
                              )}

                              {comp && Object.keys(comp).length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span
                                    className={`px-2 py-0.5 rounded-md border font-bold inline-flex items-center gap-1 ${
                                      comp.yearOk
                                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                                        : 'bg-rose-500/15 border-rose-400/45 text-rose-200'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Ano</span>
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md border font-bold inline-flex items-center gap-1 ${
                                      comp.countryOk
                                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                                        : 'bg-rose-500/15 border-rose-400/45 text-rose-200'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>País</span>
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md border font-bold inline-flex items-center gap-1 ${
                                      comp.genreOk
                                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                                        : 'bg-rose-500/15 border-rose-400/45 text-rose-200'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>
                                      {comp.genreOk && comp.matchedGenres?.length > 0
                                        ? `Gênero (${comp.matchedGenres[0]})`
                                        : 'Gênero (mín. 1)'}
                                    </span>
                                  </span>
                                  {(pt.synergyBadges || []).slice(0, 3).map((sb, idx) => (
                                    <span
                                      key={`${sb}_${idx}`}
                                      className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold"
                                    >
                                      {sb}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {comp?.warnings?.length > 0 && (
                                <div className="text-[10.5px] text-amber-300">
                                  ⚠️ {comp.warnings.join(' • ')}
                                </div>
                              )}
                              {pt.oraclePitch && (
                                <div className="text-[11px] text-zinc-300">
                                  {pt.oraclePitch}
                                </div>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenAddMovieForChimera({
                                    tmdbId: pt.tmdbId,
                                    title: pt.title,
                                    originalTitle: pt.originalTitle,
                                    releaseYear: pt.releaseYear,
                                  })
                                }
                                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Já Assisti — Concluir</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPickerContract(contract)}
                                className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-zinc-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Search className="w-3.5 h-3.5" />
                                <span>Trocar Alvo</span>
                              </button>
                              <button
                                type="button"
                                disabled={pinBusy}
                                onClick={() => handleUnpinChimeraTarget(contract.id)}
                                className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-950/60 border border-white/10 hover:border-rose-400/45 text-zinc-300 hover:text-rose-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                <span>{pinBusy ? 'Saindo...' : 'Destravar'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Cabeçalho + Barra de Inteligência do Oráculo */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-400" />
                          Oráculo de Pistas ({(r.tmdbSuggestions || []).length} filmes inéditos na faixa &amp; bloco)
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          Recalcule só os filmes pelo seu gosto/sinergia (seus pilares ativos não mudam) ou trave um filme para a Principal.
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: 'balanced', label: '✨ Equilibrado' },
                          { id: 'taste', label: '🧠 Meu Gosto' },
                          { id: 'synergy', label: '⚡ Combo/Álbum' },
                          { id: 'hidden_gem', label: '💎 Joias' },
                        ].map((m) => {
                          const isBusyThis = oracleBusyByChimera[contract.id] === m.id;
                          const anyBusy = Boolean(oracleBusyByChimera[contract.id]);
                          const activeMode = (r.oracleMode || 'balanced') === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              disabled={anyBusy}
                              onClick={() => handleRefreshChimeraSuggestions(contract.id, m.id)}
                              className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] font-black transition cursor-pointer inline-flex items-center gap-1 disabled:opacity-50 ${
                                activeMode
                                  ? 'bg-amber-400/20 border-amber-300/65 text-amber-100'
                                  : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-300'
                              }`}
                            >
                              {isBusyThis && <RefreshCw className="w-3 h-3 animate-spin" />}
                              <span>{m.label}</span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setPickerContract(contract)}
                          className="px-3 py-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>Travar Filme Próprio</span>
                        </button>
                      </div>
                    </div>

                    {Array.isArray(r.tmdbSuggestions) && r.tmdbSuggestions.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                        {r.tmdbSuggestions.map((sug) => {
                          const isPinnedThis =
                            r.pinnedTarget?.tmdbId != null &&
                            Number(r.pinnedTarget.tmdbId) === Number(sug.tmdbId);
                          const albumTooltip =
                            Array.isArray(sug.albumNames) && sug.albumNames.length > 0
                              ? `Álbuns: ${sug.albumNames.join(', ')}`
                              : undefined;
                          return (
                            <div
                              key={sug.tmdbId}
                              title={sug.oraclePitch || sug.title}
                              className={`group rounded-2xl border p-2.5 flex flex-col justify-between gap-2.5 transition-all ${
                                isPinnedThis
                                  ? 'border-emerald-400/70 bg-emerald-950/25 shadow-[0_0_20px_rgba(16,185,129,0.18)]'
                                  : 'border-zinc-800 hover:border-amber-400/50 bg-zinc-900/75'
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <div className="w-12 h-[4.5rem] rounded-lg overflow-hidden bg-zinc-800 shrink-0 relative border border-white/10">
                                  {sug.posterUrl ? (
                                    <img
                                      src={sug.posterUrl}
                                      alt={sug.title}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                      <Film className="w-4 h-4" />
                                    </div>
                                  )}
                                  {sug.albumCount > 0 && (
                                    <span
                                      title={albumTooltip}
                                      className="absolute top-1 right-1 px-1 py-0.5 rounded-full bg-zinc-950/90 border border-amber-400/70 text-amber-200 text-[8.5px] font-black inline-flex items-center gap-0.5"
                                    >
                                      <Star className="w-2 h-2 fill-amber-300 text-amber-300" />
                                      <span>{sug.albumCount}</span>
                                    </span>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                                  <div className="text-xs font-bold text-zinc-100 line-clamp-2 leading-snug group-hover:text-amber-200">
                                    {sug.title}
                                  </div>
                                  <div className="text-[10px] font-mono text-zinc-400">
                                    {sug.releaseYear || '?'}
                                    {sug.runtime ? ` • ${sug.runtime} min` : ''}
                                  </div>
                                  {sug.directors?.length > 0 && (
                                    <div className="text-[9.5px] text-zinc-400 truncate">
                                      Dir. {sug.directors[0]}
                                    </div>
                                  )}
                                  {Array.isArray(sug.genres) && sug.genres.length > 0 && (
                                    <div className="text-[9.5px] text-purple-300/90 truncate">
                                      {sug.genres.slice(0, 2).join(', ')}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Sinais de Sinergia & Bônus (sem notas e sem % DNA) */}
                              {(sug.synergyBadges || []).some((b) => !b.startsWith('⭐')) && (
                                <div className="flex flex-wrap gap-1">
                                  {(sug.synergyBadges || [])
                                    .filter((b) => !b.startsWith('⭐'))
                                    .slice(0, 2)
                                    .map((sb, i) => (
                                      <span
                                        key={`${sb}_${i}`}
                                        className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[9px] font-bold truncate max-w-full"
                                      >
                                        {sb}
                                      </span>
                                    ))}
                                </div>
                              )}

                              {/* Botão Único: Travar / Destravar Alvo */}
                              <div className="flex items-center pt-0.5">
                                <button
                                  type="button"
                                  disabled={pinBusyChimeraId === contract.id}
                                  onClick={() =>
                                    isPinnedThis
                                      ? handleUnpinChimeraTarget(contract.id)
                                      : handlePinChimeraTarget(contract.id, {
                                          tmdbId: sug.tmdbId,
                                          title: sug.title,
                                          originalTitle: sug.originalTitle,
                                          releaseYear: sug.releaseYear,
                                          posterUrl: sug.posterUrl,
                                          backdropUrl: sug.backdropUrl || null,
                                          runtime: sug.runtime || null,
                                          countries: sug.countries || [],
                                          genres: sug.genres || [],
                                          directors: sug.directors || [],
                                          source: 'suggestion',
                                        })
                                  }
                                  className={`w-full px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer transition disabled:opacity-50 ${
                                    isPinnedThis
                                      ? 'bg-emerald-400 text-slate-950'
                                      : 'bg-zinc-800 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/50 text-zinc-200 hover:text-emerald-200'
                                  }`}
                                >
                                  <Pin className="w-3 h-3" />
                                  <span>{isPinnedThis ? 'Alvo Travado' : 'Travar Alvo'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-500 italic">
                        Clique em <strong>Travar Filme Próprio</strong> ou recalcule os filmes com o Oráculo acima — qualquer obra compatível acenderá esta Quimera automaticamente!
                      </div>
                    )}
                  </div>

                  {/* Controles Lab por Quimera */}
                  {showLabTools && (
                    <div className="pt-3 border-t border-cyan-500/20 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-cyan-300/90">
                        🧪 Teste instantâneo para Quimera #{contract.id}:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLabSimulateMatch(contract.id, 'normal')}
                          disabled={actionBusy}
                          className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                        >
                          ✨ Simular Match Base
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLabSimulateMatch(contract.id, 'full_jackpot')}
                          disabled={actionBusy}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400/25 to-emerald-400/25 hover:from-amber-400/40 hover:to-emerald-400/40 border border-amber-300/60 text-amber-100 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                        >
                          🎰 Simular Full Jackpot (4/4)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineChimera(contract.id)}
                          disabled={actionBusy || (wallet.declineChipsRemaining ?? 0) <= 0}
                          className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 text-sky-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          🪶 Declinar (+1 Ficha)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDiscardChimera(contract.id)}
                          disabled={actionBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/45 text-rose-200 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remover (Lab)
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. GRIMÓRIO DE QUIMERAS DESPERTADAS */}
      {claimedHistory.length > 0 && (
        <section className="flex flex-col gap-3 pt-2">
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-200 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Grimório de Quimeras Concluídas ({claimedHistory.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {claimedHistory.map((item) => {
              const md = item.matchDetails || {};
              const r = item.recipe;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5 flex items-center gap-3.5"
                >
                  <div className="w-12 h-[4.5rem] rounded-xl overflow-hidden bg-zinc-900 border border-amber-500/35 shrink-0">
                    {item.matchedMovie?.posterUrl ? (
                      <img
                        src={item.matchedMovie.posterUrl}
                        alt={item.matchedMovie.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600">
                        <Film className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-white truncate">
                      {item.matchedMovie?.title || `Quimera #${item.id}`}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                      {r.blockIcon} {r.blockLabel} • {r.minYear}–{r.maxYear}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {item.xpAwarded > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-mono font-black">
                          +{item.xpAwarded} XP
                        </span>
                      )}
                      {Number(item.goldAwarded || 0) > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-[10px] font-mono font-black">
                          +{item.goldAwarded} 🪙
                        </span>
                      )}
                      {item.xpAwarded <= 0 && Number(item.goldAwarded || 0) <= 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] font-mono font-black">
                          Colhida
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-bold">
                        🎰 {md.jackpotsHitCount || 0}/4 Jackpots
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* MODAL RPG DE ABATE & JACKPOT DOURADO AO COLHER XP */}
      <ChimeraAwakenCeremony
        contract={awakenContract}
        revealStep={awakenRevealStep}
        claiming={awakenClaiming}
        claimResult={awakenClaimResult}
        onConfirmClaim={handleConfirmClaimXp}
        onClose={handleCloseAwakenModal}
      />

      {/* MODAL CÓDICE DAS CARTAS DE TARÔ */}
      {showRuneCodex && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-3xl border border-purple-400/50 bg-zinc-950 p-6 shadow-[0_0_60px_rgba(168,85,247,0.28)] flex flex-col gap-5">
            <div className="flex flex-col gap-3 border-b border-white/10 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                      🔮 Grimório Roguelike &amp; Tarô Cinéfilo • {discoveredTarotCount}/{runeCatalog.length || 49} Descobertas
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 text-[10px] font-mono font-black text-emerald-200"
                      title="Total de cartas de Tarô escolhidas nas Quimeras"
                    >
                      🎲 Total Sorteadas: {totalTarotDrawn}×
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white mt-1">
                    Códice das {runeCatalog.length || 49} Cartas de Tarô ({TAROT_ARCANAS_LIST.length} Arcanos • Raridades &amp; Maldições)
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Cartas ainda não sorteadas ficam ocultas como no Grimório da Sessão Secreta. Alterne entre{' '}
                    <strong className="text-zinc-200">Raridades</strong> ou{' '}
                    <strong className="text-zinc-200">Arcanos Maiores (0 a XXI)</strong>.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCodexRevealAll((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer ${
                      codexRevealAll
                        ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    {codexRevealAll ? '👁️ Mostrando Todas' : '👁️ Espiar Todas'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRuneCodex(false)}
                    className="text-zinc-400 hover:text-white cursor-pointer p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Abas do Códice: Por Raridade | Por Arcanos */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/60 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setCodexViewMode('rarity')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                      codexViewMode === 'rarity'
                        ? 'bg-purple-500 text-white shadow'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    ✨ Por Raridade
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodexViewMode('arcana')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                      codexViewMode === 'arcana'
                        ? 'bg-amber-400 text-zinc-950 shadow'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    🃏 Por Arcanos (0 a XXI)
                  </button>
                </div>

                {codexViewMode === 'arcana' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCodexSelectedArcana('all')}
                      className={`px-2.5 py-1 rounded-full border text-[10.5px] font-black transition cursor-pointer ${
                        codexSelectedArcana === 'all'
                          ? 'bg-amber-400 text-zinc-950 border-amber-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                      }`}
                    >
                      Todos ({TAROT_ARCANAS_LIST.length})
                    </button>
                    {TAROT_ARCANAS_LIST.map((arc) => (
                      <button
                        key={arc.key}
                        type="button"
                        onClick={() => setCodexSelectedArcana(arc.key)}
                        className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold transition cursor-pointer ${
                          codexSelectedArcana === arc.key
                            ? 'bg-purple-500/35 border-purple-300 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {arc.roman} • {arc.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {codexViewMode === 'rarity' ? (
              [
                {
                  key: 'legendary',
                  title: '👑 Cartas de Tarô Lendárias — Convertem Categorias Inteiras em Jackpot ou Amplificam XP',
                  cardCls: 'border-amber-400/55 bg-amber-950/20 hover:bg-amber-950/35 text-amber-100',
                  badgeCls: 'bg-amber-400 text-zinc-950',
                },
                {
                  key: 'rare',
                  title: '💠 Cartas de Tarô Raras — 2º Sorteio, Viradas de Caos (O Louco) ou Poderes de Pilar',
                  cardCls: 'border-sky-400/50 bg-sky-950/20 hover:bg-sky-950/35 text-sky-100',
                  badgeCls: 'bg-sky-400/25 border border-sky-300/60 text-sky-100',
                },
                {
                  key: 'common',
                  title: '⚪ Cartas de Tarô Comuns — Bônus Diretos & Flexibilidade na Caçada',
                  cardCls: 'border-zinc-700 bg-zinc-900/80 hover:bg-zinc-800/85 text-zinc-100',
                  badgeCls: 'bg-zinc-700 text-zinc-100',
                },
                {
                  key: 'cursed',
                  title: '💀 Maldições Ocultas da Mesa (Arcano XIII • A Morte, Arcano 0 • O Louco & Arcano IV • O Imperador)',
                  cardCls: 'border-rose-500/60 bg-rose-950/30 hover:bg-rose-950/45 text-rose-100',
                  badgeCls: 'bg-rose-600/40 border border-rose-400/70 text-rose-100',
                },
              ].map((group) => {
                const items = runeCatalog.filter((x) => x.rarity === group.key);
                if (items.length === 0) return null;
                return (
                  <div key={group.key} className="flex flex-col gap-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wider text-zinc-300">
                      {group.title}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {items.map((rune) => {
                        const tarot = getRuneTarotMeta(rune);
                        const timesDrawn = Number(tarotCountsById[rune.id] || 0);
                        const unlocked = codexRevealAll || showLabTools || timesDrawn > 0;
                        return (
                          <button
                            key={rune.id}
                            type="button"
                            onClick={() => {
                              if (unlocked) setInspectedTarotRune(rune);
                            }}
                            className={`rounded-2xl border p-3 flex items-start gap-3 text-left transition-all ${
                              unlocked
                                ? `cursor-pointer hover:scale-[1.01] ${group.cardCls}`
                                : 'cursor-default border-zinc-800/90 bg-zinc-950/90 text-zinc-400'
                            }`}
                          >
                            <div className="relative w-14 aspect-[2/3] rounded-lg overflow-hidden shrink-0 border border-white/20 bg-black shadow-md">
                              <img
                                src={tarot.image}
                                alt={unlocked ? `${tarot.roman} - ${tarot.name}` : 'Carta de Tarô Oculta'}
                                className={`w-full h-full object-cover ${
                                  unlocked ? '' : 'brightness-[0.15] contrast-150 grayscale'
                                }`}
                              />
                              {!unlocked && (
                                <div className="absolute inset-0 flex items-center justify-center text-zinc-300 text-base font-black">
                                  ?
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-black uppercase tracking-wider opacity-80 truncate">
                                  {unlocked ? `Arcano ${tarot.roman} • ${tarot.name}` : 'Arcano ??? • Mistério'}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black border ${
                                      timesDrawn > 0
                                        ? 'bg-amber-400/95 border-amber-100 text-slate-950'
                                        : 'bg-black/75 border-zinc-700/80 text-zinc-400'
                                    }`}
                                    title={`Sorteada ${timesDrawn} ${timesDrawn === 1 ? 'vez' : 'vezes'}`}
                                  >
                                    {timesDrawn}×
                                  </span>
                                  {unlocked ? (
                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${group.badgeCls}`}>
                                      {rune.shortTag}
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[9px] font-black text-zinc-400 inline-flex items-center gap-0.5">
                                      <Lock className="w-2.5 h-2.5" /> Oculta
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="text-sm font-black leading-tight">
                                {unlocked ? `${rune.icon} ${rune.runeName}` : '??? Habilidade de Tarô Oculta'}
                              </span>
                              <p className="text-[11px] opacity-90 leading-relaxed">
                                {unlocked
                                  ? rune.label
                                  : 'Esta carta ainda não apareceu nas suas Quimeras. Clique em “Espiar Todas” acima se quiser revelar o arquivo.'}
                              </p>
                              {unlocked && (
                                <span className="text-[10px] font-bold opacity-65 mt-0.5">
                                  🔍 Clique para ampliar a carta e ver referências
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col gap-5">
                {TAROT_ARCANAS_LIST.filter(
                  (arc) => codexSelectedArcana === 'all' || arc.key === codexSelectedArcana
                ).map((arc) => {
                  const items = runeCatalog.filter((r) => getRuneTarotMeta(r).key === arc.key);
                  if (items.length === 0) return null;
                  const arcDrawnTotal = items.reduce(
                    (acc, r) => acc + Number(tarotCountsById[r.id] || 0),
                    0
                  );
                  const arcDiscoveredCount = items.filter(
                    (r) => Number(tarotCountsById[r.id] || 0) > 0
                  ).length;
                  const arcUnlocked = codexRevealAll || showLabTools || arcDiscoveredCount > 0;
                  return (
                    <div
                      key={arc.key}
                      className={`rounded-3xl border bg-zinc-900/55 p-4 sm:p-5 flex flex-col gap-4 ${
                        arcUnlocked ? arc.accentBorder : 'border-zinc-800'
                      }`}
                    >
                      {/* Cabeçalho do Arcano com a Carta em Destaque */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border-b border-white/10 pb-4">
                        <button
                          type="button"
                          onClick={() => {
                            if (arcUnlocked) setInspectedTarotRune(items[0]);
                          }}
                          className={`relative w-20 sm:w-24 aspect-[2/3] rounded-xl overflow-hidden shrink-0 border-2 bg-black transition-transform ${
                            arcUnlocked
                              ? `cursor-pointer hover:scale-105 ${arc.accentBorder} ${arc.accentGlow}`
                              : 'cursor-default border-zinc-800'
                          }`}
                          title={arcUnlocked ? `Ampliar Arcano ${arc.roman} — ${arc.name}` : 'Arcano ainda não descoberto'}
                        >
                          <img
                            src={arc.image}
                            alt={arcUnlocked ? `Arcano ${arc.roman} - ${arc.name}` : 'Arcano Oculto'}
                            className={`w-full h-full object-cover ${
                              arcUnlocked ? '' : 'brightness-[0.15] contrast-150 grayscale'
                            }`}
                          />
                          {!arcUnlocked && (
                            <div className="absolute inset-0 flex items-center justify-center text-zinc-300 text-2xl font-black">
                              ?
                            </div>
                          )}
                        </button>
                        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${
                                arcUnlocked
                                  ? arc.accentBadge
                                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {arcUnlocked ? `Arcano ${arc.roman} • ${arc.name}` : 'Arcano ??? • Oculto'}
                            </span>
                            <span className="text-[10.5px] font-mono text-zinc-400">
                              {arcDiscoveredCount}/{items.length} descobertas • 🎲 {arcDrawnTotal}× tirada
                            </span>
                          </div>
                          <h4 className="text-base sm:text-lg font-black text-white">
                            {arcUnlocked ? arc.subtitle : '??? Segredo Não Revelado do Tarô'}
                          </h4>
                          <p className="text-xs text-zinc-300 leading-relaxed">
                            {arcUnlocked
                              ? arc.meaning
                              : 'Nenhuma habilidade deste Arcano foi sorteada ainda nas suas Quimeras. Clique em “Espiar Todas” se quiser revelar.'}
                          </p>
                        </div>
                      </div>

                      {/* Cartas / Habilidades pertencentes a este Arcano */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {items.map((rune) => {
                          const timesDrawn = Number(tarotCountsById[rune.id] || 0);
                          const unlocked = codexRevealAll || showLabTools || timesDrawn > 0;
                          const rarityMeta =
                            rune.rarity === 'cursed'
                              ? {
                                  label: '💀 Maldição',
                                  cls: 'border-rose-500/60 bg-rose-950/30 hover:bg-rose-950/45 text-rose-100',
                                  pill: 'bg-rose-600/45 border border-rose-400/75 text-rose-100',
                                }
                              : rune.rarity === 'legendary'
                              ? {
                                  label: '👑 Lendária',
                                  cls: 'border-amber-400/55 bg-amber-950/20 hover:bg-amber-950/35 text-amber-100',
                                  pill: 'bg-amber-400 text-zinc-950',
                                }
                              : rune.rarity === 'rare'
                              ? {
                                  label: '💠 Rara',
                                  cls: 'border-sky-400/50 bg-sky-950/20 hover:bg-sky-950/35 text-sky-100',
                                  pill: 'bg-sky-400/25 border border-sky-300/60 text-sky-100',
                                }
                              : {
                                  label: '⚪ Comum',
                                  cls: 'border-zinc-700 bg-zinc-950/80 hover:bg-zinc-900 text-zinc-100',
                                  pill: 'bg-zinc-700 text-zinc-100',
                                };
                          return (
                            <button
                              key={rune.id}
                              type="button"
                              onClick={() => {
                                if (unlocked) setInspectedTarotRune(rune);
                              }}
                              className={`rounded-2xl border p-3.5 text-left transition-all flex flex-col gap-1.5 ${
                                unlocked
                                  ? `cursor-pointer hover:scale-[1.01] ${rarityMeta.cls}`
                                  : 'cursor-default border-zinc-800 bg-zinc-950/90 text-zinc-500'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase ${
                                      unlocked ? rarityMeta.pill : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
                                    }`}
                                  >
                                    {unlocked ? rarityMeta.label : '🔒 Oculta'}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black border ${
                                      timesDrawn > 0
                                        ? 'bg-amber-400/95 border-amber-100 text-slate-950'
                                        : 'bg-black/75 border-zinc-800 text-zinc-400'
                                    }`}
                                  >
                                    {timesDrawn}×
                                  </span>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-black/50 border border-white/15 text-[9.5px] font-bold text-zinc-200 truncate">
                                  {unlocked ? rune.shortTag : '???'}
                                </span>
                              </div>
                              <div className="text-sm font-black leading-tight mt-0.5">
                                {unlocked ? `${rune.icon} ${rune.runeName}` : '??? Habilidade Oculta'}
                              </div>
                              <p className="text-[11px] opacity-90 leading-relaxed">
                                {unlocked
                                  ? rune.label
                                  : 'Sorteie esta carta na Mesa de Tarô ou ative “Espiar Todas” acima para revelar.'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <TarotCardShowcaseModal rune={inspectedTarotRune} onClose={() => setInspectedTarotRune(null)} />

      <ChimeraTargetPickerModal
        contract={pickerContract}
        onClose={() => setPickerContract(null)}
        onPinTarget={handlePinChimeraTarget}
      />
    </div>
  );
}
