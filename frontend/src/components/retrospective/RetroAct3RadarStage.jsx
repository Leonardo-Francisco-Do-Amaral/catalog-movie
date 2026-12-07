import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Film,
  HelpCircle,
  Lock,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { hashSeed } from '../../utils/retrospectiveHelpers';

const QUADRANT_ORDER = ['diamond', 'gold_consensus', 'rebel', 'tragedy'];

const QUADRANT_META = {
  diamond: {
    id: 'diamond',
    label: 'Seu Diamante Cult',
    emoji: '💎',
    shortRule: 'Você ≥ 7,0 • Crítica < 70%',
    ruleDetail: 'Sua nota pessoal ≥ 7,0 e Média da Crítica < 70%.',
    meaningDetail:
      'Filmes que você avaliou bem (nota 7,0 ou maior), mas que tiveram recepção fria ou mista na média dos críticos (IMDb × 10, Metacritic e Rotten Tomatoes).',
    dotClass: 'bg-cyan-400 border-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.9)]',
    badgeClass: 'border-cyan-400/55 bg-cyan-500/20 text-cyan-200',
    cardBorderClass: 'border-cyan-400/45 bg-gradient-to-b from-cyan-950/50 via-zinc-950 to-zinc-950',
    accentText: 'text-cyan-300',
    sectorPosClass: 'top-0 left-0 border-r border-b border-cyan-400/35 bg-cyan-500/10',
  },
  gold_consensus: {
    id: 'gold_consensus',
    label: 'Consenso de Ouro',
    emoji: '👑',
    shortRule: 'Você ≥ 7,0 • Crítica ≥ 70%',
    ruleDetail: 'Sua nota pessoal ≥ 7,0 e Média da Crítica ≥ 70%.',
    meaningDetail:
      'Aclamação dupla: tanto a sua avaliação quanto a média dos agregadores externos aprovaram o filme no mais alto nível.',
    dotClass: 'bg-amber-400 border-yellow-100 shadow-[0_0_12px_rgba(251,191,36,0.9)]',
    badgeClass: 'border-amber-400/55 bg-amber-500/20 text-amber-200',
    cardBorderClass: 'border-amber-400/45 bg-gradient-to-b from-amber-950/45 via-zinc-950 to-zinc-950',
    accentText: 'text-amber-300',
    sectorPosClass: 'top-0 right-0 border-l border-b border-amber-400/35 bg-amber-500/10',
  },
  rebel: {
    id: 'rebel',
    label: 'Frio ao Hype',
    emoji: '🗡️',
    shortRule: 'Você < 7,0 • Crítica ≥ 70%',
    ruleDetail: 'Sua nota pessoal < 7,0 e Média da Crítica ≥ 70%.',
    meaningDetail:
      'Filmes elogiados pelos críticos lá fora (≥ 70%), mas que não convenceram a sua nota pessoal abaixo de 7,0.',
    dotClass: 'bg-rose-400 border-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.9)]',
    badgeClass: 'border-rose-400/55 bg-rose-500/20 text-rose-200',
    cardBorderClass: 'border-rose-400/45 bg-gradient-to-b from-rose-950/45 via-zinc-950 to-zinc-950',
    accentText: 'text-rose-300',
    sectorPosClass: 'bottom-0 right-0 border-l border-t border-rose-400/35 bg-rose-500/10',
  },
  tragedy: {
    id: 'tragedy',
    label: 'Abismo Compartilhado',
    emoji: '💀',
    shortRule: 'Você < 7,0 • Crítica < 70%',
    ruleDetail: 'Sua nota pessoal < 7,0 e Média da Crítica < 70%.',
    meaningDetail:
      'Concordância nas notas baixas: tanto você (< 7,0) quanto a média crítica (< 70%) reprovaram o filme.',
    dotClass: 'bg-purple-400 border-purple-100 shadow-[0_0_10px_rgba(192,132,252,0.85)]',
    badgeClass: 'border-purple-400/55 bg-purple-500/20 text-purple-200',
    cardBorderClass: 'border-purple-400/45 bg-gradient-to-b from-purple-950/45 via-zinc-950 to-zinc-950',
    accentText: 'text-purple-300',
    sectorPosClass: 'bottom-0 left-0 border-r border-t border-purple-400/35 bg-purple-500/10',
  },
};

function computeDotCoords(pt) {
  const seed = hashSeed(pt.key);
  const jitterX = ((seed % 5) - 2) * 0.45;
  const jitterY = (((seed >> 3) % 5) - 2) * 0.45;
  const rawLeft = 5 + (pt.criticAvg100 / 100) * 90 + jitterX;
  const rawBottom = 6 + (pt.user100 / 100) * 88 + jitterY;
  return {
    leftPct: Math.max(4.5, Math.min(95.5, rawLeft)),
    bottomPct: Math.max(5.5, Math.min(94.5, rawBottom)),
  };
}

export default function RetroAct3RadarStage({
  clashData,
  selectedYear,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const onCompleteRef = useRef(onSequenceComplete);
  const triggeredAutoTokenRef = useRef(0);

  useEffect(() => {
    onCompleteRef.current = onSequenceComplete;
  }, [onSequenceComplete]);
  const rawPoints = useMemo(() => clashData?.radarPoints || [], [clashData]);
  const pointsWithCoords = useMemo(
    () =>
      rawPoints.map((pt) => ({
        ...pt,
        ...computeDotCoords(pt),
      })),
    [rawPoints]
  );

  const counts = clashData?.quadrantCounts || {};

  const quadrantChampions = useMemo(() => {
    const map = {};
    QUADRANT_ORDER.forEach((qKey) => {
      const candidates = pointsWithCoords.filter((p) => p.quadrant === qKey);
      if (candidates.length === 0) {
        map[qKey] = null;
        return;
      }
      if (qKey === 'diamond') {
        map[qKey] = [...candidates].sort((a, b) => b.gap100 - a.gap100)[0];
      } else if (qKey === 'rebel') {
        map[qKey] = [...candidates].sort((a, b) => a.gap100 - b.gap100)[0];
      } else if (qKey === 'gold_consensus') {
        map[qKey] = [...candidates].sort(
          (a, b) => b.user100 + b.criticAvg100 - (a.user100 + a.criticAvg100)
        )[0];
      } else {
        map[qKey] = [...candidates].sort(
          (a, b) => a.user100 + a.criticAvg100 - (b.user100 + b.criticAvg100)
        )[0];
      }
    });
    return map;
  }, [pointsWithCoords]);

  const defaultSelected = useMemo(
    () =>
      quadrantChampions.diamond ||
      quadrantChampions.rebel ||
      quadrantChampions.gold_consensus ||
      pointsWithCoords[0] ||
      null,
    [pointsWithCoords, quadrantChampions]
  );

  const [phase, setPhase] = useState('ready'); // 'ready' | 'scanning' | 'complete'
  const [scanQuadrant, setScanQuadrant] = useState(null);
  const [scanStepNum, setScanStepNum] = useState(0);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | quadrant
  const [selectedPoint, setSelectedPoint] = useState(defaultSelected);
  const [openHelpId, setOpenHelpId] = useState(null);

  const timersRef = useRef([]);
  const runIdRef = useRef(0);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    clearTimers();
    runIdRef.current += 1;
    setPhase('ready');
    setScanQuadrant(null);
    setScanStepNum(0);
    setActiveFilter('all');
    setSelectedPoint(defaultSelected);
    setOpenHelpId(null);
  }, [clearTimers, defaultSelected, selectedYear]);

  const startQuadrantScan = useCallback(() => {
    if (pointsWithCoords.length === 0) return;
    clearTimers();
    const myRun = ++runIdRef.current;
    if (soundEnabled && audioEngine) audioEngine.unlock();

    setPhase('scanning');
    setActiveFilter('all');

    QUADRANT_ORDER.forEach((qKey, idx) => {
      const t = setTimeout(() => {
        if (runIdRef.current !== myRun) return;
        setScanQuadrant(qKey);
        setScanStepNum(idx + 1);
        setActiveFilter(qKey);

        const champ = quadrantChampions[qKey];
        if (champ) setSelectedPoint(champ);

        if (soundEnabled && audioEngine) {
          audioEngine.playCandidatePing(idx, qKey === 'rebel' || qKey === 'tragedy');
        }

        if (idx === QUADRANT_ORDER.length - 1) {
          const doneT = setTimeout(() => {
            if (runIdRef.current !== myRun) return;
            setScanQuadrant(null);
            setScanStepNum(0);
            setActiveFilter('all');
            setPhase('complete');
            if (defaultSelected) setSelectedPoint(defaultSelected);
            if (soundEnabled && audioEngine) audioEngine.playFinale(false);
            const notifyT = setTimeout(() => {
              if (runIdRef.current !== myRun) return;
              onCompleteRef.current?.();
            }, 1450);
            timersRef.current.push(notifyT);
          }, 1450);
          timersRef.current.push(doneT);
        }
      }, idx * 1450);
      timersRef.current.push(t);
    });
  }, [audioEngine, clearTimers, defaultSelected, pointsWithCoords.length, quadrantChampions, soundEnabled]);

  useEffect(() => {
    if (autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        if (pointsWithCoords.length > 0) {
          startQuadrantScan();
        } else {
          onCompleteRef.current?.();
        }
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, pointsWithCoords.length, startQuadrantScan]);

  const revealAllDirect = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setPhase('complete');
    setScanQuadrant(null);
    setScanStepNum(0);
    setActiveFilter('all');
    if (defaultSelected) setSelectedPoint(defaultSelected);
    if (soundEnabled && audioEngine) {
      audioEngine.unlock();
      audioEngine.playFinale(false);
    }
  }, [audioEngine, clearTimers, defaultSelected, soundEnabled]);

  const resetRadar = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setPhase('ready');
    setScanQuadrant(null);
    setScanStepNum(0);
    setActiveFilter('all');
    setSelectedPoint(defaultSelected);
  }, [clearTimers, defaultSelected]);

  const pickPoint = useCallback(
    (pt) => {
      clearTimers();
      runIdRef.current += 1;
      if (phase === 'scanning') {
        setPhase('complete');
      }
      setScanQuadrant(null);
      setScanStepNum(0);
      setSelectedPoint(pt);
      if (soundEnabled && audioEngine) {
        audioEngine.unlock();
        audioEngine.playMonthPulse(pt.user10, true);
      }
    },
    [audioEngine, clearTimers, phase, soundEnabled]
  );

  const filteredPoints = useMemo(
    () =>
      activeFilter === 'all'
        ? pointsWithCoords
        : pointsWithCoords.filter((p) => p.quadrant === activeFilter),
    [activeFilter, pointsWithCoords]
  );

  const cycleInspector = useCallback(
    (delta) => {
      if (filteredPoints.length === 0) return;
      const idx = filteredPoints.findIndex((p) => p.key === selectedPoint?.key);
      const nextIdx =
        idx === -1
          ? 0
          : (idx + delta + filteredPoints.length) % filteredPoints.length;
      pickPoint(filteredPoints[nextIdx]);
    },
    [filteredPoints, pickPoint, selectedPoint]
  );

  if (!clashData || clashData.ratedCount === 0) return null;

  const isRevealed = phase === 'complete';
  const isScanning = phase === 'scanning';
  const thresholdX = 5 + (70 / 100) * 90; // 68%
  const thresholdY = 6 + (70 / 100) * 88; // 67.6%
  const activeQuadMeta = selectedPoint?.quadrant ? QUADRANT_META[selectedPoint.quadrant] : null;
  const openHelpMeta = openHelpId ? QUADRANT_META[openHelpId] : null;

  const { averages, judges, archetype, soulmateJudge } = clashData;
  const gapYear = averages?.gapYear;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-sky-500/30 bg-gradient-to-br from-[#050914] via-[#070e1f] to-zinc-950 p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-sky-400/40 bg-sky-500/15 text-[10px] font-black uppercase tracking-widest text-sky-200 mb-1.5">
            <Crosshair className="w-3.5 h-3.5" />
            <span>Ato III • Radar Você × Crítica ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Mapa dos 4 Quadrantes — Onde Moram Seus Filmes
          </h3>
          <p className="text-xs text-zinc-400">
            Cada ponto no radar é um filme de {selectedYear}. Rode a varredura para destravar os 4 destaques e o Total abaixo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startQuadrantScan}
            disabled={isScanning || pointsWithCoords.length === 0}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg shadow-sky-500/20 flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {isScanning
                ? `Escaneando (${scanStepNum}/4)...`
                : isRevealed
                ? 'Reescanear Radar'
                : 'Escanear Quadrantes'}
            </span>
          </button>

          {!isRevealed && pointsWithCoords.length > 0 && (
            <button
              type="button"
              onClick={revealAllDirect}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Revelar Tudo</span>
            </button>
          )}

          {phase !== 'ready' && (
            <button
              type="button"
              onClick={resetRadar}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Zerar</span>
            </button>
          )}
        </div>
      </div>

      {/* EM CIMA DO RADAR: Categorias como antes + ? de descrição das notas em cada uma */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              clearTimers();
              runIdRef.current += 1;
              if (isScanning) setPhase('ready');
              setScanQuadrant(null);
              setActiveFilter('all');
            }}
            className={`px-3 py-1.5 rounded-full border text-[11px] font-bold transition-colors cursor-pointer ${
              activeFilter === 'all'
                ? 'border-white/50 bg-white/15 text-white'
                : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Todos ({pointsWithCoords.length})
          </button>

          {QUADRANT_ORDER.map((qKey) => {
            const q = QUADRANT_META[qKey];
            const isActive = activeFilter === q.id;
            const isHelpOpen = openHelpId === q.id;
            return (
              <div
                key={q.id}
                className={`inline-flex items-center rounded-full border transition-all ${
                  isActive
                    ? q.badgeClass
                    : 'border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    clearTimers();
                    runIdRef.current += 1;
                    if (isScanning) setPhase('ready');
                    setScanQuadrant(null);
                    setActiveFilter(isActive ? 'all' : q.id);
                    if (quadrantChampions[q.id]) setSelectedPoint(quadrantChampions[q.id]);
                  }}
                  className="pl-3 pr-1.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{q.emoji}</span>
                  <span>{q.label}</span>
                  <span className="font-mono opacity-80">({counts[q.id] || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOpenHelpId((prev) => (prev === q.id ? null : q.id))}
                  title={`${q.ruleDetail} ${q.meaningDetail}`}
                  aria-label={`Descrição das notas: ${q.label}`}
                  className={`mr-1.5 w-5 h-5 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                    isHelpOpen
                      ? 'border-white/60 bg-white/25 text-white'
                      : 'border-white/15 bg-black/40 hover:bg-black/70 text-zinc-400 hover:text-white'
                  }`}
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Descrição aberta ao clicar no ? de qualquer uma das 4 categorias */}
        {openHelpMeta && (
          <div className="rounded-2xl border border-white/15 bg-zinc-950/95 px-3.5 py-2.5 text-xs flex items-start justify-between gap-3 shadow-lg">
            <div className="flex flex-col gap-0.5">
              <div className={`font-black flex items-center gap-1.5 ${openHelpMeta.accentText}`}>
                <span>{openHelpMeta.emoji}</span>
                <span>{openHelpMeta.label}</span>
                <span className="text-[11px] font-mono text-amber-200 ml-1">
                  ({openHelpMeta.ruleDetail})
                </span>
              </div>
              <p className="text-zinc-300 text-[11.5px] leading-snug">
                {openHelpMeta.meaningDetail}{' '}
                <span className="text-zinc-400">
                  (Escala: Sua nota de 0 a 10 com corte em 7,0 vs. Média crítica combinada de IMDb × 10,
                  Metacritic e Rotten Tomatoes com corte em 70%.)
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenHelpId(null)}
              className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer shrink-0"
              aria-label="Fechar descrição"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Área Principal: Radar 2D + Inspetor Lateral */}
      {pointsWithCoords.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Radar 2D */}
          <div className="lg:col-span-8 relative h-[380px] sm:h-[430px] rounded-2xl border border-sky-400/25 bg-[#030711] overflow-hidden select-none shadow-inner">
            {/* Grade sutil */}
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
                backgroundSize: '10% 10%',
              }}
            />

            {/* Destaque do quadrante ativo durante varredura */}
            {isScanning && scanQuadrant && QUADRANT_META[scanQuadrant] && (
              <div
                className={`pointer-events-none absolute transition-all duration-500 ${QUADRANT_META[scanQuadrant].sectorPosClass}`}
                style={{
                  width:
                    scanQuadrant === 'diamond' || scanQuadrant === 'tragedy'
                      ? `${thresholdX}%`
                      : `${100 - thresholdX}%`,
                  height:
                    scanQuadrant === 'diamond' || scanQuadrant === 'gold_consensus'
                      ? `${100 - thresholdY}%`
                      : `${thresholdY}%`,
                }}
              />
            )}

            {/* Linha diagonal tracejada: Você = Crítica */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full"
            >
              <line
                x1="5"
                y1="94"
                x2="95"
                y2="6"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="0.35"
                strokeDasharray="1.8 1.6"
              />
            </svg>

            {/* Linha vertical Crítica = 70% */}
            <div
              style={{ left: `${thresholdX}%` }}
              className="pointer-events-none absolute top-0 bottom-0 w-px border-l border-dashed border-sky-400/45"
            />
            {/* Linha horizontal Você = 7.0 */}
            <div
              style={{ bottom: `${thresholdY}%` }}
              className="pointer-events-none absolute left-0 right-0 h-px border-t border-dashed border-amber-400/45"
            />

            {/* Mira laser no filme selecionado */}
            {selectedPoint && (
              <>
                <div
                  style={{ left: `${selectedPoint.leftPct}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/15 transition-all duration-300"
                />
                <div
                  style={{ bottom: `${selectedPoint.bottomPct}%` }}
                  className="pointer-events-none absolute left-0 right-0 h-px bg-white/15 transition-all duration-300"
                />
              </>
            )}

            {/* Rótulos dos Quadrantes no Radar */}
            <div className="pointer-events-none absolute top-2.5 left-3 text-[10px] font-black uppercase tracking-wider text-cyan-300/80">
              💎 Diamantes Cult ({counts.diamond || 0})
            </div>
            <div className="pointer-events-none absolute top-2.5 right-3 text-[10px] font-black uppercase tracking-wider text-amber-300/85 text-right">
              👑 Consenso de Ouro ({counts.gold_consensus || 0})
            </div>
            <div className="pointer-events-none absolute bottom-6 left-3 text-[10px] font-black uppercase tracking-wider text-purple-300/75">
              💀 Abismo ({counts.tragedy || 0})
            </div>
            <div className="pointer-events-none absolute bottom-6 right-3 text-[10px] font-black uppercase tracking-wider text-rose-300/80 text-right">
              🗡️ Frio ao Hype ({counts.rebel || 0})
            </div>

            {/* Banner durante varredura */}
            {isScanning && scanQuadrant && QUADRANT_META[scanQuadrant] && (
              <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-black/85 border border-sky-400/50 text-[11px] font-black text-sky-200 shadow-lg flex items-center gap-2 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span>
                  Escaneando {scanStepNum}/4: {QUADRANT_META[scanQuadrant].emoji}{' '}
                  {QUADRANT_META[scanQuadrant].label}
                </span>
              </div>
            )}

            {/* Rótulos dos eixos */}
            <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9.5px] font-mono uppercase tracking-widest text-zinc-400">
              Crítica → (0% a 100%) • corte em 70%
            </div>
            <div className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 -rotate-90 origin-center text-[9.5px] font-mono uppercase tracking-widest text-zinc-400">
              Sua Nota ↑
            </div>

            {/* Pontos dos Filmes */}
            {pointsWithCoords.map((pt) => {
              const isSelected = selectedPoint?.key === pt.key;
              const matchesFilter = activeFilter === 'all' || pt.quadrant === activeFilter;
              const quad = QUADRANT_META[pt.quadrant] || QUADRANT_META.gold_consensus;

              return (
                <button
                  key={pt.key}
                  type="button"
                  onClick={() => pickPoint(pt)}
                  onMouseEnter={() => {
                    if (!isScanning) setSelectedPoint(pt);
                  }}
                  title={`${pt.title} — Você: ${pt.user10.toFixed(1)} | Crítica: ${pt.criticAvg100.toFixed(0)}%`}
                  style={{ left: `${pt.leftPct}%`, bottom: `${pt.bottomPct}%` }}
                  className={`absolute -translate-x-1/2 translate-y-1/2 rounded-full border-2 transition-all duration-300 cursor-pointer ${
                    quad.dotClass
                  } ${
                    isSelected
                      ? 'w-6 h-6 scale-125 z-30 ring-4 ring-white/40'
                      : matchesFilter
                      ? 'w-3.5 h-3.5 z-20 opacity-90 hover:scale-150'
                      : 'w-2.5 h-2.5 z-10 opacity-15 grayscale'
                  }`}
                />
              );
            })}

            {/* Tag flutuante no ponto selecionado */}
            {selectedPoint && (
              <div
                style={{
                  left: `${Math.max(16, Math.min(84, selectedPoint.leftPct))}%`,
                  bottom: `${
                    selectedPoint.bottomPct > 78
                      ? selectedPoint.bottomPct - 11
                      : selectedPoint.bottomPct + 7
                  }%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 z-30 px-2.5 py-1 rounded-lg bg-black/90 border border-white/25 text-[10px] font-bold text-white shadow-xl whitespace-nowrap backdrop-blur-sm"
              >
                <span className="max-w-[150px] inline-block truncate align-bottom">
                  {selectedPoint.title}
                </span>{' '}
                <span className="font-mono text-amber-300">⭐{selectedPoint.user10.toFixed(1)}</span>{' '}
                <span className="text-zinc-500">/</span>{' '}
                <span className="font-mono text-sky-300">{selectedPoint.criticAvg100.toFixed(0)}%</span>
              </div>
            )}
          </div>

          {/* Card Inspetor Lateral */}
          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-zinc-950/90 p-4 flex flex-col justify-between gap-3">
            {selectedPoint ? (
              <>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                      Inspetor ({filteredPoints.length})
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => cycleInspector(-1)}
                        className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
                        title="Filme anterior"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => cycleInspector(1)}
                        className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
                        title="Próximo filme"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    {selectedPoint.posterUrl ? (
                      <img
                        src={selectedPoint.posterUrl}
                        alt={selectedPoint.title}
                        className="w-20 h-28 rounded-xl object-cover border border-white/15 shrink-0 shadow-lg"
                      />
                    ) : (
                      <div className="w-20 h-28 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                        🎞️
                      </div>
                    )}
                    <div className="min-w-0">
                      {activeQuadMeta && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider mb-1.5 ${activeQuadMeta.badgeClass}`}
                        >
                          <span>{activeQuadMeta.emoji}</span>
                          <span>{activeQuadMeta.label}</span>
                        </span>
                      )}
                      <h4 className="text-base font-black text-white leading-tight">
                        {selectedPoint.title}
                      </h4>
                      {selectedPoint.releaseYear && (
                        <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                          {selectedPoint.releaseYear}
                          {selectedPoint.voteCount > 0
                            ? ` • ${selectedPoint.voteCount.toLocaleString('pt-BR')} votos`
                            : ''}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-amber-300">Sua Nota</div>
                      <div className="text-xl font-black font-mono text-white">
                        {selectedPoint.user10.toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-sky-500/10 border border-sky-400/30 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-sky-300">Média Crítica</div>
                      <div className="text-xl font-black font-mono text-white">
                        {selectedPoint.criticAvg100.toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-2">
                      <div className="text-[9.5px] text-yellow-300 font-bold">IMDb</div>
                      <div className="text-xs font-mono font-black text-white">
                        {selectedPoint.imdb10 !== null ? selectedPoint.imdb10.toFixed(1) : '—'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-2">
                      <div className="text-[9.5px] text-emerald-300 font-bold">Meta</div>
                      <div className="text-xs font-mono font-black text-white">
                        {selectedPoint.meta100 !== null ? selectedPoint.meta100 : '—'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-2">
                      <div className="text-[9.5px] text-rose-300 font-bold">Rotten</div>
                      <div className="text-xs font-mono font-black text-white">
                        {selectedPoint.rotten100 !== null ? `${selectedPoint.rotten100}%` : '—'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-black/55 border border-white/10 px-3 py-2 text-[11px] font-mono text-zinc-300 flex items-center justify-between">
                  <span>Diferença:</span>
                  <strong className={selectedPoint.gap100 >= 0 ? 'text-cyan-300' : 'text-rose-300'}>
                    {selectedPoint.gap100 >= 0 ? '+' : ''}
                    {selectedPoint.gap100.toFixed(1)} pts
                  </strong>
                </div>
              </>
            ) : (
              <div className="text-xs text-zinc-400">Clique em um ponto no radar.</div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-center text-xs text-zinc-400">
          Nenhum filme deste ano possui notas externas para plotar no radar.
        </div>
      )}

      {/* EMBAIXO DO RADAR: Os 4 Filmes Destaque — ficam apagados até rodar tudo */}
      {pointsWithCoords.length > 0 && (
        <div className="flex flex-col gap-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Film className="w-4 h-4 text-sky-400" />
              <span>Os 4 Filmes Emblema de {selectedYear}</span>
            </span>
            {!isRevealed && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-zinc-800 bg-zinc-900/90 text-[10.5px] font-mono text-zinc-400">
                <Lock className="w-3 h-3" />
                <span>
                  {isScanning
                    ? 'Acende quando terminar de rodar os 4...'
                    : 'Apagado — clique em "Escanear Quadrantes" para revelar'}
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {QUADRANT_ORDER.map((qKey) => {
              const q = QUADRANT_META[qKey];
              const movieItem = quadrantChampions[qKey];
              const isFocusedMovie = isRevealed && movieItem && selectedPoint?.key === movieItem.key;

              if (!isRevealed) {
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-dashed border-zinc-800/90 bg-zinc-950/75 opacity-40 p-4 flex flex-col items-center justify-center text-center gap-2 min-h-[172px] select-none transition-all duration-500"
                  >
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider opacity-70 ${q.badgeClass}`}
                    >
                      {q.emoji} {q.label}
                    </span>
                    <div className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-zinc-500">
                      {isScanning ? 'Varredura em andamento...' : 'Aguardando varredura'}
                    </span>
                  </div>
                );
              }

              if (!movieItem) {
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5 flex flex-col justify-between gap-3 min-h-[172px]"
                  >
                    <span
                      className={`self-start px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider ${q.badgeClass}`}
                    >
                      {q.emoji} {q.label}
                    </span>
                    <div className="text-xs text-zinc-500 text-center py-4">
                      Nenhum filme caiu neste quadrante em {selectedYear}.
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 border-t border-white/5 pt-2">
                      {q.shortRule}
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setActiveFilter('all');
                    pickPoint(movieItem);
                  }}
                  className={`text-left rounded-2xl border p-3.5 transition-all duration-300 flex flex-col justify-between gap-3 cursor-pointer ${
                    isFocusedMovie
                      ? `${q.cardBorderClass} ring-2 ring-white/55 shadow-xl -translate-y-0.5`
                      : `${q.cardBorderClass} hover:-translate-y-0.5 hover:brightness-110 shadow-lg`
                  }`}
                >
                  {/* Topo: Categoria + Saldo */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider truncate ${q.badgeClass}`}
                    >
                      {q.emoji} {q.label}
                    </span>
                    <span
                      className={`text-[11px] font-mono font-black shrink-0 ${
                        movieItem.gap100 >= 0 ? 'text-cyan-300' : 'text-rose-300'
                      }`}
                    >
                      {movieItem.gap100 >= 0 ? '+' : ''}
                      {movieItem.gap100.toFixed(1)} pts
                    </span>
                  </div>

                  {/* Meio: Pôster Retrato 2:3 Inteiro + Título & Notas */}
                  <div className="flex gap-3 items-start">
                    <div className="w-20 aspect-[2/3] rounded-xl overflow-hidden shrink-0 border border-white/15 bg-zinc-900 shadow-lg">
                      {movieItem.posterUrl ? (
                        <img
                          src={movieItem.posterUrl}
                          alt={movieItem.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Film className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-black text-white leading-snug line-clamp-2">
                          {movieItem.title}
                        </h4>
                        {movieItem.releaseYear && (
                          <div className="text-[10.5px] font-mono text-zinc-400 mt-0.5">
                            {movieItem.releaseYear}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 font-black">
                          ⭐ {movieItem.user10.toFixed(1)}
                        </span>
                        <span className="text-zinc-500 text-[10px]">vs</span>
                        <span className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-300 font-black">
                          {movieItem.criticAvg100.toFixed(0)}%
                        </span>
                      </div>

                      <div className="text-[10px] font-mono text-zinc-400 truncate">
                        {[
                          movieItem.imdb10 !== null ? `IMDb ${movieItem.imdb10.toFixed(1)}` : null,
                          movieItem.meta100 !== null ? `Meta ${movieItem.meta100}` : null,
                          movieItem.rotten100 !== null ? `RT ${movieItem.rotten100}%` : null,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                    </div>
                  </div>

                  {/* Rodapé */}
                  <div className="text-[10px] font-mono text-zinc-400 pt-2 border-t border-white/10 flex items-center justify-between">
                    <span>{q.shortRule}</span>
                    <span className="text-zinc-500">Ver no radar →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TOTAL NO FINAL DO ATO III — também fica apagado até rodar tudo */}
      {pointsWithCoords.length > 0 && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 transition-all duration-700 flex flex-col gap-4 ${
            !isRevealed
              ? 'opacity-25 grayscale border-zinc-800/80 bg-zinc-950/60 select-none'
              : 'border-sky-500/30 bg-gradient-to-r from-zinc-950 via-[#081022] to-zinc-950 shadow-xl'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-400" />
              <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-zinc-100">
                Total de {selectedYear} — Você vs. A Crítica
              </h4>
            </div>
            <div className="text-[11px] font-mono text-zinc-400">
              {isRevealed
                ? `${clashData.withCriticsCount} filmes comparados em ${selectedYear}`
                : 'Aguardando fim da varredura...'}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* Placar Geral + Saldo */}
            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-black/45 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase text-amber-300">Sua Média</div>
                <div className="text-2xl font-black font-mono text-white">
                  {isRevealed && averages?.userPaired100 !== null
                    ? (averages.userPaired100 / 10).toFixed(2)
                    : '—'}
                </div>
              </div>

              <div className="text-center">
                <div className="text-[10px] font-mono uppercase text-zinc-500">Saldo</div>
                <div
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-black font-mono mt-0.5 ${
                    !isRevealed || gapYear === null
                      ? 'border-zinc-700 bg-zinc-900 text-zinc-500'
                      : gapYear >= 0
                      ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {isRevealed && gapYear !== null
                    ? `${gapYear >= 0 ? '+' : ''}${gapYear.toFixed(1)} pts`
                    : '---'}
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-sky-300">Média Crítica</div>
                <div className="text-2xl font-black font-mono text-white">
                  {isRevealed && averages?.criticAll100 !== null
                    ? `${averages.criticAll100.toFixed(1)}%`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Os 4 Juízes no Ano */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(judges || []).map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl border border-white/10 bg-zinc-900/75 px-3 py-2 flex flex-col justify-between"
                >
                  <div className="text-[10px] font-bold text-zinc-400 flex items-center justify-between">
                    <span>
                      {j.emoji} {j.shortLabel}
                    </span>
                    <span className="font-mono">{isRevealed ? j.count : '—'}</span>
                  </div>
                  <div className="text-base font-black font-mono text-white mt-1">
                    {isRevealed && j.avgScore100 !== null
                      ? j.id === 'user' || j.id === 'imdb'
                        ? (j.avgScore100 / 10).toFixed(2)
                        : `${j.avgScore100.toFixed(0)}%`
                      : '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Veredito Final + Alma Gêmea */}
          <div className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            {isRevealed ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full border font-black ${archetype.accentClass}`}>
                    {archetype.emoji} {archetype.title}
                  </span>
                  <span className="text-zinc-300">{archetype.description}</span>
                </div>
                {soulmateJudge && (
                  <span className="text-[11px] font-mono text-emerald-300 font-bold shrink-0">
                    🤝 Alma Gêmea: {soulmateJudge.emoji} {soulmateJudge.shortLabel} (Δ{' '}
                    {soulmateJudge.meanAbsDiff.toFixed(1)} pts)
                  </span>
                )}
              </>
            ) : (
              <span className="text-zinc-500 font-mono text-[11px]">
                🔒 Veredito final e Alma Gêmea da Crítica aguardando o término da varredura.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
