import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Film, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import {
  buildMonthlyReelData,
  getMovieKey,
  resolveGenreAtmosphere,
} from '../../utils/retrospectiveHelpers';

const RAIN_STREAKS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 4) % 98}%`,
  delay: `${(i * 0.17) % 1.4}s`,
  duration: `${0.75 + (i % 4) * 0.2}s`,
}));

const STAR_MOTES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 31 + 7) % 96}%`,
  top: `${(i * 43 + 9) % 92}%`,
  size: i % 3 === 0 ? 3 : 2,
  delay: `${(i * 0.25) % 3}s`,
}));

export default function RetroAct2AtmosphereStage({
  movies = [],
  selectedYear,
  soundEnabled = true,
  audioEngine,
}) {
  const reelData = useMemo(
    () => buildMonthlyReelData(movies, selectedYear),
    [movies, selectedYear]
  );

  const activeMonths = useMemo(
    () => reelData.months.filter((m) => m.count > 0),
    [reelData.months]
  );

  const [cursor, setCursor] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [focusedMovieIdx, setFocusedMovieIdx] = useState(0);
  const stageRef = useRef(null);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    setCursor(0);
    setIsPlaying(false);
    setFocusedMovieIdx(0);
  }, [selectedYear]);

  const currentMonth = activeMonths[cursor] || activeMonths[0] || null;

  useEffect(() => {
    setFocusedMovieIdx(0);
  }, [cursor]);

  useEffect(() => {
    if (!isPlaying || activeMonths.length === 0) return undefined;
    const tid = setTimeout(() => {
      const next = cursor + 1;
      if (next >= activeMonths.length) {
        setIsPlaying(false);
        if (soundRef.current) audioEngine?.playFinale?.(false);
        return;
      }
      const nextM = activeMonths[next];
      if (soundRef.current && nextM) {
        audioEngine?.playMonthPulse?.(nextM.avgRating, true);
      }
      setCursor(next);
    }, 2800);
    return () => clearTimeout(tid);
  }, [activeMonths, audioEngine, cursor, isPlaying]);

  const handleTogglePlay = useCallback(() => {
    if (activeMonths.length === 0) return;
    if (soundRef.current) audioEngine?.unlock?.();
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    const startIdx = cursor >= activeMonths.length - 1 ? 0 : cursor;
    setCursor(startIdx);
    if (soundRef.current && activeMonths[startIdx]) {
      audioEngine?.playMonthPulse?.(activeMonths[startIdx].avgRating, true);
    }
    setIsPlaying(true);
  }, [activeMonths, audioEngine, cursor, isPlaying]);

  const goTo = useCallback(
    (idx) => {
      if (idx < 0 || idx >= activeMonths.length) return;
      setIsPlaying(false);
      setCursor(idx);
      if (soundRef.current && activeMonths[idx]) {
        audioEngine?.playMonthPulse?.(activeMonths[idx].avgRating, true);
      }
    },
    [activeMonths, audioEngine]
  );

  if (!currentMonth) return null;

  const atmo = resolveGenreAtmosphere(currentMonth.topGenre || currentMonth.vibe?.label);
  const fanMovies = currentMonth.movies.slice(0, 5);
  const heroMovie = fanMovies[focusedMovieIdx] || currentMonth.bestMovie || fanMovies[0];

  return (
    <section
      ref={stageRef}
      style={{ background: atmo.bgGradient }}
      className={`relative overflow-hidden rounded-3xl border ${atmo.borderClass} min-h-[510px] p-5 sm:p-8 shadow-2xl flex flex-col justify-between gap-6 transition-all duration-700`}
    >
      {/* Efeitos Climáticos Reativos ao Gênero */}
      {atmo.weather === 'terror' && (
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(circle at 75% 20%, rgba(225,29,72,0.45), transparent 48%), radial-gradient(circle at 20% 80%, rgba(136,19,55,0.4), transparent 55%)',
            animation: 'atmoPulseTerror 4s ease-in-out infinite',
          }}
        />
      )}

      {atmo.weather === 'rain' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-35">
          {RAIN_STREAKS.map((r) => (
            <div
              key={r.id}
              style={{
                left: r.left,
                animation: `atmoRainFall ${r.duration} linear ${r.delay} infinite`,
              }}
              className="absolute -top-16 w-[1.5px] h-20 bg-gradient-to-b from-transparent via-sky-200/70 to-transparent rotate-12"
            />
          ))}
        </div>
      )}

      {(atmo.weather === 'stars' || atmo.weather === 'embers' || atmo.weather === 'bokeh') && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {STAR_MOTES.map((s) => (
            <div
              key={s.id}
              style={{
                left: s.left,
                top: s.top,
                width: atmo.weather === 'bokeh' ? `${s.size * 6}px` : `${s.size}px`,
                height: atmo.weather === 'bokeh' ? `${s.size * 6}px` : `${s.size}px`,
                backgroundColor: atmo.accentHex,
                opacity: atmo.weather === 'bokeh' ? 0.14 : 0.65,
                filter: atmo.weather === 'bokeh' ? 'blur(4px)' : 'none',
                animation: `atmoFloatMote ${2.5 + (s.id % 3)}s ease-in-out ${s.delay} infinite`,
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}

      {/* Barra Superior */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-[10px] font-black uppercase tracking-widest text-zinc-200">
          <Sparkles className="w-3.5 h-3.5" style={{ color: atmo.accentHex }} />
          <span>Opção 2 • Palco Atmosférico por Gênero</span>
          <span>•</span>
          <span>
            Capítulo {cursor + 1}/{activeMonths.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/95 hover:bg-white text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg cursor-pointer transition-all"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? 'Pausar Tour' : cursor >= activeMonths.length - 1 ? 'Assistir de Novo' : 'Play no Ano'}</span>
          </button>
          {cursor > 0 && (
            <button
              type="button"
              onClick={() => goTo(0)}
              title="Voltar ao primeiro mês"
              className="p-2 rounded-xl bg-black/55 border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Centro: Manchete do Mês + Leque de Pôsteres */}
      <div
        key={`atmo_${currentMonth.month}`}
        style={{ animation: 'retroPlaqueIn 420ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
        className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 items-center my-auto"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black uppercase tracking-wider ${atmo.pillClass}`}>
              <span>{atmo.emoji}</span>
              <span>{currentMonth.vibe.label}</span>
            </span>
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-widest">
              {atmo.tagline}
            </span>
          </div>

          <h3 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-none">
            {currentMonth.fullName}
            <span className="text-zinc-500 font-bold ml-3 text-2xl sm:text-3xl">{selectedYear}</span>
          </h3>

          <div className="flex flex-wrap gap-2">
            {currentMonth.topGenres.map((g, i) => (
              <span
                key={g.name}
                className={`px-3 py-1 rounded-xl border text-xs font-black ${
                  i === 0 ? atmo.pillClass : 'border-white/15 bg-black/45 text-zinc-200'
                }`}
              >
                {g.name} • {g.count} {g.count === 1 ? 'filme' : 'filmes'}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs sm:text-sm font-mono">
            <div className="px-3.5 py-2 rounded-2xl bg-black/50 border border-white/10 text-zinc-100 font-bold">
              🎬 {currentMonth.count} assistidos
            </div>
            {currentMonth.avgRating > 0 && (
              <div className="px-3.5 py-2 rounded-2xl bg-black/50 border border-amber-400/30 text-amber-300 font-black">
                ⭐ Média {currentMonth.avgRating.toFixed(3)}
              </div>
            )}
            {currentMonth.runtimeMin > 0 && (
              <div className="px-3.5 py-2 rounded-2xl bg-black/50 border border-white/10 text-cyan-200 font-bold inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {formatRuntime(currentMonth.runtimeMin)}
              </div>
            )}
          </div>

          {heroMovie && (
            <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-white/10 px-4 py-3 flex items-center justify-between gap-3 max-w-lg">
              <div className="min-w-0">
                <span className="text-[9.5px] font-black uppercase tracking-widest text-zinc-400 block">
                  Em Foco no Leque ({focusedMovieIdx + 1}/{fanMovies.length})
                </span>
                <span className="text-sm font-black text-white truncate block">{heroMovie.title}</span>
              </div>
              {Number(heroMovie.user_rating) > 0 && (
                <span className="shrink-0 font-mono font-black text-sm text-amber-300">
                  ⭐ {Number(heroMovie.user_rating).toFixed(3)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Leque Interativo de Pôsteres do Mês */}
        <div className="relative h-[270px] sm:h-[310px] flex items-center justify-center">
          {fanMovies.map((mv, idx) => {
            const pUrl = resolvePosterUrl(mv.poster_url);
            const offset = idx - focusedMovieIdx;
            const isFront = idx === focusedMovieIdx;
            return (
              <button
                key={getMovieKey(mv)}
                type="button"
                onClick={() => setFocusedMovieIdx(idx)}
                style={{
                  transform: `translateX(${offset * 46}px) translateY(${Math.abs(offset) * 10}px) rotate(${offset * 7}deg) scale(${
                    isFront ? 1.08 : Math.max(0.78, 0.94 - Math.abs(offset) * 0.06)
                  })`,
                  zIndex: 20 - Math.abs(offset),
                  boxShadow: isFront ? `0 22px 45px rgba(0,0,0,0.9), 0 0 32px ${atmo.accentHex}55` : '0 14px 28px rgba(0,0,0,0.8)',
                }}
                className={`absolute w-36 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden border-2 transition-all duration-500 cursor-pointer bg-zinc-950 ${
                  isFront ? 'border-white/90' : 'border-white/20 opacity-80 hover:opacity-100'
                }`}
              >
                {pUrl ? (
                  <img src={pUrl} alt={mv.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                    <Film className="w-6 h-6 text-zinc-500 mb-1" />
                    <span className="text-xs font-bold text-zinc-200">{mv.title}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navegação Inferior por Stories / Meses */}
      <div className="relative z-10 flex flex-col gap-3">
        {isPlaying && (
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              key={`atmo_bar_${cursor}`}
              className="h-full rounded-full"
              style={{
                backgroundColor: atmo.accentHex,
                animation: 'retroHoldBar 2800ms linear forwards',
              }}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeMonths.map((m, idx) => {
              const isCur = idx === cursor;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => goTo(idx)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    isCur
                      ? 'bg-white text-slate-950 shadow'
                      : 'bg-black/45 text-zinc-300 border border-white/10 hover:bg-black/75'
                  }`}
                >
                  {m.shortName}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cursor <= 0}
              onClick={() => goTo(cursor - 1)}
              className="p-2 rounded-xl bg-black/55 border border-white/15 text-zinc-200 disabled:opacity-30 cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={cursor >= activeMonths.length - 1}
              onClick={() => goTo(cursor + 1)}
              className="p-2 rounded-xl bg-black/55 border border-white/15 text-zinc-200 disabled:opacity-30 cursor-pointer disabled:cursor-default"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes atmoRainFall {
          0% { transform: translateY(-40px) translateX(20px) rotate(14deg); opacity: 0; }
          20% { opacity: 0.7; }
          100% { transform: translateY(560px) translateX(-80px) rotate(14deg); opacity: 0; }
        }
        @keyframes atmoFloatMote {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.35; }
          50% { transform: translateY(-14px) scale(1.25); opacity: 0.9; }
        }
        @keyframes atmoPulseTerror {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.72; }
        }
      `}</style>
    </section>
  );
}
