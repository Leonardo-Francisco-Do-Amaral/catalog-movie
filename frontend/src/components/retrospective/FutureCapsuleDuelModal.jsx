import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  ChevronRight,
  Crown,
  Film,
  Gauge,
  LockOpen,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Send,
  SkipForward,
  Sparkles,
  Swords,
  Tag,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import {
  isAudioMuted,
  playFutureCapsuleChargeHum,
  playFutureCapsuleLockBreakSound,
  playFutureCapsuleTicketTearSound,
} from '../../utils/trophyAudio';
import {
  CRITIC_CONSENSUS_CATEGORIES,
  PERSONAL_CAPSULE_TAGS_META,
  resolveCriticCategoryClient,
  resolveSyncPhaseClient,
} from '../../utils/retrospectiveHelpers';
import SealedVaultLockVisual from './SealedVaultLockVisual';
import CapsuleStarRating from './CapsuleStarRating';

const DUEL_STAGES = [
  { id: 'bridge', short: 'Pontes', label: 'Pontes do Tempo' },
  { id: 'round_user', short: 'Nota', label: '1. Minha Nota' },
  { id: 'round_critics', short: 'Crítica', label: '2. Crítica' },
  { id: 'round_cinema', short: 'Sessão', label: '3. Telona' },
  { id: 'round_tags', short: 'Tags', label: '4. Tags' },
  { id: 'round_milestones', short: 'Marcos', label: '5. Marcos' },
  { id: 'finale', short: 'Pôster', label: '6. Veredito' },
];

function playCue(kind = 'step') {
  if (typeof window === 'undefined' || isAudioMuted()) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tone = (freq, start, dur, type = 'triangle', vol = 0.07) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (kind === 'win') {
      tone(523.25, 0, 0.16, 'triangle', 0.1);
      tone(659.25, 0.1, 0.18, 'triangle', 0.1);
      tone(783.99, 0.2, 0.24, 'triangle', 0.11);
      tone(1046.5, 0.32, 0.45, 'sine', 0.12);
    } else if (kind === 'paradox') {
      tone(349.23, 0, 0.2, 'sine', 0.06);
      tone(311.13, 0.18, 0.22, 'triangle', 0.06);
      tone(261.63, 0.36, 0.38, 'sine', 0.07);
    } else if (kind === 'lock') {
      tone(620, 0, 0.08, 'triangle', 0.08);
      tone(880, 0.05, 0.12, 'sine', 0.08);
    } else {
      tone(440, 0, 0.08, 'sine', 0.06);
      tone(554.37, 0.06, 0.1, 'triangle', 0.06);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // ignore WebAudio failures
  }
}

function proximityBarColor(score) {
  if (score >= 85) return 'from-emerald-400 via-teal-300 to-cyan-400';
  if (score >= 60) return 'from-amber-400 via-yellow-300 to-emerald-400';
  if (score >= 35) return 'from-orange-400 to-amber-500';
  return 'from-rose-500 to-red-600';
}

function formatStepMax(stageId) {
  switch (stageId) {
    case 'seal_break':
      return 2; // 0 charging, 1 cracking, 2 shattered
    case 'bridge':
      return 2; // 0 left date, 1 beam + right date, 2 creative phrase
    case 'round_user':
      return 2; // 0 pred count + pin, 1 real count + pin, 2 laser gap + stamp
    case 'round_critics':
      return 4; // 0 pred avg/cat, 1 IMDb, 2 Meta, 3 Rotten, 4 fusion + diff
    case 'round_cinema':
      return 2; // 0 pred ticket, 1 projector + real, 2 stamp
    case 'round_tags':
      return 9; // 0 masked, 1..8 individual tags, 9 summary
    case 'round_milestones':
      return 3; // 0 masked preds, 1 trophies, 2 album, 3 total + final score
    case 'finale':
    default:
      return 0;
  }
}

function getNextStepWaitMs(stageId, subStep, speedMultiplier) {
  if (stageId === 'seal_break') {
    // Charging (680ms) -> quebra do cadeado com barrier-break-1.mp3 (~1,93s) cobrindo cracking (680ms) + shattered (1350ms)
    return subStep === 0 ? 680 : subStep === 1 ? 680 : 1350;
  }
  let base = 1100;
  if (stageId === 'bridge') {
    base = subStep === 0 ? 900 : subStep === 1 ? 1100 : 2100;
  } else if (stageId === 'round_user') {
    base = subStep === 0 ? 1350 : subStep === 1 ? 1350 : 2200;
  } else if (stageId === 'round_critics') {
    if (subStep === 0) base = 1250;
    else if (subStep <= 3) base = 600;
    else base = 2250;
  } else if (stageId === 'round_cinema') {
    base = subStep === 0 ? 1100 : subStep === 1 ? 1150 : 1950;
  } else if (stageId === 'round_tags') {
    if (subStep === 0) base = 900;
    else if (subStep <= 8) base = 420;
    else base = 2100;
  } else if (stageId === 'round_milestones') {
    base = subStep === 0 ? 1050 : subStep <= 2 ? 1250 : 2200;
  }
  return Math.max(220, Math.round(base * speedMultiplier));
}

function AnimatedNumber({ value = 0, decimals = 0, active = false, duration = 700, suffix = '' }) {
  const [display, setDisplay] = useState(active ? Number(value || 0) : 0);

  useEffect(() => {
    if (!active) {
      setDisplay(0);
      return undefined;
    }
    const target = Number(value || 0);
    let rafId = null;
    const startTs = performance.now();

    const tick = (now) => {
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / Math.max(120, duration));
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(target * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, active, duration]);

  return (
    <>
      {Number(display).toFixed(decimals)}
      {suffix}
    </>
  );
}

export default function FutureCapsuleDuelModal({
  isOpen,
  capsule,
  newlyClaimedBelts = [],
  playSealBreak = false,
  onCapsuleUpdated,
  onClose,
}) {
  const duel = capsule?.duelResult || null;
  const pred = capsule?.predictions || {};
  const real = capsule?.realSnapshot || {};
  const capsuleId = capsule?.id || null;
  const hasDuel = Boolean(duel);

  const stageSequence = useMemo(
    () => (playSealBreak ? ['seal_break', ...DUEL_STAGES.map((s) => s.id)] : DUEL_STAGES.map((s) => s.id)),
    [playSealBreak]
  );

  const [stageIdx, setStageIdx] = useState(0);
  const [subStep, setSubStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [fastSpeed, setFastSpeed] = useState(false);
  const [showFullTable, setShowFullTable] = useState(false);
  const [finaleFillPct, setFinaleFillPct] = useState(0);
  const [finaleFillDone, setFinaleFillDone] = useState(false);
  const [ticketTearPhase, setTicketTearPhase] = useState('sealed'); // 'sealed' | 'tearing' | 'torn'
  const [replyDraft, setReplyDraft] = useState('');
  const [savedReply, setSavedReply] = useState('');
  const [savedRepliedAt, setSavedRepliedAt] = useState(null);
  const [replySaving, setReplySaving] = useState(false);
  const [replyNotice, setReplyNotice] = useState('');
  const [replyError, setReplyError] = useState('');
  const timerRef = useRef(null);
  const tearTimerRef = useRef(null);
  const finaleCuePlayedRef = useRef(false);

  const currentStageId = stageSequence[stageIdx] || 'finale';
  const isSealBreakStage = currentStageId === 'seal_break';
  const isFinale = currentStageId === 'finale';

  const resolvedPhase = resolveSyncPhaseClient(duel);
  const finalCue = resolvedPhase.isSynced ? 'win' : 'paradox';

  const initialReply = capsule?.replyFromFuture || '';
  const initialRepliedAt = capsule?.repliedAt || null;
  const latestReplySnapshotRef = useRef({ reply: initialReply, repliedAt: initialRepliedAt });
  latestReplySnapshotRef.current = { reply: initialReply, repliedAt: initialRepliedAt };
  const initializedSessionKeyRef = useRef(null);

  const restartShow = useCallback(
    (includeSeal = playSealBreak) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (tearTimerRef.current) clearTimeout(tearTimerRef.current);
      finaleCuePlayedRef.current = false;
      const curReply = latestReplySnapshotRef.current.reply;
      setStageIdx(0);
      setSubStep(0);
      setPaused(false);
      setShowFullTable(false);
      setFinaleFillPct(0);
      setFinaleFillDone(false);
      setTicketTearPhase(curReply && !includeSeal ? 'torn' : 'sealed');
      setReplyNotice('');
      setReplyError('');
      if (includeSeal) {
        playFutureCapsuleChargeHum();
      } else {
        playCue('step');
      }
    },
    [playSealBreak]
  );

  useEffect(() => {
    if (!isOpen || !capsuleId || !hasDuel) {
      initializedSessionKeyRef.current = null;
      return undefined;
    }
    const nextKey = `${capsuleId}__${playSealBreak ? 'seal' : 'direct'}`;
    if (initializedSessionKeyRef.current === nextKey) {
      return undefined;
    }
    initializedSessionKeyRef.current = nextKey;
    const snap = latestReplySnapshotRef.current;
    setReplyDraft(snap.reply);
    setSavedReply(snap.reply);
    setSavedRepliedAt(snap.repliedAt);
    restartShow(playSealBreak);
    return undefined;
  }, [isOpen, capsuleId, hasDuel, playSealBreak, restartShow]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (tearTimerRef.current) clearTimeout(tearTimerRef.current);
    };
  }, []);

  // Animação progressiva no Veredito Final: cartaz em branco sobe enchendo até a % exata
  const targetAccuracy = Number(duel?.accuracy || 0);
  useEffect(() => {
    if (!isOpen || !hasDuel || !isFinale) {
      setFinaleFillPct(0);
      setFinaleFillDone(false);
      finaleCuePlayedRef.current = false;
      return undefined;
    }

    let rafId = null;
    const durationMs = targetAccuracy <= 0 ? 700 : 2300;
    const startTs = performance.now();

    const stepFill = (now) => {
      const t = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setFinaleFillPct(targetAccuracy * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(stepFill);
      } else {
        setFinaleFillPct(targetAccuracy);
        setFinaleFillDone(true);
        if (!finaleCuePlayedRef.current) {
          finaleCuePlayedRef.current = true;
          playCue(finalCue);
        }
      }
    };

    rafId = requestAnimationFrame(stepFill);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isOpen, hasDuel, isFinale, targetAccuracy, finalCue]);

  const advanceOneStep = useCallback(() => {
    const maxSub = formatStepMax(currentStageId);
    if (subStep < maxSub) {
      const nextSub = subStep + 1;
      setSubStep(nextSub);
      if (currentStageId === 'seal_break') {
        if (nextSub === 1) {
          playFutureCapsuleLockBreakSound();
        }
        return;
      }
      if (
        (currentStageId === 'round_user' && nextSub === 2) ||
        (currentStageId === 'round_critics' && nextSub === 4) ||
        (currentStageId === 'round_cinema' && nextSub === 2) ||
        (currentStageId === 'round_milestones' && nextSub === 3)
      ) {
        playCue('lock');
      } else {
        playCue('step');
      }
      return;
    }

    const nextStageIdx = stageIdx + 1;
    if (nextStageIdx < stageSequence.length) {
      const nextStageId = stageSequence[nextStageIdx];
      setStageIdx(nextStageIdx);
      setSubStep(0);
      if (nextStageId !== 'finale') {
        playCue('step');
      }
    }
  }, [currentStageId, subStep, stageIdx, stageSequence]);

  useEffect(() => {
    if (!isOpen || !hasDuel || paused || isFinale) return undefined;
    const waitMs = getNextStepWaitMs(currentStageId, subStep, fastSpeed ? 0.52 : 1);
    timerRef.current = setTimeout(() => {
      advanceOneStep();
    }, waitMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isOpen, hasDuel, paused, isFinale, currentStageId, subStep, fastSpeed, advanceOneStep]);

  const jumpToStage = (targetStageId) => {
    const idx = stageSequence.indexOf(targetStageId);
    if (idx < 0) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setStageIdx(idx);
    setSubStep(formatStepMax(targetStageId));
    setPaused(targetStageId !== 'finale');
    if (targetStageId !== 'finale') {
      playCue('lock');
    }
  };

  const handleTearTicket = () => {
    if (ticketTearPhase !== 'sealed') return;
    if (tearTimerRef.current) clearTimeout(tearTimerRef.current);
    playFutureCapsuleTicketTearSound();
    setTicketTearPhase('tearing');
    tearTimerRef.current = setTimeout(() => {
      setTicketTearPhase('torn');
    }, 620);
  };

  const handleReplayTicketTear = () => {
    if (tearTimerRef.current) clearTimeout(tearTimerRef.current);
    setTicketTearPhase('sealed');
  };

  const handleSaveReply = async (e) => {
    if (e) e.preventDefault();
    if (!capsuleId || replySaving) return;
    setReplySaving(true);
    setReplyError('');
    setReplyNotice('');
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/${capsuleId}/reply`, {
        replyFromFuture: replyDraft,
      });
      const payload = res.data?.data || {};
      const updatedCap = payload.capsule || null;
      const nextSaved =
        typeof updatedCap?.replyFromFuture === 'string'
          ? updatedCap.replyFromFuture
          : replyDraft.trim();
      setSavedReply(nextSaved);
      setReplyDraft(nextSaved);
      setSavedRepliedAt(updatedCap?.repliedAt || new Date().toISOString());
      setReplyNotice(nextSaved ? 'Resposta salva na cápsula!' : 'Resposta removida.');
      if (typeof onCapsuleUpdated === 'function') {
        onCapsuleUpdated(updatedCap, payload.dashboard || null);
      }
      window.dispatchEvent(
        new CustomEvent('cine-future-capsules-sync', {
          detail: { readyCount: payload.dashboard?.readyCount },
        })
      );
    } catch (err) {
      setReplyError(err.response?.data?.error || 'Não foi possível salvar a resposta.');
    } finally {
      setReplySaving(false);
    }
  };

  const skipToFinale = () => {
    const idx = stageSequence.indexOf('finale');
    if (idx < 0) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setStageIdx(idx);
    setSubStep(0);
    setPaused(false);
  };

  if (!isOpen || !capsule || !duel) return null;

  const userJudge = duel.userJudge || {
    predicted: pred.userRating,
    real: real.userRating,
    diff: duel.userDiff,
    signedDelta: duel.userSignedDelta,
    score: duel.userScore,
  };
  const critics = duel.critics || {};
  const predCriticCat =
    critics.predictedCategory || resolveCriticCategoryClient(critics.predictedAvg);
  const realCriticCat =
    critics.realCategory || resolveCriticCategoryClient(critics.realAvg);
  const bridge = duel.temporalBridge || null;
  const sealBridge = duel.sealBridge || null;
  const syncMeta = resolvedPhase;
  const posterUrl = resolveBackendAssetUrl(real.posterUrl || capsule.posterUrl);
  const sealPosterUrl = resolveBackendAssetUrl(capsule.posterUrl || real.posterUrl);

  const duelStageIndexOffset = stageSequence.indexOf('bridge');
  const completedDuelRoundsCount = Math.max(0, stageIdx - duelStageIndexOffset);

  // ============================================================================
  // ATO 0: RITUAL FRONTAL NA TELA ("ROMPER O SELO")
  // ============================================================================
  if (isSealBreakStage) {
    const sealVisualState = subStep === 0 ? 'charging' : subStep === 1 ? 'cracking' : 'shattered';
    return (
      <div className="fixed inset-0 z-[120] bg-black/88 backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-hidden select-none">
        {/* Halo atmosférico central atrás da carta que vem pra frente */}
        <div
          className={`pointer-events-none absolute w-[460px] h-[460px] rounded-full blur-[95px] transition-all duration-700 ${
            subStep === 2
              ? 'bg-amber-400/35 scale-125'
              : subStep === 1
                ? 'bg-fuchsia-500/40 scale-110'
                : 'bg-purple-600/30 scale-90'
          }`}
        />

        <div className="relative z-10 flex flex-col items-center gap-6 capsule-fly-forward">
          <div className="px-4 py-1.5 rounded-full border border-fuchsia-400/60 bg-black/75 text-[11px] font-black uppercase tracking-[0.22em] text-fuchsia-200 shadow-lg">
            {subStep === 0
              ? '🔮 Evocando Cápsula do Passado...'
              : subStep === 1
                ? '⚡ Selo Arcano Entrando em Colapso...'
                : '✨ Selo Rompido!'}
          </div>

          <SealedVaultLockVisual
            posterUrl={sealPosterUrl}
            title={capsule.title}
            size="hero"
            sealState={sealVisualState}
            hideBottomLabel
          />

          <div className="text-center max-w-md">
            <h2 className="text-2xl sm:text-3xl font-black text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
              {capsule.title}
            </h2>
            <p className="text-xs font-mono text-purple-200/85 mt-1">
              {capsule.releaseYear ? `${capsule.releaseYear} • ` : ''}
              {duel.waitDays} dia{duel.waitDays === 1 ? '' : 's'} guardada no cofre
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => jumpToStage('bridge')}
          className="relative z-10 mt-6 px-4 py-2 rounded-xl border border-white/15 bg-black/60 hover:bg-zinc-900 text-[11px] font-black uppercase tracking-wider text-zinc-300 cursor-pointer"
        >
          Ir Direto ao Duelo →
        </button>
      </div>
    );
  }

  // ============================================================================
  // PALCO PRINCIPAL DO DUELO LENTO (CONFRONTO UM POR VEZ)
  // ============================================================================
  const roundUserDiff = Number(userJudge.diff || 0);
  const roundUserStamp =
    roundUserDiff <= 0.35
      ? { label: '🎯 NA MOSCA!', cls: 'border-emerald-300 bg-emerald-500/25 text-emerald-100' }
      : duel.userSignedDelta <= -2
        ? { label: '📉 QUEDA DE HYPE!', cls: 'border-rose-400 bg-rose-600/25 text-rose-100' }
        : duel.userSignedDelta >= 2
          ? { label: '💎 SURPRESA REAL!', cls: 'border-cyan-300 bg-cyan-500/25 text-cyan-100' }
          : roundUserDiff <= 1.2
            ? { label: '✨ PASSOU PERTO!', cls: 'border-amber-300 bg-amber-500/20 text-amber-100' }
            : { label: '📉 DESVIOU!', cls: 'border-orange-400 bg-orange-500/20 text-orange-100' };

  const criticPredPct = Math.max(2, Math.min(98, Number(critics.predictedAvg ?? 50)));
  const criticRealPct = Math.max(2, Math.min(98, Number(critics.realAvg ?? 50)));

  return (
    <div className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-lg flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl max-h-[94vh] overflow-hidden rounded-3xl border border-purple-400/45 bg-[radial-gradient(ellipse_at_top,#1f0d33_0%,#090910_55%,#040407_100%)] shadow-[0_28px_100px_rgba(0,0,0,0.98)] flex flex-col">
        {/* Cabeçalho do Palco */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/55 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {posterUrl ? (
              <img
                src={posterUrl}
                alt={capsule.title}
                className="w-10 h-14 object-cover rounded-lg border border-amber-400/50 shadow shrink-0"
              />
            ) : (
              <div className="w-10 h-14 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                <Film className="w-4 h-4 text-zinc-600" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300 inline-flex items-center gap-1">
                  <Swords className="w-3.5 h-3.5" />
                  Duelo Passado × Realidade
                </span>
                {isFinale && finaleFillDone && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-[10px] font-mono font-black text-amber-200 duel-stamp-slam inline-flex items-center gap-1.5">
                    <CapsuleStarRating accuracy={duel.accuracy} size="sm" />
                    <span>Precisão: {duel.accuracy}%</span>
                  </span>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                {capsule.title} {capsule.releaseYear ? `(${capsule.releaseYear})` : ''}
              </h3>
            </div>
          </div>

          {/* Controles de Ritmo do Duelo */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {!isFinale && (
              <>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  title={paused ? 'Retomar animação' : 'Pausar neste valor'}
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  {paused ? <Play className="w-3.5 h-3.5 text-emerald-300" /> : <Pause className="w-3.5 h-3.5 text-amber-300" />}
                  <span className="hidden sm:inline">{paused ? 'Continuar' : 'Pausar'}</span>
                </button>
                <button
                  type="button"
                  onClick={advanceOneStep}
                  title="Avançar para o próximo valor"
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Próximo</span>
                  <ChevronRight className="w-3.5 h-3.5 text-cyan-300" />
                </button>
                <button
                  type="button"
                  onClick={() => setFastSpeed((f) => !f)}
                  title="Alternar velocidade"
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer ${
                    fastSpeed
                      ? 'bg-cyan-500/20 border-cyan-400/55 text-cyan-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>{fastSpeed ? '2×' : '1×'}</span>
                </button>
                <button
                  type="button"
                  onClick={skipToFinale}
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Veredito</span>
                </button>
              </>
            )}

            {isFinale && (
              <button
                type="button"
                onClick={() => restartShow(true)}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-black uppercase tracking-wider text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-fuchsia-300" />
                <span>Rever Ritual</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Trilha de Progresso dos 6 Atos */}
        <div className="shrink-0 px-4 sm:px-6 py-2 bg-zinc-950/90 border-b border-white/5 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          {DUEL_STAGES.map((st, idx) => {
            const active = currentStageId === st.id;
            const done = completedDuelRoundsCount > idx;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => jumpToStage(st.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-fuchsia-500/25 border border-fuchsia-400/70 text-fuchsia-100 shadow-[0_0_16px_rgba(217,70,239,0.28)]'
                    : done
                      ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-200'
                      : 'bg-zinc-900/60 border border-zinc-800 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {done ? '✓ ' : ''}
                {st.label}
              </button>
            );
          })}
        </div>

        {/* ====================================================================
            PALCO CENTRAL (scroll seguro sem recorte no topo ou rodapé)
        ==================================================================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col">
          <div className="my-auto w-full flex flex-col gap-4">
          {/* ATO INICIAL: DUAS PONTES DO TEMPO (SEM PONTOS) */}
          {currentStageId === 'bridge' && (bridge || sealBridge) && (
            <div className="rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-cyan-950/35 via-zinc-950 to-indigo-950/30 p-5 sm:p-7 flex flex-col gap-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">
                  🌉 Ato Inicial • Duas Pontes do Tempo
                </span>
                <span className="px-2.5 py-0.5 rounded-full border border-white/10 bg-black/50 text-[10px] font-mono text-zinc-400">
                  Cronologia pura • Sem pontos no placar
                </span>
              </div>

              {/* Ponte 1: Lançamento do Filme -> Quando você assistiu */}
              {bridge && (
                <div className="rounded-2xl border border-cyan-400/25 bg-black/45 p-4 flex flex-col gap-3">
                  <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                    🎬 Ponte 1 • Lançamento do Filme ➔ Dia em que Você Assistiu
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(130px,1.1fr)_1fr] items-center gap-3">
                    <div className="rounded-xl border border-amber-400/35 bg-black/65 p-3 text-center duel-slide-left">
                      <div className="text-[9.5px] font-black uppercase text-amber-300">Lançado Em</div>
                      <div className="text-lg sm:text-xl font-mono font-black text-white mt-0.5">
                        {bridge.releaseLabel}
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1.5">
                      <div className="w-full h-2 rounded-full bg-zinc-900 border border-white/10 overflow-hidden p-0.5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-cyan-400 to-fuchsia-400 transition-all duration-1000"
                          style={{ width: subStep >= 1 ? '100%' : '8%' }}
                        />
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border border-cyan-400/45 bg-cyan-950/90 text-[10.5px] font-mono font-black text-cyan-200 transition-all duration-500 ${
                          subStep >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                        }`}
                      >
                        {bridge.diffText}
                      </span>
                    </div>

                    {subStep >= 1 ? (
                      <div className="rounded-xl border border-cyan-400/40 bg-black/65 p-3 text-center duel-slide-right">
                        <div className="text-[9.5px] font-black uppercase text-cyan-300">Você Viu Em</div>
                        <div className="text-lg sm:text-xl font-mono font-black text-white mt-0.5">
                          {bridge.watchedLabel}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-zinc-800 bg-black/35 p-3 text-center text-zinc-600 font-mono text-xs">
                        ⌛ Medindo distância...
                      </div>
                    )}
                  </div>

                  {subStep >= 2 && (
                    <div className="flex flex-wrap items-center justify-center gap-2 text-center pt-1 duel-stamp-slam">
                      <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-300/45 text-[10.5px] font-black text-cyan-100">
                        {bridge.icon} {bridge.badge}
                      </span>
                      <span className="text-xs text-cyan-50/90 italic">“{bridge.phrase}”</span>
                    </div>
                  )}
                </div>
              )}

              {/* Ponte 2: Cadastro da Cápsula -> Quando você assistiu */}
              {sealBridge && (
                <div className="rounded-2xl border border-purple-400/25 bg-black/45 p-4 flex flex-col gap-3">
                  <div className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                    🔮 Ponte 2 • Cadastro da Cápsula ➔ Dia em que Você Assistiu
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(130px,1.1fr)_1fr] items-center gap-3">
                    <div className="rounded-xl border border-fuchsia-400/35 bg-black/65 p-3 text-center duel-slide-left">
                      <div className="text-[9.5px] font-black uppercase text-fuchsia-300">Cápsula Selada Em</div>
                      <div className="text-lg sm:text-xl font-mono font-black text-white mt-0.5">
                        {sealBridge.sealedLabel}
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1.5">
                      <div className="w-full h-2 rounded-full bg-zinc-900 border border-white/10 overflow-hidden p-0.5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-purple-400 to-amber-300 transition-all duration-1000"
                          style={{ width: subStep >= 1 ? '100%' : '8%' }}
                        />
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border border-purple-400/45 bg-purple-950/90 text-[10.5px] font-mono font-black text-purple-200 transition-all duration-500 ${
                          subStep >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                        }`}
                      >
                        {sealBridge.diffText}
                      </span>
                    </div>

                    {subStep >= 1 ? (
                      <div className="rounded-xl border border-cyan-400/40 bg-black/65 p-3 text-center duel-slide-right">
                        <div className="text-[9.5px] font-black uppercase text-cyan-300">Você Viu Em</div>
                        <div className="text-lg sm:text-xl font-mono font-black text-white mt-0.5">
                          {sealBridge.watchedLabel}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-zinc-800 bg-black/35 p-3 text-center text-zinc-600 font-mono text-xs">
                        ⌛ Medindo espera...
                      </div>
                    )}
                  </div>

                  {subStep >= 2 && (
                    <div className="flex flex-wrap items-center justify-center gap-2 text-center pt-1 duel-stamp-slam">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-300/45 text-[10.5px] font-black text-purple-100">
                        {sealBridge.icon} {sealBridge.badge}
                      </span>
                      <span className="text-xs text-purple-100/90 italic">“{sealBridge.phrase}”</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ROUND 1: MINHA NOTA (ODÔMETRO + RÉGUA 0-10 PINOS) */}
          {currentStageId === 'round_user' && (
            <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-br from-amber-950/25 via-zinc-950 to-black p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
                  ⭐ Confronto 1 de 5 • Minha Nota (0.000 – 10.000)
                </span>
                {subStep >= 2 && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/55 text-xs font-mono font-black text-amber-100 duel-stamp-slam">
                    {userJudge.score}% perto
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
                {/* Lado Esquerdo: Chute */}
                <div className="rounded-2xl border-2 border-fuchsia-400/50 bg-fuchsia-950/20 p-5 text-center duel-slide-left">
                  <div className="text-[10.5px] font-black uppercase tracking-widest text-fuchsia-300">
                    🔮 Eu do Passado Apostou
                  </div>
                  <div className="text-4xl sm:text-5xl font-mono font-black text-white mt-2">
                    <AnimatedNumber value={userJudge.predicted} decimals={3} active duration={800} />
                  </div>
                </div>

                {/* Centro: Resultado da comparação */}
                <div className="flex flex-col items-center justify-center gap-2 min-h-[100px]">
                  {subStep >= 2 ? (
                    <div className="flex flex-col items-center gap-2 duel-stamp-slam">
                      <span
                        className={`px-3.5 py-1.5 rounded-xl border text-xs font-black uppercase tracking-wider ${roundUserStamp.cls}`}
                      >
                        {roundUserStamp.label}
                      </span>
                      <div className="text-sm font-mono font-black text-zinc-200">
                        Diferença: <span className="text-amber-300">Δ {roundUserDiff.toFixed(3)} pts</span>
                      </div>
                      <div
                        className={`text-xs font-mono font-bold ${
                          duel.userSignedDelta >= 0 ? 'text-cyan-300' : 'text-rose-300'
                        }`}
                      >
                        ({duel.userSignedDelta >= 0 ? '+' : ''}
                        {Number(duel.userSignedDelta).toFixed(3)} em relação ao chute)
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs font-mono uppercase tracking-widest text-zinc-500 animate-pulse">
                      {subStep === 0 ? 'Revelando nota real...' : 'Medindo distância...'}
                    </div>
                  )}
                </div>

                {/* Lado Direito: Nota Real */}
                {subStep >= 1 ? (
                  <div className="rounded-2xl border-2 border-cyan-400/55 bg-cyan-950/20 p-5 text-center duel-slide-right">
                    <div className="text-[10.5px] font-black uppercase tracking-widest text-cyan-300">
                      🎬 Nota Real no Catálogo
                    </div>
                    <div className="text-4xl sm:text-5xl font-mono font-black text-white mt-2">
                      <AnimatedNumber value={userJudge.real} decimals={3} active duration={800} />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-zinc-800 bg-black/40 p-5 text-center">
                    <div className="text-[10.5px] font-black uppercase tracking-widest text-zinc-500">
                      🎬 Nota Real
                    </div>
                    <div className="text-4xl sm:text-5xl font-mono font-black text-zinc-700 mt-2 animate-pulse">
                      ?.???
                    </div>
                  </div>
                )}
              </div>

              {/* Gráfico de Linha 0.0 -> 10.0 comparando Passado -> Real */}
              {(() => {
                const mapY = (rating) => {
                  const clamped = Math.max(0, Math.min(10, Number(rating || 0)));
                  return 126 - (clamped / 10) * 106; // y=20 (10.0) .. y=126 (0.0)
                };
                const yPred = mapY(userJudge.predicted);
                const yReal = mapY(userJudge.real);
                const lineStroke =
                  Math.abs(duel.userSignedDelta) <= 0.35
                    ? '#34d399'
                    : duel.userSignedDelta > 0
                      ? '#22d3ee'
                      : '#fb7185';
                const areaFill =
                  Math.abs(duel.userSignedDelta) <= 0.35
                    ? 'rgba(52,211,153,0.16)'
                    : duel.userSignedDelta > 0
                      ? 'rgba(34,211,238,0.16)'
                      : 'rgba(251,113,133,0.16)';

                return (
                  <div className="rounded-2xl border border-white/10 bg-black/55 p-3">
                    <svg viewBox="0 0 420 156" className="w-full h-36 sm:h-42 overflow-visible select-none">
                      {/* Guias horizontais 0, 2.5, 5, 7.5, 10 */}
                      {[10, 7.5, 5, 2.5, 0].map((val) => {
                        const gy = mapY(val);
                        return (
                          <g key={val}>
                            <line
                              x1="40"
                              y1={gy}
                              x2="392"
                              y2={gy}
                              stroke="rgba(255,255,255,0.08)"
                              strokeWidth="1"
                              strokeDasharray={val === 5 ? '3 3' : undefined}
                            />
                            <text
                              x="32"
                              y={gy + 3}
                              textAnchor="end"
                              fill="#71717a"
                              fontSize="9.5"
                              fontFamily="monospace"
                            >
                              {val.toFixed(1)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Linha de referência tracejada no valor do Chute */}
                      <line
                        x1="40"
                        y1={yPred}
                        x2="392"
                        y2={yPred}
                        stroke="rgba(232,121,249,0.32)"
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                      />

                      {/* Área sombreada entre a linha da aposta e o resultado */}
                      {subStep >= 2 && (
                        <polygon
                          points={`88,${yPred} 348,${yReal} 348,${yPred}`}
                          fill={areaFill}
                        />
                      )}

                      {/* Linha desenhada do Eu do Passado até Realidade */}
                      <line
                        x1="88"
                        y1={yPred}
                        x2="348"
                        y2={yReal}
                        stroke={lineStroke}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        pathLength="100"
                        strokeDasharray="100"
                        strokeDashoffset={subStep >= 1 ? 0 : 100}
                        style={{
                          opacity: subStep >= 1 ? 1 : 0,
                          transition: 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />

                      {/* Nó Eu do Passado */}
                      <circle
                        cx="88"
                        cy={yPred}
                        r="7"
                        fill="#e879f9"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x="88"
                        y={yPred > 36 ? yPred - 12 : yPred + 18}
                        textAnchor="middle"
                        fill="#f5d0fe"
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {Number(userJudge.predicted).toFixed(3)}
                      </text>
                      <text
                        x="88"
                        y="148"
                        textAnchor="middle"
                        fill="#e879f9"
                        fontSize="9.5"
                        fontWeight="bold"
                      >
                        🔮 Eu do Passado
                      </text>

                      {/* Nó Nota Real */}
                      {subStep >= 1 && (
                        <>
                          <circle
                            cx="348"
                            cy={yReal}
                            r="7.5"
                            fill="#22d3ee"
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <text
                            x="348"
                            y={yReal > 36 ? yReal - 12 : yReal + 18}
                            textAnchor="middle"
                            fill="#cffafe"
                            fontSize="10"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            {Number(userJudge.real).toFixed(3)}
                          </text>
                          <text
                            x="348"
                            y="148"
                            textAnchor="middle"
                            fill="#22d3ee"
                            fontSize="9.5"
                            fontWeight="bold"
                          >
                            🎬 Nota Real
                          </text>
                        </>
                      )}
                    </svg>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ROUND 2: CRÍTICA UNIFICADA (3 CARTAS CAEM UM A UM -> FUSÃO NA RÉGUA) */}
          {currentStageId === 'round_critics' && (
            <div className="rounded-3xl border border-sky-400/40 bg-gradient-to-br from-sky-950/25 via-zinc-950 to-black p-6 sm:p-8 flex flex-col gap-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-sky-300">
                  🍅 Confronto 2 de 5 • Consenso da Crítica (Média dos 3)
                </span>
                {subStep >= 4 && critics.active && (
                  <span className="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/55 text-xs font-mono font-black text-sky-100 duel-stamp-slam">
                    {critics.score}% perto
                  </span>
                )}
              </div>

              {/* Faixas das 6 Categorias na régua */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {CRITIC_CONSENSUS_CATEGORIES.map((c) => {
                  const isPred = predCriticCat?.id === c.id;
                  const isReal = subStep >= 4 && realCriticCat?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-2 text-center transition-all duration-300 ${
                        isPred && isReal
                          ? 'border-emerald-300 bg-emerald-500/25 text-white ring-2 ring-emerald-300/60 scale-[1.03]'
                          : isPred
                            ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-100'
                            : isReal
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                              : 'border-zinc-800 bg-zinc-900/40 text-zinc-500 opacity-60'
                      }`}
                    >
                      <div className="text-base">{c.icon}</div>
                      <div className="text-[9.5px] font-black leading-tight mt-0.5 line-clamp-1">{c.label}</div>
                      <div className="text-[8.5px] font-mono opacity-80">{c.rangeLabel}</div>
                      {(isPred || isReal) && (
                        <div className="text-[8px] font-black uppercase mt-1">
                          {isPred && isReal ? '✅ AMBOS' : isPred ? '🔮 CHUTE' : '🍅 REAL'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Palpite vs 3 Notas caindo */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4 rounded-2xl border-2 border-fuchsia-400/45 bg-fuchsia-950/20 p-4 text-center duel-slide-left">
                  <div className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300">
                    🔮 Seu Chute da Crítica
                  </div>
                  <div className="text-4xl font-mono font-black text-white mt-1.5">
                    {critics.predictedAvg != null ? (
                      <AnimatedNumber value={critics.predictedAvg} decimals={0} active suffix="%" duration={650} />
                    ) : (
                      '—'
                    )}
                  </div>
                  {predCriticCat && (
                    <div className="text-xs font-bold text-fuchsia-200 mt-1">
                      {predCriticCat.icon} {predCriticCat.label}
                    </div>
                  )}
                </div>

                {/* 3 Cartas individuais reveladas em sequência (subStep 1, 2, 3) */}
                <div className="md:col-span-4 grid grid-cols-3 gap-2">
                  {[
                    {
                      stepReq: 1,
                      label: 'IMDb',
                      icon: '🎬',
                      val: critics.breakdown?.imdbRating != null ? `${critics.breakdown.imdbRating}` : '—',
                    },
                    {
                      stepReq: 2,
                      label: 'Meta',
                      icon: '🟩',
                      val: critics.breakdown?.metacriticScore != null ? `${critics.breakdown.metacriticScore}` : '—',
                    },
                    {
                      stepReq: 3,
                      label: 'Rotten',
                      icon: '🍅',
                      val:
                        critics.breakdown?.rottenTomatoesScore != null
                          ? `${critics.breakdown.rottenTomatoesScore}%`
                          : '—',
                    },
                  ].map((src) => {
                    const shown = subStep >= src.stepReq;
                    return (
                      <div
                        key={src.label}
                        className={`rounded-xl border p-2.5 text-center transition-all duration-300 ${
                          shown
                            ? 'border-sky-400/55 bg-sky-950/35 duel-stamp-slam'
                            : 'border-zinc-800 bg-zinc-900/50 opacity-50'
                        }`}
                      >
                        <div className="text-sm">{src.icon}</div>
                        <div className="text-[9px] uppercase font-bold text-zinc-400">{src.label}</div>
                        <div className="text-sm font-mono font-black text-white mt-0.5">
                          {shown ? src.val : '?'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Média Real Unificada (subStep 4) */}
                {subStep >= 4 ? (
                  <div className="md:col-span-4 rounded-2xl border-2 border-cyan-400/50 bg-cyan-950/20 p-4 text-center duel-slide-right">
                    <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                      🍅 Média Real Unificada
                    </div>
                    <div className="text-4xl font-mono font-black text-white mt-1.5">
                      {critics.active ? (
                        <AnimatedNumber value={critics.realAvg} decimals={1} active suffix="%" duration={650} />
                      ) : (
                        '—'
                      )}
                    </div>
                    {critics.active && realCriticCat ? (
                      <div className="text-xs font-bold text-cyan-200 mt-1">
                        {realCriticCat.icon} {realCriticCat.label}
                      </div>
                    ) : (
                      <div className="text-[11px] text-zinc-400 mt-1">Sem notas externas no cadastro</div>
                    )}
                  </div>
                ) : (
                  <div className="md:col-span-4 rounded-2xl border-2 border-dashed border-zinc-800 bg-black/40 p-4 text-center">
                    <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                      🍅 Média Real
                    </div>
                    <div className="text-4xl font-mono font-black text-zinc-700 mt-1.5 animate-pulse">
                      ??%
                    </div>
                    <div className="text-[10px] text-zinc-600 mt-1">Somando fontes...</div>
                  </div>
                )}
              </div>

              {/* Barra de comparação final da Crítica */}
              {subStep >= 4 && critics.active && (
                <div className="flex flex-col gap-2 pt-1">
                  <div className="relative h-5 rounded-full bg-zinc-900 border border-white/10">
                    <div
                      className={`absolute top-1 bottom-1 rounded-full bg-gradient-to-r ${proximityBarColor(critics.score || 0)} transition-all duration-700`}
                      style={{
                        left: `${Math.min(criticPredPct, criticRealPct)}%`,
                        width: `${Math.max(1, Math.abs(criticRealPct - criticPredPct))}%`,
                      }}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-fuchsia-400 border-2 border-white"
                      style={{ left: `${criticPredPct}%` }}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-cyan-400 border-2 border-white"
                      style={{ left: `${criticRealPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs font-mono font-bold">
                    <span className="text-sky-300">Δ {critics.diff}% de diferença</span>
                    {critics.categoryHit && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 duel-stamp-slam">
                        ✅ Cravou a Categoria!
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ROUND 3: TELONA VS OUTRO LUGAR */}
          {currentStageId === 'round_cinema' && (
            <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-950/20 via-zinc-950 to-black p-6 sm:p-8 flex flex-col gap-6 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-amber-200 flex items-center gap-2">
                  <Ticket className="w-4 h-4" />
                  Confronto 3 de 5 • Sala de Cinema ou Outro Lugar?
                </span>
                {subStep >= 2 && (
                  <span
                    className={`px-3 py-1 rounded-full border text-xs font-black duel-stamp-slam ${
                      duel.cinema.hit
                        ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100'
                        : 'border-rose-400 bg-rose-500/20 text-rose-100'
                    }`}
                  >
                    {duel.cinema.hit ? '✅ ACERTOU (100%)' : '❌ ERROU (0%)'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
                <div className="rounded-2xl border-2 border-dashed border-fuchsia-400/55 bg-fuchsia-950/20 p-6 text-center duel-slide-left">
                  <div className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300">
                    🔮 Sua Profecia
                  </div>
                  <div className="text-4xl mt-3">{duel.cinema.predicted ? '🎟️' : '🛋️'}</div>
                  <div className="text-lg font-black text-white mt-2">
                    {duel.cinema.predicted ? 'Ia ver no Cinema' : 'Ia ver em Outro Lugar'}
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center gap-2 text-center">
                  {subStep >= 2 ? (
                    <div
                      className={`px-4 py-2 rounded-2xl border text-xs font-black uppercase tracking-wider duel-stamp-slam ${
                        duel.cinema.hit
                          ? 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100'
                          : 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                      }`}
                    >
                      {duel.cinema.hit
                        ? duel.cinema.predicted
                          ? '🎟️ Cumpriu a Telona!'
                          : '🛋️ Acerto Caseiro!'
                        : duel.cinema.predicted
                          ? '🍿 Fuga da Telona!'
                          : '😲 Foi pro Cinema de Surpresa!'}
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-zinc-500 animate-pulse">
                      📽️ Ligando projetor...
                    </div>
                  )}
                </div>

                {subStep >= 1 ? (
                  <div className="rounded-2xl border-2 border-dashed border-cyan-400/55 bg-cyan-950/20 p-6 text-center duel-slide-right">
                    <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                      🎬 Onde Você Viu de Verdade
                    </div>
                    <div className="text-4xl mt-3">{duel.cinema.real ? '🎟️' : '🛋️'}</div>
                    <div className="text-lg font-black text-white mt-2">
                      {duel.cinema.real ? 'Cinema!' : real.platform || 'Outro Lugar'}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-zinc-800 bg-black/45 p-6 text-center">
                    <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                      🎬 Realidade
                    </div>
                    <div className="text-4xl mt-3 opacity-30">❓</div>
                    <div className="text-sm font-mono text-zinc-600 mt-2 animate-pulse">Checando ingresso...</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ROUND 4: AS 8 TAGS PESSOAIS (ABRINDO TAG POR TAG) */}
          {currentStageId === 'round_tags' && (
            <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-950/20 via-zinc-950 to-black p-6 sm:p-8 flex flex-col gap-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Confronto 4 de 5 • As 8 Tags Pessoais (Verificando Uma por Uma)
                </span>
                {subStep >= 9 && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/55 text-xs font-mono font-black text-amber-100 duel-stamp-slam">
                    {duel.tags.score}% perto
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PERSONAL_CAPSULE_TAGS_META.map((tag, idx) => {
                  const predicted = duel.tags.predicted.includes(tag.name);
                  const revealedThisTag = subStep >= idx + 1;
                  const isHit = duel.tags.hits.includes(tag.name);
                  const isMissed = duel.tags.missed.includes(tag.name);
                  const isTwist = duel.tags.plotTwists.includes(tag.name);

                  let cardCls = 'border-zinc-800 bg-zinc-900/50 text-zinc-500';
                  let statusText = predicted ? '🔮 Você apostou' : '—';

                  if (revealedThisTag) {
                    if (isHit) {
                      cardCls = 'border-emerald-400/80 bg-emerald-500/20 text-emerald-100 duel-stamp-slam';
                      statusText = '✅ Acertou!';
                    } else if (isTwist) {
                      cardCls = 'border-fuchsia-400/80 bg-fuchsia-500/20 text-fuchsia-100 duel-stamp-slam';
                      statusText = '⚡ Plot Twist!';
                    } else if (isMissed) {
                      cardCls = 'border-rose-400/60 bg-rose-500/15 text-rose-200';
                      statusText = '❌ Chutou errado';
                    } else {
                      cardCls = 'border-zinc-800/70 bg-zinc-950/60 text-zinc-600 opacity-60';
                      statusText = 'Sem ela';
                    }
                  } else if (predicted) {
                    cardCls = 'border-amber-400/60 bg-amber-500/15 text-amber-100';
                  }

                  return (
                    <div
                      key={tag.name}
                      className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2 transition-all duration-300 ${cardCls}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl">{tag.icon}</span>
                        {predicted && (
                          <span className="px-1.5 py-0.5 rounded bg-black/50 border border-white/10 text-[9px] font-black uppercase">
                            Apostada
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-black">{tag.name}</div>
                        <div className="text-[10px] font-bold mt-0.5 opacity-90">{statusText}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold pt-1">
                <span className="text-emerald-300">
                  ✅ Acertos: {PERSONAL_CAPSULE_TAGS_META.filter((t, i) => subStep >= i + 1 && duel.tags.hits.includes(t.name)).length}
                </span>
                <span className="text-rose-300">
                  ❌ Erros: {PERSONAL_CAPSULE_TAGS_META.filter((t, i) => subStep >= i + 1 && duel.tags.missed.includes(t.name)).length}
                </span>
                <span className="text-fuchsia-300">
                  ⚡ Plot Twists: {PERSONAL_CAPSULE_TAGS_META.filter((t, i) => subStep >= i + 1 && duel.tags.plotTwists.includes(t.name)).length}
                </span>
              </div>
            </div>
          )}

          {/* ROUND 5: MARCOS (TROFÉUS -> ÁLBUM -> TOTAL EM SEQUÊNCIA) */}
          {currentStageId === 'round_milestones' && (
            <div className="rounded-3xl border border-purple-400/40 bg-gradient-to-br from-purple-950/25 via-zinc-950 to-black p-6 sm:p-8 flex flex-col gap-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-[0.2em] text-purple-300 flex items-center gap-2">
                  <Trophy className="w-4 h-4" />
                  Confronto 5 de 5 • Impacto nos Marcos
                </span>
                {subStep >= 3 && (
                  <span className="px-3 py-1 rounded-full bg-purple-500/25 border border-purple-300/60 text-xs font-mono font-black text-purple-100 duel-stamp-slam">
                    {duel.milestones.score}% perto no geral
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    stepReq: 1,
                    title: '🏆 Troféus',
                    predVal: duel.milestones.predictedTrophies,
                    realVal: duel.milestones.realTrophies,
                    score: duel.milestones.trophiesScore,
                  },
                  {
                    stepReq: 2,
                    title: '🌟 Álbum da Fama',
                    predVal: duel.milestones.predictedAlbum,
                    realVal: duel.milestones.realAlbum,
                    score: duel.milestones.albumScore,
                  },
                  {
                    stepReq: 3,
                    title: '🔮 Total de Marcos',
                    predVal: duel.milestones.predictedTotal,
                    realVal: duel.milestones.realTotal,
                    score: duel.milestones.totalScore,
                  },
                ].map((col) => {
                  const unlocked = subStep >= col.stepReq;
                  return (
                    <div
                      key={col.title}
                      className={`rounded-2xl border p-4 flex flex-col gap-3 transition-all duration-500 ${
                        unlocked
                          ? 'border-purple-400/60 bg-purple-950/25'
                          : 'border-zinc-800 bg-zinc-950/70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-white">{col.title}</span>
                        {unlocked && (
                          <span className="px-2 py-0.5 rounded bg-purple-500/25 border border-purple-400/50 text-[10px] font-mono font-black text-purple-200 duel-stamp-slam">
                            {col.score}%
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="rounded-xl bg-black/60 border border-white/10 p-2.5">
                          <div className="text-[9px] uppercase font-bold text-fuchsia-300">Seu Chute</div>
                          <div className="text-2xl font-mono font-black text-white">{col.predVal}</div>
                        </div>
                        <div className="rounded-xl bg-black/60 border border-white/10 p-2.5">
                          <div className="text-[9px] uppercase font-bold text-cyan-300">Realidade</div>
                          <div className="text-2xl font-mono font-black text-white">
                            {unlocked ? (
                              <AnimatedNumber value={col.realVal} decimals={0} active duration={550} />
                            ) : (
                              <span className="text-zinc-700 animate-pulse">?</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pistas reais reveladas conforme os pilares destravam */}
              {(subStep >= 1 && (real.trophies?.items || []).length > 0) ||
              (subStep >= 2 && (real.album?.items || []).length > 0) ? (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                  {subStep >= 1 &&
                    (real.trophies?.items || []).slice(0, 5).map((t) => (
                      <span
                        key={`tr_${t.id}`}
                        className="px-2.5 py-1 rounded-lg border border-amber-400/45 bg-amber-500/15 text-[10.5px] font-bold text-amber-100 duel-stamp-slam"
                      >
                        {t.icon} {t.unlockedNow ? 'Desbloqueou' : 'Avançou'}: {t.title}
                      </span>
                    ))}
                  {subStep >= 2 &&
                    (real.album?.items || []).slice(0, 5).map((s) => (
                      <span
                        key={`al_${s.id}`}
                        className="px-2.5 py-1 rounded-lg border border-yellow-400/45 bg-yellow-500/15 text-[10.5px] font-bold text-yellow-100 duel-stamp-slam"
                      >
                        {s.icon} Álbum: {s.name} ({s.percentage}%)
                      </span>
                    ))}
                </div>
              ) : null}
            </div>
          )}

          {/* ATO FINAL: PÔSTER COMPLETAMENTE PRETO COM LINHA SUBINDO ATÉ A % EXATA + VEREDITO + BILHETE */}
          {isFinale && (
            <div className="rounded-3xl border-2 border-purple-400/45 bg-gradient-to-br from-[#1d0c2d] via-zinc-950 to-black p-5 sm:p-6 flex flex-col gap-5 shadow-2xl">
              <div className="flex flex-col md:flex-row items-center gap-6">
                {/* Pôster Vertical Preto que Vai Revelando com a Linha Subindo */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div
                    className={`relative w-36 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden border-2 bg-black transition-all duration-500 ${
                      finaleFillDone ? `${syncMeta.glowCls} border-white/35` : 'border-white/15'
                    }`}
                  >
                    {/* Fundo 100% preto acima da linha de preenchimento */}
                    <div className="absolute inset-0 bg-black" />

                    {/* Pôster colorido revelado de baixo para cima exatamente até finaleFillPct% */}
                    {posterUrl ? (
                      <img
                        src={posterUrl}
                        alt={capsule.title}
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{
                          clipPath: `inset(${Math.max(0, 100 - finaleFillPct)}% 0 0 0)`,
                        }}
                      />
                    ) : (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-fuchsia-600/40 via-purple-500/35 to-cyan-400/35 flex items-center justify-center"
                        style={{ height: `${Math.max(0, Math.min(100, finaleFillPct))}%` }}
                      >
                        <Film className="w-10 h-10 text-white/70" />
                      </div>
                    )}

                    {/* Linha luminosa subindo na divisão exata entre o preto e a cor */}
                    <div
                      className="pointer-events-none absolute inset-x-0 z-20 flex items-center justify-center"
                      style={{ bottom: `${Math.max(0, Math.min(99, finaleFillPct))}%` }}
                    >
                      <div className="w-full h-[3px] bg-gradient-to-r from-fuchsia-400 via-white to-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.98)]" />
                    </div>

                    {/* Contador de % subindo acompanhando a linha */}
                    <div
                      style={
                        finaleFillDone
                          ? { bottom: '10px' }
                          : { bottom: `calc(${Math.max(6, Math.min(82, finaleFillPct))}% + 8px)` }
                      }
                      className={`absolute left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full border text-sm font-mono font-black shadow-xl backdrop-blur-md ${
                        finaleFillDone
                          ? syncMeta.badgeCls
                          : 'bg-black/90 border-cyan-300/70 text-cyan-100'
                      }`}
                    >
                      {Math.round(finaleFillPct)}%
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                    {finaleFillDone ? 'Cartaz Revelado na Porcentagem Exata' : 'Subindo Preenchimento do Pôster...'}
                  </span>
                </div>

                {/* Bloco de Veredito Final ao lado do Pôster */}
                <div className="flex-1 min-w-0 flex flex-col gap-3 w-full">
                  {!finaleFillDone ? (
                    <div className="rounded-2xl border border-white/10 bg-black/45 p-5 flex flex-col items-center justify-center text-center gap-3 min-h-[190px]">
                      <div className="text-3xl font-mono font-black text-white">
                        {Math.round(finaleFillPct)}%
                      </div>
                      <p className="text-xs text-zinc-400">
                        Subindo a linha de precisão total das 5 comparações...
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFinaleFillPct(targetAccuracy);
                          setFinaleFillDone(true);
                          if (!finaleCuePlayedRef.current) {
                            finaleCuePlayedRef.current = true;
                            playCue(finalCue);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[10.5px] font-bold text-zinc-300 cursor-pointer"
                      >
                        Mostrar Agora
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 duel-stamp-slam">
                      {duel.stamp &&
                        !['stars_colorful_2', 'stars_black_2', 'eclipse_total', 'paradox_total', 'balanced_call'].includes(
                          duel.stamp.id
                        ) && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-black uppercase tracking-wider ${duel.stamp.tone}`}
                            >
                              {duel.stamp.icon} {duel.stamp.label}
                            </span>
                          </div>
                        )}

                      <div className="flex flex-wrap items-center gap-3">
                        <CapsuleStarRating
                          accuracy={duel.accuracy}
                          size="lg"
                          showEmptyDash
                          className="px-3 py-1.5 rounded-2xl border border-white/15 bg-black/65"
                        />
                        <div>
                          <h4 className="text-xl sm:text-2xl font-mono font-black text-white leading-tight">
                            {duel.accuracy}%
                          </h4>
                          <p className="text-xs sm:text-sm text-purple-200 italic mt-0.5">
                            🔮 {duel.verdictNote || syncMeta.desc}
                          </p>
                        </div>
                      </div>

                      {(duel.secondaryStamps || []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {duel.secondaryStamps.map((s) => (
                            <span
                              key={s.id}
                              className="px-2.5 py-1 rounded-full border border-white/15 bg-white/5 text-[10.5px] font-bold text-zinc-200"
                            >
                              {s.icon} {s.label}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Bilhete do Eu do Passado (com picote para rasgar) + Resposta do Eu do Futuro */}
                      {ticketTearPhase !== 'torn' ? (
                        <div className="relative overflow-hidden rounded-2xl border border-amber-300/45 bg-gradient-to-br from-amber-950/35 via-zinc-950/90 to-amber-900/20 shadow-xl">
                          {/* Metade superior destacável do canhoto */}
                          <div
                            className={`px-4 py-2.5 bg-amber-500/12 border-b border-dashed border-amber-300/50 flex items-center justify-between gap-2 ${
                              ticketTearPhase === 'tearing' ? 'capsule-ticket-tear-stub' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
                              <LockOpen className="w-3.5 h-3.5" />
                              <span>🎟️ Bilhete Lacrado do Eu do Passado</span>
                            </div>
                            <span className="text-[10px] font-mono text-amber-200/75">
                              Selo #0{capsule.id}
                            </span>
                          </div>

                          {/* Linha de picote animada */}
                          <div className="relative h-3 flex items-center px-3 bg-black/50">
                            <div className="w-3 h-3 rounded-full bg-zinc-950 border-r border-amber-300/40 -ml-4 shrink-0" />
                            <div className="flex-1 border-t-2 border-dotted border-amber-300/55 mx-1 relative overflow-hidden">
                              {ticketTearPhase === 'tearing' && (
                                <div className="absolute -top-[2px] left-0 h-[3px] bg-gradient-to-r from-amber-200 via-white to-cyan-300 shadow-[0_0_14px_rgba(251,191,36,0.95)] capsule-ticket-zip-line" />
                              )}
                            </div>
                            <div className="w-3 h-3 rounded-full bg-zinc-950 border-l border-amber-300/40 -mr-4 shrink-0" />
                          </div>

                          {/* Corpo fechado convidando ao rasgo */}
                          <div
                            className={`px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              ticketTearPhase === 'tearing' ? 'capsule-ticket-tear-body' : ''
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold text-amber-100">
                                {pred.noteToFuture
                                  ? 'Você deixou um recado escondido para esta sessão.'
                                  : 'Bilhete em branco pronto para receber sua resposta de hoje.'}
                              </div>
                              <div className="text-[11px] text-zinc-400 mt-0.5">
                                Rasgue no picote para abrir o recado do passado e registrar o que aconteceu de verdade.
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleTearTicket}
                              disabled={ticketTearPhase === 'tearing'}
                              className="shrink-0 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-110 disabled:opacity-70 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.35)] transition"
                            >
                              <Scissors className="w-3.5 h-3.5" />
                              <span>
                                {ticketTearPhase === 'tearing' ? 'Rasgando...' : 'Rasgar Bilhete'}
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 capsule-ticket-unfold">
                          {/* Carta aberta do Passado */}
                          <div className="rounded-2xl border border-dashed border-amber-300/45 bg-amber-950/20 p-3.5">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                                <LockOpen className="w-3.5 h-3.5" />
                                <span>✉️ Bilhete do Eu do Passado</span>
                              </div>
                              <button
                                type="button"
                                onClick={handleReplayTicketTear}
                                title="Dobrar novamente para testar a animação de rasgar"
                                className="text-[10px] font-bold text-zinc-400 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Rever rasgo</span>
                              </button>
                            </div>
                            <p className="text-xs sm:text-sm text-zinc-100 italic leading-relaxed">
                              {pred.noteToFuture
                                ? `“${pred.noteToFuture}”`
                                : 'Você não deixou nenhum recado escrito nesta cápsula.'}
                            </p>
                          </div>

                          {/* Campo de Resposta do Eu do Futuro */}
                          <form
                            onSubmit={handleSaveReply}
                            className="rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-cyan-950/25 via-zinc-950/90 to-emerald-950/20 p-3.5 flex flex-col gap-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1.5">
                                <span>💬 Resposta do Eu do Futuro</span>
                                {savedReply && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[9.5px] font-bold text-emerald-200 inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Registrada</span>
                                  </span>
                                )}
                              </div>
                            </div>

                            <textarea
                              value={replyDraft}
                              onChange={(e) => {
                                setReplyDraft(e.target.value);
                                setReplyNotice('');
                                setReplyError('');
                              }}
                              rows={3}
                              maxLength={1200}
                              placeholder="Escreva aqui o que você sentiu ao assistir o filme de verdade..."
                              className="w-full rounded-xl bg-black/75 border border-white/15 focus:border-cyan-400/60 focus:outline-none px-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 resize-y"
                            />

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[10.5px] flex items-center gap-2">
                                <span className="font-mono text-zinc-500">
                                  {replyDraft.length}/1200
                                </span>
                                {replyNotice && (
                                  <span className="text-emerald-300 font-bold">{replyNotice}</span>
                                )}
                                {replyError && (
                                  <span className="text-rose-300 font-bold">{replyError}</span>
                                )}
                                {!replyNotice && !replyError && savedRepliedAt && (
                                  <span className="text-zinc-400">
                                    Salvo em {new Date(savedRepliedAt).toLocaleDateString('pt-BR')}
                                  </span>
                                )}
                              </div>

                              <button
                                type="submit"
                                disabled={replySaving || replyDraft.trim() === savedReply.trim()}
                                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>{replySaving ? 'Salvando...' : 'Salvar Resposta'}</span>
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {finaleFillDone && (
                <>
                  {newlyClaimedBelts.length > 0 && (
                    <div className="rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-500/20 p-3.5 flex flex-col gap-2">
                      <div className="text-xs font-black uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-amber-300" />
                        <span>Novo Recorde Vivo / Cinturão Conquistado!</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {newlyClaimedBelts.map((b) => (
                          <div
                            key={b.key}
                            className="px-3 py-1.5 rounded-xl bg-black/65 border border-amber-300/45 text-xs text-amber-100"
                          >
                            <strong>
                              {b.icon} {b.title}
                            </strong>{' '}
                            <span className="text-amber-300 font-mono">({b.metricLabel})</span>
                            {b.dethronedTitle && (
                              <span className="text-[10.5px] text-zinc-400">
                                {' '}
                                • destronou {b.dethronedTitle}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ações finais do Veredito (Etapa 6) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowFullTable((v) => !v)}
                      className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-200 cursor-pointer"
                    >
                      {showFullTable ? 'Ocultar Tabela Completa ▲' : '📋 Ver Todos os Valores Lado a Lado ▼'}
                    </button>

                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Concluir Revelação</span>
                    </button>
                  </div>
                </>
              )}

              {finaleFillDone && showFullTable && (
                <div className="rounded-2xl border border-white/10 bg-black/65 p-3.5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[10px] uppercase text-zinc-500 border-b border-white/10">
                        <th className="py-1.5 pr-3">Atributo</th>
                        <th className="py-1.5 pr-3 text-fuchsia-300">Seu Chute</th>
                        <th className="py-1.5 pr-3 text-cyan-300">Realidade</th>
                        <th className="py-1.5 text-right text-amber-300">Proximidade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      <tr>
                        <td className="py-2 pr-3 font-sans font-bold text-zinc-200">⭐ Minha Nota</td>
                        <td className="py-2 pr-3">{Number(userJudge.predicted).toFixed(3)}</td>
                        <td className="py-2 pr-3">{Number(userJudge.real).toFixed(3)}</td>
                        <td className="py-2 text-right font-black text-amber-300">{userJudge.score}%</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-sans font-bold text-zinc-200">🍅 Média Crítica</td>
                        <td className="py-2 pr-3">
                          {critics.predictedAvg != null ? `${critics.predictedAvg}%` : '—'}
                        </td>
                        <td className="py-2 pr-3">
                          {critics.active ? `${critics.realAvg}%` : 'Sem notas'}
                        </td>
                        <td className="py-2 text-right font-black text-sky-300">
                          {critics.active ? `${critics.score}%` : '—'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-sans font-bold text-zinc-200">🎟️ Cinema / Sessão</td>
                        <td className="py-2 pr-3">{duel.cinema.predicted ? 'Cinema' : 'Outro'}</td>
                        <td className="py-2 pr-3">
                          {duel.cinema.real ? 'Cinema' : real.platform || 'Outro'}
                        </td>
                        <td className="py-2 text-right font-black text-emerald-300">
                          {duel.cinema.hit ? '100%' : '0%'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-sans font-bold text-zinc-200">🏷️ Tags Pessoais</td>
                        <td className="py-2 pr-3">{duel.tags.predicted.length} marcada(s)</td>
                        <td className="py-2 pr-3">{duel.tags.real.length} real(is)</td>
                        <td className="py-2 text-right font-black text-amber-300">{duel.tags.score}%</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-sans font-bold text-zinc-200">🏆 Troféus / Álbum</td>
                        <td className="py-2 pr-3">
                          {duel.milestones.predictedTrophies}🏆 / {duel.milestones.predictedAlbum}🌟 (Total{' '}
                          {duel.milestones.predictedTotal})
                        </td>
                        <td className="py-2 pr-3">
                          {duel.milestones.realTrophies}🏆 / {duel.milestones.realAlbum}🌟 (Total{' '}
                          {duel.milestones.realTotal})
                        </td>
                        <td className="py-2 text-right font-black text-purple-300">
                          {duel.milestones.score}%
                        </td>
                      </tr>
                      {bridge && (
                        <tr>
                          <td className="py-2 pr-3 font-sans font-bold text-zinc-200">🎬 Lançamento ➔ Sessão</td>
                          <td className="py-2 pr-3">{bridge.releaseLabel}</td>
                          <td className="py-2 pr-3">{bridge.watchedLabel}</td>
                          <td className="py-2 text-right font-sans font-bold text-cyan-300">
                            {bridge.icon} {bridge.diffText} (sem pontos)
                          </td>
                        </tr>
                      )}
                      {sealBridge && (
                        <tr>
                          <td className="py-2 pr-3 font-sans font-bold text-zinc-200">🔮 Selo ➔ Sessão</td>
                          <td className="py-2 pr-3">{sealBridge.sealedLabel}</td>
                          <td className="py-2 pr-3">{sealBridge.watchedLabel}</td>
                          <td className="py-2 text-right font-sans font-bold text-purple-300">
                            {sealBridge.icon} {sealBridge.diffText} (sem pontos)
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          </div>
        </div>
      </div>
    </div>
  );
}
