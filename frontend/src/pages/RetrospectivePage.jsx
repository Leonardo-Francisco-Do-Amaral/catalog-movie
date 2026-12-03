import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  Film,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatRuntime } from '../utils/analyticsEngine';
import {
  buildYearRetrospectiveData,
  createRetroAudioEngine,
} from '../utils/retrospectiveHelpers';
import RetroWallStage from '../components/retrospective/RetroWallStage';
import RetroAbyssCard from '../components/retrospective/RetroAbyssCard';
import RetroMonthlyReelStage from '../components/retrospective/RetroMonthlyReelStage';
import RetroAct2BobinaStage from '../components/retrospective/RetroAct2BobinaStage';
import RetroAct2AtmosphereStage from '../components/retrospective/RetroAct2AtmosphereStage';
import RetroAct2ChaptersStage from '../components/retrospective/RetroAct2ChaptersStage';
import RetroAct2GenreWarStage from '../components/retrospective/RetroAct2GenreWarStage';

const ACT2_MODES = [
  {
    id: 'reel_classic',
    label: '🎞️ Atual: Rolo & Curva',
    sub: '12 quadros + linha',
    activeClass: 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20',
  },
  {
    id: 'bobina',
    label: '🎡 Opção 1: Bobina 35mm',
    sub: 'Roda mecânica giratória',
    activeClass: 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25',
  },
  {
    id: 'atmosphere',
    label: '🌩️ Opção 2: Palco Atmosférico',
    sub: 'Clima muda pelo gênero',
    activeClass: 'bg-sky-400 text-slate-950 shadow-md shadow-sky-400/25',
  },
  {
    id: 'chapters',
    label: '📖 Opção 3: Capítulos',
    sub: 'Arcos da sua mente',
    activeClass: 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25',
  },
  {
    id: 'genre_war',
    label: '⚔️ Opção 4: Guerra dos Gêneros',
    sub: 'Volume vs. Média + Órbita',
    activeClass: 'bg-gradient-to-r from-amber-400 via-purple-500 to-rose-500 text-white shadow-md shadow-purple-500/25',
  },
];

export default function RetrospectivePage({ movies = [] }) {
  const currentCalendarYear = String(new Date().getFullYear());

  const availableYears = useMemo(() => {
    const years = new Set();
    (movies || []).forEach((m) => {
      if (m?.year_seen) years.add(String(m.year_seen));
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [movies]);

  const [selectedYear, setSelectedYear] = useState(() => {
    if (availableYears.includes(currentCalendarYear)) return currentCalendarYear;
    return availableYears[0] || currentCalendarYear;
  });

  const [act2Mode, setAct2Mode] = useState('bobina');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioRef = useRef(null);
  const act1Ref = useRef(null);
  const act2Ref = useRef(null);

  if (!audioRef.current) {
    audioRef.current = createRetroAudioEngine();
  }

  useEffect(() => {
    if (availableYears.length === 0) return;
    if (!availableYears.includes(selectedYear)) {
      setSelectedYear(
        availableYears.includes(currentCalendarYear) ? currentCalendarYear : availableYears[0]
      );
    }
  }, [availableYears, selectedYear, currentCalendarYear]);

  const yearData = useMemo(
    () => buildYearRetrospectiveData(movies, selectedYear),
    [movies, selectedYear]
  );

  const scrollToAct = (ref) => {
    ref?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Cabeçalho da Retrospectiva & Seletor Retroativo de Ano */}
      <section className="relative overflow-hidden rounded-3xl border border-purple-500/35 bg-gradient-to-br from-zinc-950 via-[#100816] to-amber-950/20 p-4 sm:p-6 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-rose-500/12 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border bg-purple-500/15 border-purple-400/35 text-purple-200 text-[10px] font-black uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Sessão Especial de Fim de Ano • Edição {selectedYear}</span>
            </div>
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-zinc-50 flex flex-wrap items-center gap-2.5">
              <span>Retrospectiva {selectedYear}</span>
              <span className="text-xs sm:text-sm font-bold px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-zinc-700/80 text-amber-300">
                🎬 {yearData.uniqueMovies.length} filmes assistidos
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Um mergulho cinematográfico na sua temporada de <strong className="text-zinc-200">{selectedYear}</strong>:
              do filme que roubou a cena àquele que você queria apagar da memória — e a jornada dos gêneros no ano.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-2 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2">
              <Film className="w-4 h-4 text-amber-400" />
              <div className="leading-tight">
                <div className="text-[9.5px] uppercase font-black tracking-wider text-zinc-500">
                  Filmes em {selectedYear}
                </div>
                <div className="text-sm font-black text-zinc-100">{yearData.uniqueMovies.length} únicos</div>
              </div>
            </div>

            <div className="px-3 py-2 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2">
              <Star className="w-4 h-4 text-purple-400" />
              <div className="leading-tight">
                <div className="text-[9.5px] uppercase font-black tracking-wider text-zinc-500">Sua Média</div>
                <div className="text-sm font-black text-zinc-100">
                  {yearData.avgUserRating > 0 ? yearData.avgUserRating.toFixed(3) : 'N/A'}
                </div>
              </div>
            </div>

            <div className="px-3 py-2 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <div className="leading-tight">
                <div className="text-[9.5px] uppercase font-black tracking-wider text-zinc-500">Tempo de Tela</div>
                <div className="text-sm font-black text-zinc-100">{formatRuntime(yearData.totalRuntimeMin)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Anos Retroativos + Índice de Atos + Controle de Som */}
        <div className="relative mt-4 pt-3.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-500 mr-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              Temporada:
            </span>
            {availableYears.length > 0 ? (
              availableYears.map((yr) => {
                const isSelected = yr === String(selectedYear);
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                        : 'bg-zinc-900/90 text-zinc-400 border border-zinc-800 hover:border-amber-500/40 hover:text-zinc-100'
                    }`}
                  >
                    {yr}
                    {yr === currentCalendarYear && (
                      <span className={`ml-1.5 text-[9px] uppercase ${isSelected ? 'text-slate-900' : 'text-amber-400'}`}>
                        Atual
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <span className="text-xs text-zinc-500">Nenhum ano com sessões registradas</span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => scrollToAct(act1Ref)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-purple-500/35 text-[11px] font-black uppercase tracking-wider text-purple-200 transition-colors cursor-pointer"
            >
              ⚔️ Ato I • Extremos
            </button>
            <button
              type="button"
              onClick={() => scrollToAct(act2Ref)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-cyan-500/35 text-[11px] font-black uppercase tracking-wider text-cyan-200 transition-colors cursor-pointer"
            >
              🎞️ Ato II • Meses & Gêneros
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-amber-500/50'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'Som Ativo' : 'Mudo'}</span>
            </button>
          </div>
        </div>
      </section>

      {yearData.ratedMovies.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-12 text-center flex flex-col items-center justify-center gap-3">
          <Film className="w-10 h-10 text-zinc-600" />
          <h3 className="text-lg font-black text-zinc-200">Nenhum filme avaliado em {selectedYear}</h3>
          <p className="text-xs text-zinc-500 max-w-md">
            Quando houver filmes registrados com ano visto em {selectedYear} e nota atribuída, os Atos da retrospectiva
            aparecerão aqui.
          </p>
        </div>
      ) : (
        <>
          {/* ATO I: Duelo Ouro vs. Sangue no Mural P&B + Abismo */}
          <div ref={act1Ref} className="scroll-mt-24 flex flex-col gap-5">
            <RetroWallStage
              mode="duel"
              selectedYear={selectedYear}
              yearData={yearData}
              soundEnabled={soundEnabled}
              audioEngine={audioRef.current}
            />
            <RetroAbyssCard selectedYear={selectedYear} abyss={yearData.abyss} />
          </div>

          {/* ATO II: Seletor das 4 novas opções + versão atual para testar */}
          <div ref={act2Ref} className="scroll-mt-24 flex flex-col gap-4">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 block">
                  Laboratório do Ato II • Escolha o formato para testar
                </span>
                <span className="text-xs text-zinc-400">
                  Compare as 4 novas abordagens visuais com a versão atual do rolo.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {ACT2_MODES.map((m) => {
                  const isAct = act2Mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAct2Mode(m.id)}
                      className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col ${
                        isAct
                          ? `${m.activeClass} border-transparent`
                          : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      <span className="text-[11px] font-black leading-tight">{m.label}</span>
                      <span className={`text-[9.5px] mt-0.5 ${isAct ? 'opacity-85' : 'text-zinc-500'}`}>
                        {m.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {act2Mode === 'reel_classic' && (
              <RetroMonthlyReelStage
                movies={movies}
                selectedYear={selectedYear}
                soundEnabled={soundEnabled}
                audioEngine={audioRef.current}
              />
            )}

            {act2Mode === 'bobina' && (
              <RetroAct2BobinaStage
                movies={movies}
                selectedYear={selectedYear}
                soundEnabled={soundEnabled}
                audioEngine={audioRef.current}
              />
            )}

            {act2Mode === 'atmosphere' && (
              <RetroAct2AtmosphereStage
                movies={movies}
                selectedYear={selectedYear}
                soundEnabled={soundEnabled}
                audioEngine={audioRef.current}
              />
            )}

            {act2Mode === 'chapters' && (
              <RetroAct2ChaptersStage
                movies={movies}
                selectedYear={selectedYear}
                soundEnabled={soundEnabled}
                audioEngine={audioRef.current}
              />
            )}

            {act2Mode === 'genre_war' && (
              <RetroAct2GenreWarStage
                movies={movies}
                selectedYear={selectedYear}
                soundEnabled={soundEnabled}
                audioEngine={audioRef.current}
              />
            )}
          </div>
        </>
      )}

      <style>{`
        @keyframes retroMirrorSheen {
          0% { transform: translateX(-130%) skewX(-16deg); opacity: 0; }
          35% { opacity: 0.7; }
          100% { transform: translateX(130%) skewX(-16deg); opacity: 0; }
        }
        @keyframes retroPlaqueIn {
          0% { opacity: 0; transform: translateY(18px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes retroHoldBar {
          from { width: 0%; }
          to { width: 100%; }
        }
        @keyframes retroStampSlam {
          0% { opacity: 0; transform: translateY(-50%) rotate(-24deg) scale(2.1); }
          70% { opacity: 1; transform: translateY(-50%) rotate(-10deg) scale(0.95); }
          100% { opacity: 1; transform: translateY(-50%) rotate(-12deg) scale(1); }
        }
        @keyframes retroCurseShake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          20% { transform: translate3d(-5px, 3px, 0); }
          40% { transform: translate3d(5px, -3px, 0); }
          60% { transform: translate3d(-3px, -2px, 0); }
          80% { transform: translate3d(3px, 2px, 0); }
        }
      `}</style>
    </div>
  );
}
