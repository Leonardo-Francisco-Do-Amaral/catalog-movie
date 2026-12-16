import React, { Suspense, useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  Film,
  Globe,
  Home,
  LayoutGrid,
  Plus,
  RefreshCw,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { resolveBackendAssetUrl } from '../utils/apiConfig';

const TrophiesPage = React.lazy(() => import('./TrophiesPage'));
const WalkOfFamePage = React.lazy(() => import('./WalkOfFamePage'));
const WorldChallengePage = React.lazy(() => import('../components/WorldChallengePage'));
const StudioBoulevardPage = React.lazy(() => import('./StudioBoulevardPage'));

const PRINCIPAL_TABS = [
  { id: 'overview', label: '🏠 Saguão', activeCls: 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20' },
  { id: 'trophies', label: '🏆 Troféus', activeCls: 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25' },
  { id: 'walk_of_fame', label: '📖 Álbum da Fama', activeCls: 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md shadow-amber-400/25' },
  { id: 'challenge', label: '🌍 Desafio 195', activeCls: 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25' },
  { id: 'studio_boulevard', label: '🎭 Boulevard', activeCls: 'bg-red-500 text-white shadow-md shadow-red-500/25' },
];

export default function PrincipalPage({
  movies = [],
  xpStatus = null,
  activeSubTab = 'overview',
  onSubTabChange = () => {},
  onNavigateTab = () => {},
  onAddMovie = () => {},

  // Props das alas integradas
  walkOfFameRefreshKey = 0,
  walkOfFameScope = 'actors',
  onWalkOfFameScopeChange = () => {},
  onWalkOfFamePacksChanged = () => {},
  walkOfFamePackCount = 0,
  guildReadyCount = 0,
  futureCapsuleReadyCount = 0,
  onOpenAddMovieForCountry = () => {},
  onOpenAddMovieForStar = () => {},
}) {
  const pendingCoprodCount = Number(
    xpStatus?.sources?.countries?.pendingCoproductionsCount || 0
  );

  const latestMovie = useMemo(() => {
    if (!Array.isArray(movies) || movies.length === 0) return null;
    return [...movies].sort((a, b) => {
      const idDiff = Number(b.movie_id || b.id || 0) - Number(a.movie_id || a.id || 0);
      if (idDiff !== 0) return idDiff;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    })[0];
  }, [movies]);

  const trophiesUnlocked = Number(xpStatus?.sources?.trophies?.totalUnlocked || 0);
  const trophiesTotal = Number(xpStatus?.sources?.trophies?.totalAvailable || 0);
  const countriesUnlocked = Number(xpStatus?.sources?.countries?.unlockedCountriesCount || 0);
  const walkUnlockedCount = Number(xpStatus?.sources?.walkOfFame?.unlockedStars || 0);

  const level = Number(xpStatus?.level || 1);
  const rankTitle = xpStatus?.rankTitle || xpStatus?.title || 'Cinéfilo';
  const levelProgressPct = Math.max(0, Math.min(100, Number(xpStatus?.progressPercent ?? 0)));

  const latestPoster = latestMovie ? resolveBackendAssetUrl(latestMovie.poster_url) : null;
  const hasAnyAlerts =
    walkOfFamePackCount > 0 ||
    pendingCoprodCount > 0 ||
    guildReadyCount > 0 ||
    futureCapsuleReadyCount > 0;

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Sub-navegação limpa das alas da Principal */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-2 shadow-xl">
        <div className="flex items-center gap-1.5 flex-wrap">
          {PRINCIPAL_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            const packBadge = tab.id === 'walk_of_fame' && walkOfFamePackCount > 0 ? walkOfFamePackCount : 0;
            const coprodBadge = tab.id === 'challenge' && pendingCoprodCount > 0 ? pendingCoprodCount : 0;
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
              </button>
            );
          })}
        </div>

        <span className="text-[10.5px] font-mono text-zinc-500 px-2 hidden lg:inline">
          Saguão do Cinema • Coleções &amp; Alertas
        </span>
      </div>

      {/* VISÃO GERAL (SAGUÃO / LOBBY) */}
      {activeSubTab === 'overview' && (
        <div className="flex flex-col gap-5">
          {/* Topo: Boas-vindas RPG + Último Filme Assistido */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#191024] via-zinc-950 to-zinc-950 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-2xl">
              <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-amber-500/12 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-2">
                <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border border-amber-400/40 bg-amber-500/15 text-[10px] font-black uppercase tracking-widest text-amber-200">
                  <Home className="w-3.5 h-3.5" />
                  <span>Saguão Principal</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                  Nível {level} • {rankTitle}
                </h2>
                <p className="text-xs text-zinc-400 max-w-xl">
                  Você já catalogou <strong className="text-zinc-200">{movies.length}</strong> filme(s). Acompanhe pendências vivas e entre direto nas coleções do seu cinema pessoal.
                </p>

                <div className="mt-1 max-w-md flex flex-col gap-1">
                  <div className="h-2 rounded-full bg-zinc-900 border border-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-fuchsia-400 transition-all duration-500"
                      style={{ width: `${levelProgressPct}%` }}
                    />
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500">
                    Progresso do nível atual: {Math.round(levelProgressPct)}%
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('catalog', 'movies')}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/15"
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span>Abrir Catálogo ({movies.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onAddMovie}
                  className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-amber-300" />
                  <span>Adicionar Filme</span>
                </button>
              </div>
            </div>

            {/* Último Filme Cadastrado */}
            <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-zinc-950/90 p-5 flex items-center gap-4 shadow-xl">
              {latestPoster ? (
                <img
                  src={latestPoster}
                  alt={latestMovie?.title}
                  className="w-20 h-30 rounded-2xl object-cover border border-amber-400/40 shrink-0 shadow-lg"
                />
              ) : (
                <div className="w-20 h-30 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                  <Film className="w-7 h-7" />
                </div>
              )}

              <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                  🎬 Último Filme Cadastrado
                </span>
                {latestMovie ? (
                  <>
                    <h3 className="text-base sm:text-lg font-black text-white truncate">
                      {latestMovie.title}
                    </h3>
                    <div className="text-xs font-mono text-zinc-400 flex flex-wrap items-center gap-2">
                      {latestMovie.release_year && <span>{latestMovie.release_year}</span>}
                      {latestMovie.user_rating != null && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
                          ⭐ {Number(latestMovie.user_rating).toFixed(2)}
                        </span>
                      )}
                      {latestMovie.platform && <span>• {latestMovie.platform}</span>}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-zinc-500">Nenhum filme cadastrado ainda.</p>
                )}
              </div>
            </div>
          </section>

          {/* Central de Alertas Vivos */}
          <section className="rounded-3xl border border-white/10 bg-zinc-950/80 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Radar de Alertas &amp; Pendências</span>
              </span>
              {!hasAnyAlerts && (
                <span className="text-[11px] font-bold text-emerald-300">
                  ✓ Tudo em dia no momento
                </span>
              )}
            </div>

            {hasAnyAlerts && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {walkOfFamePackCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onSubTabChange('walk_of_fame')}
                    className="text-left rounded-2xl border border-rose-400/55 bg-rose-500/15 hover:bg-rose-500/25 p-3 flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div>
                      <div className="text-[10px] font-black uppercase text-rose-200">
                        🎁 Álbum da Fama
                      </div>
                      <div className="text-xs font-bold text-white">
                        {walkOfFamePackCount} pacotinho(s) para abrir
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-rose-200 shrink-0" />
                  </button>
                )}

                {pendingCoprodCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onSubTabChange('challenge')}
                    className="text-left rounded-2xl border border-amber-400/55 bg-amber-500/15 hover:bg-amber-500/25 p-3 flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div>
                      <div className="text-[10px] font-black uppercase text-amber-200">
                        ⚠️ Desafio 195
                      </div>
                      <div className="text-xs font-bold text-white">
                        {pendingCoprodCount} coprodução(ões) pendente(s)
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-amber-200 shrink-0" />
                  </button>
                )}

                {guildReadyCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('guilda')}
                    className="text-left rounded-2xl border border-fuchsia-400/55 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 p-3 flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div>
                      <div className="text-[10px] font-black uppercase text-fuchsia-200">
                        ⚔️ Guilda do Destino
                      </div>
                      <div className="text-xs font-bold text-white">
                        {guildReadyCount} recompensa(s) pronta(s)
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-fuchsia-200 shrink-0" />
                  </button>
                )}

                {futureCapsuleReadyCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('retrospective', 'future')}
                    className="text-left rounded-2xl border border-purple-400/55 bg-purple-500/15 hover:bg-purple-500/25 p-3 flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div>
                      <div className="text-[10px] font-black uppercase text-purple-200">
                        🔮 Cápsula do Futuro
                      </div>
                      <div className="text-xs font-bold text-white">
                        {futureCapsuleReadyCount} cápsula(s) para romper selo
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-purple-200 shrink-0" />
                  </button>
                )}
              </div>
            )}
          </section>

          {/* As 4 Alas das Coleções */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => onSubTabChange('trophies')}
              className="group text-left rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-950/30 via-zinc-950 to-zinc-950 hover:border-amber-300/75 p-4 flex flex-col justify-between gap-3 cursor-pointer transition hover:-translate-y-0.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300">
                  <Trophy className="w-5 h-5" />
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-300 transition" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  🏆 Troféus
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {trophiesTotal > 0
                    ? `${trophiesUnlocked} / ${trophiesTotal} desbloqueados`
                    : 'Conquistas, raridades e progresso do último filme'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSubTabChange('walk_of_fame')}
              className="group text-left rounded-3xl border border-yellow-400/35 bg-gradient-to-br from-yellow-950/25 via-zinc-950 to-zinc-950 hover:border-yellow-300/75 p-4 flex flex-col justify-between gap-3 cursor-pointer transition hover:-translate-y-0.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-yellow-500/15 border border-yellow-400/35 text-yellow-300">
                  <UserCheck className="w-5 h-5" />
                </span>
                {walkOfFamePackCount > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse">
                    🎁 {walkOfFamePackCount}
                  </span>
                ) : (
                  <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-yellow-300 transition" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  📖 Álbum da Fama
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {walkUnlockedCount > 0
                    ? `${walkUnlockedCount} estrela(s) colada(s) • Atores, vozes e diretores`
                    : 'Coleção de figurinhas de elencos, casais e direção'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSubTabChange('challenge')}
              className="group text-left rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950/25 via-zinc-950 to-zinc-950 hover:border-emerald-300/75 p-4 flex flex-col justify-between gap-3 cursor-pointer transition hover:-translate-y-0.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                  <Globe className="w-5 h-5" />
                </span>
                {pendingCoprodCount > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black animate-pulse">
                    ⚠️ {pendingCoprodCount}
                  </span>
                ) : (
                  <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-emerald-300 transition" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  🌍 Desafio 195
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {countriesUnlocked > 0
                    ? `${countriesUnlocked} / 195 países conquistados`
                    : 'Mapa-múndi e curadoria de coproduções'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSubTabChange('studio_boulevard')}
              className="group text-left rounded-3xl border border-red-400/35 bg-gradient-to-br from-red-950/25 via-zinc-950 to-zinc-950 hover:border-red-300/75 p-4 flex flex-col justify-between gap-3 cursor-pointer transition hover:-translate-y-0.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-red-500/15 border border-red-400/35 text-red-300">
                  <Building2 className="w-5 h-5" />
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-red-300 transition" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  🎭 Boulevard dos Estúdios
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Fachadas de cinema das suas produtoras favoritas
                </p>
              </div>
            </button>
          </section>

          {/* Portais Rápidos para Áreas Temáticas */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('catalog', 'universes')}
              className="rounded-2xl border border-indigo-400/30 bg-indigo-950/15 hover:border-indigo-300/65 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition text-left"
            >
              <div>
                <div className="text-xs font-black text-indigo-200">🌌 Códice dos Universos</div>
                <div className="text-[10.5px] text-zinc-400">Aberto dentro de 🎥 Catálogo</div>
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('retrospective', 'time_machine')}
              className="rounded-2xl border border-cyan-400/30 bg-cyan-950/15 hover:border-cyan-300/65 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition text-left"
            >
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-cyan-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-cyan-200">⏳ Máquina do Tempo</div>
                  <div className="text-[10.5px] text-zinc-400">Aberta dentro de 🎞️ Passado &amp; Futuro</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-cyan-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('guilda')}
              className="rounded-2xl border border-fuchsia-400/30 bg-fuchsia-950/15 hover:border-fuchsia-300/65 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition text-left"
            >
              <div className="flex items-center gap-2.5">
                <Swords className="w-4 h-4 text-fuchsia-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-fuchsia-200">⚔️ Guilda do Destino</div>
                  <div className="text-[10.5px] text-zinc-400">Classe, Sorteio, Quimera, Bingo &amp; Bazar</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-fuchsia-300 shrink-0" />
            </button>
          </section>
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
          ) : (
            <StudioBoulevardPage movies={movies} />
          )}
        </Suspense>
      )}
    </div>
  );
}
