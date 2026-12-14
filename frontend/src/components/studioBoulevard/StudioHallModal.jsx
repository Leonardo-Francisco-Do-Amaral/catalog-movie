import React, { useEffect, useMemo } from 'react';
import { X, Star, Film, Trophy, Clapperboard, Ticket } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import { STUDIO_LEVELS } from './studioBoulevardConfig';

const FALLBACK_POSTER =
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=60';

const fmt = (n, d = 3) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n).toFixed(d) : '—');

/**
 * "Salão do estúdio": todos os filmes assistidos daquela produtora,
 * ordenados da maior para a menor nota.
 */
export default function StudioHallModal({ studio, movies, level, upcoming = [], onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const stats = useMemo(() => {
    const rated = movies.filter((m) => Number(m.user_rating) > 0);
    const avg = rated.length ? rated.reduce((s, m) => s + Number(m.user_rating), 0) / rated.length : 0;
    return { total: movies.length, avg, best: movies[0] || null };
  }, [movies]);

  const levelMeta = STUDIO_LEVELS.find((l) => l.level === level) || STUDIO_LEVELS[0];
  const t = studio.theme;
  const cssVars = { '--sb-neon': t.neon, '--sb-neon-hot': t.neonHot };

  return (
    <>
      <div className="sb-hall-backdrop" onClick={onClose} />
      <div className="sb-hall-curtain left" />
      <div className="sb-hall-curtain right" />

      <div
        className="fixed inset-0 z-[135] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={`Salão ${studio.name}`}
        onClick={(e) => e.target === e.currentTarget && onClose?.()}
      >
        <div
          className="sb-hall-panel relative mx-auto my-6 sm:my-10 w-[min(1180px,94vw)] rounded-2xl border border-red-900/50 bg-gradient-to-b from-[#1a0507] via-zinc-950 to-zinc-950 shadow-[0_0_80px_rgba(255,42,61,0.18)] overflow-hidden"
          style={cssVars}
        >
          {/* luz da tela */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(255,230,200,0.12),transparent_70%)]" />

          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-10 p-2 rounded-xl bg-black/50 border border-zinc-800 text-zinc-400 hover:text-white hover:border-red-500/60 transition-colors cursor-pointer"
            aria-label="Sair do salão"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Cabeçalho */}
          <div className="relative px-5 sm:px-10 pt-8 pb-6 text-center">
            <div className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-300/70">
              Salão Principal
            </div>
            <h2 className="sb-hall-neon text-4xl sm:text-6xl mt-2">{studio.name}</h2>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400 italic">{studio.tagline}</p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
              <StatCard icon={<Film className="w-4 h-4" />} label="Filmes assistidos" value={stats.total} />
              <StatCard icon={<Star className="w-4 h-4" />} label="Nota média" value={fmt(stats.avg, 2)} />
              <StatCard icon={<Trophy className="w-4 h-4" />} label="Melhor nota" value={fmt(stats.best?.user_rating, 3)} />
              <StatCard icon={<Clapperboard className="w-4 h-4" />} label={levelMeta.short} value={levelMeta.label} small />
            </div>
          </div>

          {movies.length === 0 ? (
            <div className="px-6 pb-12 text-center text-zinc-500 text-sm">
              <Ticket className="w-8 h-8 mx-auto mb-3 text-red-500/60" />
              Nenhum filme da {studio.name} assistido ainda. As poltronas estão esperando por você.
            </div>
          ) : (
            <>
              {/* Destaque */}
              {stats.best && (
                <div className="relative mx-5 sm:mx-10 mb-8 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-red-950/30 to-transparent p-4 sm:p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-stretch">
                  <img
                    src={resolveBackendAssetUrl(stats.best.poster_url) || FALLBACK_POSTER}
                    alt={stats.best.title}
                    className="w-36 sm:w-44 aspect-[2/3] object-cover rounded-xl shadow-[0_0_40px_rgba(255,170,80,0.25)] ring-1 ring-amber-400/40"
                  />
                  <div className="flex flex-col justify-center text-center sm:text-left">
                    <div className="text-[10px] font-black uppercase tracking-[0.35em] text-amber-300">
                      ★ Destaque da casa · Em cartaz no letreiro
                    </div>
                    <h3 className="mt-2 text-2xl sm:text-3xl font-black text-zinc-50">{stats.best.title}</h3>
                    <div className="mt-1 text-sm text-zinc-400">
                      {stats.best.release_year || '—'}
                      {stats.best.directors?.length ? ` · ${stats.best.directors.join(', ')}` : ''}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
                      <span className="px-3 py-1 rounded-lg bg-purple-500/15 border border-purple-500/40 text-purple-200 text-sm font-black">
                        Minha nota {fmt(stats.best.user_rating)}
                      </span>
                      {Number(stats.best.imdb_rating) > 0 && (
                        <span className="px-3 py-1 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 text-sm font-bold">
                          IMDb {Number(stats.best.imdb_rating).toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Ranking */}
              <div className="px-5 sm:px-10 pb-8">
                <h4 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-400 mb-4">
                  Filmografia assistida · da maior para a menor nota
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {movies.map((m, idx) => (
                    <div
                      key={m.movie_id ?? m.id ?? idx}
                      className="group relative rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900/60 hover:border-red-500/50 transition-colors"
                    >
                      <div className="relative aspect-[2/3] overflow-hidden">
                        <img
                          src={resolveBackendAssetUrl(m.poster_url) || FALLBACK_POSTER}
                          alt={m.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <span
                          className={`absolute left-2 top-2 min-w-7 h-7 px-1.5 rounded-lg flex items-center justify-center text-xs font-black ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx < 3
                              ? 'bg-zinc-200 text-slate-950'
                              : 'bg-black/70 text-zinc-200 border border-zinc-700'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="absolute right-2 bottom-2 px-2 py-0.5 rounded-md bg-black/75 border border-purple-500/40 text-purple-200 text-[11px] font-black">
                          {fmt(m.user_rating)}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <div className="text-xs font-bold text-zinc-100 leading-tight line-clamp-2">{m.title}</div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">{m.release_year || '—'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {upcoming.length > 0 && (
            <div className="px-5 sm:px-10 pb-10 border-t border-zinc-900 pt-6">
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-amber-300/80 mb-4">
                Próximas sessões · ainda não assistidos
              </h4>
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
                {upcoming.map((u) => (
                  <div key={`${u.source}-${u.tmdbId ?? u.title}`} className="shrink-0 w-28" title={u.title}>
                    <div className="relative aspect-[2/3] rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900">
                      {u.posterUrl ? (
                        <img src={u.posterUrl} alt={u.title} loading="lazy" className="w-full h-full object-cover opacity-85" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-600 p-2 text-center">
                          {u.title}
                        </div>
                      )}
                      {u.source === 'watchlist' && (
                        <span className="absolute left-1 top-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                          NA LISTA
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[10px] text-zinc-400 line-clamp-2 leading-tight">{u.title}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function StatCard({ icon, label, value, small = false }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-black/40 px-3 py-3">
      <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-500">
        <span className="text-red-400">{icon}</span>
        {label}
      </div>
      <div className={`mt-1 font-black text-zinc-100 ${small ? 'text-sm' : 'text-2xl'}`}>{value}</div>
    </div>
  );
}
