import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import {
  FlaskConical,
  ChevronDown,
  DoorOpen,
  LayoutGrid,
  Maximize2,
  Shuffle,
  ScanLine,
  Type,
  Database,
  SlidersHorizontal,
  Clapperboard,
  RefreshCw,
} from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';
import StudioFacade from '../components/studioBoulevard/StudioFacade';
import StudioHallModal from '../components/studioBoulevard/StudioHallModal';
import {
  STUDIOS,
  STUDIO_LEVELS,
  getStudioLevel,
  getStudioMovies,
} from '../components/studioBoulevard/studioBoulevardConfig';
import '../components/studioBoulevard/studioBoulevard.css';

const LAB_STORAGE_KEY = 'studio_boulevard_lab_v1';
const LONG_TEST_TITLE = 'A Noite Sangrenta do Mascarado que Voltou da Casa Assombrada no Fim da Rua';

const DEFAULT_LAB = {
  dataMode: 'real', // real | sim
  simCount: 6,
  viewMode: 'featured', // featured | grid
  featuredWidth: 560,
  gridCols: 3,
  compareLevels: true,
  debug: false,
  longTitle: false,
  openHallOnEnter: true,
  labOpen: true,
};

function loadLab() {
  try {
    const raw = localStorage.getItem(LAB_STORAGE_KEY);
    return raw ? { ...DEFAULT_LAB, ...JSON.parse(raw) } : DEFAULT_LAB;
  } catch {
    return DEFAULT_LAB;
  }
}

export default function StudioBoulevardPage({ movies = [] }) {
  const studio = STUDIOS[0]; // Fase 1: apenas Blumhouse
  const [lab, setLab] = useState(loadLab);
  const [doorSignal, setDoorSignal] = useState(0);
  const [posterOffset, setPosterOffset] = useState(0);
  const [hall, setHall] = useState(null); // { level }
  const [showcase, setShowcase] = useState({ watchlist: [], suggestions: [] });
  const [showcaseLoading, setShowcaseLoading] = useState(true);
  const [showcaseError, setShowcaseError] = useState('');

  const patchLab = useCallback((patch) => setLab((prev) => ({ ...prev, ...patch })), []);
  useEffect(() => {
    try {
      localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(lab));
    } catch {
      // ignore
    }
  }, [lab]);

  const studioMovies = useMemo(() => getStudioMovies(studio, movies), [studio, movies]);
  const realCount = studioMovies.length;
  const effectiveCount = lab.dataMode === 'sim' ? lab.simCount : realCount;
  const level = getStudioLevel(studio, effectiveCount);
  const avgRating = useMemo(() => {
    const rated = studioMovies.filter((m) => Number(m.user_rating) > 0);
    return rated.length ? rated.reduce((s, m) => s + Number(m.user_rating), 0) / rated.length : 0;
  }, [studioMovies]);

  const fetchShowcase = useCallback(async () => {
    setShowcaseLoading(true);
    setShowcaseError('');
    try {
      const res = await axios.get(`${API_BASE_URL}/studio-boulevard/showcase`, {
        params: {
          companyIds: (studio.tmdbCompanyIds || []).join(','),
          match: studio.tmdbMatch || studio.name,
          limit: 12,
        },
      });
      setShowcase(res.data?.data || { watchlist: [], suggestions: [] });
    } catch (err) {
      setShowcaseError(err?.response?.data?.error || err.message || 'Falha ao buscar vitrines');
    } finally {
      setShowcaseLoading(false);
    }
  }, [studio]);
  useEffect(() => {
    fetchShowcase();
  }, [fetchShowcase]);

  const upcoming = useMemo(
    () => [...(showcase.watchlist || []), ...(showcase.suggestions || [])],
    [showcase]
  );
  const postersAt = useCallback(
    (offset) => {
      if (!upcoming.length) return [];
      const n = upcoming.length;
      const a = upcoming[offset % n];
      const b = n > 1 ? upcoming[(offset + 1) % n] : null;
      return [a, b].filter(Boolean);
    },
    [upcoming]
  );

  const realTop = studioMovies[0] || null;
  const topMovie = lab.longTitle ? { title: LONG_TEST_TITLE, user_rating: realTop?.user_rating || 9.5 } : realTop;

  const thresholds = studio.levelThresholds;
  const nextThreshold = thresholds[level] ?? null;
  const prevThreshold = thresholds[level - 1] ?? 0;
  const progress = nextThreshold
    ? Math.min(100, ((effectiveCount - prevThreshold) / (nextThreshold - prevThreshold)) * 100)
    : 100;

  const setLevelDirect = (lv) => patchLab({ dataMode: 'sim', simCount: thresholds[lv - 1] });
  const openHall = useCallback((lv) => setHall({ level: lv }), []);

  const gridCards = useMemo(() => {
    const count = Math.max(lab.gridCols, 4);
    return Array.from({ length: count }, (_, i) => ({
      key: i,
      level: lab.compareLevels ? (i % 4) + 1 : level,
    }));
  }, [lab.gridCols, lab.compareLevels, level]);

  return (
    <div className="relative flex flex-col gap-6">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-zinc-800/80 pb-4 px-1">
        <div>
          <div className="flex items-center gap-2.5">
            <Clapperboard className="w-5 h-5 text-red-400" />
            <h2 className="text-base sm:text-xl font-black uppercase tracking-widest text-zinc-100">
              Boulevard dos Estúdios
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
              <FlaskConical className="w-3 h-3" /> Laboratório · Fase 1
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 max-w-2xl">
            Cada produtora vira um cinema em cartaz: o letreiro exibe seu filme mais bem avaliado do estúdio, as
            vitrines mostram o que você ainda não viu, e a porta leva ao salão com toda a filmografia assistida.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300">
            {studio.name}: <b className="text-zinc-100">{realCount}</b> assistidos
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300">
            Média <b className="text-purple-300">{avgRating ? avgRating.toFixed(2) : '—'}</b>
          </span>
        </div>
      </div>

      {/* Palco */}
      {lab.viewMode === 'featured' ? (
        <div className="flex flex-col items-center">
          <div className="w-full" style={{ maxWidth: `${lab.featuredWidth}px` }}>
            <StudioFacade
              studio={studio}
              level={level}
              topMovie={topMovie}
              posters={postersAt(posterOffset)}
              debug={lab.debug}
              doorSignal={doorSignal}
              openHallOnEnter={lab.openHallOnEnter}
              onEnter={() => openHall(level)}
            />
            <FacadeCaption
              studio={studio}
              level={level}
              count={effectiveCount}
              simulated={lab.dataMode === 'sim'}
              progress={progress}
              nextThreshold={nextThreshold}
            />
          </div>
        </div>
      ) : (
        <div
          className="grid gap-4 sm:gap-6"
          style={{ gridTemplateColumns: `repeat(${lab.gridCols}, minmax(0, 1fr))` }}
        >
          {gridCards.map((card, i) => (
            <div
              key={card.key}
              className="rounded-2xl border border-zinc-900 bg-gradient-to-b from-zinc-950 to-black/60 overflow-hidden"
            >
              <StudioFacade
                studio={studio}
                level={card.level}
                topMovie={topMovie}
                posters={postersAt(posterOffset + i * 2)}
                debug={lab.debug}
                doorSignal={i === 0 ? doorSignal : 0}
                openHallOnEnter={lab.openHallOnEnter}
                onEnter={() => openHall(card.level)}
                showHint={lab.gridCols <= 3}
              />
              <div className="px-3 pb-3 -mt-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-zinc-200 truncate">
                  {studio.name}
                </span>
                <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                  {lab.compareLevels ? `Nível ${card.level}` : i === 0 ? 'Real' : 'Clone de teste'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Painel do Laboratório */}
      <LabPanel
        lab={lab}
        patchLab={patchLab}
        level={level}
        realCount={realCount}
        thresholds={thresholds}
        onSetLevel={setLevelDirect}
        onTestDoor={() => setDoorSignal((s) => s + 1)}
        onShufflePosters={() => setPosterOffset((o) => o + 2)}
        onReloadShowcase={fetchShowcase}
        showcaseInfo={{
          loading: showcaseLoading,
          error: showcaseError,
          watchlist: showcase.watchlist?.length || 0,
          suggestions: showcase.suggestions?.length || 0,
        }}
      />

      {hall &&
        createPortal(
          <StudioHallModal
            studio={studio}
            movies={studioMovies}
            level={hall.level}
            upcoming={upcoming}
            onClose={() => setHall(null)}
          />,
          document.body
        )}
    </div>
  );
}

function FacadeCaption({ studio, level, count, simulated, progress, nextThreshold }) {
  const meta = STUDIO_LEVELS[level - 1];
  return (
    <div className="mt-1 px-2 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-black uppercase tracking-widest text-zinc-100">{studio.fullName}</div>
          <div className="text-[11px] text-zinc-500">{studio.tagline}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] font-black uppercase tracking-widest text-red-300">
            {meta.short} · {meta.label}
          </div>
          <div className="text-[11px] text-zinc-400">
            {count} filme{count === 1 ? '' : 's'}
            {simulated && <span className="ml-1 text-emerald-400">(simulado)</span>}
          </div>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden" title={meta.description}>
        <div
          className="h-full rounded-full bg-gradient-to-r from-red-700 via-red-500 to-amber-400 transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-[10px] text-zinc-500 text-right">
        {nextThreshold ? `Próximo nível com ${nextThreshold} filmes` : 'Nível máximo alcançado'}
      </div>
    </div>
  );
}

function LabButton({ active, onClick, children, title }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer ${
        active
          ? 'bg-emerald-400 text-slate-950 border-emerald-300'
          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-100 hover:border-zinc-600'
      }`}
    >
      {children}
    </button>
  );
}

function LabToggle({ checked, onChange, icon, children }) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300 cursor-pointer select-none">
      <span className="flex items-center gap-1.5">
        {icon}
        {children}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-emerald-400 w-3.5 h-3.5 cursor-pointer"
      />
    </label>
  );
}

function LabPanel({
  lab,
  patchLab,
  level,
  realCount,
  thresholds,
  onSetLevel,
  onTestDoor,
  onShufflePosters,
  onReloadShowcase,
  showcaseInfo,
}) {
  return (
    <div className="fixed right-3 bottom-3 z-[95] w-[min(300px,calc(100vw-1.5rem))]">
      <div className="rounded-2xl border border-emerald-500/25 bg-zinc-950/92 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.6)] overflow-hidden">
        <button
          type="button"
          onClick={() => patchLab({ labOpen: !lab.labOpen })}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300 hover:bg-emerald-500/5 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" /> Laboratório · Nível {level}
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${lab.labOpen ? '' : 'rotate-180'}`} />
        </button>

        {lab.labOpen && (
          <div className="px-3 pb-3 flex flex-col gap-3 max-h-[70vh] overflow-y-auto">
            {/* Dados */}
            <section className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-500">
                <Database className="w-3 h-3" /> Fonte de dados
              </div>
              <div className="flex gap-1.5">
                <LabButton active={lab.dataMode === 'real'} onClick={() => patchLab({ dataMode: 'real' })}>
                  Reais ({realCount})
                </LabButton>
                <LabButton active={lab.dataMode === 'sim'} onClick={() => patchLab({ dataMode: 'sim' })}>
                  Simulação
                </LabButton>
              </div>
              <div className={lab.dataMode === 'sim' ? '' : 'opacity-40 pointer-events-none'}>
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3" /> Filmes assistidos
                  </span>
                  <b className="text-zinc-100">{lab.simCount}</b>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={lab.simCount}
                  onChange={(e) => patchLab({ simCount: Number(e.target.value) })}
                  className="w-full accent-red-500 cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((lv) => (
                  <LabButton
                    key={lv}
                    active={level === lv}
                    onClick={() => onSetLevel(lv)}
                    title={`${STUDIO_LEVELS[lv - 1].label} (a partir de ${thresholds[lv - 1]} filmes)`}
                  >
                    N{lv}
                  </LabButton>
                ))}
              </div>
              <div className="text-[10px] text-zinc-500 leading-snug">
                {STUDIO_LEVELS[level - 1].label}: {STUDIO_LEVELS[level - 1].description}
              </div>
            </section>

            {/* Porta */}
            <section className="flex flex-col gap-2 border-t border-zinc-900 pt-3">
              <button
                type="button"
                onClick={onTestDoor}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-red-700 to-amber-600 text-white text-[11px] font-black uppercase tracking-wider hover:brightness-110 cursor-pointer"
              >
                <DoorOpen className="w-4 h-4" /> Testar abertura da porta
              </button>
              <LabToggle
                checked={lab.openHallOnEnter}
                onChange={(v) => patchLab({ openHallOnEnter: v })}
                icon={<Clapperboard className="w-3 h-3 text-zinc-500" />}
              >
                Abrir o salão após a porta
              </LabToggle>
            </section>

            {/* Visualização */}
            <section className="flex flex-col gap-2 border-t border-zinc-900 pt-3">
              <div className="flex gap-1.5">
                <LabButton active={lab.viewMode === 'featured'} onClick={() => patchLab({ viewMode: 'featured' })}>
                  <span className="inline-flex items-center gap-1"><Maximize2 className="w-3 h-3" /> Destaque</span>
                </LabButton>
                <LabButton active={lab.viewMode === 'grid'} onClick={() => patchLab({ viewMode: 'grid' })}>
                  <span className="inline-flex items-center gap-1"><LayoutGrid className="w-3 h-3" /> Grade</span>
                </LabButton>
              </div>
              {lab.viewMode === 'featured' ? (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>Largura do card</span>
                    <b className="text-zinc-100">{lab.featuredWidth}px</b>
                  </div>
                  <input
                    type="range"
                    min={320}
                    max={1000}
                    step={10}
                    value={lab.featuredWidth}
                    onChange={(e) => patchLab({ featuredWidth: Number(e.target.value) })}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <span className="mr-1">Colunas</span>
                    {[2, 3, 4, 5].map((c) => (
                      <LabButton key={c} active={lab.gridCols === c} onClick={() => patchLab({ gridCols: c })}>
                        {c}
                      </LabButton>
                    ))}
                  </div>
                  <LabToggle
                    checked={lab.compareLevels}
                    onChange={(v) => patchLab({ compareLevels: v })}
                    icon={<LayoutGrid className="w-3 h-3 text-zinc-500" />}
                  >
                    Comparar níveis 1–4 lado a lado
                  </LabToggle>
                </>
              )}
            </section>

            {/* Encaixe */}
            <section className="flex flex-col gap-2 border-t border-zinc-900 pt-3">
              <LabToggle
                checked={lab.debug}
                onChange={(v) => patchLab({ debug: v })}
                icon={<ScanLine className="w-3 h-3 text-zinc-500" />}
              >
                Contornar áreas de encaixe
              </LabToggle>
              <LabToggle
                checked={lab.longTitle}
                onChange={(v) => patchLab({ longTitle: v })}
                icon={<Type className="w-3 h-3 text-zinc-500" />}
              >
                Título longo (testar rolagem)
              </LabToggle>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={onShufflePosters}
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-[10px] font-black uppercase tracking-wider text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" /> Trocar vitrines
                </button>
                <button
                  type="button"
                  onClick={onReloadShowcase}
                  title="Recarregar vitrines"
                  className="px-2 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${showcaseInfo.loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="text-[10px] text-zinc-500 leading-snug">
                {showcaseInfo.loading
                  ? 'Buscando filmes para as vitrines…'
                  : showcaseInfo.error
                  ? `Vitrines indisponíveis: ${showcaseInfo.error}`
                  : `Vitrines: ${showcaseInfo.watchlist} da sua lista · ${showcaseInfo.suggestions} sugestões TMDB`}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
