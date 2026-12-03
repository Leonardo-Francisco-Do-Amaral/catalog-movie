import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Clock, Film, Lock, Play, RotateCcw, SkipForward } from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import {
  buildMonthlyReelData,
  buildNarrativeChaptersData,
  getMovieKey,
  toWallPosterUrl,
} from '../../utils/retrospectiveHelpers';

export default function RetroAct2ChaptersStage({
  movies = [],
  selectedYear,
  soundEnabled = true,
  audioEngine,
}) {
  const reelData = useMemo(
    () => buildMonthlyReelData(movies, selectedYear),
    [movies, selectedYear]
  );

  const chapters = useMemo(() => buildNarrativeChaptersData(reelData), [reelData]);

  const [phase, setPhase] = useState('ready'); // 'ready' | 'playing' | 'finale'
  const [revealedCount, setRevealedCount] = useState(0);
  const [selectedId, setSelectedId] = useState(() => chapters[0]?.id || null);

  const stageRef = useRef(null);
  const timersRef = useRef([]);
  const runIdRef = useRef(0);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    clearTimers();
    runIdRef.current += 1;
    setPhase('ready');
    setRevealedCount(0);
    setSelectedId(chapters[0]?.id || null);
  }, [chapters, clearTimers, selectedYear]);

  const startNarration = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    const myRunId = runIdRef.current;

    if (chapters.length === 0) return;
    if (soundRef.current) audioEngine?.unlock?.();
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    setPhase('playing');
    setRevealedCount(0);

    const schedule = (delay, fn) => {
      const tid = setTimeout(() => {
        if (runIdRef.current !== myRunId) return;
        fn();
      }, delay);
      timersRef.current.push(tid);
    };

    let cursorMs = 200;
    chapters.forEach((ch, idx) => {
      schedule(cursorMs, () => {
        if (soundRef.current) audioEngine?.playMonthPulse?.(ch.avgRating, true);
        setRevealedCount(idx + 1);
        setSelectedId(ch.id);
      });
      cursorMs += 1900;
    });

    schedule(cursorMs, () => {
      if (soundRef.current) audioEngine?.playFinale?.(false);
      setPhase('finale');
      setRevealedCount(chapters.length);
    });
  }, [audioEngine, chapters, clearTimers]);

  const skipAll = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setPhase('finale');
    setRevealedCount(chapters.length);
    if (!selectedId && chapters[0]) setSelectedId(chapters[0].id);
  }, [chapters, clearTimers, selectedId]);

  const inspectChapter = useCallback(
    (chap) => {
      clearTimers();
      runIdRef.current += 1;
      setPhase('finale');
      setRevealedCount(chapters.length);
      setSelectedId(chap.id);
      if (soundRef.current) audioEngine?.playMonthPulse?.(chap.avgRating, true);
    },
    [audioEngine, chapters.length, clearTimers]
  );

  if (chapters.length === 0) return null;

  const activeChapter = chapters.find((c) => c.id === selectedId) || chapters[0];
  const isPlaying = phase === 'playing';

  return (
    <section
      ref={stageRef}
      className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-b from-zinc-950 via-[#090814] to-zinc-950 p-4 sm:p-6 shadow-2xl flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-indigo-200 text-[10px] font-black uppercase tracking-widest mb-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Opção 3 • Capítulos da Sua Mente</span>
          </span>
          <h3 className="text-lg sm:text-2xl font-black text-white">
            A História de {selectedYear} em {chapters.length} Capítulos
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Em vez de meses isolados, seu ano dividido em grandes arcos narrativos pelos gêneros que dominaram cada fase.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={skipAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-black uppercase tracking-wider text-zinc-200 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 text-indigo-300" />
              <span>Revelar Todos</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startNarration}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/25 hover:scale-[1.02] transition-all cursor-pointer"
            >
              {phase === 'ready' ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Narrar Capítulos</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Rever Capítulos</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Cards dos Capítulos */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          chapters.length >= 4 ? 'xl:grid-cols-4' : chapters.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
        } gap-4`}
      >
        {chapters.map((chap, idx) => {
          const isUnlocked = phase === 'finale' || idx < revealedCount;
          const isSelected = activeChapter?.id === chap.id && phase !== 'ready';

          if (!isUnlocked) {
            return (
              <div
                key={chap.id}
                className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/80 p-5 min-h-[250px] flex flex-col items-center justify-center text-center gap-2.5"
              >
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300/70">
                  Capítulo {chap.roman} • {chap.spanLabel}
                </span>
                <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600">
                  <Lock className="w-4 h-4" />
                </div>
                <span className="text-xs text-zinc-500 font-semibold">
                  {isPlaying ? 'Escrevendo arco...' : 'Clique em "Narrar Capítulos"'}
                </span>
              </div>
            );
          }

          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => inspectChapter(chap)}
              style={{
                background: chap.atmo.bgGradient,
                animation: 'retroPlaqueIn 360ms cubic-bezier(0.16, 1, 0.3, 1) both',
              }}
              className={`group text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-4 min-h-[250px] ${
                isSelected
                  ? `${chap.atmo.borderClass} ring-2 ring-white/40 -translate-y-0.5`
                  : `${chap.atmo.borderClass} opacity-85 hover:opacity-100 hover:-translate-y-0.5`
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block">
                    Capítulo {chap.roman} • {chap.spanLabel}
                  </span>
                  <h4 className="text-base font-black text-white mt-0.5 leading-snug">
                    {chap.chapterTitle}
                  </h4>
                </div>
                <span className="text-xl shrink-0">{chap.atmo.emoji}</span>
              </div>

              {/* Colagem de 3 pôsteres */}
              <div className="relative h-28 flex items-center justify-center my-1">
                {chap.collagePosters.map((mv, pIdx) => {
                  const pSrc = toWallPosterUrl(mv.poster_url, false);
                  const shift = (pIdx - 1) * 34;
                  const rot = (pIdx - 1) * 9;
                  return (
                    <div
                      key={getMovieKey(mv)}
                      style={{
                        transform: `translateX(${shift}px) rotate(${rot}deg)`,
                        zIndex: 10 - pIdx,
                      }}
                      className="absolute w-16 aspect-[2/3] rounded-lg overflow-hidden border border-white/25 bg-zinc-900 shadow-xl"
                    >
                      {pSrc ? (
                        <img src={pSrc} alt={mv.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Film className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-1">
                  {chap.topGenres.map((g) => (
                    <span
                      key={g.name}
                      className="px-2 py-0.5 rounded-md bg-black/55 border border-white/10 text-[10px] font-bold text-zinc-200"
                    >
                      {g.name} ({g.count})
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-white/10">
                  <span className="text-zinc-200 font-bold">🎬 {chap.count} filmes</span>
                  {chap.avgRating > 0 && (
                    <span className="text-amber-300 font-black">⭐ {chap.avgRating.toFixed(2)}</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detalhe do Capítulo Selecionado */}
      {phase !== 'ready' && activeChapter && (
        <div
          key={`chap_detail_${activeChapter.id}`}
          style={{ animation: 'retroPlaqueIn 300ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
          className="rounded-2xl border border-white/10 bg-zinc-950/90 p-4 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase ${activeChapter.atmo.pillClass}`}>
                {activeChapter.atmo.emoji} Capítulo {activeChapter.roman}
              </span>
              <span className="text-sm font-black text-white">
                {activeChapter.chapterTitle} ({activeChapter.spanLabel})
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono text-zinc-300">
              <span>🎬 {activeChapter.count} filmes</span>
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <Clock className="w-3.5 h-3.5" />
                {formatRuntime(activeChapter.runtimeMin)}
              </span>
              {activeChapter.heroMovie && (
                <span className="text-amber-300 font-bold">
                  👑 Destaque: {activeChapter.heroMovie.title}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
            {activeChapter.movies.map((mv) => {
              const src = resolvePosterUrl(mv.poster_url);
              return (
                <div
                  key={getMovieKey(mv)}
                  className="w-20 shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden"
                >
                  <div className="relative aspect-[2/3] bg-zinc-950">
                    {src ? (
                      <img src={src} alt={mv.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600">
                        <Film className="w-4 h-4" />
                      </div>
                    )}
                    {Number(mv.user_rating) > 0 && (
                      <span className="absolute bottom-1 right-1 px-1 rounded bg-black/85 text-[9px] font-mono font-black text-amber-300">
                        {Number(mv.user_rating).toFixed(1)}
                      </span>
                    )}
                  </div>
                  <div className="px-1.5 py-1 text-[9.5px] font-bold text-zinc-300 truncate">{mv.title}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
