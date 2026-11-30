import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { X, HelpCircle, History, RotateCw, Hand } from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';
import {
  playChimeraTarotRarityRevealSound,
  playMysteryClockTickSound,
  playMysteryPointerLockSound,
  playTrophySound,
} from '../utils/trophyAudio';
import { dispatchHarlequinProfileSync } from '../utils/harlequinEvents';

const RARITY_STAGE_THEME = {
  common: {
    id: 'common',
    crest: '🥉',
    title: 'COMUM',
    fullTitle: 'RARIDADE COMUM',
    shortLabel: 'Comum',
    chancePct: 45,
    startDeg: -10.8 + 21.6, // 10.8
    endDeg: 172.8,
    midDeg: 91.8,
    border: 'border-emerald-400/75',
    text: 'text-emerald-300',
    badge: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
    ringColor: '#10b981',
    sliceFill: '#065f46',
    sliceActiveFill: '#10b981',
    particles: ['✦', '🪙', '🍀', '🥉', '✧', '🎞️'],
  },
  rare: {
    id: 'rare',
    crest: '🥈',
    title: 'RARO',
    fullTitle: 'RARIDADE RARA',
    shortLabel: 'Raro',
    chancePct: 33,
    startDeg: 172.8,
    endDeg: 291.6,
    midDeg: 232.2,
    border: 'border-sky-400/80',
    text: 'text-sky-300',
    badge: 'bg-sky-500/20 border-sky-400/65 text-sky-200',
    ringColor: '#38bdf8',
    sliceFill: '#0c4a6e',
    sliceActiveFill: '#38bdf8',
    particles: ['✦', '💎', '🥈', '⚡', '✧', '❄️'],
  },
  epic: {
    id: 'epic',
    crest: '💜',
    title: 'ÉPICO',
    fullTitle: 'RARIDADE ÉPICA!',
    shortLabel: 'Épico',
    chancePct: 16,
    startDeg: 291.6,
    endDeg: 349.2,
    midDeg: 320.4,
    border: 'border-purple-400/85',
    text: 'text-purple-200',
    badge: 'bg-purple-500/25 border-purple-400/70 text-purple-100',
    ringColor: '#a855f7',
    sliceFill: '#581c87',
    sliceActiveFill: '#c084fc',
    particles: ['✦', '🔮', '💜', '⚡', '★', '🌪️'],
  },
  legendary: {
    id: 'legendary',
    crest: '👑',
    title: 'LENDÁRIO',
    fullTitle: 'LENDÁRIO SUPREMO!!',
    shortLabel: 'Lendário',
    chancePct: 6,
    startDeg: -10.8,
    endDeg: 10.8,
    midDeg: 0,
    border: 'border-amber-300',
    text: 'text-amber-200',
    badge: 'bg-amber-500/30 border-amber-300/85 text-amber-100',
    ringColor: '#fbbf24',
    sliceFill: '#92400e',
    sliceActiveFill: '#fbbf24',
    particles: ['👑', '✨', '🏆', '🪙', '★', '🔥'],
  },
};

const RARITY_DIAL_ORDER = ['legendary', 'common', 'rare', 'epic'];
const ROMAN_NUMERALS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

const CX = 210;
const CY = 210;

function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function polarToXY(r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad),
  };
}

function describeDonutSector(rInner, rOuter, startDeg, endDeg) {
  const sweep = endDeg - startDeg;
  const largeArc = sweep > 180 ? 1 : 0;
  const pOuterStart = polarToXY(rOuter, startDeg);
  const pOuterEnd = polarToXY(rOuter, endDeg);
  const pInnerEnd = polarToXY(rInner, endDeg);
  const pInnerStart = polarToXY(rInner, startDeg);
  return [
    `M ${pOuterStart.x.toFixed(2)} ${pOuterStart.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${pOuterEnd.x.toFixed(2)} ${pOuterEnd.y.toFixed(2)}`,
    `L ${pInnerEnd.x.toFixed(2)} ${pInnerEnd.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${pInnerStart.x.toFixed(2)} ${pInnerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function getRarityAtAngle(deg) {
  const a = normalizeDeg(deg);
  if (a >= 349.2 || a < 10.8) return 'legendary';
  if (a < 172.8) return 'common';
  if (a < 291.6) return 'rare';
  return 'epic';
}

function getItemIndexAtAngle(deg, itemCount) {
  if (!itemCount || itemCount <= 0) return 0;
  const span = 360 / itemCount;
  const shifted = normalizeDeg(deg + span / 2);
  return Math.floor(shifted / span) % itemCount;
}

function pickRandomAngleInsideRarity(rarity) {
  const meta = RARITY_STAGE_THEME[rarity] || RARITY_STAGE_THEME.common;
  const span = meta.endDeg - meta.startDeg;
  return meta.midDeg + (Math.random() - 0.5) * span * 0.52;
}

function playMysteryRevealSoundByRarity(rarity, soundEnabled = true) {
  if (!soundEnabled) return;
  const r = String(rarity || 'common').toLowerCase();
  if (r === 'legendary') {
    playChimeraTarotRarityRevealSound('legendary');
    return;
  }
  if (r === 'epic') {
    playTrophySound('epic');
    return;
  }
  if (r === 'rare') {
    playTrophySound('silver');
    return;
  }
  playTrophySound('bronze');
}

function shortenDialItemLabel(label = '') {
  return String(label || '')
    .replace(/^\+1\s+/i, '+1 ')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\bdos Pergaminhos\b/gi, '')
    .replace(/\bda Sessão Secreta\b/gi, 'Secreta')
    .replace(/\bda Quimera\b/gi, 'Quimera')
    .replace(/\bde Criação de Quimera\b/gi, 'Quimera')
    .replace(/\bde Pergaminho 4×4\b/gi, 'Cartela 4×4')
    .replace(/\bInédita do Camarim\b/gi, 'Inédita')
    .trim();
}

export default function MysteryBoxGachaModal({
  isOpen,
  onClose,
  status,
  onStatusChange,
  onRefreshGuildCounts,
  showLabTools = false,
  soundEnabled = true,
}) {
  // 'idle' | 'spinning_rarity' | 'locking_rarity' | 'rarity_locked' | 'spinning_item' | 'locking_item' | 'treasure_revealed'
  const [phase, setPhase] = useState('idle');
  const [activeSubView, setActiveSubView] = useState('stage'); // 'stage' | 'odds' | 'history'
  const [rarityPointerDeg, setRarityPointerDeg] = useState(0);
  const [itemPointerDeg, setItemPointerDeg] = useState(210);
  const [activePull, setActivePull] = useState(null);
  const [buyingTicket, setBuyingTicket] = useState(false);
  const [windingRequest, setWindingRequest] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const rafRef = useRef(null);
  const timeoutRef = useRef(null);
  const pendingStatusRef = useRef(null);
  const pullRef = useRef(null);
  const rarityDegRef = useRef(0);
  const itemDegRef = useRef(210);
  const lastSoundSectorRef = useRef('');
  const coastRarityTargetRef = useRef(null);
  const coastItemTargetRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const rarityTiersRef = useRef(status?.mysteryBox?.rarityTiers);
  const onStatusChangeRef = useRef(onStatusChange);
  const onRefreshGuildCountsRef = useRef(onRefreshGuildCounts);

  soundEnabledRef.current = soundEnabled;
  rarityTiersRef.current = status?.mysteryBox?.rarityTiers;
  onStatusChangeRef.current = onStatusChange;
  onRefreshGuildCountsRef.current = onRefreshGuildCounts;

  const stopLoops = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopLoops();
      setPhase('idle');
      setActiveSubView('stage');
      setActivePull(null);
      pullRef.current = null;
      pendingStatusRef.current = null;
      coastRarityTargetRef.current = null;
      coastItemTargetRef.current = null;
      setWindingRequest(false);
      setBuyingTicket(false);
      setErrorMsg('');
      rarityDegRef.current = 0;
      itemDegRef.current = 210;
      setRarityPointerDeg(0);
      setItemPointerDeg(210);
    }
    return () => stopLoops();
  }, [isOpen, stopLoops]);

  const isBusy =
    windingRequest ||
    phase === 'spinning_rarity' ||
    phase === 'locking_rarity' ||
    phase === 'rarity_locked' ||
    phase === 'spinning_item' ||
    phase === 'locking_item';

  // Loop dirigido exclusivamente por fase (escopo local por effect evita cancelamento cruzado de rAF)
  useEffect(() => {
    if (!isOpen) return undefined;

    if (phase === 'spinning_rarity') {
      let cancelled = false;
      let rafId = 0;
      let prevTime = performance.now();
      lastSoundSectorRef.current = getRarityAtAngle(rarityDegRef.current);
      const tick = (now) => {
        if (cancelled) return;
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;
        const speed = 470 + Math.sin(now * 0.007) * 35;
        const nextDeg = rarityDegRef.current + speed * dt;
        rarityDegRef.current = nextDeg;
        setRarityPointerDeg(nextDeg);

        const rUnder = getRarityAtAngle(nextDeg);
        const pinStep = Math.floor(nextDeg / 30);
        const token = `${rUnder}_${pinStep}`;
        if (token !== lastSoundSectorRef.current) {
          const prevRarity = String(lastSoundSectorRef.current).split('_')[0];
          lastSoundSectorRef.current = token;
          if (soundEnabledRef.current && rUnder !== prevRarity) {
            playMysteryClockTickSound(
              rUnder === 'legendary' ? 'legendary' : rUnder === 'epic' ? 'epic' : 'normal'
            );
          }
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
      return () => {
        cancelled = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    if (phase === 'locking_rarity') {
      const target = coastRarityTargetRef.current;
      if (!target) {
        setPhase('rarity_locked');
        return undefined;
      }
      const { fromDeg, endDeg, durationMs, winningRarity } = target;
      let cancelled = false;
      let rafId = 0;
      const startTime = performance.now();
      let prevSoundZone = getRarityAtAngle(fromDeg);

      const animateCoast = (now) => {
        if (cancelled) return;
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3.15);
        const curDeg = fromDeg + (endDeg - fromDeg) * eased;
        rarityDegRef.current = curDeg;
        setRarityPointerDeg(curDeg);

        const zone = `${getRarityAtAngle(curDeg)}_${Math.floor(curDeg / 36)}`;
        if (zone !== prevSoundZone) {
          prevSoundZone = zone;
          if (soundEnabledRef.current) {
            const rCur = getRarityAtAngle(curDeg);
            playMysteryClockTickSound(rCur === 'legendary' ? 'legendary' : 'normal');
          }
        }

        if (t < 1) {
          rafId = window.requestAnimationFrame(animateCoast);
        } else {
          rarityDegRef.current = endDeg;
          setRarityPointerDeg(endDeg);
          if (soundEnabledRef.current) {
            playMysteryPointerLockSound(winningRarity);
          }
          setPhase('rarity_locked');
        }
      };

      rafId = window.requestAnimationFrame(animateCoast);
      return () => {
        cancelled = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    if (phase === 'rarity_locked') {
      let cancelled = false;
      const timerId = window.setTimeout(() => {
        if (cancelled) return;
        const startDeg = normalizeDeg(rarityDegRef.current);
        itemDegRef.current = startDeg;
        setItemPointerDeg(startDeg);
        setPhase('spinning_item');
      }, 820);
      return () => {
        cancelled = true;
        window.clearTimeout(timerId);
      };
    }

    if (phase === 'spinning_item') {
      let cancelled = false;
      let rafId = 0;
      let prevTime = performance.now();
      const lockedRarity = pullRef.current?.rarity || 'common';
      const tierCfg = (rarityTiersRef.current || []).find((t) => t.rarity === lockedRarity);
      const count = Math.max(1, tierCfg?.items?.length || 1);
      lastSoundSectorRef.current = String(getItemIndexAtAngle(itemDegRef.current, count));

      const tick = (now) => {
        if (cancelled) return;
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;
        const speed = 415 + Math.cos(now * 0.008) * 30;
        const nextDeg = itemDegRef.current + speed * dt;
        itemDegRef.current = nextDeg;
        setItemPointerDeg(nextDeg);

        const idxUnder = getItemIndexAtAngle(nextDeg, count);
        if (String(idxUnder) !== lastSoundSectorRef.current) {
          lastSoundSectorRef.current = String(idxUnder);
          if (soundEnabledRef.current) {
            playMysteryClockTickSound(
              lockedRarity === 'legendary' ? 'legendary' : lockedRarity === 'epic' ? 'epic' : 'rare'
            );
          }
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
      return () => {
        cancelled = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    if (phase === 'locking_item') {
      const target = coastItemTargetRef.current;
      if (!target) {
        setPhase('treasure_revealed');
        return undefined;
      }
      const { fromDeg, endDeg, durationMs, pull, count } = target;
      let cancelled = false;
      let rafId = 0;
      const startTime = performance.now();
      let lastIdx = getItemIndexAtAngle(fromDeg, count);

      const animateItemCoast = (now) => {
        if (cancelled) return;
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3.1);
        const curDeg = fromDeg + (endDeg - fromDeg) * eased;
        itemDegRef.current = curDeg;
        setItemPointerDeg(curDeg);

        const curIdx = getItemIndexAtAngle(curDeg, count);
        if (curIdx !== lastIdx) {
          lastIdx = curIdx;
          if (soundEnabledRef.current) {
            playMysteryClockTickSound(
              pull.rarity === 'legendary' ? 'legendary' : pull.rarity === 'epic' ? 'epic' : 'rare'
            );
          }
        }

        if (t < 1) {
          rafId = window.requestAnimationFrame(animateItemCoast);
        } else {
          itemDegRef.current = endDeg;
          setItemPointerDeg(endDeg);
          setPhase('treasure_revealed');
          playMysteryRevealSoundByRarity(pull.rarity, soundEnabledRef.current);

          if (pendingStatusRef.current) {
            const syncedStatus = pendingStatusRef.current;
            pendingStatusRef.current = null;
            onStatusChangeRef.current?.(syncedStatus);
            dispatchHarlequinProfileSync(syncedStatus);
            window.dispatchEvent(new CustomEvent('cine-bingo-sync'));
            window.dispatchEvent(new CustomEvent('cine-class-power-sync'));
            onRefreshGuildCountsRef.current?.();
          }
        }
      };

      rafId = window.requestAnimationFrame(animateItemCoast);
      return () => {
        cancelled = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    return undefined;
  }, [isOpen, phase]);

  const box = status?.mysteryBox || null;
  const lockedRarityId = activePull?.rarity || null;
  const lockedTierObj = useMemo(() => {
    if (!lockedRarityId || !box?.rarityTiers) return null;
    return box.rarityTiers.find((t) => t.rarity === lockedRarityId) || null;
  }, [lockedRarityId, box?.rarityTiers]);

  // PASSO 0 -> ATO I: Dar corda no cronômetro e iniciar giro do Ponteiro 1 (Raridade)
  const handleStartClock = useCallback(
    async (preferredSource) => {
      if (isBusy || !box) return;
      stopLoops();
      setErrorMsg('');
      setActiveSubView('stage');
      setWindingRequest(true);
      setActivePull(null);
      pullRef.current = null;
      pendingStatusRef.current = null;

      try {
        const res = await axios.post(`${API_BASE_URL}/guild-bazaar/open-box`, {
          source: preferredSource,
        });
        if (!res.data?.success || !res.data?.pull) {
          throw new Error(res.data?.error || 'Falha ao dar corda no Cronômetro 35mm.');
        }
        pullRef.current = res.data.pull;
        pendingStatusRef.current = res.data.data;
        setActivePull(res.data.pull);
        setWindingRequest(false);
        setPhase('spinning_rarity');
        if (soundEnabled) {
          playMysteryClockTickSound('rare');
        }
      } catch (err) {
        setWindingRequest(false);
        setPhase('idle');
        setErrorMsg(
          err?.response?.data?.error || err?.message || 'Não foi possível iniciar o Relicário 35mm.'
        );
      }
    },
    [isBusy, box, stopLoops, soundEnabled]
  );

  // PASSO 1 -> Parar Ponteiro 1 (desaceleração física até a Raridade sorteada)
  const handleStopRarityPointer = useCallback(() => {
    if (phase !== 'spinning_rarity' || !pullRef.current) return;
    const winningRarity = pullRef.current.rarity || 'common';
    const fromDeg = rarityDegRef.current;
    const targetSectorAngle = pickRandomAngleInsideRarity(winningRarity);
    const rem = (normalizeDeg(targetSectorAngle) - normalizeDeg(fromDeg) + 360) % 360;
    const extraLaps = rem < 170 ? 720 : 360;
    const endDeg = fromDeg + extraLaps + rem;

    coastRarityTargetRef.current = {
      fromDeg,
      endDeg,
      durationMs: 1320,
      winningRarity,
    };
    setPhase('locking_rarity');
  }, [phase]);

  // PASSO 2 -> Parar Ponteiro 2 (desaceleração física até o Item específico dentro da Raridade!)
  const handleStopItemPointer = useCallback(() => {
    if (phase !== 'spinning_item' || !pullRef.current) return;
    const pull = pullRef.current;
    const tierCfg = (rarityTiersRef.current || []).find((t) => t.rarity === pull.rarity);
    const items = tierCfg?.items || [];
    const count = Math.max(1, items.length);
    const winIdx = Math.max(
      0,
      items.findIndex((it) => it.id === pull.itemId)
    );
    const sliceSpan = 360 / count;
    const sliceCenterDeg = winIdx * sliceSpan + (Math.random() - 0.5) * (sliceSpan * 0.44);

    const fromDeg = itemDegRef.current;
    const rem = (normalizeDeg(sliceCenterDeg) - normalizeDeg(fromDeg) + 360) % 360;
    const extraLaps = rem < 180 ? 720 : 360;
    const endDeg = fromDeg + extraLaps + rem;

    coastItemTargetRef.current = {
      fromDeg,
      endDeg,
      durationMs: 1260,
      pull,
      count,
    };
    setPhase('locking_item');
  }, [phase]);

  // Atalhos de teclado (ESC fecha se idle/revealed; Espaço trava ponteiro!)
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !isBusy) {
        onClose?.();
      } else if (e.code === 'Space' && activeSubView === 'stage') {
        if (phase === 'spinning_rarity') {
          e.preventDefault();
          handleStopRarityPointer();
        } else if (phase === 'spinning_item') {
          e.preventDefault();
          handleStopItemPointer();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isOpen,
    isBusy,
    onClose,
    phase,
    activeSubView,
    handleStopRarityPointer,
    handleStopItemPointer,
  ]);

  const handleBuyExtraTicket = async () => {
    if (buyingTicket || isBusy) return;
    setBuyingTicket(true);
    setErrorMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/guild-bazaar/buy`, {
        itemId: 'mystery_box_ticket',
      });
      if (res.data?.success && res.data?.data) {
        onStatusChange?.(res.data.data);
        dispatchHarlequinProfileSync(res.data.data);
        if (soundEnabled) {
          playTrophySound('bronze');
        }
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Saldo insuficiente para comprar Chave do Relicário.');
    } finally {
      setBuyingTicket(false);
    }
  };

  if (!isOpen || !box) return null;

  const labFreeAllowed = Boolean(showLabTools && status.labInfiniteMoney);
  const ticketPrice = Number(box.ticketPriceCoins || 185);
  const canAffordTicket = labFreeAllowed || Number(status.coinsBalance || 0) >= ticketPrice;

  const showItemDial =
    (phase === 'spinning_item' || phase === 'locking_item' || phase === 'treasure_revealed') &&
    Boolean(lockedTierObj);

  const liveRarityUnderNeedle = getRarityAtAngle(rarityPointerDeg);
  const liveRarityTheme = RARITY_STAGE_THEME[liveRarityUnderNeedle] || RARITY_STAGE_THEME.common;
  const lockedRarityTheme = activePull
    ? RARITY_STAGE_THEME[activePull.rarity] || RARITY_STAGE_THEME.common
    : RARITY_STAGE_THEME.legendary;

  const dialItems = lockedTierObj?.items || [];
  const dialItemsCount = Math.max(1, dialItems.length);
  const itemIdxUnderNeedle = getItemIndexAtAngle(itemPointerDeg, dialItemsCount);
  const currentDialItem = dialItems[itemIdxUnderNeedle] || dialItems[0] || null;

  const dialAccentColor = showItemDial
    ? lockedRarityTheme.ringColor
    : phase === 'rarity_locked' || phase === 'treasure_revealed'
    ? lockedRarityTheme.ringColor
    : phase === 'spinning_rarity' || phase === 'locking_rarity'
    ? liveRarityTheme.ringColor
    : '#f59e0b';

  const modalNode = (
    <div
      onClick={() => {
        if (!isBusy) onClose?.();
      }}
      className="fixed inset-0 z-[9992] bg-black/88 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-3xl border-2 border-[#c89a49]/85 bg-[#0a0608] shadow-[0_28px_90px_rgba(0,0,0,0.96)] flex flex-col"
      >
        {/* Cabeçalho */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#c89a49]/35 bg-gradient-to-r from-[#231209] via-[#150b18] to-[#231209] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-[10px] font-black uppercase tracking-widest text-amber-200">
                🕰️ Cronômetro em 2 Ponteiros
              </span>
              {box.freeAvailable ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/60 text-[10px] font-black text-emerald-200 animate-pulse">
                  🎁 1 GIRO GRÁTIS QUINZENAL!
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] font-mono text-zinc-300">
                  ⏳ Próximo grátis: {box.nextFreeResetLabel}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-xl font-black text-white mt-0.5 truncate">
              {box.name || 'Relicário 35mm do Arlequim'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1.5 rounded-xl bg-black/75 border border-amber-400/50 text-xs font-mono font-black text-amber-200 flex items-center gap-1.5">
              <span>🪙</span>
              <span>{(status.coinsBalance || 0).toLocaleString('pt-BR')}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-purple-950/75 border border-purple-400/50 text-xs font-mono font-black text-purple-200 flex items-center gap-1.5">
              <span>🗝️</span>
              <span>{box.ticketsCount || 0}×</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer disabled:opacity-40"
              title="Fechar Relicário"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Abas + Comprar Chave */}
        <div className="px-4 sm:px-6 pt-3 flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setActiveSubView('stage')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider cursor-pointer transition ${
                activeSubView === 'stage'
                  ? 'bg-amber-400 text-zinc-950 shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              🕰️ Relógio Gacha
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setActiveSubView('odds')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition ${
                activeSubView === 'odds'
                  ? 'bg-purple-400 text-zinc-950 shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Itens &amp; Chances
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setActiveSubView('history')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition ${
                activeSubView === 'history'
                  ? 'bg-cyan-400 text-zinc-950 shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Histórico ({box.boxesOpenedCount || 0})
            </button>
          </div>

          <button
            type="button"
            disabled={buyingTicket || isBusy || !canAffordTicket}
            onClick={handleBuyExtraTicket}
            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/55 text-[11px] font-black text-amber-200 cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {buyingTicket
              ? 'Comprando Chave...'
              : labFreeAllowed
              ? '🗝️ +1 Chave (∞ LAB)'
              : `🗝️ Comprar +1 Chave (🪙 ${ticketPrice})`}
          </button>
        </div>

        {errorMsg && (
          <div className="mx-4 sm:mx-6 mt-3 rounded-xl border border-rose-400/60 bg-rose-950/70 px-3.5 py-2 text-xs font-bold text-rose-100">
            {errorMsg}
          </div>
        )}

        {/* CORPO */}
        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {activeSubView === 'stage' && (
            <>
              {/* INDICADOR DE ETAPA / PLACAR AO VIVO DO RELÓGIO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div
                  className={`rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 transition ${
                    phase === 'spinning_rarity' || phase === 'locking_rarity'
                      ? 'bg-amber-500/15 border-amber-400 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.2)]'
                      : activePull
                      ? `${lockedRarityTheme.badge}`
                      : 'bg-zinc-950/85 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase tracking-wider">
                    1º Ponteiro • Raridade
                  </span>
                  <span className="text-xs font-black">
                    {phase === 'spinning_rarity' || phase === 'locking_rarity'
                      ? `${liveRarityTheme.crest} ${liveRarityTheme.title} (${liveRarityTheme.chancePct}%)`
                      : phase === 'idle'
                      ? 'Aguardando corda'
                      : `${lockedRarityTheme.crest} ${lockedRarityTheme.title} TRAVADO`}
                  </span>
                </div>

                <div
                  className={`rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 transition ${
                    phase === 'spinning_item' || phase === 'locking_item'
                      ? 'bg-fuchsia-500/15 border-fuchsia-400 text-fuchsia-100 shadow-[0_0_18px_rgba(217,70,239,0.22)]'
                      : phase === 'treasure_revealed' && activePull
                      ? `${lockedRarityTheme.badge}`
                      : 'bg-zinc-950/85 border-zinc-800 text-zinc-500'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase tracking-wider">
                    2º Ponteiro • Tesouro
                  </span>
                  <span className="text-xs font-black truncate max-w-[190px]">
                    {phase === 'spinning_item' || phase === 'locking_item'
                      ? `${currentDialItem?.icon || '🎁'} ${shortenDialItemLabel(currentDialItem?.label)}`
                      : phase === 'treasure_revealed' && activePull
                      ? `${activePull.itemIcon} ${shortenDialItemLabel(activePull.itemLabel)}`
                      : showItemDial
                      ? 'Pronto...'
                      : 'Pare a Raridade antes'}
                  </span>
                </div>
              </div>

              {/* PALCO CENTRAL DO CRONÔMETRO ARCANO 35MM */}
              <div
                className="relative rounded-3xl border border-[#c89a49]/55 px-3 py-4 flex flex-col items-center justify-center overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 50% 48%, ${dialAccentColor}26 0%, rgba(16,10,18,0.96) 56%, rgba(6,4,7,1) 100%)`,
                }}
              >
                {/* Coroa de Relógio de Bolso no topo */}
                <div className="flex flex-col items-center -mb-2.5 z-10 select-none">
                  <div className="w-9 h-4 rounded-t-full border-2 border-b-0 border-[#e2b45e] bg-transparent shadow-[0_0_12px_rgba(251,191,36,0.35)]" />
                  <div
                    className={`w-6 h-2.5 rounded-t-md border border-[#fff2b2]/70 bg-gradient-to-b from-[#fbd269] to-[#8f5c16] transition-transform duration-150 ${
                      windingRequest ? 'translate-y-1 scale-y-75' : ''
                    }`}
                  />
                </div>

                {/* SVG INTERATIVO DO RELÓGIO */}
                <div
                  onClick={() => {
                    if (phase === 'spinning_rarity') handleStopRarityPointer();
                    else if (phase === 'spinning_item') handleStopItemPointer();
                  }}
                  className={`relative select-none ${
                    phase === 'spinning_rarity' || phase === 'spinning_item' ? 'cursor-pointer' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 420 420"
                    className="w-[268px] h-[268px] sm:w-[318px] sm:h-[318px] drop-shadow-[0_18px_45px_rgba(0,0,0,0.95)]"
                  >
                    <defs>
                      <radialGradient id="clockBrassRim" cx="50%" cy="45%" r="55%">
                        <stop offset="0%" stopColor="#fde68a" />
                        <stop offset="65%" stopColor="#b7791f" />
                        <stop offset="100%" stopColor="#452707" />
                      </radialGradient>
                      <radialGradient id="clockVelvetFace" cx="50%" cy="45%" r="55%">
                        <stop offset="0%" stopColor="#1b1024" />
                        <stop offset="72%" stopColor="#0b070e" />
                        <stop offset="100%" stopColor="#040306" />
                      </radialGradient>
                      <linearGradient id="handGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#fffbeb" />
                        <stop offset="40%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#92400e" />
                      </linearGradient>
                      <linearGradient id="handRubyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="45%" stopColor={lockedRarityTheme.ringColor} />
                        <stop offset="100%" stopColor="#1e1b4b" />
                      </linearGradient>
                    </defs>

                    {/* Moldura Externa de Latão + Dentes de Película 35mm */}
                    <circle cx={CX} cy={CY} r={203} fill="url(#clockBrassRim)" />
                    <circle cx={CX} cy={CY} r={195} fill="#0e090c" stroke="#fbd269" strokeWidth="1.5" />

                    {/* Perfurações de Rolo 35mm ao redor do aro */}
                    <g
                      style={{
                        transformOrigin: `${CX}px ${CY}px`,
                        animation: 'spin 28s linear infinite',
                      }}
                    >
                      {Array.from({ length: 24 }).map((_, i) => {
                        const deg = i * 15;
                        const p = polarToXY(188, deg);
                        return (
                          <rect
                            key={i}
                            x={p.x - 3}
                            y={p.y - 2}
                            width="6"
                            height="4"
                            rx="1"
                            fill="#c89a49"
                            fillOpacity="0.45"
                            transform={`rotate(${deg} ${p.x} ${p.y})`}
                          />
                        );
                      })}
                    </g>

                    {/* Fundo interno de veludo */}
                    <circle
                      cx={CX}
                      cy={CY}
                      r={180}
                      fill="url(#clockVelvetFace)"
                      stroke={dialAccentColor}
                      strokeOpacity="0.55"
                      strokeWidth="2"
                    />

                    {/* =========================================================
                        ATO 1: SETORES DAS 4 RARIDADES (LENDÁRIO 6% NA COROA XII!)
                       ========================================================= */}
                    {!showItemDial && (
                      <g>
                        {RARITY_DIAL_ORDER.map((rKey) => {
                          const meta = RARITY_STAGE_THEME[rKey];
                          const isHighlighted =
                            phase === 'rarity_locked'
                              ? activePull?.rarity === rKey
                              : (phase === 'spinning_rarity' || phase === 'locking_rarity') &&
                                liveRarityUnderNeedle === rKey;

                          const dPath = describeDonutSector(56, 166, meta.startDeg, meta.endDeg);
                          const labelPos = polarToXY(rKey === 'legendary' ? 124 : 114, meta.midDeg);

                          return (
                            <g key={rKey}>
                              <path
                                d={dPath}
                                fill={isHighlighted ? meta.sliceActiveFill : meta.sliceFill}
                                fillOpacity={isHighlighted ? 0.56 : 0.28}
                                stroke={isHighlighted ? '#fffbeb' : meta.ringColor}
                                strokeOpacity={isHighlighted ? 0.95 : 0.6}
                                strokeWidth={isHighlighted ? 2.8 : 1.4}
                              />
                              <g transform={`translate(${labelPos.x}, ${labelPos.y})`}>
                                <text
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  y={rKey === 'legendary' ? -6 : -8}
                                  fontSize={rKey === 'legendary' ? '18' : '22'}
                                >
                                  {meta.crest}
                                </text>
                                {rKey !== 'legendary' && (
                                  <text
                                    textAnchor="middle"
                                    y="12"
                                    fill="#fef3c7"
                                    fontSize="10"
                                    fontWeight="900"
                                    letterSpacing="0.8"
                                  >
                                    {meta.title} {meta.chancePct}%
                                  </text>
                                )}
                                {rKey === 'legendary' && (
                                  <text
                                    textAnchor="middle"
                                    y="12"
                                    fill="#fde68a"
                                    fontSize="8.5"
                                    fontWeight="900"
                                  >
                                    6%
                                  </text>
                                )}
                              </g>
                            </g>
                          );
                        })}

                        {/* Anel de Algarismos Romanos das Horas */}
                        <circle
                          cx={CX}
                          cy={CY}
                          r={167}
                          fill="none"
                          stroke="#c89a49"
                          strokeOpacity="0.45"
                          strokeWidth="1"
                        />
                        {ROMAN_NUMERALS.map((num, idx) => {
                          const deg = idx * 30;
                          const pt = polarToXY(173, deg);
                          const pinPt = polarToXY(166, deg);
                          return (
                            <g key={num}>
                              <circle
                                cx={pinPt.x}
                                cy={pinPt.y}
                                r={idx === 0 ? 3.5 : 2.3}
                                fill={idx === 0 ? '#fde047' : '#d6a24a'}
                              />
                              <text
                                x={pt.x}
                                y={pt.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill={idx === 0 ? '#fde047' : '#d4d4d8'}
                                fontSize={idx % 3 === 0 ? '10' : '8'}
                                fontWeight="900"
                                fontFamily="Georgia, serif"
                              >
                                {num}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    )}

                    {/* =========================================================
                        ATO 2: MOSTRADOR RADIAL DE ITENS DENTRO DA RARIDADE TRAVADA
                       ========================================================= */}
                    {showItemDial && (
                      <g>
                        {dialItems.map((it, idx) => {
                          const span = 360 / dialItemsCount;
                          const sDeg = idx * span - span / 2;
                          const eDeg = sDeg + span;
                          const midDeg = idx * span;
                          const isCurrent =
                            phase === 'treasure_revealed'
                              ? it.id === activePull?.itemId
                              : idx === itemIdxUnderNeedle;

                          const dPath = describeDonutSector(52, 168, sDeg, eDeg);
                          const iconRadius = dialItemsCount >= 8 ? 128 : 118;
                          const labelRadius = dialItemsCount >= 8 ? 94 : 84;
                          const iconPt = polarToXY(iconRadius, midDeg);
                          const numPt = polarToXY(labelRadius, midDeg);
                          const pinPt = polarToXY(168, sDeg);

                          return (
                            <g key={it.id}>
                              <path
                                d={dPath}
                                fill={isCurrent ? lockedRarityTheme.sliceActiveFill : lockedRarityTheme.sliceFill}
                                fillOpacity={isCurrent ? 0.52 : idx % 2 === 0 ? 0.24 : 0.14}
                                stroke={isCurrent ? '#ffffff' : lockedRarityTheme.ringColor}
                                strokeOpacity={isCurrent ? 0.98 : 0.52}
                                strokeWidth={isCurrent ? 3 : 1.2}
                              />
                              <circle
                                cx={pinPt.x}
                                cy={pinPt.y}
                                r="2.6"
                                fill="#fef08a"
                              />
                              <circle
                                cx={iconPt.x}
                                cy={iconPt.y}
                                r={dialItemsCount >= 8 ? 18 : 22}
                                fill={isCurrent ? 'rgba(0,0,0,0.72)' : 'rgba(9,9,11,0.65)'}
                                stroke={isCurrent ? '#fef08a' : lockedRarityTheme.ringColor}
                                strokeWidth={isCurrent ? 2.2 : 1}
                              />
                              <text
                                x={iconPt.x}
                                y={iconPt.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={dialItemsCount >= 8 ? '18' : '22'}
                              >
                                {it.icon}
                              </text>
                              <text
                                x={numPt.x}
                                y={numPt.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill={isCurrent ? '#ffffff' : '#d4d4d8'}
                                fontSize="8.5"
                                fontWeight="900"
                              >
                                #{idx + 1}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    )}

                    {/* Marcador fixado do 1º Ponteiro na borda durante o Ato 2 */}
                    {showItemDial && (
                      <g transform={`rotate(${rarityPointerDeg} ${CX} ${CY})`} opacity="0.72">
                        <polygon
                          points={`${CX},28 ${CX - 6},43 ${CX + 6},43`}
                          fill={lockedRarityTheme.ringColor}
                          stroke="#fffbeb"
                          strokeWidth="1.2"
                        />
                      </g>
                    )}

                    {/* =========================================================
                        PONTEIRO 1: PONTEIRO MESTRE DA RARIDADE (OURO / LATÃO)
                       ========================================================= */}
                    {!showItemDial && (
                      <g transform={`rotate(${rarityPointerDeg} ${CX} ${CY})`}>
                        {/* Sombra */}
                        <polygon
                          points={`${CX},44 ${CX - 8},${CY + 24} ${CX + 8},${CY + 24}`}
                          fill="rgba(0,0,0,0.55)"
                          transform="translate(2, 3)"
                        />
                        {/* Haste ornamentada */}
                        <polygon
                          points={`${CX},44 ${CX - 6.5},${CY - 12} ${CX},${CY + 28} ${CX + 6.5},${CY - 12}`}
                          fill="url(#handGoldGrad)"
                          stroke="#78350f"
                          strokeWidth="1"
                        />
                        {/* Ponta de cristal brilhante */}
                        <circle
                          cx={CX}
                          cy={52}
                          r={4.2}
                          fill={liveRarityTheme.ringColor}
                          stroke="#ffffff"
                          strokeWidth="1.3"
                        />
                      </g>
                    )}

                    {/* =========================================================
                        PONTEIRO 2: PONTEIRO DO TESOURO (CRISTAL / PRATA)
                       ========================================================= */}
                    <g
                      transform={`rotate(${itemPointerDeg} ${CX} ${CY})`}
                      opacity={showItemDial ? 1 : 0.42}
                    >
                      <polygon
                        points={`${CX},${showItemDial ? 50 : 96} ${CX - 5.5},${CY - 8} ${CX},${CY + 22} ${CX + 5.5},${CY - 8}`}
                        fill={showItemDial ? 'url(#handRubyGrad)' : '#a1a1aa'}
                        stroke="#ffffff"
                        strokeOpacity="0.75"
                        strokeWidth="1"
                      />
                      {showItemDial && (
                        <circle
                          cx={CX}
                          cy={58}
                          r={4.5}
                          fill="#ffffff"
                          stroke={lockedRarityTheme.ringColor}
                          strokeWidth="2"
                        />
                      )}
                    </g>

                    {/* EIXO CENTRAL DO RELÓGIO */}
                    <circle
                      cx={CX}
                      cy={CY}
                      r={24}
                      fill="#12090e"
                      stroke={dialAccentColor}
                      strokeWidth="3"
                    />
                    <circle cx={CX} cy={CY} r={14} fill="url(#clockBrassRim)" />
                    <text
                      x={CX}
                      y={CY + 0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="14"
                    >
                      {showItemDial
                        ? phase === 'treasure_revealed' && activePull
                          ? activePull.itemIcon
                          : currentDialItem?.icon || '🎁'
                        : activePull && phase === 'rarity_locked'
                        ? lockedRarityTheme.crest
                        : '🎰'}
                    </text>
                  </svg>
                </div>

                {/* FAIXA DINÂMICA SOB O RELÓGIO */}
                {phase === 'idle' && (
                  <p className="text-[11px] sm:text-xs text-zinc-300 text-center max-w-md mt-1">
                    Clique em <strong className="text-amber-300">Dar Corda</strong>: primeiro pare o{' '}
                    <strong className="text-white">Ponteiro da Raridade</strong> e depois pare o{' '}
                    <strong className="text-fuchsia-300">Ponteiro do Tesouro</strong>!
                  </p>
                )}

                {phase === 'locking_rarity' && (
                  <div className="mt-1 px-4 py-1.5 rounded-full bg-black/75 border border-amber-400/55 text-xs font-mono font-black text-amber-200 animate-pulse">
                    ⚙️ Desacelerando engrenagem das Raridades...
                  </div>
                )}

                {phase === 'rarity_locked' && activePull && (
                  <div className={`mt-1 px-4 py-1.5 rounded-full border text-xs font-black uppercase tracking-wider animate-bounce ${lockedRarityTheme.badge}`}>
                    ✦ {lockedRarityTheme.fullTitle} CRAVADO! Engatando Mostrador de Tesouros...
                  </div>
                )}

                {phase === 'locking_item' && (
                  <div className="mt-1 px-4 py-1.5 rounded-full bg-black/75 border border-fuchsia-400/60 text-xs font-mono font-black text-fuchsia-200 animate-pulse">
                    🎞️ Ponteiro do Tesouro travando na casa vencedora...
                  </div>
                )}

                {/* LISTA COMPACTA DOS ITENS NUMERADOS DURANTE O ATO 2 */}
                {showItemDial && dialItems.length > 0 && (
                  <div className="mt-3 w-full grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {dialItems.map((it, idx) => {
                      const highlighted =
                        phase === 'treasure_revealed'
                          ? it.id === activePull?.itemId
                          : idx === itemIdxUnderNeedle;
                      return (
                        <div
                          key={it.id}
                          className={`rounded-xl border px-2 py-1 text-[10px] flex items-center gap-1 transition ${
                            highlighted
                              ? `${lockedRarityTheme.badge} scale-[1.03] shadow`
                              : 'bg-black/55 border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <span className="font-mono opacity-75">#{idx + 1}</span>
                          <span>{it.icon}</span>
                          <span className="font-bold truncate">{shortenDialItemLabel(it.label)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* RESULTADO FINAL DO TESOURO */}
                {phase === 'treasure_revealed' && activePull && (
                  <div
                    className={`mt-3 w-full rounded-2xl border-2 p-3.5 sm:p-4 bg-zinc-950/90 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fadeIn ${lockedRarityTheme.border}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-14 h-14 rounded-2xl border-2 bg-black/80 flex items-center justify-center text-4xl shrink-0 shadow-xl"
                        style={{
                          borderColor: lockedRarityTheme.ringColor,
                          boxShadow: `0 0 28px ${lockedRarityTheme.ringColor}66`,
                        }}
                      >
                        {activePull.itemIcon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded border text-[9.5px] font-black uppercase ${lockedRarityTheme.badge}`}>
                            {lockedRarityTheme.crest} {lockedRarityTheme.title}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-400">
                            ({lockedRarityTheme.chancePct}% → 1/{activePull.poolSizeInRarity})
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-white mt-0.5">
                          {activePull.itemLabel}
                        </h3>
                        <p className="text-[11px] text-zinc-300 leading-snug">{activePull.detail}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* BOTÃO DE AÇÃO PRINCIPAL */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                {phase === 'spinning_rarity' ? (
                  <button
                    type="button"
                    onClick={handleStopRarityPointer}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-zinc-950 text-sm font-black uppercase tracking-wider shadow-[0_0_28px_rgba(251,191,36,0.45)] hover:brightness-105 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Hand className="w-5 h-5" />
                    <span>✋ PARAR PONTEIRO DA RARIDADE! (Espaço ou Clique)</span>
                  </button>
                ) : phase === 'spinning_item' ? (
                  <button
                    type="button"
                    onClick={handleStopItemPointer}
                    className="w-full py-3.5 px-5 rounded-2xl text-zinc-950 text-sm font-black uppercase tracking-wider shadow-2xl hover:brightness-105 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                    style={{
                      background: `linear-gradient(90deg, ${lockedRarityTheme.ringColor}, #fef08a)`,
                      boxShadow: `0 0 28px ${lockedRarityTheme.ringColor}77`,
                    }}
                  >
                    <Hand className="w-5 h-5" />
                    <span>✋ PARAR PONTEIRO DO TESOURO! (Espaço ou Clique)</span>
                  </button>
                ) : isBusy ? (
                  <div className="w-full py-3 px-4 rounded-2xl bg-zinc-900 border border-zinc-700 text-center text-xs font-black uppercase tracking-wider text-amber-200">
                    ⏳ Cronômetro em movimento...
                  </div>
                ) : (
                  <>
                    {box.freeAvailable && (
                      <button
                        type="button"
                        onClick={() => handleStartClock('free_cycle')}
                        className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 text-zinc-950 text-xs sm:text-sm font-black uppercase tracking-wider shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:brightness-105 cursor-pointer flex items-center justify-center gap-2"
                      >
                        <RotateCw className="w-4 h-4" />
                        <span>🎁 DAR CORDA GRÁTIS (CICLO 15 DIAS)!</span>
                      </button>
                    )}

                    {(box.ticketsCount > 0 || !box.freeAvailable) && (
                      <button
                        type="button"
                        disabled={box.ticketsCount <= 0 && !labFreeAllowed}
                        onClick={() => handleStartClock(box.ticketsCount > 0 ? 'ticket' : 'lab')}
                        className={`flex-1 py-3 px-4 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                          box.ticketsCount > 0 || labFreeAllowed
                            ? 'rpg-shop-btn-gold cursor-pointer shadow-lg'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed'
                        }`}
                      >
                        <RotateCw className="w-4 h-4" />
                        <span>
                          {box.ticketsCount > 0
                            ? `🗝️ DAR CORDA COM 1 CHAVE (${box.ticketsCount} disp.)`
                            : labFreeAllowed
                            ? '∞ DAR CORDA NO RELICÁRIO (LAB)'
                            : `Sem Chaves • Próximo Grátis em ${box.nextFreeResetLabel}`}
                        </span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          {activeSubView === 'odds' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3 text-xs text-zinc-300">
                <strong className="text-amber-300">Cronômetro em 2 Ponteiros:</strong> no 1º giro você para o Ponteiro na{' '}
                <strong className="text-white">Raridade</strong> (Comum 45%, Raro 33%, Épico 16%, Lendário 6%). No 2º giro o mostrador exibe apenas os tesouros daquela raridade e você para o ponteiro no item premiado!
              </div>

              {(box.rarityTiers || []).map((tier) => {
                const th = RARITY_STAGE_THEME[tier.rarity] || RARITY_STAGE_THEME.common;
                return (
                  <div
                    key={tier.rarity}
                    className={`rounded-2xl border bg-zinc-950/90 p-3.5 space-y-2.5 ${th.border}`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className={`text-xs font-black uppercase tracking-wider ${th.text}`}>
                        {th.crest} {tier.label} — {tier.chancePct}% de chance
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">
                        🔊 {tier.soundHint} • {tier.items.length} itens
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {tier.items.map((it) => (
                        <div
                          key={it.id}
                          className="rounded-xl bg-zinc-900/75 border border-zinc-800/90 px-2.5 py-2 flex items-start gap-2"
                        >
                          <span className="text-lg leading-none mt-0.5 shrink-0">{it.icon}</span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-black text-zinc-100 leading-tight">
                              {it.label}
                            </div>
                            <div className="text-[10px] text-zinc-400 leading-snug mt-0.5">
                              {it.detail}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeSubView === 'history' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
                <span>
                  Relicários abertos: <strong className="text-white">{box.boxesOpenedCount || 0}</strong>
                </span>
                <span>
                  Ouro direto em caixas:{' '}
                  <strong className="text-amber-300">+{(box.totalGoldWon || 0).toLocaleString('pt-BR')} 🪙</strong>
                </span>
              </div>

              {(box.recentHistory || []).length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400">
                  Nenhum Relicário 35mm aberto ainda. Dê corda no seu giro quinzenal grátis!
                </div>
              ) : (
                (box.recentHistory || []).map((entry) => {
                  const th = RARITY_STAGE_THEME[entry.rarity] || RARITY_STAGE_THEME.common;
                  return (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/75 px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl shrink-0">{entry.itemIcon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-1.5 py-0.2 rounded border text-[9px] font-black uppercase ${th.badge}`}>
                              {entry.rarityLabel}
                            </span>
                            <span className="text-xs font-black text-white truncate">
                              {entry.itemLabel}
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate">{entry.detail}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                        {entry.source === 'free_cycle' ? '🎁 Quinzenal' : entry.source === 'lab' ? '∞ Lab' : '🗝️ Chave'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}
