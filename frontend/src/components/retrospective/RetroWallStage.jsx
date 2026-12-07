import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Eye,
  Film,
  Lock,
  Play,
  RotateCcw,
  SkipForward,
  Skull,
  Swords,
  ZoomOut,
} from 'lucide-react';
import { FULL_MONTH_NAMES, MONTH_NAMES, formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import {
  CURSE_RANK_THEMES,
  CURSE_SUSPENSE_LINES,
  DUEL_SUSPENSE_LINES,
  GOLD_RANK_THEMES,
  GOLD_SUSPENSE_LINES,
  buildCritiqueVerdict,
  buildWallLayout,
  getMovieKey,
  pickRandomSuspenseStops,
  toWallPosterUrl,
} from '../../utils/retrospectiveHelpers';

function getHighlightTheme(alignment, rank) {
  return alignment === 'curse'
    ? CURSE_RANK_THEMES[rank] || CURSE_RANK_THEMES[5]
    : GOLD_RANK_THEMES[rank] || GOLD_RANK_THEMES[5];
}

export default function RetroWallStage({
  mode = 'gold', // 'gold' | 'curse' | 'duel'
  selectedYear,
  yearData,
  soundEnabled = true,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
  onRevealChange,
}) {
  const highlights = useMemo(() => {
    if (mode === 'curse') {
      return yearData.bottom5.map((m, idx) => ({
        movie: m,
        rank: idx + 1,
        alignment: 'curse',
        highlightId: `curse_${idx + 1}`,
      }));
    }
    if (mode === 'duel') {
      const gold = yearData.top5.map((m, idx) => ({
        movie: m,
        rank: idx + 1,
        alignment: 'gold',
        highlightId: `gold_${idx + 1}`,
      }));
      const curse = yearData.duelBottom5.map((m, idx) => ({
        movie: m,
        rank: idx + 1,
        alignment: 'curse',
        highlightId: `curse_${idx + 1}`,
      }));
      return [...gold, ...curse];
    }
    return yearData.top5.map((m, idx) => ({
      movie: m,
      rank: idx + 1,
      alignment: 'gold',
      highlightId: `gold_${idx + 1}`,
    }));
  }, [mode, yearData.bottom5, yearData.duelBottom5, yearData.top5]);

  const wall = useMemo(
    () => buildWallLayout(yearData.uniqueMovies, highlights),
    [highlights, yearData.uniqueMovies]
  );

  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const hasContent = highlights.length > 0;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !hasContent) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [hasContent]);

  const overviewScale = useMemo(() => {
    const w = stageSize.width || 960;
    const h = stageSize.height || 580;
    return Math.min((w - 28) / wall.worldW, (h - 28) / wall.worldH, 1);
  }, [stageSize, wall.worldH, wall.worldW]);

  const focusScale = useMemo(() => {
    const w = stageSize.width || 960;
    const h = stageSize.height || 580;
    const posterH = wall.cardW * 1.5;
    const maxScaleByH = (h * 0.44) / posterH;
    const maxScaleByW = (w * 0.46) / wall.cardW;
    return Math.min(2.1, Math.max(0.95, Math.min(maxScaleByH, maxScaleByW)));
  }, [stageSize, wall.cardW]);

  const [animState, setAnimState] = useState({
    phase: 'ready',
    activeHighlightId: null,
    activeAlignment: null,
    activeRank: null,
    targetKey: null,
    decoyKey: null,
    decoyLabel: '',
    revealedIds: [],
    cameraX: wall.worldW / 2,
    cameraY: wall.worldH / 2,
    zoom: overviewScale,
    durationMs: 0,
    easing: 'ease-out',
    hudLabel: `MURAL ${selectedYear}`,
    replayCounter: 0,
    shakeTick: 0,
  });

  const [hoveredKey, setHoveredKey] = useState(null);
  const timersRef = useRef([]);
  const runIdRef = useRef(0);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const resetToReady = useCallback(() => {
    clearScheduledTimers();
    runIdRef.current += 1;
    setAnimState((prev) => ({
      phase: 'ready',
      activeHighlightId: null,
      activeAlignment: null,
      activeRank: null,
      targetKey: null,
      decoyKey: null,
      decoyLabel: '',
      revealedIds: [],
      cameraX: wall.worldW / 2,
      cameraY: wall.worldH / 2,
      zoom: overviewScale,
      durationMs: 0,
      easing: 'ease-out',
      hudLabel: `MURAL ${selectedYear} • ${yearData.uniqueMovies.length} FILMES`,
      replayCounter: prev.replayCounter + 1,
      shakeTick: 0,
    }));
  }, [clearScheduledTimers, overviewScale, selectedYear, wall.worldH, wall.worldW, yearData.uniqueMovies.length]);

  const onCompleteRef = useRef(onSequenceComplete);
  useEffect(() => {
    onCompleteRef.current = onSequenceComplete;
  }, [onSequenceComplete]);

  const onRevealChangeRef = useRef(onRevealChange);
  useEffect(() => {
    onRevealChangeRef.current = onRevealChange;
  }, [onRevealChange]);

  useEffect(() => {
    onRevealChangeRef.current?.(animState.phase === 'finale');
  }, [animState.phase]);

  const triggeredAutoTokenRef = useRef(0);

  const resetTokenRef = useRef('');
  useEffect(() => {
    if (stageSize.width <= 0 || stageSize.height <= 0) return;
    const token = `${mode}_${selectedYear}_${yearData.uniqueMovies.length}_${highlights.length}`;
    if (resetTokenRef.current !== token) {
      resetTokenRef.current = token;
      resetToReady();
    }
  }, [highlights.length, mode, resetToReady, selectedYear, stageSize.height, stageSize.width, yearData.uniqueMovies.length]);

  useEffect(() => () => clearScheduledTimers(), [clearScheduledTimers]);

  useEffect(() => {
    if (
      (animState.phase === 'ready' || (animState.phase === 'finale' && !animState.targetKey)) &&
      stageSize.width > 0
    ) {
      setAnimState((prev) => ({
        ...prev,
        cameraX: wall.worldW / 2,
        cameraY: wall.worldH / 2,
        zoom: overviewScale,
        durationMs: 250,
      }));
    }
  }, [animState.phase, animState.targetKey, overviewScale, stageSize.width, wall.worldH, wall.worldW]);

  const buildRevealSequence = useCallback(() => {
    if (mode === 'duel') {
      const goldRev = highlights.filter((h) => h.alignment === 'gold').sort((a, b) => b.rank - a.rank);
      const curseRev = highlights.filter((h) => h.alignment === 'curse').sort((a, b) => b.rank - a.rank);
      const paired = [];
      const maxLen = Math.max(goldRev.length, curseRev.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (curseRev[i]) paired.push(curseRev[i]);
        if (goldRev[i]) paired.push(goldRev[i]);
      }
      return paired;
    }
    return [...highlights].sort((a, b) => b.rank - a.rank);
  }, [highlights, mode]);

  const startSequence = useCallback(() => {
    clearScheduledTimers();
    runIdRef.current += 1;
    const myRunId = runIdRef.current;

    if (soundEnabledRef.current) {
      audioEngine?.unlock?.();
    }

    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const revealOrder = buildRevealSequence();
    if (revealOrder.length === 0) {
      resetToReady();
      return;
    }

    const centerX = wall.worldW / 2;
    const centerY = wall.worldH / 2;
    const nonHighlightNodes = wall.nodes.filter((n) => !n.isHighlight);
    const nodeByKey = new Map(wall.nodes.map((n) => [n.key, n]));

    setAnimState((prev) => ({
      phase: 'hunting',
      activeHighlightId: null,
      activeAlignment: null,
      activeRank: null,
      targetKey: null,
      decoyKey: null,
      decoyLabel: '',
      revealedIds: [],
      cameraX: centerX,
      cameraY: centerY,
      zoom: overviewScale,
      durationMs: 0,
      easing: 'ease-out',
      hudLabel:
        mode === 'curse'
          ? `ECLIPSE ${selectedYear} • RASTREANDO BOMBAS`
          : mode === 'duel'
          ? `DUELO ${selectedYear} • OURO VS. SANGUE`
          : `INICIANDO CAÇADA • ${yearData.uniqueMovies.length} FILMES`,
      replayCounter: prev.replayCounter + 1,
      shakeTick: 0,
    }));

    const schedule = (delay, fn) => {
      const tid = setTimeout(() => {
        if (runIdRef.current !== myRunId) return;
        fn();
      }, delay);
      timersRef.current.push(tid);
    };

    let cursorMs = 360;
    const discovered = [];
    const usedDecoys = new Set();
    const suspensePool =
      mode === 'curse'
        ? CURSE_SUSPENSE_LINES
        : mode === 'duel'
        ? DUEL_SUSPENSE_LINES
        : GOLD_SUSPENSE_LINES;

    revealOrder.forEach((entry) => {
      const targetKey = getMovieKey(entry.movie);
      const targetNode = nodeByKey.get(targetKey);
      if (!targetNode) return;

      const isCurse = entry.alignment === 'curse';
      const maxStops = mode === 'duel' ? 2 : 5;
      const decoyStops = pickRandomSuspenseStops(
        nonHighlightNodes,
        wall.nodes,
        targetKey,
        entry.rank,
        usedDecoys,
        maxStops
      );

      const suspenseZoom = Math.max(overviewScale * 1.45, Math.min(focusScale * 0.86, 1.38));

      decoyStops.forEach((decoyNode, stopIdx) => {
        const flyMs = stopIdx === 0 ? 440 : 370;
        const teaseMs = mode === 'duel' ? 210 : 255;

        schedule(cursorMs, () => {
          if (soundEnabledRef.current) {
            audioEngine?.playCandidatePing?.(stopIdx, isCurse);
          }
          setAnimState((prev) => ({
            ...prev,
            phase: 'hunting',
            activeHighlightId: entry.highlightId,
            activeAlignment: entry.alignment,
            activeRank: entry.rank,
            targetKey: null,
            decoyKey: decoyNode.key,
            decoyLabel: suspensePool[(stopIdx + entry.rank) % suspensePool.length],
            cameraX: decoyNode.x,
            cameraY: decoyNode.y,
            zoom: suspenseZoom,
            durationMs: flyMs,
            easing: 'cubic-bezier(0.28, 0.05, 0.25, 1)',
            hudLabel:
              mode === 'duel'
                ? `${isCurse ? '💀 PIOR' : '👑 MELHOR'} #${entry.rank} • CHECANDO (${stopIdx + 1}/${decoyStops.length})`
                : `BUSCANDO ${isCurse ? 'PIOR ' : ''}#${entry.rank} • CHECANDO (${stopIdx + 1}/${decoyStops.length})`,
          }));
        });

        cursorMs += flyMs + teaseMs;
      });

      const finalApproachMs = mode === 'duel' ? 660 : 740;
      const holdDuration =
        entry.rank === 1 ? (mode === 'duel' ? 2150 : 2550) : mode === 'duel' ? 1550 : 1850;

      schedule(cursorMs, () => {
        setAnimState((prev) => ({
          ...prev,
          phase: 'hunting',
          activeHighlightId: entry.highlightId,
          activeAlignment: entry.alignment,
          activeRank: entry.rank,
          targetKey,
          decoyKey: null,
          decoyLabel: '',
          cameraX: targetNode.x,
          cameraY: targetNode.y,
          zoom: focusScale,
          durationMs: finalApproachMs,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          hudLabel: `ENCONTRADO • TRAVANDO EM ${isCurse ? 'PIOR ' : ''}#${entry.rank}`,
        }));
      });

      cursorMs += finalApproachMs;

      discovered.push(entry.highlightId);
      const snapshotIds = [...discovered];

      schedule(cursorMs, () => {
        if (soundEnabledRef.current) {
          if (isCurse) {
            audioEngine?.playCurseLock?.(entry.rank);
          } else {
            audioEngine?.playGoldLock?.(entry.rank);
          }
        }
        setAnimState((prev) => ({
          ...prev,
          phase: 'locked',
          activeHighlightId: entry.highlightId,
          activeAlignment: entry.alignment,
          activeRank: entry.rank,
          targetKey,
          decoyKey: null,
          decoyLabel: '',
          revealedIds: snapshotIds,
          cameraX: targetNode.x,
          cameraY: targetNode.y,
          zoom: focusScale * 1.04,
          durationMs: holdDuration,
          easing: 'linear',
          hudLabel: isCurse
            ? entry.rank === 1
              ? `💀 DADO 1 SUPREMO DE ${selectedYear}`
              : `🩸 PIOR #${entry.rank} DE ${selectedYear}`
            : entry.rank === 1
            ? `👑 CAMPEÃO DE ${selectedYear}`
            : `★ POSIÇÃO #${entry.rank} DE ${selectedYear}`,
          shakeTick: isCurse ? prev.shakeTick + 1 : prev.shakeTick,
        }));
      });

      cursorMs += holdDuration;
    });

    schedule(cursorMs, () => {
      if (soundEnabledRef.current) {
        audioEngine?.playFinale?.(mode === 'curse');
      }
      setAnimState((prev) => ({
        ...prev,
        phase: 'finale',
        activeHighlightId: null,
        activeAlignment: null,
        activeRank: null,
        targetKey: null,
        decoyKey: null,
        decoyLabel: '',
        revealedIds: highlights.map((h) => h.highlightId),
        cameraX: centerX,
        cameraY: centerY,
        zoom: overviewScale,
        durationMs: 1100,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        hudLabel:
          mode === 'duel'
            ? `DUELO ${selectedYear} • 5 OURO VS. ${yearData.duelBottom5.length} SANGUE`
            : mode === 'curse'
            ? `MURAL MALDIÇÃO ${selectedYear} • 5 PIORES ACESOS`
            : `MURAL ${selectedYear} • TOP ${highlights.length} ACESO`,
      }));
    });

    schedule(cursorMs + 1350, () => {
      onCompleteRef.current?.();
    });
  }, [
    audioEngine,
    buildRevealSequence,
    clearScheduledTimers,
    focusScale,
    highlights,
    mode,
    overviewScale,
    resetToReady,
    selectedYear,
    wall.nodes,
    wall.worldH,
    wall.worldW,
    yearData.duelBottom5.length,
    yearData.uniqueMovies.length,
  ]);

  useEffect(() => {
    if (
      autoStartToken > 0 &&
      autoStartToken !== triggeredAutoTokenRef.current &&
      stageSize.width > 0 &&
      stageSize.height > 0
    ) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        if (highlights.length > 0) {
          startSequence();
        } else {
          onCompleteRef.current?.();
        }
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, highlights.length, stageSize.height, stageSize.width, startSequence]);

  const skipToFinale = useCallback(() => {
    clearScheduledTimers();
    runIdRef.current += 1;
    setAnimState((prev) => ({
      ...prev,
      phase: 'finale',
      activeHighlightId: null,
      activeAlignment: null,
      activeRank: null,
      targetKey: null,
      decoyKey: null,
      decoyLabel: '',
      revealedIds: highlights.map((h) => h.highlightId),
      cameraX: wall.worldW / 2,
      cameraY: wall.worldH / 2,
      zoom: overviewScale,
      durationMs: 750,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      hudLabel:
        mode === 'duel'
          ? `DUELO ${selectedYear} • 5 OURO VS. ${yearData.duelBottom5.length} SANGUE`
          : mode === 'curse'
          ? `MURAL MALDIÇÃO ${selectedYear} • 5 PIORES ACESOS`
          : `MURAL ${selectedYear} • TOP ${highlights.length} ACESO`,
    }));
  }, [clearScheduledTimers, highlights, mode, overviewScale, selectedYear, wall.worldH, wall.worldW, yearData.duelBottom5.length]);

  const focusOnHighlight = useCallback(
    (highlightId) => {
      clearScheduledTimers();
      runIdRef.current += 1;
      const targetNode = wall.nodes.find((n) => n.highlightId === highlightId);
      if (!targetNode) return;
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const isCurse = targetNode.alignment === 'curse';
      if (soundEnabledRef.current) {
        if (isCurse) {
          audioEngine?.playCurseLock?.(targetNode.rank);
        } else {
          audioEngine?.playGoldLock?.(targetNode.rank);
        }
      }
      setAnimState((prev) => ({
        ...prev,
        phase: 'finale',
        activeHighlightId: highlightId,
        activeAlignment: targetNode.alignment,
        activeRank: targetNode.rank,
        targetKey: targetNode.key,
        decoyKey: null,
        decoyLabel: '',
        revealedIds: highlights.map((h) => h.highlightId),
        cameraX: targetNode.x,
        cameraY: targetNode.y,
        zoom: focusScale,
        durationMs: 760,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        hudLabel: isCurse
          ? `EM FOCO • PIOR #${targetNode.rank} (${selectedYear})`
          : `EM FOCO • TOP #${targetNode.rank} (${selectedYear})`,
      }));
    },
    [audioEngine, clearScheduledTimers, focusScale, highlights, selectedYear, wall.nodes]
  );

  const hasBottomPlaque =
    Boolean(animState.targetKey) && (animState.phase === 'locked' || animState.phase === 'finale');
  const shouldOffsetPosterUp =
    Boolean(animState.targetKey) &&
    (animState.phase === 'hunting' || animState.phase === 'locked' || animState.phase === 'finale');

  const cameraTransform = useMemo(() => {
    const vpW = stageSize.width || 960;
    const vpH = stageSize.height || 580;
    const anchorY = shouldOffsetPosterUp ? vpH * 0.35 : vpH * 0.5;
    const tx = vpW / 2 - animState.cameraX * animState.zoom;
    const ty = anchorY - animState.cameraY * animState.zoom;
    return `translate3d(${tx}px, ${ty}px, 0) scale(${animState.zoom})`;
  }, [animState.cameraX, animState.cameraY, animState.zoom, shouldOffsetPosterUp, stageSize.height, stageSize.width]);

  const spotlightEntry = useMemo(() => {
    if (!hasBottomPlaque || !animState.targetKey) return null;
    const match = highlights.find((h) => getMovieKey(h.movie) === animState.targetKey);
    if (!match) return null;
    const theme = getHighlightTheme(match.alignment, match.rank);
    const verdict = match.alignment === 'curse' ? buildCritiqueVerdict(match.movie) : null;
    return {
      ...match,
      theme,
      verdict,
    };
  }, [animState.targetKey, hasBottomPlaque, highlights]);

  const isPlayingSequence = animState.phase === 'hunting' || animState.phase === 'locked';
  const revealedSet = useMemo(() => new Set(animState.revealedIds), [animState.revealedIds]);
  const isCurseAtmosphere = mode === 'curse' || animState.activeAlignment === 'curse';

  if (!hasContent) {
    return (
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-12 text-center flex flex-col items-center justify-center gap-3">
        <Film className="w-10 h-10 text-zinc-600" />
        <h3 className="text-lg font-black text-zinc-200">Nenhum filme avaliado em {selectedYear}</h3>
        <p className="text-xs text-zinc-500 max-w-md">
          Adicione notas aos filmes assistidos em {selectedYear} para liberar o mural interativo.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Palco do Mural P&B */}
      <div
        ref={stageRef}
        key={`stage_shake_${animState.shakeTick}`}
        style={
          animState.shakeTick > 0 && animState.phase === 'locked' && animState.activeAlignment === 'curse'
            ? { animation: 'retroCurseShake 420ms ease-out' }
            : undefined
        }
        className={`relative w-full h-[min(74vh,610px)] min-h-[450px] rounded-3xl overflow-hidden border bg-[#050507] shadow-[0_25px_70px_rgba(0,0,0,0.85)] select-none ${
          mode === 'curse' ? 'border-rose-900/70' : mode === 'duel' ? 'border-purple-500/35' : 'border-zinc-800/90'
        }`}
      >
        {/* Vinheta cinematográfica (Ouro vs Sangue) */}
        <div
          className="pointer-events-none absolute inset-0 z-20 transition-all duration-700"
          style={{
            background: isCurseAtmosphere
              ? 'radial-gradient(ellipse at center, transparent 36%, rgba(45,4,15,0.68) 82%, rgba(8,2,4,0.96) 100%)'
              : 'radial-gradient(ellipse at center, transparent 42%, rgba(3,3,5,0.68) 84%, rgba(2,2,4,0.95) 100%)',
          }}
        />

        {/* Scanlines sutis de VHS no modo Maldição */}
        {isCurseAtmosphere && (
          <div
            className="pointer-events-none absolute inset-0 z-20 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)',
            }}
          />
        )}

        {/* Feixe de projetor no topo */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-36 z-20 opacity-50"
          style={{
            background:
              mode === 'duel'
                ? 'linear-gradient(90deg, rgba(251,191,36,0.12) 0%, transparent 48%, transparent 52%, rgba(244,63,94,0.14) 100%)'
                : isCurseAtmosphere
                ? 'radial-gradient(ellipse at 50% -15%, rgba(244,63,94,0.22), transparent 72%)'
                : 'radial-gradient(ellipse at 50% -15%, rgba(251,191,36,0.16), transparent 72%)',
          }}
        />

        {/* Mundo Panorâmico dos Filmes */}
        <div
          style={{
            width: `${wall.worldW}px`,
            height: `${wall.worldH}px`,
            transformOrigin: '0 0',
            transform: cameraTransform,
            transition:
              animState.durationMs > 0
                ? `transform ${animState.durationMs}ms ${animState.easing}`
                : 'none',
            willChange: 'transform',
          }}
          className="absolute left-0 top-0"
        >
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
            }}
          />

          {/* Linha divisória luminosa no modo Duelo (Ouro à esquerda vs Sangue à direita) */}
          {mode === 'duel' && (
            <div
              className="pointer-events-none absolute top-16 bottom-16 left-1/2 -translate-x-1/2 w-[3px] opacity-40"
              style={{
                background:
                  'linear-gradient(180deg, transparent, rgba(251,191,36,0.65) 35%, rgba(244,63,94,0.65) 65%, transparent)',
              }}
            />
          )}

          {wall.nodes.map((node) => {
            const isRevealed = node.isHighlight && revealedSet.has(node.highlightId);
            const isTargetLocked =
              animState.targetKey === node.key &&
              (animState.phase === 'locked' || animState.phase === 'finale');
            const isDecoyFocused = animState.phase === 'hunting' && animState.decoyKey === node.key;
            const isHovered = hoveredKey === node.key;
            const theme = node.isHighlight ? getHighlightTheme(node.alignment, node.rank) : null;
            const posterSrc = toWallPosterUrl(node.movie?.poster_url, Boolean(node.isHighlight));
            const isCurseNode = node.alignment === 'curse';

            const scaleFactor = isTargetLocked
              ? 1.15
              : isDecoyFocused
              ? 1.08
              : isRevealed
              ? animState.phase === 'finale'
                ? 1.08
                : 1.02
              : isHovered
              ? 1.05
              : 0.94;

            const zIndex = isTargetLocked
              ? 50
              : isDecoyFocused
              ? 42
              : isRevealed
              ? 35 + (6 - node.rank)
              : isHovered
              ? 25
              : 5;

            const bwBrightness =
              animState.phase === 'ready'
                ? 0.34
                : animState.phase === 'locked' || (animState.phase === 'finale' && animState.targetKey)
                ? 0.24
                : isDecoyFocused
                ? 0.78
                : animState.phase === 'finale'
                ? 0.36
                : 0.45;

            return (
              <div
                key={node.key}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${wall.cardW}px`,
                  zIndex,
                  transform: `translate(-50%, -50%) rotate(${isTargetLocked ? 0 : node.tilt}deg) scale(${scaleFactor})`,
                }}
                onMouseEnter={() => setHoveredKey(node.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => {
                  if (animState.phase === 'finale' && node.isHighlight) {
                    focusOnHighlight(node.highlightId);
                  }
                }}
                className={`absolute aspect-[2/3] transition-all duration-500 ease-out ${
                  animState.phase === 'finale' && node.isHighlight ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <div
                  style={{
                    filter: isRevealed
                      ? isCurseNode
                        ? 'grayscale(0%) contrast(1.12) saturate(1.15) brightness(0.96)'
                        : 'grayscale(0%) contrast(1.06) saturate(1.12) brightness(1.04)'
                      : `grayscale(100%) contrast(1.12) brightness(${bwBrightness})`,
                    boxShadow:
                      isRevealed && theme
                        ? theme.glowStyle
                        : isDecoyFocused
                        ? isCurseAtmosphere
                          ? '0 0 24px rgba(244,63,94,0.4)'
                          : '0 0 24px rgba(251,191,36,0.32)'
                        : '0 8px 18px rgba(0,0,0,0.8)',
                  }}
                  className={`relative w-full h-full rounded-xl overflow-hidden border-2 transition-all duration-500 bg-zinc-950 ${
                    isRevealed && theme
                      ? theme.borderClass
                      : isDecoyFocused
                      ? isCurseAtmosphere
                        ? 'border-rose-500/65'
                        : 'border-amber-400/55'
                      : 'border-zinc-800/75'
                  }`}
                >
                  {posterSrc ? (
                    <img
                      src={posterSrc}
                      alt={node.movie?.title}
                      loading="eager"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-gradient-to-b from-zinc-900 to-black">
                      <Film className="w-5 h-5 text-zinc-500 mb-1" />
                      <span className="text-[10px] font-bold text-zinc-300 line-clamp-3">
                        {node.movie?.title}
                      </span>
                    </div>
                  )}

                  {/* Reflexo brilhante para Ouro / Carimbo vermelho para Maldição */}
                  {isTargetLocked && !isCurseNode && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(108deg, transparent 28%, rgba(255,255,255,0.42) 50%, transparent 72%)',
                        animation: 'retroMirrorSheen 1.2s ease-out 1 both',
                      }}
                    />
                  )}

                  {isRevealed && isCurseNode && theme?.stamp && (
                    <div
                      style={isTargetLocked ? { animation: 'retroStampSlam 380ms cubic-bezier(0.2, 1.3, 0.4, 1) both' } : undefined}
                      className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 -rotate-12 border-2 border-rose-500/90 bg-rose-950/80 text-rose-200 px-1.5 py-0.5 rounded text-center text-[8.5px] font-black uppercase tracking-widest shadow-lg"
                    >
                      {theme.stamp}
                    </div>
                  )}

                  {isRevealed && theme && (
                    <div
                      className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md border text-[10px] font-black shadow-lg ${theme.pillClass}`}
                    >
                      {theme.shortBadge}
                    </div>
                  )}

                  {isRevealed && (
                    <div
                      className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 border text-[10px] font-mono font-black shadow ${
                        isCurseNode ? 'border-rose-500/40 text-rose-300' : 'border-white/15 text-amber-300'
                      }`}
                    >
                      {isCurseNode ? '💀' : '⭐'} {Number(node.movie?.user_rating || 0).toFixed(3)}
                    </div>
                  )}

                  {!isRevealed && isHovered && animState.phase === 'finale' && (
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-black/90 border-t border-zinc-700/80">
                      <p className="text-[9px] font-bold text-zinc-200 line-clamp-2 leading-tight">
                        {node.movie?.title}
                      </p>
                      <p className="text-[8.5px] font-mono text-zinc-400">
                        Nota {Number(node.movie?.user_rating || 0).toFixed(3)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Overlay de Abertura ("Clique para começar") */}
        {animState.phase === 'ready' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]">
            <div
              className={`max-w-md w-full rounded-3xl border bg-zinc-950/90 backdrop-blur-xl p-6 sm:p-7 text-center shadow-[0_25px_70px_rgba(0,0,0,0.9)] flex flex-col items-center gap-4 ${
                mode === 'curse'
                  ? 'border-rose-500/45'
                  : mode === 'duel'
                  ? 'border-purple-400/45'
                  : 'border-amber-400/35'
              }`}
            >
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest ${
                  mode === 'curse'
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                    : mode === 'duel'
                    ? 'bg-purple-500/15 border-purple-400/40 text-purple-200'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                }`}
              >
                <span>
                  {mode === 'curse'
                    ? '💀 Mural Maldição'
                    : mode === 'duel'
                    ? `🎞️ RETROSPECTIVA ${selectedYear}`
                    : `🎞️ Edição ${selectedYear}`}
                </span>
                <span>•</span>
                <span>{yearData.uniqueMovies.length} Filmes na Película</span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {mode === 'curse'
                    ? 'Hora do Juízo Sombrio'
                    : mode === 'duel'
                    ? `Luz, Câmera... Os Extremos de ${selectedYear}`
                    : 'Pronto para a Revelação?'}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {mode === 'curse'
                    ? `A câmera vai caçar em clima Eclipse pelo arquivo em P&B de ${selectedYear} até acender em sangue as ${highlights.length} piores notas.`
                    : mode === 'duel'
                    ? `${yearData.uniqueMovies.length} histórias cruzaram sua tela este ano. Entre obras-primas inesquecíveis e tropeços memoráveis, é hora de acender a cor no que marcou ${selectedYear}.`
                    : `A câmera vai varrer todo o arquivo em P&B de ${selectedYear}, testando vários filmes até acender o seu Top ${highlights.length}.`}
                </p>
              </div>

              <button
                type="button"
                onClick={startSequence}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl text-sm font-black uppercase tracking-wider hover:scale-[1.03] active:scale-[0.99] transition-all cursor-pointer ${
                  mode === 'curse'
                    ? 'bg-gradient-to-r from-rose-600 via-red-500 to-rose-600 hover:from-rose-500 hover:to-red-400 text-white shadow-[0_0_32px_rgba(244,63,94,0.45)]'
                    : mode === 'duel'
                    ? 'bg-gradient-to-r from-amber-400 via-purple-500 to-rose-500 text-white shadow-[0_0_32px_rgba(168,85,247,0.45)]'
                    : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-[0_0_32px_rgba(245,158,11,0.45)]'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {mode === 'curse'
                    ? `Veja os ${highlights.length} Piores de ${selectedYear}`
                    : mode === 'duel'
                    ? `Abrir Sessão de ${selectedYear}`
                    : `Veja seu Top ${highlights.length} de ${selectedYear}`}
                </span>
              </button>

              <button
                type="button"
                onClick={skipToFinale}
                className="text-[11px] font-bold text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                ou revelar mural final direto →
              </button>
            </div>
          </div>
        )}

        {/* HUD Superior */}
        {animState.phase !== 'ready' && (
          <div className="pointer-events-none absolute top-3.5 left-3.5 z-30 flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-black/75 backdrop-blur-md border border-white/10 shadow-xl">
            <span
              className={`w-2 h-2 rounded-full ${
                isPlayingSequence
                  ? 'bg-rose-500 animate-pulse shadow-[0_0_8px_#f43f5e]'
                  : isCurseAtmosphere
                  ? 'bg-rose-400'
                  : 'bg-amber-400'
              }`}
            />
            <span className="text-[10px] sm:text-[11px] font-mono font-black uppercase tracking-widest text-zinc-100">
              {animState.hudLabel}
            </span>
          </div>
        )}

        {/* Controles do Palco */}
        {animState.phase !== 'ready' && (
          <div className="absolute top-3.5 right-3.5 z-30 flex items-center gap-2">
            {isPlayingSequence ? (
              <button
                type="button"
                onClick={skipToFinale}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-zinc-900 border border-white/15 text-[11px] font-black uppercase tracking-wider text-zinc-200 backdrop-blur-md transition-all cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 text-amber-400" />
                <span>Pular para o Final</span>
              </button>
            ) : (
              <>
                {animState.targetKey && (
                  <button
                    type="button"
                    onClick={skipToFinale}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/80 hover:bg-zinc-900 border border-amber-400/40 text-[11px] font-black uppercase tracking-wider text-amber-200 backdrop-blur-md transition-all cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5 text-amber-400" />
                    <span>Visão Geral</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={startSequence}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider shadow-lg transition-all cursor-pointer ${
                    mode === 'curse'
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-amber-500/90 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Replay</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Mira de Suspense */}
        {animState.phase === 'hunting' && !animState.targetKey && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
            <div
              className={`w-32 h-48 sm:w-40 sm:h-60 rounded-2xl border relative ${
                isCurseAtmosphere
                  ? 'border-rose-500/60 shadow-[0_0_36px_rgba(244,63,94,0.28)]'
                  : 'border-amber-400/50 shadow-[0_0_32px_rgba(251,191,36,0.2)]'
              }`}
            >
              {['-top-1 -left-1 border-t-2 border-l-2 rounded-tl', '-top-1 -right-1 border-t-2 border-r-2 rounded-tr', '-bottom-1 -left-1 border-b-2 border-l-2 rounded-bl', '-bottom-1 -right-1 border-b-2 border-r-2 rounded-br'].map((cls, i) => (
                <div
                  key={i}
                  className={`absolute w-4 h-4 ${cls} ${
                    isCurseAtmosphere ? 'border-rose-500' : 'border-amber-400'
                  }`}
                />
              ))}
            </div>
            {animState.decoyLabel && (
              <div
                className={`px-3 py-1 rounded-full bg-black/85 border text-[10px] font-mono font-black uppercase tracking-widest shadow-lg ${
                  isCurseAtmosphere ? 'border-rose-500/45 text-rose-300' : 'border-amber-400/40 text-amber-300'
                }`}
              >
                {animState.decoyLabel}
              </div>
            )}
          </div>
        )}

        {/* Placa de Destaque Lower-Third */}
        {spotlightEntry && (
          <div
            key={`spot_${spotlightEntry.highlightId}_${animState.replayCounter}`}
            style={{ animation: 'retroPlaqueIn 420ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
            className={`absolute bottom-3.5 left-3.5 right-3.5 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-2xl z-30 rounded-2xl bg-zinc-950/92 backdrop-blur-xl border p-3 sm:p-4 shadow-[0_18px_45px_rgba(0,0,0,0.9)] ${
              spotlightEntry.alignment === 'curse' ? 'border-rose-500/35' : 'border-white/15'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${spotlightEntry.theme.pillClass}`}
                  >
                    <span>{spotlightEntry.theme.icon}</span>
                    <span>{spotlightEntry.theme.badge}</span>
                  </span>
                  {spotlightEntry.verdict && (
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider ${spotlightEntry.verdict.tone}`}
                    >
                      {spotlightEntry.verdict.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-xl font-black text-white leading-tight truncate">
                  {spotlightEntry.movie.title}
                </h3>
                {spotlightEntry.movie.original_title &&
                  spotlightEntry.movie.original_title !== spotlightEntry.movie.title && (
                    <p className="text-[11px] text-zinc-400 truncate">{spotlightEntry.movie.original_title}</p>
                  )}
              </div>

              <div
                className={`shrink-0 text-right px-3 py-1.5 rounded-xl border ${
                  spotlightEntry.alignment === 'curse'
                    ? 'bg-rose-500/15 border-rose-400/45'
                    : 'bg-amber-500/15 border-amber-400/40'
                }`}
              >
                <div
                  className={`text-[9px] font-black uppercase tracking-widest ${
                    spotlightEntry.alignment === 'curse' ? 'text-rose-300/85' : 'text-amber-300/80'
                  }`}
                >
                  Sua Nota
                </div>
                <div
                  className={`text-lg sm:text-xl font-mono font-black leading-none ${
                    spotlightEntry.alignment === 'curse' ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  {Number(spotlightEntry.movie.user_rating || 0).toFixed(3)}
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-300">
              {spotlightEntry.movie.release_year && (
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 font-semibold">
                  📅 {spotlightEntry.movie.release_year}
                </span>
              )}
              {spotlightEntry.movie.month_seen && (
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 font-semibold">
                  👁️ Visto em {FULL_MONTH_NAMES[Number(spotlightEntry.movie.month_seen) - 1] || spotlightEntry.movie.month_seen}/{selectedYear}
                </span>
              )}
              {spotlightEntry.movie.imdb_rating && (
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 font-mono text-yellow-300">
                  IMDb {Number(spotlightEntry.movie.imdb_rating).toFixed(1)}
                </span>
              )}
              {spotlightEntry.movie.metacritic_score ? (
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 font-mono text-emerald-300">
                  MC {spotlightEntry.movie.metacritic_score}
                </span>
              ) : null}
              {Array.isArray(spotlightEntry.movie.directors) && spotlightEntry.movie.directors.length > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 truncate max-w-[200px]">
                  🎬 {spotlightEntry.movie.directors[0]}
                </span>
              )}
            </div>

            {animState.phase === 'locked' && (
              <div className="mt-2.5 h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    spotlightEntry.alignment === 'curse'
                      ? 'bg-gradient-to-r from-rose-500 to-red-300'
                      : 'bg-gradient-to-r from-amber-400 to-yellow-200'
                  }`}
                  style={{
                    animation: `retroHoldBar ${
                      spotlightEntry.rank === 1
                        ? mode === 'duel'
                          ? 2150
                          : 2550
                        : mode === 'duel'
                        ? 1550
                        : 1850
                    }ms linear forwards`,
                  }}
                />
              </div>
            )}
          </div>
        )}

        {animState.phase === 'finale' && !spotlightEntry && (
          <div className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-black/80 backdrop-blur-md border border-white/10 text-[11px] text-zinc-300 whitespace-nowrap shadow-xl">
            {mode === 'duel'
              ? '⚔️ Esquerda: Top 5 Ouro • Direita: 5 Piores Sangue — clique em qualquer filme aceso para dar zoom'
              : `✨ Clique em qualquer um dos ${highlights.length} filmes acesos ou nos cards abaixo para dar zoom`}
          </div>
        )}
      </div>

      {/* Pódio / Mural de Cards abaixo */}
      <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/80 p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {mode === 'curse' ? (
              <Skull className="w-5 h-5 text-rose-400" />
            ) : mode === 'duel' ? (
              <Swords className="w-5 h-5 text-purple-400" />
            ) : (
              <Award className="w-5 h-5 text-amber-400" />
            )}
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-zinc-100">
                {mode === 'curse'
                  ? `Câmara das Maldições — 5 Piores em ${selectedYear}`
                  : mode === 'duel'
                  ? `Os 10 Extremos de ${selectedYear} (Ouro vs. Sangue)`
                  : `Pódio Oficial — Maiores Notas em ${selectedYear}`}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {animState.phase === 'ready'
                  ? 'Inicie a animação acima para revelar cada filme sem spoiler.'
                  : 'Clique em qualquer card revelado para levar a câmera do mural até ele.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={startSequence}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-400/60 text-zinc-100 text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
          >
            {animState.phase === 'ready' ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
                <span>Iniciar Animação</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>Ver Animação Novamente</span>
              </>
            )}
          </button>
        </div>

        {mode === 'duel' ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/25 bg-amber-950/10 p-3.5 sm:p-4">
              <div className="text-xs font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <span>👑</span>
                <span>Lado Ouro — Top 5 Melhores</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {highlights
                  .filter((h) => h.alignment === 'gold')
                  .map((item) => (
                    <HighlightPodiumCard
                      key={item.highlightId}
                      item={item}
                      selectedYear={selectedYear}
                      isRevealed={revealedSet.has(item.highlightId) || animState.phase === 'finale'}
                      isFocused={animState.activeHighlightId === item.highlightId}
                      isPlayingSequence={isPlayingSequence}
                      onFocus={() => focusOnHighlight(item.highlightId)}
                    />
                  ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-rose-500/25 bg-rose-950/10 p-3.5 sm:p-4">
              <div className="text-xs font-black uppercase tracking-widest text-rose-300 flex items-center gap-1.5">
                <span>💀</span>
                <span>Lado Sangue — 5 Piores</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {highlights
                  .filter((h) => h.alignment === 'curse')
                  .map((item) => (
                    <HighlightPodiumCard
                      key={item.highlightId}
                      item={item}
                      selectedYear={selectedYear}
                      isRevealed={revealedSet.has(item.highlightId) || animState.phase === 'finale'}
                      isFocused={animState.activeHighlightId === item.highlightId}
                      isPlayingSequence={isPlayingSequence}
                      onFocus={() => focusOnHighlight(item.highlightId)}
                    />
                  ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {highlights.map((item) => (
              <HighlightPodiumCard
                key={item.highlightId}
                item={item}
                selectedYear={selectedYear}
                isRevealed={revealedSet.has(item.highlightId) || animState.phase === 'finale'}
                isFocused={animState.activeHighlightId === item.highlightId}
                isPlayingSequence={isPlayingSequence}
                onFocus={() => focusOnHighlight(item.highlightId)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HighlightPodiumCard({
  item,
  selectedYear,
  isRevealed,
  isFocused,
  isPlayingSequence,
  onFocus,
}) {
  const theme = getHighlightTheme(item.alignment, item.rank);
  const posterSrc = resolvePosterUrl(item.movie.poster_url);
  const seenMonth =
    item.movie.month_seen && MONTH_NAMES[Number(item.movie.month_seen) - 1]
      ? `${MONTH_NAMES[Number(item.movie.month_seen) - 1]}/${selectedYear}`
      : selectedYear;

  if (!isRevealed) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/75 p-3.5 flex flex-col items-center justify-center text-center gap-2 min-h-[158px]">
        <span
          className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider opacity-70 ${theme.pillClass}`}
        >
          {theme.shortBadge}
        </span>
        <div className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600">
          <Lock className="w-4 h-4" />
        </div>
        <span className="text-[11px] font-bold text-zinc-500">
          {isPlayingSequence ? 'Procurando no mural...' : 'Aguardando revelação'}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onFocus}
      className={`group text-left rounded-2xl border p-3 transition-all duration-300 cursor-pointer flex flex-col gap-3 ${
        isFocused
          ? `${theme.cardGlow} ring-2 ${
              item.alignment === 'curse' ? 'ring-rose-400/75' : 'ring-amber-400/70'
            } -translate-y-0.5`
          : `${theme.cardGlow} hover:-translate-y-0.5`
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${theme.pillClass}`}
        >
          {theme.shortBadge}
        </span>
        <span
          className={`text-sm font-mono font-black ${
            item.alignment === 'curse' ? 'text-rose-300' : 'text-amber-300'
          }`}
        >
          {item.alignment === 'curse' ? '💀' : '⭐'} {Number(item.movie.user_rating || 0).toFixed(3)}
        </span>
      </div>

      <div className="flex gap-3 items-start">
        <div className="w-16 aspect-[2/3] rounded-lg overflow-hidden shrink-0 border border-zinc-700/70 bg-zinc-900">
          {posterSrc ? (
            <img
              src={posterSrc}
              alt={item.movie.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600">
              <Film className="w-5 h-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <h4 className="text-xs sm:text-sm font-black text-zinc-100 leading-snug line-clamp-2 group-hover:text-white transition-colors">
            {item.movie.title}
          </h4>
          <div className="text-[10px] text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {item.movie.release_year && <span>{item.movie.release_year}</span>}
            <span>• {seenMonth}</span>
            {item.movie.runtime ? <span>• {formatRuntime(item.movie.runtime)}</span> : null}
          </div>
          {Array.isArray(item.movie.directors) && item.movie.directors.length > 0 && (
            <p className="text-[10px] text-zinc-400 truncate">Dir. {item.movie.directors[0]}</p>
          )}
          <div className="flex flex-wrap gap-1 mt-0.5">
            {item.movie.imdb_rating && (
              <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-yellow-300">
                IMDb {Number(item.movie.imdb_rating).toFixed(1)}
              </span>
            )}
            {item.movie.metacritic_score ? (
              <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-emerald-300">
                MC {item.movie.metacritic_score}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-auto pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-bold text-zinc-400 group-hover:text-zinc-200 transition-colors">
        <span className="inline-flex items-center gap-1">
          <Eye className="w-3 h-3" />
          Focar câmera no mural
        </span>
        <span>→</span>
      </div>
    </button>
  );
}
