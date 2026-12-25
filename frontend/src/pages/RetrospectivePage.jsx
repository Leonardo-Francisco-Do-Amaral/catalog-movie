import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Lock,
  Play,
  SkipForward,
  Sparkles,
  Square,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatRuntime } from '../utils/analyticsEngine';
import { API_BASE_URL } from '../utils/apiConfig';
import {
  buildCriticsClashData,
  buildYearDnaData,
  buildYearRetrospectiveData,
  createRetroAudioEngine,
} from '../utils/retrospectiveHelpers';
import RetroWallStage from '../components/retrospective/RetroWallStage';
import RetroAbyssCard from '../components/retrospective/RetroAbyssCard';
import RetroAct2BobinaStage from '../components/retrospective/RetroAct2BobinaStage';
import RetroAct3RadarStage from '../components/retrospective/RetroAct3RadarStage';
import RetroAct4AwardsStage from '../components/retrospective/RetroAct4AwardsStage';
import RetroAct5ConstellationStage from '../components/retrospective/RetroAct5ConstellationStage';
import RetroAct6ShareStage from '../components/retrospective/RetroAct6ShareStage';
import RetroVaultLock from '../components/retrospective/RetroVaultLock';
const FutureCapsuleTab = React.lazy(() => import('../components/retrospective/FutureCapsuleTab'));
const TimeMachinePage = React.lazy(() => import('../components/TimeMachinePage'));

const ACT_TABS = [
  {
    id: 'act1',
    shortTitle: 'Ato I',
    label: '⚔️ Ato I • Extremos',
    activeClass: 'border-purple-400/75 bg-purple-500/20 text-purple-100 shadow-lg shadow-purple-500/15',
  },
  {
    id: 'act2',
    shortTitle: 'Ato II',
    label: '🎡 Ato II • Bobina & Total',
    activeClass: 'border-amber-400/75 bg-amber-500/20 text-amber-100 shadow-lg shadow-amber-500/15',
  },
  {
    id: 'act3',
    shortTitle: 'Ato III',
    label: '🎯 Ato III • Radar',
    activeClass: 'border-sky-400/75 bg-sky-500/20 text-sky-100 shadow-lg shadow-sky-500/15',
  },
  {
    id: 'act4',
    shortTitle: 'Ato IV',
    label: '🏆 Ato IV • Premiação & Décadas',
    activeClass: 'border-yellow-400/75 bg-amber-500/25 text-yellow-100 shadow-lg shadow-amber-500/20',
  },
  {
    id: 'act5',
    shortTitle: 'Ato V',
    label: '🛡️ Ato V • Vida na Guilda',
    activeClass: 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100 shadow-lg shadow-emerald-500/15',
  },
  {
    id: 'act6',
    shortTitle: 'Ato VI',
    label: '📸 Ato VI • Postável',
    activeClass: 'border-pink-400/75 bg-pink-500/20 text-pink-100 shadow-lg shadow-pink-500/15',
  },
];

function checkYearLocked(yearValue, nowDate) {
  const targetYear = Number(yearValue);
  const currentYear = nowDate.getFullYear();
  const isDec31 = nowDate.getMonth() === 11 && nowDate.getDate() === 31;
  if (targetYear > currentYear) return true;
  if (targetYear === currentYear) return !isDec31;
  return false;
}

export default function RetrospectivePage({
  movies = [],
  initialSubTab = 'retro',
  onSubTabChange = null,
  futureCapsuleReadyCount = 0,
  onFutureCapsuleReadyCountChange = null,
  futureCapsuleAlertCount = 0,
  onFutureCapsuleAlertCountChange = null,
  onOpenAddMovieFromCapsule = null,
  navbarSearchQuery = '',
  onOpenAddMovieForYear = null,
}) {
  const [pageMode, setPageMode] = useState(
    initialSubTab === 'future' || initialSubTab === 'time_machine' ? initialSubTab : 'retro'
  );

  useEffect(() => {
    if (
      initialSubTab === 'future' ||
      initialSubTab === 'retro' ||
      initialSubTab === 'time_machine'
    ) {
      setPageMode(initialSubTab);
    }
  }, [initialSubTab]);

  const handleSelectPageMode = useCallback(
    (nextMode) => {
      setPageMode(nextMode);
      onSubTabChange?.(nextMode);
    },
    [onSubTabChange]
  );

  const [nowTick, setNowTick] = useState(() => Date.now());
  const nowDate = useMemo(() => new Date(nowTick), [nowTick]);
  const currentCalendarYear = String(nowDate.getFullYear());

  // Atualiza relógio a cada 30s para destravar automaticamente na virada de 31/12
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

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

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [worldOriginMap, setWorldOriginMap] = useState({});
  const [labUnlocked, setLabUnlocked] = useState(false);
  const [guildMetaByYear, setGuildMetaByYear] = useState({});
  const [metaLoadingYear, setMetaLoadingYear] = useState(null);
  const [activeAct, setActiveAct] = useState('act1');
  const [act1AbyssUnlocked, setAct1AbyssUnlocked] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setLabUnlocked((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [fullShow, setFullShow] = useState({
    active: false,
    token: 0,
    finished: false,
    transitionNote: '',
  });

  const audioRef = useRef(null);
  const nextActTimerRef = useRef(null);
  const fullShowRef = useRef(fullShow);

  useEffect(() => {
    fullShowRef.current = fullShow;
  }, [fullShow]);

  if (!audioRef.current) {
    audioRef.current = createRetroAudioEngine();
  }

  const clearSessionTimers = useCallback(() => {
    if (nextActTimerRef.current) {
      clearTimeout(nextActTimerRef.current);
      nextActTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearSessionTimers(), [clearSessionTimers]);

  // Puxa origem única (sem co-produções) da rota oficial do Desafio dos 195
  useEffect(() => {
    let mounted = true;
    const loadWorldOrigins = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/challenge/world-195`);
        if (!mounted || !res.data?.success || !res.data?.data?.catalogMovies) return;

        const countryMetaByCode = {};
        (res.data.data.countries || []).forEach((c) => {
          if (c?.code) countryMetaByCode[String(c.code).toLowerCase()] = c;
        });

        const originLookup = {};
        res.data.data.catalogMovies.forEach((cm) => {
          if (cm?.movie_id == null) return;
          const matchedRef = (cm.coproductionCountries || []).find(
            (ref) => ref.code === cm.primaryCountryCode
          );
          const pCode = cm.primaryCountryCode ? String(cm.primaryCountryCode).toLowerCase() : null;
          const countryMeta = pCode ? countryMetaByCode[pCode] : null;
          originLookup[String(cm.movie_id)] = {
            name: cm.primaryCountryName || countryMeta?.name || null,
            code: pCode,
            iso: matchedRef?.flagCode || pCode || null,
          };
        });
        setWorldOriginMap(originLookup);
      } catch {
        // Fallback local se o servidor estiver indisponível
      }
    };
    loadWorldOrigins();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (availableYears.length === 0) return;
    if (!availableYears.includes(selectedYear)) {
      setSelectedYear(
        availableYears.includes(currentCalendarYear) ? currentCalendarYear : availableYears[0]
      );
    }
  }, [availableYears, selectedYear, currentCalendarYear]);

  const handleSelectYear = useCallback(
    (yr) => {
      clearSessionTimers();
      setFullShow({ active: false, token: 0, finished: false, transitionNote: '' });
      setActiveAct('act1');
      setAct1AbyssUnlocked(false);
      setSelectedYear(yr);
    },
    [clearSessionTimers]
  );

  const yearData = useMemo(
    () => buildYearRetrospectiveData(movies, selectedYear),
    [movies, selectedYear]
  );

  const clashData = useMemo(
    () => buildCriticsClashData(movies, selectedYear),
    [movies, selectedYear]
  );

  const dnaData = useMemo(
    () => buildYearDnaData(movies, selectedYear, worldOriginMap),
    [movies, selectedYear, worldOriginMap]
  );

  const isNaturalLocked = checkYearLocked(selectedYear, nowDate);
  const isVaultLocked = isNaturalLocked && !labUnlocked;
  const unlockedPastYears = useMemo(
    () => availableYears.filter((yr) => !checkYearLocked(yr, nowDate)),
    [availableYears, nowDate]
  );

  // Carrega dados do Ato V (Troféus, Cartas, Quimeras, Bingos, Figurinhas, XP & Ouro) para o ano desbloqueado
  const currentGuildMeta = guildMetaByYear[String(selectedYear)] || null;
  useEffect(() => {
    if (isVaultLocked) return;
    const yrKey = String(selectedYear);
    if (guildMetaByYear[yrKey]) return;

    let active = true;
    setMetaLoadingYear(yrKey);
    axios
      .get(`${API_BASE_URL}/retrospective/meta`, { params: { year: selectedYear } })
      .then((res) => {
        if (!active || !res.data?.success || !res.data?.data) return;
        setGuildMetaByYear((prev) => ({ ...prev, [yrKey]: res.data.data }));
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setMetaLoadingYear((curr) => (curr === yrKey ? null : curr));
        }
      });

    return () => {
      active = false;
    };
  }, [guildMetaByYear, isVaultLocked, selectedYear]);

  const selectActManually = useCallback(
    (actId) => {
      clearSessionTimers();
      setFullShow({ active: false, token: 0, finished: false, transitionNote: '' });
      setActiveAct(actId);
    },
    [clearSessionTimers]
  );

  const startFullSession = useCallback(() => {
    if (isVaultLocked || yearData.ratedMovies.length === 0) return;
    clearSessionTimers();
    if (soundEnabled) audioRef.current?.unlock?.();
    const nextToken = Date.now();
    setActiveAct('act1');
    setFullShow({ active: true, token: nextToken, finished: false, transitionNote: '' });
  }, [clearSessionTimers, isVaultLocked, soundEnabled, yearData.ratedMovies.length]);

  const stopFullSession = useCallback(() => {
    clearSessionTimers();
    setFullShow({ active: false, token: 0, finished: false, transitionNote: '' });
  }, [clearSessionTimers]);

  const advanceToActIndex = useCallback(
    (nextIdx) => {
      clearSessionTimers();
      if (nextIdx >= ACT_TABS.length) {
        setFullShow({ active: false, token: 0, finished: true, transitionNote: '' });
        return;
      }
      const targetTab = ACT_TABS[nextIdx];
      setActiveAct(targetTab.id);
      setFullShow((prev) => ({
        ...prev,
        active: true,
        token: prev.token + 1,
        finished: false,
        transitionNote: '',
      }));
    },
    [clearSessionTimers]
  );

  const handleActComplete = useCallback(
    (completedActId) => {
      if (!fullShowRef.current.active) return;
      const idx = ACT_TABS.findIndex((t) => t.id === completedActId);
      if (idx === -1) return;

      if (idx >= ACT_TABS.length - 1) {
        setFullShow({ active: false, token: 0, finished: true, transitionNote: '' });
        return;
      }

      const nextTab = ACT_TABS[idx + 1];
      clearSessionTimers();
      setFullShow((prev) => ({
        ...prev,
        transitionNote: `✨ ${ACT_TABS[idx].shortTitle} concluído! Entrando em ${nextTab.label}...`,
      }));

      nextActTimerRef.current = setTimeout(() => {
        if (!fullShowRef.current.active) return;
        advanceToActIndex(idx + 1);
      }, 1700);
    },
    [advanceToActIndex, clearSessionTimers]
  );

  const currentActIdx = ACT_TABS.findIndex((t) => t.id === activeAct);

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Navegador Superior da Aba Passado & Futuro */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-2 shadow-xl">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleSelectPageMode('time_machine')}
            className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
              pageMode === 'time_machine'
                ? 'border-cyan-400/75 bg-gradient-to-r from-cyan-500/25 via-sky-500/20 to-indigo-500/20 text-cyan-100 shadow-lg shadow-cyan-500/15'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span>⏳ Máquina do Tempo</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectPageMode('retro')}
            className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
              pageMode === 'retro'
                ? 'border-amber-400/70 bg-gradient-to-r from-amber-500/25 via-rose-500/20 to-purple-500/20 text-amber-100 shadow-lg shadow-amber-500/10'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span>🎞️ Retrospectiva Anual</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectPageMode('future')}
            className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
              pageMode === 'future'
                ? 'border-fuchsia-400/75 bg-gradient-to-r from-fuchsia-500/25 via-purple-500/20 to-cyan-500/20 text-fuchsia-100 shadow-lg shadow-fuchsia-500/15'
                : futureCapsuleReadyCount > 0 || futureCapsuleAlertCount > 0
                  ? 'border-fuchsia-400/55 bg-fuchsia-500/12 text-fuchsia-200 hover:bg-fuchsia-500/20'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span>🔮 Cápsula do Futuro</span>
            {futureCapsuleReadyCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-fuchsia-400 text-slate-950 text-[9.5px] font-black animate-pulse">
                🔮 {futureCapsuleReadyCount}
              </span>
            )}
            {futureCapsuleAlertCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9.5px] font-black animate-pulse">
                🎟️ {futureCapsuleAlertCount}
              </span>
            )}
          </button>
        </div>

        <span className="text-[10.5px] font-mono text-zinc-500 px-2 hidden sm:inline">
          Passado &amp; Futuro • Décadas, Cofre de 31/12 &amp; Profecias
        </span>
      </div>

      {pageMode === 'time_machine' ? (
        <React.Suspense
          fallback={
            <div className="rounded-3xl border border-cyan-500/30 bg-zinc-950/90 p-12 text-center text-xs font-mono text-zinc-400">
              ⏳ Carregando Máquina do Tempo...
            </div>
          }
        >
          <TimeMachinePage
            movies={movies}
            navbarSearchQuery={navbarSearchQuery}
            onOpenAddMovieForYear={onOpenAddMovieForYear}
          />
        </React.Suspense>
      ) : pageMode === 'future' ? (
        <React.Suspense
          fallback={
            <div className="rounded-3xl border border-fuchsia-500/30 bg-zinc-950/90 p-12 text-center text-xs font-mono text-zinc-400">
              ⏳ Carregando Cápsula do Futuro...
            </div>
          }
        >
          <FutureCapsuleTab
            onReadyCountChange={(cnt) => onFutureCapsuleReadyCountChange?.(cnt)}
            onAlertCountChange={(cnt) => onFutureCapsuleAlertCountChange?.(cnt)}
            onOpenAddMovieFromCapsule={onOpenAddMovieFromCapsule}
          />
        </React.Suspense>
      ) : (
        <>
      {/* Cabeçalho da Retrospectiva & Seletor de Temporada */}
      <section className="relative overflow-hidden rounded-3xl border border-purple-500/35 bg-gradient-to-br from-zinc-950 via-[#100816] to-amber-950/20 p-4 sm:p-6 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-rose-500/12 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border bg-purple-500/15 border-purple-400/35 text-purple-200 text-[10px] font-black uppercase tracking-widest">
              {isVaultLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-purple-300" />
                  <span>Bastidores do Arlequim • Libera em 31/12/{selectedYear}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Sessão Especial de Fim de Ano • Edição {selectedYear}</span>
                </>
              )}
            </div>
            <h2 className="text-xl sm:text-3xl font-black tracking-tight text-zinc-50 flex flex-wrap items-center gap-2.5">
              <span>Retrospectiva {selectedYear}</span>
              <span className="text-xs sm:text-sm font-bold px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-zinc-700/80 text-amber-300">
                {isVaultLocked
                  ? `🎭 ${yearData.uniqueMovies.length} filmes anotados`
                  : `🎬 ${yearData.uniqueMovies.length} filmes assistidos`}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              {isVaultLocked
                ? `O Arlequim está observando cada filme de ${selectedYear} para preparar uma grande estreia — disponível somente no dia 31 de Dezembro!`
                : `Navegue pelas sub-guias dos 5 Atos da sua temporada de ${selectedYear} — ou aperte Play para assistir tudo em ordem!`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-2 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2">
              <Film className="w-4 h-4 text-amber-400" />
              <div className="leading-tight">
                <div className="text-[9.5px] uppercase font-black tracking-wider text-zinc-500">
                  Filmes em {selectedYear}
                </div>
                <div className="text-sm font-black text-zinc-100">
                  {yearData.uniqueMovies.length} {isVaultLocked ? 'anotados' : 'únicos'}
                </div>
              </div>
            </div>

            <div className="px-3 py-2 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2">
              <Star className="w-4 h-4 text-purple-400" />
              <div className="leading-tight">
                <div className="text-[9.5px] uppercase font-black tracking-wider text-zinc-500">Sua Média</div>
                <div className="text-sm font-black text-zinc-100">
                  {isVaultLocked
                    ? '🎭 Secreta'
                    : yearData.avgUserRating > 0
                    ? yearData.avgUserRating.toFixed(3)
                    : 'N/A'}
                </div>
              </div>
            </div>

            <div className="px-3 py-2 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <div className="leading-tight">
                <div className="text-[9.5px] uppercase font-black tracking-wider text-zinc-500">Tempo de Tela</div>
                <div className="text-sm font-black text-zinc-100">
                  {isVaultLocked ? '🎭 31/12' : formatRuntime(yearData.totalRuntimeMin)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Seletor de Anos + Controles Globais (Som & Assistir Tudo em Ordem) */}
        <div className="relative mt-4 pt-3.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-500 mr-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              Temporada:
            </span>
            {availableYears.length > 0 ? (
              availableYears.map((yr) => {
                const isSelected = yr === String(selectedYear);
                const yrLocked = checkYearLocked(yr, nowDate);
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => handleSelectYear(yr)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                        : 'bg-zinc-900/90 text-zinc-400 border border-zinc-800 hover:border-amber-500/40 hover:text-zinc-100'
                    }`}
                  >
                    {yrLocked && <Lock className="w-3 h-3 opacity-80" />}
                    <span>{yr}</span>
                    {yr === currentCalendarYear && (
                      <span
                        className={`text-[9px] uppercase ${
                          isSelected ? 'text-slate-900' : 'text-amber-400'
                        }`}
                      >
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
            {!isVaultLocked && yearData.ratedMovies.length > 0 && (
              fullShow.active ? (
                <>
                  <button
                    type="button"
                    onClick={() => advanceToActIndex(currentActIdx + 1)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-indigo-400/45 text-[11px] font-black uppercase tracking-wider text-indigo-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Pular Ato</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopFullSession}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-[11px] font-black uppercase tracking-wider text-rose-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>
                      Parar Sessão ({currentActIdx + 1}/{ACT_TABS.length})
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={startFullSession}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 hover:brightness-110 text-black text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Assistir Tudo em Ordem</span>
                </button>
              )
            )}

            {labUnlocked && isNaturalLocked && (
              <button
                type="button"
                onClick={() => setLabUnlocked(false)}
                title="Prévia de teste aberta com Alt+L (clique para trancar novamente)"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-fuchsia-400/50 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 text-[11px] font-black uppercase tracking-wider text-fuchsia-200 cursor-pointer"
              >
                <span>🧪 Modo Lab (Alt+L)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-amber-500/50'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>{soundEnabled ? 'Som Ativo' : 'Mudo'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* CONTEÚDO PRINCIPAL: Cofre Lacrado OR Sub-guias dos 4 Atos */}
      {isVaultLocked ? (
        <RetroVaultLock
          selectedYear={selectedYear}
          filmsCount={yearData.uniqueMovies.length}
          unlockedPastYears={unlockedPastYears}
          onSelectYear={handleSelectYear}
        />
      ) : yearData.ratedMovies.length === 0 ? (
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
          {/* Barra de Sub-guias dos 6 Atos */}
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-2.5 flex flex-col gap-2 shadow-xl">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {ACT_TABS.map((tab, idx) => {
                const isActive = activeAct === tab.id;
                const isDoneInShow = fullShow.active && idx < currentActIdx;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectActManually(tab.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? tab.activeClass
                        : 'border-zinc-800/90 bg-zinc-900/70 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="text-xs font-black tracking-tight truncate">
                      {tab.label}
                    </span>
                    <span className="text-[10px] font-mono opacity-80 shrink-0">
                      {isActive && fullShow.active ? '▶' : isDoneInShow ? '✓' : `${idx + 1}/${ACT_TABS.length}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Banner de status da Sessão Contínua */}
            {fullShow.active && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-200 font-bold">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  <span>
                    {fullShow.transitionNote ||
                      `Sessão Contínua ativa — exibindo ${ACT_TABS[currentActIdx]?.label} (avança automaticamente ao terminar)`}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-amber-300">
                  Ato {currentActIdx + 1} de {ACT_TABS.length}
                </span>
              </div>
            )}

            {!fullShow.active && fullShow.finished && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100">
                <span className="font-bold">
                  🎉 Sessão Completa de {selectedYear} finalizada! Clique em qualquer sub-guia acima para rever com calma.
                </span>
                <button
                  type="button"
                  onClick={startFullSession}
                  className="text-[11px] font-black uppercase tracking-wider text-emerald-200 hover:text-white cursor-pointer"
                >
                  Reassistir tudo ↻
                </button>
              </div>
            )}
          </div>

          {/* Conteúdo da Sub-guia Ativa */}
          {activeAct === 'act1' && (
            <div className="flex flex-col gap-5">
              <RetroWallStage
                mode="duel"
                selectedYear={selectedYear}
                yearData={yearData}
                soundEnabled={soundEnabled}
                audioEngine={audioRef.current}
                autoStartToken={fullShow.active ? fullShow.token : 0}
                onRevealChange={setAct1AbyssUnlocked}
                onSequenceComplete={() => handleActComplete('act1')}
              />
              <RetroAbyssCard
                selectedYear={selectedYear}
                abyss={yearData.abyss}
                unlocked={act1AbyssUnlocked}
              />
            </div>
          )}

          {activeAct === 'act2' && (
            <RetroAct2BobinaStage
              movies={movies}
              selectedYear={selectedYear}
              soundEnabled={soundEnabled}
              audioEngine={audioRef.current}
              autoStartToken={fullShow.active ? fullShow.token : 0}
              onSequenceComplete={() => handleActComplete('act2')}
            />
          )}

          {activeAct === 'act3' && (
            <RetroAct3RadarStage
              clashData={clashData}
              selectedYear={selectedYear}
              soundEnabled={soundEnabled}
              audioEngine={audioRef.current}
              autoStartToken={fullShow.active ? fullShow.token : 0}
              onSequenceComplete={() => handleActComplete('act3')}
            />
          )}

          {activeAct === 'act4' && (
            <RetroAct4AwardsStage
              dnaData={dnaData}
              selectedYear={selectedYear}
              soundEnabled={soundEnabled}
              audioEngine={audioRef.current}
              autoStartToken={fullShow.active ? fullShow.token : 0}
              onSequenceComplete={() => handleActComplete('act4')}
            />
          )}

          {activeAct === 'act5' && (
            <RetroAct5ConstellationStage
              metaData={currentGuildMeta}
              loading={metaLoadingYear === String(selectedYear)}
              selectedYear={selectedYear}
              moviesCount={yearData.uniqueMovies.length}
              hasCurrentYear={availableYears.includes(currentCalendarYear)}
              currentCalendarYear={currentCalendarYear}
              onSelectYear={handleSelectYear}
              soundEnabled={soundEnabled}
              audioEngine={audioRef.current}
              autoStartToken={fullShow.active ? fullShow.token : 0}
              onSequenceComplete={() => handleActComplete('act5')}
            />
          )}

          {activeAct === 'act6' && (
            <RetroAct6ShareStage
              selectedYear={selectedYear}
              yearData={yearData}
              dnaData={dnaData}
              metaData={currentGuildMeta}
              soundEnabled={soundEnabled}
              audioEngine={audioRef.current}
              autoStartToken={fullShow.active ? fullShow.token : 0}
              onSequenceComplete={() => handleActComplete('act6')}
            />
          )}

          {/* Navegação rápida entre sub-guias no rodapé */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={currentActIdx <= 0}
              onClick={() => selectActManually(ACT_TABS[currentActIdx - 1]?.id)}
              className="px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-900 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{currentActIdx > 0 ? ACT_TABS[currentActIdx - 1].label : 'Início'}</span>
            </button>

            <button
              type="button"
              disabled={currentActIdx >= ACT_TABS.length - 1}
              onClick={() => selectActManually(ACT_TABS[currentActIdx + 1]?.id)}
              className="px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-900 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                {currentActIdx < ACT_TABS.length - 1 ? ACT_TABS[currentActIdx + 1].label : 'Fim da Sessão'}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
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
