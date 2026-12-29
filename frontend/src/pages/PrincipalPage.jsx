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
import { getStreamingPinKey } from '../components/principal/streamingHelpers';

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
  const [feedError, setFeedError] = useState(null);
  const [activeMood, setActiveMood] = useState('all');
  const [activeHoverKey, setActiveHoverKey] = useState(null);
  const [detailMovie, setDetailMovie] = useState(null);
  const [pinningKeys, setPinningKeys] = useState(() => new Set());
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
      if (!silent) setFeedError(null);

      try {
        const res = await axios.get(`${API_BASE_URL}/streaming/principal-feed`, {
          params: {
            refreshTaste: refreshTaste ? '1' : '0',
            includeLab: includeLab ? '1' : '0',
          },
          timeout: 45000,
        });
        if (res.data?.success && res.data?.data) {
          hasLoadedFeedRef.current = true;
          setFeedData(res.data.data);
          setFeedError(null);
        }
      } catch (err) {
        if (!silent) {
          setFeedError(err?.message || 'Não foi possível carregar toda a programação agora.');
        }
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
      'cine-physical-shelf-sync',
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
    if (activeMood === 'pinned') {
      return rows
        .map((r) => {
          const pinnedInRow = (r.items || []).filter((it) => Boolean(it?.isPinned));
          if (pinnedInRow.length === 0) return null;
          return r.id === 'assistir_hoje_mix'
            ? {
                ...r,
                title: 'Fixados • Para Ver Depois',
                subtitle: 'Filmes que você fixou no topo de Assistir Hoje • Mix do Seu Universo',
                icon: '📌',
                accent: 'amber',
                items: pinnedInRow,
              }
            : { ...r, items: pinnedInRow };
        })
        .filter(Boolean);
    }
    return rows.filter((r) => Array.isArray(r.moodTags) && r.moodTags.includes(activeMood));
  }, [effectiveFeed, activeMood]);

  // Separa blocos para manter ordem: Mix (c/ Fixados no topo) -> Álbum da Fama -> Meu DNA -> Demais Descobertas
  const topQueueRows = useMemo(
    () => filteredWatchNextRows.filter((r) => r.id === 'assistir_hoje_mix'),
    [filteredWatchNextRows]
  );

  const middleDiscoveryRows = useMemo(
    () => filteredWatchNextRows.filter((r) => r.id !== 'assistir_hoje_mix'),
    [filteredWatchNextRows]
  );

  const birthdayCelebrations = useMemo(
    () => effectiveFeed?.birthdayCelebrations || [],
    [effectiveFeed]
  );

  const showBirthdaySection =
    (activeMood === 'all' || activeMood === 'missions') && birthdayCelebrations.length > 0;

  const renderCarouselRow = (row) => (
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
      onTogglePin={handleTogglePin}
      pinningKeys={pinningKeys}
    />
  );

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

  const pinnedCount = useMemo(() => {
    const mixRow = (effectiveFeed?.watchNextRows || []).find((r) => r.id === 'assistir_hoje_mix');
    return Array.isArray(mixRow?.items) ? mixRow.items.filter((it) => Boolean(it?.isPinned)).length : 0;
  }, [effectiveFeed]);

  const handleTogglePin = useCallback(
    async (item) => {
      if (!item || item.pinnedByChimera) return;
      const targetPinKey = getStreamingPinKey(item);
      const targetTmdbId =
        item.tmdbId != null && Number.isFinite(Number(item.tmdbId)) && Number(item.tmdbId) > 0
          ? Number(item.tmdbId)
          : null;
      if (!targetPinKey) return;

      const isSamePinTarget = (cand) => {
        if (!cand) return false;
        if (getStreamingPinKey(cand) === targetPinKey) return true;
        return Boolean(targetTmdbId && Number(cand.tmdbId) === targetTmdbId);
      };

      const nextPinned = !Boolean(item.isPinned);

      const applyOptimisticPin = (prev, pinnedFlag) => {
        if (!prev) return prev;
        const mapItem = (it) => (isSamePinTarget(it) ? { ...it, isPinned: pinnedFlag, pinKey: targetPinKey } : it);
        const existingRows = prev.watchNextRows || [];
        let nextRows = existingRows.map((row) => {
          const mappedItems = (row.items || []).map(mapItem);
          if (row.id !== 'assistir_hoje_mix') {
            return { ...row, items: mappedItems };
          }

          if (pinnedFlag) {
            const withoutTarget = mappedItems.filter((it) => !isSamePinTarget(it));
            const existingPinned = withoutTarget.filter((it) => Boolean(it?.isPinned));
            const unpinnedRest = withoutTarget.filter((it) => !it?.isPinned);
            const pinnedCard = {
              ...item,
              uid: item.uid?.startsWith('pinned_') ? item.uid : `pinned_opt_${targetPinKey}`,
              isPinned: true,
              pinKey: targetPinKey,
              pinnedAt: new Date().toISOString(),
            };
            const ordered = [pinnedCard, ...existingPinned, ...unpinnedRest];
            const nextMoodTags = Array.isArray(row.moodTags) && !row.moodTags.includes('pinned')
              ? [...row.moodTags, 'pinned']
              : row.moodTags;
            return { ...row, moodTags: nextMoodTags, items: ordered };
          }

          // Ao desafixar: remove cópia sintética pinned_ do topo e mantém os demais na ordem
          const cleanedItems = mappedItems.filter(
            (it) => !(isSamePinTarget(it) && String(it.uid || '').startsWith('pinned_'))
          );
          const stillHasPinned = cleanedItems.some((it) => Boolean(it?.isPinned));
          const nextMoodTags =
            !stillHasPinned && Array.isArray(row.moodTags)
              ? row.moodTags.filter((m) => m !== 'pinned')
              : row.moodTags;
          return { ...row, moodTags: nextMoodTags, items: cleanedItems };
        });

        return {
          ...prev,
          heroSlides: (prev.heroSlides || []).map((sl) => ({
            ...sl,
            movie: mapItem(sl.movie),
          })),
          watchNextRows: nextRows,
          birthdayCelebrations: (prev.birthdayCelebrations || []).map((p) => ({
            ...p,
            items: (p.items || []).map(mapItem),
          })),
        };
      };

      setFeedData((prev) => applyOptimisticPin(prev, nextPinned));
      setDetailMovie((prev) => (prev && isSamePinTarget(prev) ? { ...prev, isPinned: nextPinned, pinKey: targetPinKey } : prev));
      setPinningKeys((prev) => {
        const next = new Set(prev);
        next.add(targetPinKey);
        return next;
      });

      try {
        const res = await axios.post(`${API_BASE_URL}/streaming/pins/toggle`, { item });
        const confirmedPinned = Boolean(res.data?.data?.pinned);
        if (confirmedPinned !== nextPinned) {
          setFeedData((prev) => applyOptimisticPin(prev, confirmedPinned));
          setDetailMovie((prev) =>
            prev && isSamePinTarget(prev) ? { ...prev, isPinned: confirmedPinned, pinKey: targetPinKey } : prev
          );
        }
        void fetchPrincipalFeed({ silent: true });
      } catch {
        // Reverte caso falhe (ex: PIN bloqueado ou rede offline)
        setFeedData((prev) => applyOptimisticPin(prev, !nextPinned));
        setDetailMovie((prev) =>
          prev && isSamePinTarget(prev) ? { ...prev, isPinned: !nextPinned, pinKey: targetPinKey } : prev
        );
      } finally {
        setPinningKeys((prev) => {
          const next = new Set(prev);
          next.delete(targetPinKey);
          return next;
        });
      }
    },
    []
  );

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
          {feedError && (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
              <span>
                Aviso ao atualizar o Saguão: {feedError}
              </span>
              <button
                type="button"
                onClick={() => fetchPrincipalFeed({ refreshTaste: true })}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black uppercase tracking-wider text-[10.5px] cursor-pointer transition"
              >
                Tentar novamente
              </button>
            </div>
          )}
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
              onTogglePin={handleTogglePin}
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
                    Programação do dia: Fixados + Mix do Seu Universo, Aniversariantes do Álbum, Meu DNA, Quase Lá (Falta 1!), País Inédito, Ano Inédito, Distribuidora &amp; Tag do Dia
                  </p>
                </div>
              </div>
            </div>

            <StreamingMoodBar
              activeMood={activeMood}
              onSelectMood={setActiveMood}
              tasteProfile={effectiveFeed?.tasteProfile}
              pinnedCount={pinnedCount}
              onPickRoulette={handleRoulettePick}
            />

            {topQueueRows.length > 0 && (
              <div className="flex flex-col gap-6">
                {topQueueRows.map(renderCarouselRow)}
              </div>
            )}

            {/* Aniversariantes Individuais do Álbum da Fama em 2º lugar (logo após o Mix) */}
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
                onTogglePin={handleTogglePin}
                pinningKeys={pinningKeys}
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

            {middleDiscoveryRows.length > 0 && (
              <div className="flex flex-col gap-6">
                {middleDiscoveryRows.map(renderCarouselRow)}
              </div>
            )}

            {filteredWatchNextRows.length === 0 && !showBirthdaySection && (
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
        onTogglePin={handleTogglePin}
      />
    </div>
  );
}
