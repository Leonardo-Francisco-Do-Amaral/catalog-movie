import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Clock,
  Disc3,
  Film,
  Flame,
  Play,
  RotateCcw,
  SkipForward,
  Snowflake,
  Tag,
} from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import {
  buildMonthlyReelData,
  getMovieKey,
  resolveGenreAtmosphere,
  toWallPosterUrl,
} from '../../utils/retrospectiveHelpers';

const REEL_RADIUS = 128;
const REEL_CENTER = 172;

export default function RetroAct2BobinaStage({
  movies = [],
  selectedYear,
  soundEnabled = true,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const reelData = useMemo(
    () => buildMonthlyReelData(movies, selectedYear),
    [movies, selectedYear]
  );

  const stageRef = useRef(null);
  const soundRef = useRef(soundEnabled);
  const onCompleteRef = useRef(onSequenceComplete);
  const triggeredAutoTokenRef = useRef(0);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onCompleteRef.current = onSequenceComplete;
  }, [onSequenceComplete]);

  const firstActive = useMemo(() => {
    const f = reelData.months.find((m) => m.count > 0);
    return f ? f.month : 1;
  }, [reelData.months]);

  const [phase, setPhase] = useState('ready'); // 'ready' | 'playing' | 'finale'
  const [activeMonth, setActiveMonth] = useState(firstActive);
  const [showingTotalOnScreen, setShowingTotalOnScreen] = useState(false);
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
    setActiveMonth(firstActive);
    setShowingTotalOnScreen(false);
  }, [clearTimers, firstActive, selectedYear]);

  const startReelSpin = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    const myRunId = runIdRef.current;

    if (reelData.activeMonthsCount === 0 && reelData.totalMoviesCount === 0) return;
    if (soundRef.current) audioEngine?.unlock?.();
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    setPhase('playing');
    setShowingTotalOnScreen(false);
    setActiveMonth(1);

    const schedule = (delay, fn) => {
      const tid = setTimeout(() => {
        if (runIdRef.current !== myRunId) return;
        fn();
      }, delay);
      timersRef.current.push(tid);
    };

    let cursorMs = 200;
    reelData.months.forEach((m) => {
      const stepMs = m.count > 0 ? 1900 : 480;
      schedule(cursorMs, () => {
        if (soundRef.current) {
          audioEngine?.playMonthPulse?.(m.avgRating, m.count > 0);
        }
        setActiveMonth(m.month);
      });
      cursorMs += stepMs;
    });

    // Ao concluir a volta de 12 meses, revela o TOTAL consolidado na tela de projeção
    schedule(cursorMs, () => {
      if (soundRef.current) audioEngine?.playFinale?.(false);
      setPhase('finale');
      setShowingTotalOnScreen(true);
    });

    schedule(cursorMs + 1400, () => {
      onCompleteRef.current?.();
    });
  }, [audioEngine, clearTimers, reelData]);

  useEffect(() => {
    if (autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        if (reelData.totalMoviesCount > 0) {
          startReelSpin();
        } else {
          onCompleteRef.current?.();
        }
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, reelData.totalMoviesCount, startReelSpin]);

  const skipSpin = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setPhase('finale');
    setShowingTotalOnScreen(true);
  }, [clearTimers]);

  const selectMonth = useCallback(
    (monthNum) => {
      clearTimers();
      runIdRef.current += 1;
      const mObj = reelData.months[monthNum - 1];
      if (!mObj) return;
      if (soundRef.current && mObj.count > 0) {
        audioEngine?.playMonthPulse?.(mObj.avgRating, true);
      }
      setPhase('finale');
      setShowingTotalOnScreen(false);
      setActiveMonth(monthNum);
    },
    [audioEngine, clearTimers, reelData.months]
  );

  const openTotalScreen = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    if (soundRef.current) audioEngine?.playFinale?.(false);
    setPhase('finale');
    setShowingTotalOnScreen(true);
  }, [audioEngine, clearTimers]);

  const selectedObj = reelData.months[activeMonth - 1] || reelData.months[0];
  const atmo = resolveGenreAtmosphere(
    showingTotalOnScreen
      ? reelData.topYearGenre?.name
      : selectedObj.topGenre || selectedObj.vibe?.label
  );
  const wheelDeg = -(activeMonth - 1) * 30;
  const isPlaying = phase === 'playing';

  const top3YearGenres = reelData.allYearGenres.slice(0, 3);
  const top3YearTags = reelData.allYearTags.slice(0, 3);

  if (reelData.totalMoviesCount === 0) return null;

  return (
    <section
      ref={stageRef}
      className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-950 via-[#0a090e] to-zinc-950 p-4 sm:p-6 shadow-2xl flex flex-col gap-5"
    >
      {/* Topo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-black uppercase tracking-widest mb-1.5">
            <Disc3 className="w-3.5 h-3.5" />
            <span>Ato II • Bobina Giratória 35mm</span>
          </span>
          <h3 className="text-lg sm:text-2xl font-black text-white flex flex-wrap items-center gap-2.5">
            <span>O Projetor Mecânico de {selectedYear}</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-amber-300">
              {reelData.activeMonthsCount}/12 meses ativos
            </span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openTotalScreen}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              showingTotalOnScreen && phase === 'finale'
                ? 'bg-purple-500 text-white border-purple-300 shadow-lg shadow-purple-500/25'
                : 'bg-zinc-900 hover:bg-zinc-800 border-purple-500/35 text-purple-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Total {selectedYear}</span>
          </button>

          {isPlaying ? (
            <button
              type="button"
              onClick={skipSpin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-black uppercase tracking-wider text-zinc-200 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 text-amber-400" />
              <span>Ir para o Total</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startReelSpin}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 hover:scale-[1.02] transition-all cursor-pointer"
            >
              {phase === 'ready' ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Girar Bobina de {selectedYear}</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Girar Novamente</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Palco Mecânico: Bobina à Esquerda + Feixe + Tela de Projeção à Direita */}
      <div className="relative grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-center">
        {/* Roda / Bobina 35mm */}
        <div className="relative mx-auto w-[344px] h-[344px] flex items-center justify-center shrink-0">
          <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-zinc-800/90 shadow-[inset_0_0_50px_rgba(0,0,0,0.9)]" />
          <div
            className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 z-30 w-5 h-5 rotate-45 border-t-2 border-r-2 border-amber-400 bg-zinc-950 shadow-[0_0_16px_rgba(251,191,36,0.7)]"
            title="Lente do Projetor"
          />

          <div
            className="pointer-events-none hidden lg:block absolute left-[334px] top-1/2 -translate-y-1/2 w-24 h-64 z-10 opacity-45 transition-colors duration-500"
            style={{
              clipPath: 'polygon(0 40%, 100% 0, 100% 100%, 0 60%)',
              background: `linear-gradient(90deg, ${atmo.accentHex}88, transparent)`,
            }}
          />

          {/* Disco rotativo */}
          <div
            style={{
              width: `${REEL_CENTER * 2}px`,
              height: `${REEL_CENTER * 2}px`,
              transform: `rotate(${wheelDeg}deg)`,
              transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative rounded-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-black border-4 border-zinc-800 shadow-[0_0_45px_rgba(0,0,0,0.9)]"
          >
            {[0, 60, 120].map((ang) => (
              <div
                key={ang}
                style={{ transform: `translate(-50%, -50%) rotate(${ang}deg)` }}
                className="pointer-events-none absolute left-1/2 top-1/2 w-[92%] h-[2px] bg-zinc-800/60"
              />
            ))}

            {/* 12 medalhões mensais */}
            {reelData.months.map((m, idx) => {
              const rad = (idx * 30 * Math.PI) / 180;
              const x = REEL_CENTER + Math.cos(rad) * REEL_RADIUS;
              const y = REEL_CENTER + Math.sin(rad) * REEL_RADIUS;
              const isSelected = activeMonth === m.month && phase !== 'ready' && !showingTotalOnScreen;
              const hasFilms = m.count > 0;

              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => selectMonth(m.month)}
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                    transform: `translate(-50%, -50%) rotate(${-wheelDeg}deg)`,
                    transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className={`absolute w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.7)] scale-110 z-20'
                      : hasFilms
                      ? 'border-zinc-700 bg-zinc-900/95 text-zinc-100 hover:border-amber-400/70'
                      : 'border-zinc-800/80 bg-zinc-950/90 text-zinc-600'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase leading-none">{m.shortName}</span>
                  <span className="text-[9px] font-mono leading-tight mt-0.5">
                    {hasFilms ? `${m.count}🎬` : '—'}
                  </span>
                </button>
              );
            })}

            {/* Miolo central clicável para ir direto ao TOTAL do ano */}
            <button
              type="button"
              onClick={openTotalScreen}
              title={`Clique para ver o Total de ${selectedYear}`}
              style={{
                transform: `translate(-50%, -50%) rotate(${-wheelDeg}deg)`,
                transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className={`absolute left-1/2 top-1/2 w-28 h-28 rounded-full overflow-hidden border-2 bg-zinc-950 shadow-2xl flex items-center justify-center cursor-pointer transition-all ${
                showingTotalOnScreen && phase === 'finale'
                  ? 'border-purple-400 ring-4 ring-purple-500/35'
                  : 'border-amber-400/55 hover:border-amber-300'
              }`}
            >
              {phase !== 'ready' &&
              !showingTotalOnScreen &&
              selectedObj.bestMovie &&
              resolvePosterUrl(selectedObj.bestMovie.poster_url) ? (
                <img
                  src={toWallPosterUrl(selectedObj.bestMovie.poster_url, false)}
                  alt={selectedObj.bestMovie.title}
                  className="w-full h-full object-cover opacity-80"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center px-2">
                  <Disc3 className="w-8 h-8 text-amber-400/80 mb-0.5" />
                  <span className="text-[10px] font-black text-amber-200 uppercase">Total</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/35 flex items-end justify-center pb-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-amber-200">
                  {phase === 'ready' || showingTotalOnScreen ? selectedYear : selectedObj.shortName}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Tela de Projeção à Direita (Mostra Mês Ativo OU Total do Ano) */}
        <div
          className={`relative rounded-3xl border ${atmo.borderClass} p-5 sm:p-6 min-h-[344px] flex flex-col justify-between gap-4 overflow-hidden transition-all duration-500`}
          style={{ background: phase === 'ready' ? '#07070b' : atmo.bgGradient }}
        >
          {phase === 'ready' ? (
            <div className="my-auto text-center max-w-md mx-auto flex flex-col items-center gap-3.5">
              <div className="text-3xl">🎞️</div>
              <h4 className="text-xl font-black text-white">Pronto para Girar a Bobina?</h4>
              <p className="text-xs sm:text-sm text-zinc-400">
                A roda de 35mm gira pelos 12 meses revelando os gêneros, as tags e os filmes de cada etapa — e fecha
                com o balanço total de {selectedYear}.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={startReelSpin}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg shadow-amber-500/25 hover:scale-[1.03] transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Girar Bobina de {selectedYear}</span>
                </button>
                <button
                  type="button"
                  onClick={openTotalScreen}
                  className="px-4 py-3 rounded-2xl bg-zinc-900/90 border border-zinc-700 hover:border-purple-400/60 text-xs font-black uppercase tracking-wider text-zinc-200 cursor-pointer"
                >
                  Ver Total Direto
                </button>
              </div>
            </div>
          ) : showingTotalOnScreen ? (
            /* TELA DE PROJEÇÃO: VISÃO TOTAL DO ANO */
            <div
              key={`proj_total_${selectedYear}`}
              style={{ animation: 'retroPlaqueIn 360ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-purple-400/50 bg-purple-500/20 text-purple-200 text-[10px] font-black uppercase tracking-wider mb-1.5">
                    <BarChart3 className="w-3 h-3" />
                    <span>Balanço Total da Temporada</span>
                  </span>
                  <h4 className="text-2xl sm:text-3xl font-black text-white">
                    Total de {selectedYear}
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="px-3 py-1.5 rounded-xl bg-black/55 border border-white/10 text-zinc-100 font-black">
                    🎬 {reelData.totalMoviesCount} filmes
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-black/55 border border-white/10 text-cyan-200 font-bold inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatRuntime(reelData.totalRuntimeMin)}
                  </span>
                  {reelData.avgUserRating > 0 && (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-black">
                      ⭐ Média {reelData.avgUserRating.toFixed(3)}
                    </span>
                  )}
                </div>
              </div>

              {/* 3 Destaques Mensais Clicáveis (gira a bobina até o mês!) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {reelData.marathonMonth && (
                  <button
                    type="button"
                    onClick={() => selectMonth(reelData.marathonMonth.month)}
                    className="text-left rounded-2xl border border-orange-400/35 bg-black/45 hover:bg-black/65 p-3 transition-all cursor-pointer"
                  >
                    <div className="text-[10px] font-black uppercase tracking-widest text-orange-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Mês Maratona</span>
                    </div>
                    <div className="text-sm font-black text-white mt-0.5">{reelData.marathonMonth.fullName}</div>
                    <div className="text-[11px] font-mono text-zinc-300">
                      {reelData.marathonMonth.count} filmes • {formatRuntime(reelData.marathonMonth.runtimeMin)}
                    </div>
                  </button>
                )}

                {reelData.goldenMonth && (
                  <button
                    type="button"
                    onClick={() => selectMonth(reelData.goldenMonth.month)}
                    className="text-left rounded-2xl border border-amber-400/35 bg-black/45 hover:bg-black/65 p-3 transition-all cursor-pointer"
                  >
                    <div className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" />
                      <span>Mês Ouro</span>
                    </div>
                    <div className="text-sm font-black text-white mt-0.5">{reelData.goldenMonth.fullName}</div>
                    <div className="text-[11px] font-mono text-zinc-300">
                      Média ⭐ {reelData.goldenMonth.avgRating.toFixed(3)} ({reelData.goldenMonth.ratedCount})
                    </div>
                  </button>
                )}

                {reelData.strictMonth && (
                  <button
                    type="button"
                    onClick={() => selectMonth(reelData.strictMonth.month)}
                    className="text-left rounded-2xl border border-sky-400/35 bg-black/45 hover:bg-black/65 p-3 transition-all cursor-pointer"
                  >
                    <div className="text-[10px] font-black uppercase tracking-widest text-sky-300 flex items-center gap-1">
                      <Snowflake className="w-3.5 h-3.5" />
                      <span>Mês Exigente</span>
                    </div>
                    <div className="text-sm font-black text-white mt-0.5">{reelData.strictMonth.fullName}</div>
                    <div className="text-[11px] font-mono text-zinc-300">
                      Média {reelData.strictMonth.avgRating.toFixed(3)} ({reelData.strictMonth.ratedCount})
                    </div>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-black/40 border border-amber-400/20 rounded-xl px-3.5 py-2.5 flex flex-col gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    🎭 Top 3 Gêneros do Ano
                  </span>
                  {top3YearGenres.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {top3YearGenres.map((g, idx) => (
                        <span
                          key={g.name}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-[11px] font-bold text-amber-100"
                        >
                          <span className="text-[10px] font-mono text-amber-300">
                            {idx === 0 ? '👑' : `#${idx + 1}`}
                          </span>
                          <span>{g.name}</span>
                          <span className="text-[10px] font-mono text-amber-300">({g.count})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[11px] text-zinc-500">N/A</span>
                  )}
                </div>

                <div className="bg-black/40 border border-cyan-400/20 rounded-xl px-3.5 py-2.5 flex flex-col gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                    🏷️ Top 3 Tags do Ano
                  </span>
                  {top3YearTags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {top3YearTags.map((t, idx) => (
                        <span
                          key={t.name}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-bold text-cyan-100"
                        >
                          <span className="text-[10px] font-mono text-cyan-300">
                            {idx === 0 ? '🏷️' : `#${idx + 1}`}
                          </span>
                          <span>{t.name}</span>
                          <span className="text-[10px] font-mono text-cyan-300">({t.count})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[11px] text-zinc-500">N/A</span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* TELA DE PROJEÇÃO: MÊS SELECIONADO */
            <div
              key={`proj_month_${selectedObj.month}`}
              style={{ animation: 'retroPlaqueIn 360ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
              className="flex flex-col gap-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider mb-1.5 ${selectedObj.vibe.badgeClass}`}
                  >
                    <span>{selectedObj.vibe.emoji}</span>
                    <span>{selectedObj.vibe.label}</span>
                  </span>
                  <h4 className="text-2xl sm:text-3xl font-black text-white">
                    {selectedObj.fullName} {selectedYear}
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-zinc-100 font-bold">
                    🎬 {selectedObj.count} {selectedObj.count === 1 ? 'filme' : 'filmes'}
                  </span>
                  {selectedObj.avgRating > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-black">
                      ⭐ {selectedObj.avgRating.toFixed(3)}
                    </span>
                  )}
                  {selectedObj.runtimeMin > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-cyan-200 font-bold inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatRuntime(selectedObj.runtimeMin)}
                    </span>
                  )}
                </div>
              </div>

              {selectedObj.count === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-400">
                  Nenhuma sessão registrada em {selectedObj.fullName}. A bobina segue girando...
                </div>
              ) : (
                <>
                  {/* Gêneros + Tags do mês */}
                  <div className="flex flex-col gap-2">
                    {selectedObj.topGenres.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mr-1">
                          Gêneros:
                        </span>
                        {selectedObj.topGenres.map((g, i) => (
                          <span
                            key={g.name}
                            className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${
                              i === 0 ? atmo.pillClass : 'border-white/15 bg-black/45 text-zinc-200'
                            }`}
                          >
                            {g.name} ({g.count})
                          </span>
                        ))}
                      </div>
                    )}

                    {selectedObj.topTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-zinc-400 mr-1">
                          <Tag className="w-3 h-3 text-cyan-300" />
                          Tags:
                        </span>
                        {selectedObj.topTags.map((t, i) => (
                          <span
                            key={t.name}
                            className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${
                              i === 0
                                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                : 'border-white/10 bg-black/45 text-zinc-300'
                            }`}
                          >
                            #{t.name} ({t.count})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Filmes projetados */}
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
                    {selectedObj.movies.map((mv) => {
                      const pSrc = toWallPosterUrl(mv.poster_url, false);
                      return (
                        <div
                          key={getMovieKey(mv)}
                          className="w-24 shrink-0 rounded-xl overflow-hidden border border-white/15 bg-black/60 shadow-lg"
                        >
                          <div className="relative aspect-[2/3] bg-zinc-900">
                            {pSrc ? (
                              <img src={pSrc} alt={mv.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                <Film className="w-5 h-5" />
                              </div>
                            )}
                            {Number(mv.user_rating) > 0 && (
                              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/85 text-[9.5px] font-mono font-black text-amber-300">
                                {Number(mv.user_rating).toFixed(1)}
                              </span>
                            )}
                          </div>
                          <div className="px-1.5 py-1 text-[10px] font-bold text-zinc-200 truncate">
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
        </div>
      </div>
    </section>
  );
}
