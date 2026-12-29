import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Film,
  Globe,
  Lock,
  Pin,
  Play,
  Plus,
  Star,
  X,
} from 'lucide-react';
import {
  buildYoutubeEmbedUrl,
  fetchTrailerCached,
  getAccentStyle,
  resolveItemBackdropUrl,
  resolveItemPosterUrl,
} from './streamingHelpers';

export default function StreamingMovieDetailModal({
  item,
  includeLab = false,
  onClose = () => {},
  onRegisterMovie = () => {},
  onEditMovie = () => {},
  onNavigateTab = () => {},
  onTogglePin = null,
}) {
  const [trailerState, setTrailerState] = useState({ loading: false, data: null });
  const [playTrailer, setPlayTrailer] = useState(false);

  const isLocked = Boolean(item?.capsuleLocked);

  useEffect(() => {
    if (!item) return undefined;
    setPlayTrailer(false);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    // Somente ao abrir a ficha busca o trailer (NUNCA para cápsulas do Cofre!)
    if (!isLocked) {
      setTrailerState({ loading: true, data: null });
      fetchTrailerCached(item, includeLab).then((res) => {
        setTrailerState({ loading: false, data: res });
      });
    } else {
      setTrailerState({ loading: false, data: { lockedByCapsule: true, youtubeKey: null } });
    }

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, isLocked, includeLab, onClose]);

  if (!item) return null;

  const posterUrl = resolveItemPosterUrl(item);
  const backdropUrl = isLocked
    ? null
    : resolveItemBackdropUrl(item) || trailerState.data?.backdropUrl || posterUrl;
  const synopsisText = isLocked
    ? null
    : item.synopsis || trailerState.data?.overview || null;
  const detailRuntime = !isLocked ? item.runtime ?? trailerState.data?.runtime ?? null : null;
  const detailCountries = !isLocked
    ? Array.isArray(item.countries) && item.countries.length > 0
      ? item.countries
      : Array.isArray(trailerState.data?.countries)
        ? trailerState.data.countries
        : []
    : [];
  const isShortFilm = !isLocked && Boolean(item.isShort || trailerState.data?.isShort || (detailRuntime != null && detailRuntime > 0 && detailRuntime <= 40));
  const youtubeKey = isLocked ? null : trailerState.data?.youtubeKey || null;
  const embedUrl =
    playTrailer && youtubeKey
      ? buildYoutubeEmbedUrl(youtubeKey, { muted: false, autoplay: true, controls: true })
      : null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-3xl rounded-3xl overflow-hidden border shadow-[0_25px_90px_rgba(0,0,0,0.9)] my-auto ${
          isLocked
            ? 'border-purple-400/55 bg-gradient-to-b from-[#1e1033] via-zinc-950 to-zinc-950'
            : 'border-white/15 bg-zinc-950'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes"
          className="absolute top-3 right-3 z-30 p-2 rounded-full bg-black/75 hover:bg-rose-600/80 border border-white/20 text-white cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* TOPO DA FICHA: PLAYER DE TRAILER (QUANDO NÃO É COFRE) OU CADEADO ANTI-SPOILER */}
        <div className="relative w-full aspect-video max-h-[340px] bg-black overflow-hidden">
          {isLocked ? (
            <div className="w-full h-full bg-gradient-to-br from-[#23103b] via-zinc-950 to-purple-950/65 flex flex-col items-center justify-center p-6 text-center gap-3">
              <div className="p-4 rounded-full bg-purple-500/20 border border-purple-300/65 text-purple-100 shadow-[0_0_35px_rgba(168,85,247,0.5)]">
                <Lock className="w-8 h-8" />
              </div>
              <div className="text-sm font-black uppercase tracking-widest text-amber-200">
                Cofre Anti-Spoiler • Tudo Travado
              </div>
              <p className="text-xs text-purple-200/85 max-w-md leading-relaxed">
                Trailer, sinopse, imagens de cena e notas estão bloqueados porque este título pertence à sua{' '}
                <strong className="text-white">Cápsula do Futuro</strong> ainda selada.
              </p>
            </div>
          ) : embedUrl ? (
            <iframe
              title={`Trailer ${item.title}`}
              src={embedUrl}
              className="w-full h-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="relative w-full h-full">
              {backdropUrl ? (
                <img
                  src={backdropUrl}
                  alt={item.title}
                  className="w-full h-full object-cover opacity-75"
                />
              ) : (
                <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-700">
                  <Film className="w-12 h-12" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/35 to-transparent" />
              {youtubeKey && (
                <button
                  type="button"
                  onClick={() => setPlayTrailer(true)}
                  className="absolute inset-0 m-auto w-fit h-fit px-5 py-3 rounded-2xl bg-white/95 hover:bg-white text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-2xl cursor-pointer transition hover:scale-105"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>Assistir Trailer</span>
                </button>
              )}
              {!youtubeKey && trailerState.loading && (
                <div className="absolute bottom-3 left-4 text-xs font-bold text-zinc-300">
                  Carregando trailer oficial...
                </div>
              )}
            </div>
          )}
        </div>

        {/* CORPO PRINCIPAL */}
        <div className="p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            {posterUrl && (
              <div className="relative w-24 sm:w-28 aspect-[2/3] rounded-xl overflow-hidden border border-white/15 shrink-0 bg-zinc-900 shadow-lg">
                <img
                  src={posterUrl}
                  alt={item.title}
                  className={`w-full h-full object-cover ${isLocked ? 'brightness-75' : ''}`}
                />
                {isLocked && (
                  <div className="absolute inset-0 bg-purple-950/50 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-purple-100" />
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                  {item.title}
                </h2>
                {item.originalTitle && item.originalTitle !== item.title && (
                  <p className="text-xs italic text-zinc-400 mt-0.5">{item.originalTitle}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                {item.releaseYear && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{item.releaseYear}</span>
                  </span>
                )}
                {!isLocked && detailRuntime && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{detailRuntime} min</span>
                  </span>
                )}
                {!isLocked && isShortFilm && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/45 text-sky-200 font-black">
                    <span>🎞️ Curta</span>
                  </span>
                )}
                {!isLocked && detailCountries.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-bold">
                    <Globe className="w-3.5 h-3.5" />
                    <span>{detailCountries.join(', ')}</span>
                  </span>
                )}
              </div>

              {!isLocked && (item.genres?.length > 0 || item.tags?.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {(item.genres || []).map((g) => (
                    <span
                      key={g}
                      className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-300"
                    >
                      {g}
                    </span>
                  ))}
                  {(item.tags || []).map((t) => (
                    <span
                      key={`tag_${t}`}
                      className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[10px] font-bold uppercase tracking-wider text-amber-200"
                    >
                      🏷️ {t}
                    </span>
                  ))}
                </div>
              )}

              {isLocked ? (
                <div className="rounded-xl border border-purple-400/45 bg-purple-950/45 px-3.5 py-2.5 text-xs text-purple-100">
                  <div className="font-black text-amber-200">
                    {item.capsuleMeta?.availabilityAlertLabel || '🔒 Selado na Cápsula do Futuro'}
                  </div>
                  {item.capsuleMeta?.channelBadge && (
                    <div className="text-[11px] text-purple-200/85 mt-1">
                      {item.capsuleMeta.channelBadge}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {synopsisText || 'Sinopse indisponível no momento.'}
                </p>
              )}
            </div>
          </div>

          {!isLocked && Array.isArray(item.albumMatches) && item.albumMatches.length > 0 && (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-950/15 p-3.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-widest text-amber-200">
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  <span>
                    Álbuns da Fama neste Filme ({item.albumMatches.length})
                  </span>
                </span>
                <span className="text-[10px] text-amber-200/75">
                  Clique para ir direto à estrela no Álbum
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.albumMatches.map((alb) => (
                  <button
                    key={alb.starId}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateTab('walk_of_fame', alb.scopeTarget);
                    }}
                    className="text-left px-3 py-2 rounded-xl border border-amber-400/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-100 flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black truncate">
                        {alb.icon} {alb.name}
                      </div>
                      <div className="text-[10.5px] text-amber-200/80 truncate">
                        {alb.roleLabel} • Rank {alb.rpgRank} • {alb.watchedCount}/{alb.ceiling} ({alb.percentage}%)
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLocked && item.connections?.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-3.5 flex flex-col gap-2">
              <span className="text-[10.5px] font-black uppercase tracking-widest text-zinc-400">
                Conexões com o Seu Universo
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.connections.map((conn, idx) => {
                  const st = getAccentStyle(conn.accent);
                  return (
                    <button
                      key={`${conn.kind}_${idx}`}
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateTab(conn.tabTarget, conn.scopeTarget);
                      }}
                      className={`text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${st.pill}`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black truncate">{conn.label}</div>
                        {conn.detail && (
                          <div className="text-[10.5px] opacity-85 truncate">{conn.detail}</div>
                        )}
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            {onTogglePin && !item.watched && (
              item.pinnedByChimera ? (
                <span
                  title="Fixado lá nas Quimeras — para desafixar, acesse a aba Quimeras"
                  className="px-4 py-2.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 text-emerald-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-default"
                >
                  <Pin className="w-4 h-4 fill-emerald-200 text-emerald-200" />
                  <span>Fixado na Quimera (desafixe em Quimeras)</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onTogglePin(item)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition ${
                    item.isPinned
                      ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
                      : 'border-white/15 bg-white/5 hover:bg-amber-500/20 hover:border-amber-400/50 text-zinc-200 hover:text-amber-200'
                  }`}
                >
                  <Pin className={`w-4 h-4 ${item.isPinned ? 'fill-slate-950' : ''}`} />
                  <span>{item.isPinned ? 'Fixado em Assistir Hoje' : 'Fixar p/ Assistir Hoje'}</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
            >
              Fechar
            </button>

            {isLocked ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateTab('retrospective', 'future');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Abrir na Cápsula do Futuro</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRegisterMovie(item);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Cadastrar &amp; Romper Selo</span>
                </button>
              </>
            ) : (
              <>
                {youtubeKey && !playTrailer && (
                  <button
                    type="button"
                    onClick={() => setPlayTrailer(true)}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    <span>Assistir Trailer</span>
                  </button>
                )}

                {item.watched ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditMovie(item);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer"
                  >
                    Ver / Editar no Catálogo
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRegisterMovie(item);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Já Assisti — Cadastrar</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
