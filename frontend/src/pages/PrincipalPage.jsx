import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  Flame,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';
import PrincipalQuickHud from '../components/principal/PrincipalQuickHud';
import StreamingHeroStage from '../components/principal/StreamingHeroStage';
import StreamingMoodBar from '../components/principal/StreamingMoodBar';
import StreamingCarouselRow from '../components/principal/StreamingCarouselRow';
import StreamingBirthdaySection from '../components/principal/StreamingBirthdaySection';
import StreamingMovieDetailModal from '../components/principal/StreamingMovieDetailModal';

const TrophiesPage = React.lazy(() => import('./TrophiesPage'));
const WalkOfFamePage = React.lazy(() => import('./WalkOfFamePage'));
const WorldChallengePage = React.lazy(() => import('../components/WorldChallengePage'));
const StudioBoulevardPage = React.lazy(() => import('./StudioBoulevardPage'));
const PhysicalShelfPage = React.lazy(() => import('./PhysicalShelfPage'));

const PRINCIPAL_TABS = [
  { id: 'overview', label: '🎬 Saguão Streaming', activeCls: 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20' },
  { id: 'trophies', label: '🏆 Troféus', activeCls: 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25' },
  { id: 'walk_of_fame', label: '📖 Álbum da Fama', activeCls: 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md shadow-amber-400/25' },
  { id: 'challenge', label: '🌍 Desafio 195', activeCls: 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25' },
  { id: 'studio_boulevard', label: '🎭 Boulevard', activeCls: 'bg-red-500 text-white shadow-md shadow-red-500/25' },
  { id: 'physical_shelf', label: '💿 Estante Física', activeCls: 'bg-sky-400 text-slate-950 shadow-md shadow-sky-400/25' },
];

export default function PrincipalPage({
  movies = [],
  xpStatus = null,
  activeSubTab = 'overview',
  onSubTabChange = () => {},
  onNavigateTab = () => {},
  onAddMovie = () => {},
  onOpenMovieFormPrefilled = null,
  onEditCatalogMovie = null,

  // Props das alas integradas
  walkOfFameRefreshKey = 0,
  walkOfFameScope = 'actors',
  onWalkOfFameScopeChange = () => {},
  onWalkOfFamePacksChanged = () => {},
  walkOfFamePackCount = 0,
  guildReadyCount = 0,
  futureCapsuleReadyCount = 0,
  futureCapsuleAlertCount = 0,
  physicalShelfPendingCount = 0,
  onOpenAddMovieForCountry = () => {},
  onOpenAddMovieForStar = () => {},
}) {
  const [feedData, setFeedData] = useState(null);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [refreshingFeed, setRefreshingFeed] = useState(false);
  const [activeMood, setActiveMood] = useState('all');
  const [activeHoverKey, setActiveHoverKey] = useState(null);
  const [detailMovie, setDetailMovie] = useState(null);
  const hasLoadedFeedRef = useRef(false);

  const includeLab = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';
    } catch {
      return false;
    }
  }, []);

  const fetchPrincipalFeed = useCallback(
    async ({ refreshTaste = false, silent = false } = {}) => {
      if (refreshTaste) setRefreshingFeed(true);
      else if (!silent) setLoadingFeed(true);

      try {
        const res = await axios.get(`${API_BASE_URL}/streaming/principal-feed`, {
          params: {
            refreshTaste: refreshTaste ? '1' : '0',
            includeLab: includeLab ? '1' : '0',
          },
          timeout: 18000,
        });
        if (res.data?.success && res.data?.data) {
          hasLoadedFeedRef.current = true;
          setFeedData(res.data.data);
        }
      } catch {
        // Fallback silencioso caso backend esteja offline
      } finally {
        setLoadingFeed(false);
        setRefreshingFeed(false);
      }
    },
    [includeLab]
  );

  useEffect(() => {
    if (activeSubTab !== 'overview') return;
    fetchPrincipalFeed({ silent: hasLoadedFeedRef.current });
  }, [activeSubTab, movies.length, fetchPrincipalFeed]);

  // Atualiza automaticamente se outros módulos do site sofrerem alterações
  useEffect(() => {
    const onModuleSync = () => {
      if (activeSubTab === 'overview') {
        fetchPrincipalFeed({ silent: true });
      }
    };
    const events = [
      'cine-future-capsules-sync',
      'cine-secret-draw-sync',
      'cine-chimera-sync',
      'cine-observatory-sync',
      'cine-bingo-sync',
    ];
    events.forEach((ev) => window.addEventListener(ev, onModuleSync));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onModuleSync));
    };
  }, [activeSubTab, fetchPrincipalFeed]);

  const effectiveFeed = useMemo(
    () =>
      feedData || {
        heroSlides: [],
        watchNextRows: [],
        birthdayCelebrations: [],
        tasteProfile: null,
      },
    [feedData]
  );

  const filteredWatchNextRows = useMemo(() => {
    const rows = effectiveFeed?.watchNextRows || [];
    if (activeMood === 'all') return rows;
    return rows.filter((r) => Array.isArray(r.moodTags) && r.moodTags.includes(activeMood));
  }, [effectiveFeed, activeMood]);

  // Separa Cofre • Cápsula do Passado para garantir que ela fique SEMPRE por último na Principal
  const primaryWatchRows = useMemo(
    () => filteredWatchNextRows.filter((r) => r.id !== 'cofre_capsula'),
    [filteredWatchNextRows]
  );

  const capsuleWatchRow = useMemo(
    () => filteredWatchNextRows.find((r) => r.id === 'cofre_capsula') || null,
    [filteredWatchNextRows]
  );

  const birthdayCelebrations = useMemo(
    () => effectiveFeed?.birthdayCelebrations || [],
    [effectiveFeed]
  );

  const showBirthdaySection =
    (activeMood === 'all' || activeMood === 'missions') && birthdayCelebrations.length > 0;

  const handleRegisterFromStreaming = useCallback(
    (item) => {
      if (onOpenMovieFormPrefilled) {
        onOpenMovieFormPrefilled(item);
        return;
      }
      onAddMovie();
    },
    [onOpenMovieFormPrefilled, onAddMovie]
  );

  const handleEditFromStreaming = useCallback(
    (item) => {
      if (onEditCatalogMovie) {
        onEditCatalogMovie(item);
        return;
      }
      onNavigateTab('catalog', 'movies');
    },
    [onEditCatalogMovie, onNavigateTab]
  );

  const handleRoulettePick = useCallback(() => {
    const rowsPool =
      filteredWatchNextRows.length > 0 ? filteredWatchNextRows : effectiveFeed?.watchNextRows || [];
    const birthdayPool = birthdayCelebrations.flatMap((p) => p.items || []);
    const combinedPool = [...rowsPool.flatMap((r) => r.items || []), ...birthdayPool];
    const unlockedPool = combinedPool.filter((it) => !it.capsuleLocked);
    const candidates = unlockedPool.length > 0 ? unlockedPool : combinedPool;
    if (candidates.length === 0) return;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setActiveHoverKey(null);
    setDetailMovie(picked);
  }, [filteredWatchNextRows, effectiveFeed, birthdayCelebrations]);

  const pendingCoprodCount = Number(
    xpStatus?.sources?.countries?.pendingCoproductionsCount || 0
  );

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Sub-navegação limpa das alas da Principal */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-2 shadow-xl">
        <div className="flex items-center gap-1.5 flex-wrap">
          {PRINCIPAL_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            const packBadge = tab.id === 'walk_of_fame' && walkOfFamePackCount > 0 ? walkOfFamePackCount : 0;
            const coprodBadge = tab.id === 'challenge' && pendingCoprodCount > 0 ? pendingCoprodCount : 0;
            const shelfBadge = tab.id === 'physical_shelf' && physicalShelfPendingCount > 0 ? physicalShelfPendingCount : 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSubTabChange(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? tab.activeCls
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80 border border-transparent'
                }`}
              >
                <span>{tab.label}</span>
                {packBadge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black animate-pulse">
                    🎁 {packBadge}
                  </span>
                )}
                {coprodBadge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black animate-pulse">
                    ⚠️ {coprodBadge}
                  </span>
                )}
                {shelfBadge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-sky-400 text-slate-950 text-[9px] font-black animate-pulse">
                    💿 {shelfBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <span className="text-[10.5px] font-mono text-zinc-500 px-2 hidden lg:inline">
          Streaming Pessoal • Destaques, Missões &amp; Descobertas
        </span>
      </div>

      {/* VISÃO GERAL — STREAMING DO SEU CINEMA */}
      {activeSubTab === 'overview' && (
        <div className="flex flex-col gap-6">
          {/* HUD Compacto (Nível RPG, Alertas e Ações) */}
          <PrincipalQuickHud
            moviesCount={movies.length}
            xpStatus={xpStatus}
            walkOfFamePackCount={walkOfFamePackCount}
            pendingCoprodCount={pendingCoprodCount}
            guildReadyCount={guildReadyCount}
            futureCapsuleReadyCount={futureCapsuleReadyCount}
            futureCapsuleAlertCount={futureCapsuleAlertCount}
            physicalShelfPendingCount={physicalShelfPendingCount}
            refreshingFeed={refreshingFeed}
            onRefreshFeed={() => fetchPrincipalFeed({ refreshTaste: true })}
            onAddMovie={onAddMovie}
            onNavigateTab={onNavigateTab}
            onSubTabChange={onSubTabChange}
          />

          {/* Destaque Principal com Trailers */}
          {loadingFeed && !feedData ? (
            <div className="h-[380px] rounded-3xl border border-white/10 bg-zinc-900/40 animate-pulse flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-7 h-7 text-amber-400 animate-spin" />
              <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                Montando seu Streaming Personalizado...
              </span>
            </div>
          ) : (
            <StreamingHeroStage
              slides={effectiveFeed?.heroSlides || []}
              includeLab={includeLab}
              onOpenDetail={(mv) => {
                setActiveHoverKey(null);
                setDetailMovie(mv);
              }}
              onRegisterMovie={handleRegisterFromStreaming}
              onEditMovie={handleEditFromStreaming}
              onNavigateTab={onNavigateTab}
            />
          )}

          {/* O QUE ASSISTIR HOJE */}
          <div className="flex flex-col gap-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-300">
                  <Flame className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-white">
                    O Que Assistir Hoje
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Mix de missões (Sessão Secreta, Quimera, Constelação), Filmes do Brasil, País Inédito, Ano Inédito, Distribuidora Aleatória, Aniversariantes do Álbum &amp; Cofre do Passado
                  </p>
                </div>
              </div>
            </div>

            <StreamingMoodBar
              activeMood={activeMood}
              onSelectMood={setActiveMood}
              tasteProfile={effectiveFeed?.tasteProfile}
              onPickRoulette={handleRoulettePick}
            />

            {primaryWatchRows.length > 0 && (
              <div className="flex flex-col gap-6">
                {primaryWatchRows.map((row) => (
                  <StreamingCarouselRow
                    key={row.id}
                    row={row}
                    activeHoverKey={activeHoverKey}
                    onSetActiveHoverKey={setActiveHoverKey}
                    includeLab={includeLab}
                    onOpenDetail={(mv) => {
                      setActiveHoverKey(null);
                      setDetailMovie(mv);
                    }}
                    onRegisterMovie={handleRegisterFromStreaming}
                    onEditMovie={handleEditFromStreaming}
                    onNavigateTab={onNavigateTab}
                  />
                ))}
              </div>
            )}

            {/* Aniversariantes Individuais do Álbum da Fama (Ator, Diretor, Dublador, Compositor) */}
            {showBirthdaySection && (
              <StreamingBirthdaySection
                celebrations={birthdayCelebrations}
                activeHoverKey={activeHoverKey}
                onSetActiveHoverKey={setActiveHoverKey}
                includeLab={includeLab}
                onOpenDetail={(mv) => {
                  setActiveHoverKey(null);
                  setDetailMovie(mv);
                }}
                onRegisterMovie={handleRegisterFromStreaming}
                onEditMovie={handleEditFromStreaming}
                onNavigateTab={onNavigateTab}
                onOpenAlbum={(person) => {
                  const scope =
                    person.kind === 'director'
                      ? 'directors'
                      : person.kind === 'dublador'
                        ? 'dubladores'
                        : person.kind === 'composer'
                          ? 'composers'
                          : 'actors';
                  onWalkOfFameScopeChange(scope);
                  onSubTabChange('walk_of_fame');
                }}
              />
            )}

            {/* Cofre • Cápsula do Passado SEMPRE como a última fileira da tela Principal */}
            {capsuleWatchRow && (
              <StreamingCarouselRow
                key={capsuleWatchRow.id}
                row={capsuleWatchRow}
                activeHoverKey={activeHoverKey}
                onSetActiveHoverKey={setActiveHoverKey}
                includeLab={includeLab}
                onOpenDetail={(mv) => {
                  setActiveHoverKey(null);
                  setDetailMovie(mv);
                }}
                onRegisterMovie={handleRegisterFromStreaming}
                onEditMovie={handleEditFromStreaming}
                onNavigateTab={onNavigateTab}
              />
            )}

            {primaryWatchRows.length === 0 && !capsuleWatchRow && !showBirthdaySection && (
              <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/60 p-6 text-center flex flex-col items-center gap-2">
                <Sparkles className="w-5 h-5 text-zinc-500" />
                <p className="text-xs text-zinc-400">
                  Nenhuma fileira encontrada para esse filtro no momento.
                </p>
                {activeMood !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveMood('all')}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer"
                  >
                    Mostrar Tudo
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ALAS INTEGRADAS NA PRINCIPAL */}
      {activeSubTab !== 'overview' && (
        <Suspense
          fallback={
            <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-7 h-7 text-amber-400 animate-spin" />
              <span className="text-zinc-500 text-xs font-black uppercase tracking-widest">
                Carregando ala da Principal...
              </span>
            </div>
          }
        >
          {activeSubTab === 'trophies' ? (
            <TrophiesPage
              movies={movies}
              onOpenWalkOfFame={() => onSubTabChange('walk_of_fame')}
            />
          ) : activeSubTab === 'walk_of_fame' ? (
            <WalkOfFamePage
              key={walkOfFameRefreshKey}
              initialScope={walkOfFameScope}
              onScopeChange={onWalkOfFameScopeChange}
              onPacksChanged={onWalkOfFamePacksChanged}
              onOpenAddMovieForStar={onOpenAddMovieForStar}
            />
          ) : activeSubTab === 'challenge' ? (
            <WorldChallengePage
              movies={movies}
              onOpenAddMovieForCountry={onOpenAddMovieForCountry}
            />
          ) : activeSubTab === 'physical_shelf' ? (
            <PhysicalShelfPage
              movies={movies}
              onOpenMovieFormPrefilled={onOpenMovieFormPrefilled}
              onEditCatalogMovie={onEditCatalogMovie}
              onNavigateTab={onNavigateTab}
            />
          ) : (
            <StudioBoulevardPage movies={movies} />
          )}
        </Suspense>
      )}

      {/* MODAL DETALHADO (TRAILER SOMENTE AO ABRIR A FICHA, EXCETO NO COFRE) */}
      <StreamingMovieDetailModal
        item={detailMovie}
        includeLab={includeLab}
        onClose={() => setDetailMovie(null)}
        onRegisterMovie={handleRegisterFromStreaming}
        onEditMovie={handleEditFromStreaming}
        onNavigateTab={onNavigateTab}
      />
    </div>
  );
}
