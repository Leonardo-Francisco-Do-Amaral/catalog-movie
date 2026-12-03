import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Crown, Film, Gem, Play, RotateCcw, Skull, Swords } from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import { buildGenreWarData, getMovieKey } from '../../utils/retrospectiveHelpers';

export default function RetroAct2GenreWarStage({
  movies = [],
  selectedYear,
  soundEnabled = true,
  audioEngine,
}) {
  const warData = useMemo(
    () => buildGenreWarData(movies, selectedYear),
    [movies, selectedYear]
  );

  const [selectedName, setSelectedName] = useState(
    () => warData.hiddenDarling?.name || warData.kingOfVolume?.name || null
  );
  const [isTouring, setIsTouring] = useState(false);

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
    setIsTouring(false);
    setSelectedName(warData.hiddenDarling?.name || warData.kingOfVolume?.name || null);
  }, [clearTimers, selectedYear, warData.hiddenDarling?.name, warData.kingOfVolume?.name]);

  const startGenreTour = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    const myRunId = runIdRef.current;

    if (warData.genres.length === 0) return;
    if (soundRef.current) audioEngine?.unlock?.();
    setIsTouring(true);

    const schedule = (delay, fn) => {
      const tid = setTimeout(() => {
        if (runIdRef.current !== myRunId) return;
        fn();
      }, delay);
      timersRef.current.push(tid);
    };

    let cursorMs = 100;
    warData.genres.forEach((g) => {
      schedule(cursorMs, () => {
        setSelectedName(g.name);
        if (soundRef.current) audioEngine?.playMonthPulse?.(g.avgRating, true);
      });
      cursorMs += 1550;
    });

    schedule(cursorMs, () => {
      setIsTouring(false);
      if (soundRef.current) audioEngine?.playFinale?.(false);
      if (warData.hiddenDarling) setSelectedName(warData.hiddenDarling.name);
    });
  }, [audioEngine, clearTimers, warData.genres, warData.hiddenDarling]);

  const pickGenre = useCallback(
    (g) => {
      clearTimers();
      runIdRef.current += 1;
      setIsTouring(false);
      setSelectedName(g.name);
      if (soundRef.current) audioEngine?.playMonthPulse?.(g.avgRating, true);
    },
    [audioEngine, clearTimers]
  );

  // Coordenadas em órbita ao redor do sol central (ViewBox 700 x 340)
  const planetNodes = useMemo(() => {
    const list = warData.genres;
    const maxC = list.reduce((mx, g) => Math.max(mx, g.count), 1);
    return list.map((g, idx) => {
      const angle = ((idx / Math.max(1, list.length)) * Math.PI * 2) - Math.PI / 2;
      const rx = idx % 2 === 0 ? 235 : 170;
      const ry = idx % 2 === 0 ? 122 : 95;
      const x = 350 + Math.cos(angle) * rx;
      const y = 170 + Math.sin(angle) * ry;
      const radius = 20 + Math.round((g.count / maxC) * 18);
      return { ...g, x, y, radius };
    });
  }, [warData.genres]);

  if (warData.genres.length === 0) return null;

  const activeGenre =
    warData.genres.find((g) => g.name === selectedName) || warData.genres[0];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-purple-500/35 bg-gradient-to-b from-zinc-950 via-[#0a0714] to-zinc-950 p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-400/35 text-purple-200 text-[10px] font-black uppercase tracking-widest mb-1.5">
            <Swords className="w-3.5 h-3.5 text-amber-300" />
            <span>Opção 4 • A Guerra dos Gêneros</span>
          </span>
          <h3 className="text-lg sm:text-2xl font-black text-white">
            Quem Mandou em {selectedYear} — Volume vs. Qualidade
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Descubra o gênero que você mais assistiu, o que teve sua maior média de notas e aquele que mais te decepcionou.
          </p>
        </div>

        <button
          type="button"
          onClick={startGenreTour}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-purple-500 to-rose-500 text-white text-xs font-black uppercase tracking-wider shadow-lg hover:scale-[1.02] transition-all cursor-pointer"
        >
          {isTouring ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          <span>{isTouring ? 'Orbitando...' : 'Orbitar Gêneros'}</span>
        </button>
      </div>

      {/* Os 3 Campeões da Guerra */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {warData.kingOfVolume && (
          <button
            type="button"
            onClick={() => pickGenre(warData.kingOfVolume)}
            className="text-left rounded-2xl border border-amber-400/45 bg-amber-950/20 hover:bg-amber-950/30 p-4 transition-all cursor-pointer flex flex-col gap-1.5"
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
              <Crown className="w-3.5 h-3.5" />
              <span>Rei do Volume (Mais Visto)</span>
            </span>
            <div className="text-xl font-black text-white flex items-center gap-2">
              <span>{warData.kingOfVolume.atmo.emoji}</span>
              <span>{warData.kingOfVolume.name}</span>
            </div>
            <div className="text-xs font-mono text-zinc-300">
              {warData.kingOfVolume.count} filmes • Média ⭐ {warData.kingOfVolume.avgRating.toFixed(2)}
            </div>
          </button>
        )}

        {warData.hiddenDarling && (
          <button
            type="button"
            onClick={() => pickGenre(warData.hiddenDarling)}
            className="text-left rounded-2xl border border-cyan-400/45 bg-cyan-950/20 hover:bg-cyan-950/30 p-4 transition-all cursor-pointer flex flex-col gap-1.5"
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-cyan-300">
              <Gem className="w-3.5 h-3.5" />
              <span>Queridinho (Maior Média)</span>
            </span>
            <div className="text-xl font-black text-white flex items-center gap-2">
              <span>{warData.hiddenDarling.atmo.emoji}</span>
              <span>{warData.hiddenDarling.name}</span>
            </div>
            <div className="text-xs font-mono text-zinc-300">
              Média ⭐ {warData.hiddenDarling.avgRating.toFixed(3)} • {warData.hiddenDarling.count} filmes
            </div>
          </button>
        )}

        {warData.traitorGenre && (
          <button
            type="button"
            onClick={() => pickGenre(warData.traitorGenre)}
            className="text-left rounded-2xl border border-rose-500/45 bg-rose-950/20 hover:bg-rose-950/30 p-4 transition-all cursor-pointer flex flex-col gap-1.5"
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-300">
              <Skull className="w-3.5 h-3.5" />
              <span>Gênero Traidor (Pior Média)</span>
            </span>
            <div className="text-xl font-black text-white flex items-center gap-2">
              <span>{warData.traitorGenre.atmo.emoji}</span>
              <span>{warData.traitorGenre.name}</span>
            </div>
            <div className="text-xs font-mono text-zinc-300">
              Média 💀 {warData.traitorGenre.avgRating.toFixed(3)} • {warData.traitorGenre.count} filmes
            </div>
          </button>
        )}
      </div>

      {/* Constelação Interativa dos Gêneros + Detalhe ao Lado */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-5 items-center">
        {/* Mapa Estelar */}
        <div className="relative rounded-2xl border border-zinc-800/90 bg-[#05040b] p-3 overflow-hidden">
          <svg viewBox="0 0 700 340" className="w-full h-auto max-h-[340px]">
            {/* Órbitas */}
            <ellipse cx="350" cy="170" rx="235" ry="122" fill="none" stroke="rgba(255,255,255,0.07)" strokeDasharray="4 6" />
            <ellipse cx="350" cy="170" rx="170" ry="95" fill="none" stroke="rgba(255,255,255,0.07)" strokeDasharray="4 6" />

            {/* Linhas estelares */}
            {planetNodes.map((p) => {
              const isAct = activeGenre?.name === p.name;
              return (
                <line
                  key={`line_${p.name}`}
                  x1="350"
                  y1="170"
                  x2={p.x}
                  y2={p.y}
                  stroke={isAct ? p.atmo.accentHex : 'rgba(255,255,255,0.12)'}
                  strokeWidth={isAct ? 2.5 : 1}
                  strokeOpacity={isAct ? 0.85 : 0.45}
                />
              );
            })}

            {/* Sol central do ano */}
            <circle cx="350" cy="170" r="32" fill="rgba(168,85,247,0.22)" stroke="#c084fc" strokeWidth="2" />
            <text
              x="350"
              y="167"
              textAnchor="middle"
              fill="#f4f4f5"
              fontSize="13"
              fontWeight="900"
              fontFamily="monospace"
            >
              {selectedYear}
            </text>
            <text
              x="350"
              y="182"
              textAnchor="middle"
              fill="#c084fc"
              fontSize="8.5"
              fontWeight="800"
            >
              {warData.totalGenresCount} GÊNEROS
            </text>

            {/* Planetas dos Gêneros */}
            {planetNodes.map((p) => {
              const isAct = activeGenre?.name === p.name;
              return (
                <g
                  key={p.name}
                  className="cursor-pointer"
                  onClick={() => pickGenre(p)}
                >
                  {isAct && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={p.radius + 9}
                      fill="none"
                      stroke={p.atmo.accentHex}
                      strokeWidth="2"
                      strokeOpacity="0.65"
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={p.radius}
                    fill={isAct ? p.atmo.accentHex : '#18181b'}
                    fillOpacity={isAct ? 0.28 : 0.92}
                    stroke={p.atmo.accentHex}
                    strokeWidth={isAct ? 2.8 : 1.5}
                  />
                  <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="14">
                    {p.atmo.emoji}
                  </text>
                  <text
                    x={p.x}
                    y={p.y + p.radius + 13}
                    textAnchor="middle"
                    fill={isAct ? '#ffffff' : '#d4d4d8'}
                    fontSize="10"
                    fontWeight="800"
                  >
                    {p.name} ({p.count})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Detalhe do Gênero Selecionado */}
        {activeGenre && (
          <div
            key={`gwar_${activeGenre.name}`}
            style={{
              background: activeGenre.atmo.bgGradient,
              animation: 'retroPlaqueIn 320ms cubic-bezier(0.16, 1, 0.3, 1) both',
            }}
            className={`rounded-2xl border ${activeGenre.atmo.borderClass} p-4 sm:p-5 flex flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase ${activeGenre.atmo.pillClass}`}>
                  <span>{activeGenre.atmo.emoji}</span>
                  <span>Facção {activeGenre.name}</span>
                </span>
                <h4 className="text-2xl font-black text-white mt-1">{activeGenre.name}</h4>
              </div>

              <div className="text-right font-mono">
                <div className="text-xs font-black text-amber-300">
                  Média ⭐ {activeGenre.avgRating > 0 ? activeGenre.avgRating.toFixed(3) : 'N/A'}
                </div>
                <div className="text-[11px] text-zinc-300 flex items-center justify-end gap-1.5">
                  <span>{activeGenre.count} filmes</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-cyan-200">
                    <Clock className="w-3 h-3" />
                    {formatRuntime(activeGenre.runtimeMin)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeGenre.bestMovie && (
                <div className="rounded-xl bg-black/50 border border-amber-400/30 p-2.5">
                  <div className="text-[9.5px] font-black uppercase text-amber-300">👑 Campeão do Gênero</div>
                  <div className="text-xs font-black text-white truncate mt-0.5">{activeGenre.bestMovie.title}</div>
                  <div className="text-[10.5px] font-mono text-amber-200">
                    ⭐ {Number(activeGenre.bestMovie.user_rating || 0).toFixed(3)}
                  </div>
                </div>
              )}
              {activeGenre.worstMovie && (
                <div className="rounded-xl bg-black/50 border border-rose-400/30 p-2.5">
                  <div className="text-[9.5px] font-black uppercase text-rose-300">💀 Lanterna do Gênero</div>
                  <div className="text-xs font-black text-white truncate mt-0.5">{activeGenre.worstMovie.title}</div>
                  <div className="text-[10.5px] font-mono text-rose-200">
                    💀 {Number(activeGenre.worstMovie.user_rating || 0).toFixed(3)}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {activeGenre.movies.map((mv) => {
                const src = resolvePosterUrl(mv.poster_url);
                return (
                  <div
                    key={getMovieKey(mv)}
                    className="w-16 shrink-0 rounded-lg border border-white/15 bg-black/60 overflow-hidden"
                  >
                    <div className="relative aspect-[2/3] bg-zinc-900">
                      {src ? (
                        <img src={src} alt={mv.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Film className="w-4 h-4" />
                        </div>
                      )}
                      {Number(mv.user_rating) > 0 && (
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/85 text-[8.5px] font-mono font-black text-amber-300">
                          {Number(mv.user_rating).toFixed(1)}
                        </span>
                      )}
                    </div>
                    <div className="px-1 py-0.5 text-[9px] font-bold text-zinc-300 truncate">{mv.title}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
