import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Clock,
  Film,
  Flame,
  Lock,
  Play,
  RotateCcw,
  SkipForward,
  Snowflake,
  Sparkles,
  Tag,
} from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import { buildMonthlyReelData, getMovieKey, toWallPosterUrl } from '../../utils/retrospectiveHelpers';

function buildSmoothCurvePath(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function RetroMonthlyReelStage({
  movies = [],
  selectedYear,
  soundEnabled = true,
  audioEngine,
}) {
  const reelData = useMemo(
    () => buildMonthlyReelData(movies, selectedYear),
    [movies, selectedYear]
  );

  const stageRef = useRef(null);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const firstActiveMonth = useMemo(() => {
    const found = reelData.months.find((m) => m.count > 0);
    return found ? found.month : 1;
  }, [reelData.months]);

  // phase: 'ready' | 'playing' | 'finale'
  const [phase, setPhase] = useState('ready');
  const [activeMonth, setActiveMonth] = useState(firstActiveMonth);
  const [activeStepMs, setActiveStepMs] = useState(1850);
  const [revealedMonths, setRevealedMonths] = useState([]);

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
    setActiveMonth(firstActiveMonth);
    setRevealedMonths([]);
  }, [clearTimers, firstActiveMonth, selectedYear]);

  const startReelPlayback = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    const myRunId = runIdRef.current;

    if (reelData.activeMonthsCount === 0) return;
    if (soundRef.current) {
      audioEngine?.unlock?.();
    }
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    setPhase('playing');
    setActiveMonth(1);
    setRevealedMonths([]);

    const schedule = (delay, fn) => {
      const tid = setTimeout(() => {
        if (runIdRef.current !== myRunId) return;
        fn();
      }, delay);
      timersRef.current.push(tid);
    };

    let cursorMs = 220;
    const unlocked = [];

    reelData.months.forEach((m) => {
      const stepMs = m.count > 0 ? (m.count >= 4 ? 2250 : 1850) : 420;
      unlocked.push(m.month);
      const snapshot = [...unlocked];

      schedule(cursorMs, () => {
        if (soundRef.current) {
          audioEngine?.playMonthPulse?.(m.avgRating, m.count > 0);
        }
        setActiveMonth(m.month);
        setActiveStepMs(stepMs);
        setRevealedMonths(snapshot);
      });

      cursorMs += stepMs;
    });

    schedule(cursorMs, () => {
      if (soundRef.current) {
        audioEngine?.playFinale?.(false);
      }
      const focusTarget = reelData.marathonMonth?.month || reelData.goldenMonth?.month || firstActiveMonth;
      setPhase('finale');
      setActiveMonth(focusTarget);
      setRevealedMonths(reelData.months.map((m) => m.month));
    });
  }, [audioEngine, clearTimers, firstActiveMonth, reelData]);

  const skipToFinale = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    const focusTarget = reelData.marathonMonth?.month || reelData.goldenMonth?.month || firstActiveMonth;
    setPhase('finale');
    setActiveMonth(focusTarget);
    setRevealedMonths(reelData.months.map((m) => m.month));
  }, [clearTimers, firstActiveMonth, reelData]);

  const inspectMonth = useCallback(
    (monthNumber) => {
      clearTimers();
      runIdRef.current += 1;
      const mObj = reelData.months[monthNumber - 1];
      if (!mObj) return;
      if (soundRef.current && mObj.count > 0) {
        audioEngine?.playMonthPulse?.(mObj.avgRating, true);
      }
      setPhase('finale');
      setActiveMonth(monthNumber);
      setRevealedMonths(reelData.months.map((m) => m.month));
    },
    [audioEngine, clearTimers, reelData.months]
  );

  // Pontos da curva SVG de notas ao longo dos 12 meses (ViewBox 1200 x 104)
  const curveGeometry = useMemo(() => {
    const activePts = reelData.months
      .filter((m) => m.ratedCount > 0)
      .map((m) => {
        const x = (m.month - 1) * 100 + 50;
        const norm = Math.max(0, Math.min(10, m.avgRating)) / 10;
        const y = 84 - norm * 64;
        return { month: m.month, x, y, avgRating: m.avgRating };
      });
    const fullPath = buildSmoothCurvePath(activePts);
    const revealedSetLocal = new Set(revealedMonths);
    const litPts = activePts.filter((p) => phase === 'finale' || revealedSetLocal.has(p.month));
    const litPath = buildSmoothCurvePath(litPts);
    return { activePts, fullPath, litPath };
  }, [phase, reelData.months, revealedMonths]);

  const revealedSet = useMemo(() => new Set(revealedMonths), [revealedMonths]);
  const selectedMonthObj = reelData.months[activeMonth - 1] || reelData.months[0];
  const isPlaying = phase === 'playing';
  const showMilestones = phase === 'finale';

  if (reelData.activeMonthsCount === 0) {
    return (
      <section className="rounded-3xl border border-zinc-800 bg-zinc-950/85 p-8 text-center flex flex-col items-center gap-2">
        <Calendar className="w-8 h-8 text-zinc-600" />
        <h3 className="text-base font-black text-zinc-200">Ato II — O Rolo dos 12 Meses ({selectedYear})</h3>
        <p className="text-xs text-zinc-500 max-w-md">
          Nenhum filme visto em {selectedYear} possui mês registrado para montar a linha do tempo mensal.
        </p>
      </section>
    );
  }

  return (
    <section
      ref={stageRef}
      className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-b from-zinc-950 via-[#070b12] to-zinc-950 p-4 sm:p-6 shadow-2xl flex flex-col gap-5"
    >
      {/* Cabeçalho do Ato II */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 text-cyan-200 text-[10px] font-black uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>Ato II • A Montanha-Russa do Ano</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-black text-zinc-50 flex flex-wrap items-center gap-2.5">
            <span>O Rolo dos 12 Meses — {selectedYear}</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-cyan-300">
              {reelData.activeMonthsCount}/12 meses ativos
            </span>
            {reelData.unassignedMonthCount > 0 && (
              <span className="text-[11px] font-semibold text-zinc-500">
                (+{reelData.unassignedMonthCount} sem mês informado)
              </span>
            )}
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
            De Janeiro a Dezembro, veja como o ritmo das sessões, suas notas médias e os gêneros dominantes mudaram
            ao longo do ano.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isPlaying ? (
            <button
              type="button"
              onClick={skipToFinale}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-black uppercase tracking-wider text-zinc-200 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 text-cyan-300" />
              <span>Ver Ano Completo</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startReelPlayback}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-400 hover:from-cyan-400 hover:to-sky-300 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-cyan-500/20 hover:scale-[1.02] transition-all cursor-pointer"
            >
              {phase === 'ready' ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Rodar Rolo de {selectedYear}</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Ver Rolo Novamente</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Montanha-Russa SVG (alinhada em cima dos 12 quadros no desktop xl+) */}
      <div className="relative rounded-2xl border border-zinc-800/85 bg-[#05070b] p-3 sm:p-4 overflow-hidden">
        {/* Perfurações de película 35mm */}
        <div
          className="pointer-events-none h-2.5 w-full mb-2.5 opacity-40"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(161,161,170,0.45) 0 14px, transparent 14px 28px)',
          }}
        />

        {curveGeometry.activePts.length >= 2 && (
          <div className="hidden xl:block mb-2">
            <svg viewBox="0 0 1200 104" className="w-full h-24 overflow-visible">
              <defs>
                <linearGradient id="retroCurveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#f43f5e" />
                </linearGradient>
              </defs>
              {/* Linhas guia horizontais sutis */}
              <line x1="20" y1="20" x2="1180" y2="20" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
              <line x1="20" y1="52" x2="1180" y2="52" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
              <line x1="20" y1="84" x2="1180" y2="84" stroke="rgba(255,255,255,0.06)" />

              {/* Curva base apagada */}
              <path
                d={curveGeometry.fullPath}
                fill="none"
                stroke="rgba(113,113,122,0.28)"
                strokeWidth="2.5"
                strokeDasharray="5 5"
              />

              {/* Curva acesa progressivamente */}
              {curveGeometry.litPath && (
                <path
                  d={curveGeometry.litPath}
                  fill="none"
                  stroke="url(#retroCurveGrad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(0 0 8px rgba(56,189,248,0.45))' }}
                />
              )}

              {/* Nós clicáveis da curva */}
              {curveGeometry.activePts.map((pt) => {
                const isRevealed = phase === 'finale' || revealedSet.has(pt.month);
                const isSelected = activeMonth === pt.month && phase !== 'ready';
                return (
                  <g
                    key={pt.month}
                    className="cursor-pointer"
                    onClick={() => inspectMonth(pt.month)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 7 : 4.5}
                      fill={isSelected ? '#fbbf24' : isRevealed ? '#38bdf8' : '#3f3f46'}
                      stroke="#09090b"
                      strokeWidth="2"
                    />
                    {isRevealed && (
                      <text
                        x={pt.x}
                        y={pt.y - 11}
                        textAnchor="middle"
                        fill={isSelected ? '#fde68a' : '#bae6fd'}
                        fontSize="10"
                        fontWeight="800"
                        fontFamily="monospace"
                      >
                        {pt.avgRating.toFixed(1)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Grade dos 12 Quadros Mensais */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-12 gap-2">
          {reelData.months.map((m) => {
            const isRevealed = phase === 'finale' || revealedSet.has(m.month);
            const isActive = activeMonth === m.month && phase !== 'ready';
            const hasFilms = m.count > 0;
            const thumbSrc = toWallPosterUrl(m.bestMovie?.poster_url, false);
            const barHeightPct = hasFilms ? Math.max(14, Math.round((m.count / reelData.maxMonthCount) * 100)) : 0;

            return (
              <button
                key={m.month}
                type="button"
                onClick={() => inspectMonth(m.month)}
                className={`group relative rounded-xl overflow-hidden border text-left transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[126px] p-2 ${
                  isActive
                    ? 'border-cyan-300 ring-2 ring-cyan-400/55 bg-zinc-900 scale-[1.03] z-10'
                    : isRevealed && hasFilms
                    ? 'border-zinc-700/90 bg-zinc-900/90 hover:border-cyan-400/60'
                    : 'border-zinc-800/80 bg-zinc-950/90 opacity-65 hover:opacity-95'
                }`}
                style={
                  isActive && hasFilms
                    ? { boxShadow: `0 0 24px ${m.vibe.glowColor}` }
                    : undefined
                }
              >
                {/* Pôster de fundo (P&B até o projetor passar por ele) */}
                {thumbSrc && (
                  <img
                    src={thumbSrc}
                    alt={m.fullName}
                    loading="eager"
                    decoding="async"
                    style={{
                      filter:
                        isRevealed && hasFilms
                          ? isActive
                            ? 'grayscale(0%) brightness(0.45)'
                            : 'grayscale(30%) brightness(0.32)'
                          : 'grayscale(100%) brightness(0.18)',
                    }}
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover transition-all duration-500"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/70" />

                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider ${
                      isActive ? 'text-cyan-300' : hasFilms ? 'text-zinc-100' : 'text-zinc-600'
                    }`}
                  >
                    {m.shortName}
                  </span>
                  <span className="text-xs leading-none">{isRevealed ? m.vibe.emoji : '🎞️'}</span>
                </div>

                <div className="relative z-10 mt-auto pt-2 flex flex-col gap-1">
                  {hasFilms ? (
                    isRevealed ? (
                      <>
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-sm font-black text-white leading-none">{m.count}</span>
                          {m.avgRating > 0 && (
                            <span className="text-[10px] font-mono font-bold text-amber-300">
                              ★{m.avgRating.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <div className="text-[9px] text-zinc-200 truncate font-semibold">
                          {m.topGenre || m.topTag || m.vibe.label}
                        </div>
                        <div className="w-full h-1 rounded-full bg-zinc-800/90 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isActive ? 'bg-cyan-400' : 'bg-amber-400/80'
                            }`}
                            style={{ width: `${barHeightPct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="text-[9.5px] font-bold text-zinc-500 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Em P&B</span>
                      </div>
                    )
                  ) : (
                    <span className="text-[9.5px] text-zinc-600 font-semibold">—</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div
          className="pointer-events-none h-2.5 w-full mt-2.5 opacity-40"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(161,161,170,0.45) 0 14px, transparent 14px 28px)',
          }}
        />
      </div>

      {/* Painel de Foco do Mês Selecionado / Convite Inicial */}
      {phase === 'ready' ? (
        <div className="rounded-2xl border border-cyan-500/25 bg-zinc-950/85 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-base sm:text-lg font-black text-white">
              Pronto para percorrer seus 12 meses de {selectedYear}?
            </h4>
            <p className="text-xs text-zinc-400">
              Cada mês acende com sua nota média formando uma melodia e revela o filme destaque, suas tags dominantes e
              a maratona do período (ou clique em qualquer mês acima para ir direto).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={startReelPlayback}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-cyan-500/25 hover:scale-[1.02] transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Rodar Rolo</span>
            </button>
            <button
              type="button"
              onClick={skipToFinale}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer"
            >
              Ver Tudo
            </button>
          </div>
        </div>
      ) : (
        <div
          key={`month_detail_${selectedMonthObj.month}`}
          style={{ animation: 'retroPlaqueIn 300ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
          className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-4 sm:p-5 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h4 className="text-lg sm:text-xl font-black text-white">
                {selectedMonthObj.fullName} {selectedYear}
              </h4>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${selectedMonthObj.vibe.badgeClass}`}
              >
                <span>{selectedMonthObj.vibe.emoji}</span>
                <span>{selectedMonthObj.vibe.label}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 font-bold">
                🎬 {selectedMonthObj.count} {selectedMonthObj.count === 1 ? 'filme' : 'filmes'}
              </span>
              {selectedMonthObj.runtimeMin > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-cyan-300 font-bold inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatRuntime(selectedMonthObj.runtimeMin)}
                </span>
              )}
              {selectedMonthObj.avgRating > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 font-black">
                  ⭐ Média {selectedMonthObj.avgRating.toFixed(3)}
                </span>
              )}
            </div>
          </div>

          {selectedMonthObj.count === 0 ? (
            <div className="py-4 text-center text-xs text-zinc-500">
              Nenhuma sessão registrada em {selectedMonthObj.fullName} de {selectedYear}.
            </div>
          ) : (
            <>
              {/* Destaques e Tags do Mês */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                {selectedMonthObj.bestMovie && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-3 flex items-center gap-3">
                    <div className="w-11 aspect-[2/3] rounded-md overflow-hidden shrink-0 bg-zinc-900 border border-amber-400/40">
                      {resolvePosterUrl(selectedMonthObj.bestMovie.poster_url) ? (
                        <img
                          src={resolvePosterUrl(selectedMonthObj.bestMovie.poster_url)}
                          alt={selectedMonthObj.bestMovie.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Film className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-black uppercase tracking-widest text-amber-300">
                        👑 Destaque do Mês
                      </div>
                      <div className="text-xs font-black text-white truncate mt-0.5">
                        {selectedMonthObj.bestMovie.title}
                      </div>
                      <div className="text-[11px] font-mono font-bold text-amber-200">
                        ⭐ {Number(selectedMonthObj.bestMovie.user_rating || 0).toFixed(3)}
                      </div>
                    </div>
                  </div>
                )}

                {selectedMonthObj.worstMovie && (
                  <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3 flex items-center gap-3">
                    <div className="w-11 aspect-[2/3] rounded-md overflow-hidden shrink-0 bg-zinc-900 border border-rose-400/35">
                      {resolvePosterUrl(selectedMonthObj.worstMovie.poster_url) ? (
                        <img
                          src={resolvePosterUrl(selectedMonthObj.worstMovie.poster_url)}
                          alt={selectedMonthObj.worstMovie.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Film className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-black uppercase tracking-widest text-rose-300">
                        💀 Tropeço do Mês
                      </div>
                      <div className="text-xs font-black text-white truncate mt-0.5">
                        {selectedMonthObj.worstMovie.title}
                      </div>
                      <div className="text-[11px] font-mono font-bold text-rose-200">
                        💀 {Number(selectedMonthObj.worstMovie.user_rating || 0).toFixed(3)}
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 flex flex-col justify-center gap-2">
                  <div className="text-[9.5px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1">
                    <Film className="w-3 h-3" />
                    <span>Gêneros em {selectedMonthObj.shortName}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMonthObj.topGenres.length > 0 ? (
                      selectedMonthObj.topGenres.map((g, gi) => (
                        <span
                          key={g.name}
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                            gi === 0
                              ? 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-200'
                          }`}
                        >
                          {g.name} <span className="text-cyan-400">({g.count})</span>
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-zinc-500">Sem gêneros registrados</span>
                    )}
                  </div>
                  {selectedMonthObj.topTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 pt-0.5 border-t border-zinc-800/70">
                      <Tag className="w-2.5 h-2.5 text-zinc-500 shrink-0" />
                      {selectedMonthObj.topTags.slice(0, 3).map((t) => (
                        <span key={t.name} className="text-[9.5px] text-zinc-400 font-medium">
                          #{t.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {isPlaying && (
                <div className="h-1 w-full rounded-full bg-zinc-800/90 overflow-hidden">
                  <div
                    key={`mbar_${selectedMonthObj.month}_${activeStepMs}`}
                    className="h-full bg-gradient-to-r from-cyan-400 to-sky-200 rounded-full"
                    style={{ animation: `retroHoldBar ${activeStepMs}ms linear forwards` }}
                  />
                </div>
              )}

              {/* Faixa horizontal dos filmes assistidos nesse mês */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
                {selectedMonthObj.movies.map((mv) => {
                  const pUrl = toWallPosterUrl(mv.poster_url, false);
                  return (
                    <div
                      key={getMovieKey(mv)}
                      title={`${mv.title} — Nota ${Number(mv.user_rating || 0).toFixed(3)}`}
                      className="w-20 shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[2/3] bg-zinc-950">
                        {pUrl ? (
                          <img src={pUrl} alt={mv.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-600">
                            <Film className="w-4 h-4" />
                          </div>
                        )}
                        {Number(mv.user_rating) > 0 && (
                          <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/85 text-[9px] font-mono font-black text-amber-300">
                            {Number(mv.user_rating).toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="px-1.5 py-1 text-[9.5px] font-bold text-zinc-300 truncate">
                        {mv.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* 4 Marcos Sazonais do Ano (aparecem após completar/pular ou clicar num mês) */}
      {showMilestones && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {reelData.marathonMonth && (
            <button
              type="button"
              onClick={() => inspectMonth(reelData.marathonMonth.month)}
              className="text-left rounded-2xl border border-orange-500/35 bg-orange-950/15 hover:bg-orange-950/25 p-3.5 transition-all cursor-pointer flex flex-col gap-1"
            >
              <div className="text-[10px] font-black uppercase tracking-widest text-orange-300 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" />
                <span>Mês Maratona</span>
              </div>
              <div className="text-base font-black text-white">{reelData.marathonMonth.fullName}</div>
              <div className="text-xs text-zinc-300 font-mono">
                {reelData.marathonMonth.count} filmes • {formatRuntime(reelData.marathonMonth.runtimeMin)}
              </div>
            </button>
          )}

          {reelData.goldenMonth && (
            <button
              type="button"
              onClick={() => inspectMonth(reelData.goldenMonth.month)}
              className="text-left rounded-2xl border border-amber-400/35 bg-amber-950/15 hover:bg-amber-950/25 p-3.5 transition-all cursor-pointer flex flex-col gap-1"
            >
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>Mês Ouro (Melhor Safra)</span>
              </div>
              <div className="text-base font-black text-white">{reelData.goldenMonth.fullName}</div>
              <div className="text-xs text-zinc-300 font-mono">
                Média ⭐ {reelData.goldenMonth.avgRating.toFixed(3)} ({reelData.goldenMonth.ratedCount} notas)
              </div>
            </button>
          )}

          {reelData.strictMonth && (
            <button
              type="button"
              onClick={() => inspectMonth(reelData.strictMonth.month)}
              className="text-left rounded-2xl border border-sky-400/35 bg-sky-950/15 hover:bg-sky-950/25 p-3.5 transition-all cursor-pointer flex flex-col gap-1"
            >
              <div className="text-[10px] font-black uppercase tracking-widest text-sky-300 flex items-center gap-1.5">
                <Snowflake className="w-3.5 h-3.5" />
                <span>Mês Mais Exigente</span>
              </div>
              <div className="text-base font-black text-white">{reelData.strictMonth.fullName}</div>
              <div className="text-xs text-zinc-300 font-mono">
                Média {reelData.strictMonth.avgRating.toFixed(3)} ({reelData.strictMonth.ratedCount} notas)
              </div>
            </button>
          )}

          <div className="rounded-2xl border border-purple-400/35 bg-purple-950/15 p-3.5 flex flex-col gap-1">
            <div className="text-[10px] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" />
              <span>Gênero Rei de {selectedYear}</span>
            </div>
            <div className="text-base font-black text-white truncate">
              {reelData.topYearGenre ? reelData.topYearGenre.name : 'Sem gêneros'}
            </div>
            <div className="text-xs text-zinc-300 font-mono truncate">
              {reelData.topYearGenres.length > 0
                ? reelData.topYearGenres.map((g) => `${g.name} (${g.count})`).join(' • ')
                : `${reelData.activeMonthsCount}/12 meses ativos`}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
