import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Film,
  Info,
  Lock,
  Pin,
  Plus,
  Star,
} from 'lucide-react';
import {
  getAccentStyle,
  resolveItemBackdropUrl,
  resolveItemPosterUrl,
} from './streamingHelpers';

export default function StreamingPosterCard({
  item,
  hoverKey,
  activeHoverKey,
  onSetActiveHoverKey = () => {},
  onOpenDetail = () => {},
  onRegisterMovie = () => {},
  onEditMovie = () => {},
  onNavigateTab = () => {},
  onTogglePin = null,
  isPinning = false,
}) {
  const cardRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [anchorRect, setAnchorRect] = useState(null);

  const isExpanded = activeHoverKey === hoverKey;
  const isLocked = Boolean(item?.capsuleLocked);
  const isDnaMystery = !isLocked && Boolean(item?.dnaMystery);
  const isPinned = Boolean(item?.isPinned);
  const countriesList = !isLocked && Array.isArray(item?.countries) ? item.countries.filter(Boolean) : [];
  const countriesLabel = countriesList.slice(0, 2).join(', ');
  const isShortFilm = !isLocked && Boolean(item?.isShort || (item?.runtime != null && item.runtime > 0 && item.runtime <= 40));
  const posterUrl = resolveItemPosterUrl(item);
  const primaryConn = item?.connections?.[0] || null;
  const albumMatches = !isLocked && !isDnaMystery && Array.isArray(item?.albumMatches) ? item.albumMatches : [];
  const albumCount = albumMatches.length;
  const accentStyle = getAccentStyle(primaryConn?.accent || (isLocked ? 'purple' : isDnaMystery ? 'purple' : 'amber'));

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const clearTimers = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const renderPinToggleButton = ({ variant = 'poster' } = {}) => {
    if (!onTogglePin || (item.watched && !isPinned)) return null;
    const isChimeraLockedPin = Boolean(item?.pinnedByChimera);
    const stopAndCancelHover = (e) => {
      e.stopPropagation();
      clearTimers();
    };
    if (isChimeraLockedPin) {
      const chimeraTip = 'Fixado lá nas Quimeras — para desafixar, acesse a aba Quimeras';
      if (variant === 'popover-top') {
        return (
          <span
            title={chimeraTip}
            className="absolute top-2 right-2 z-20 px-2.5 py-1 rounded-full border border-emerald-300/70 bg-emerald-500/25 text-emerald-100 text-[10px] font-black uppercase tracking-wider shadow-lg backdrop-blur-md inline-flex items-center gap-1 cursor-default"
          >
            <Pin className="w-3 h-3 fill-emerald-200 text-emerald-200" />
            <span>Fixado • Quimera</span>
          </span>
        );
      }
      if (variant === 'popover-bar') return null;
      return (
        <span
          title={chimeraTip}
          aria-label={chimeraTip}
          className="p-1.5 rounded-full border border-emerald-300/75 bg-emerald-500/90 text-slate-950 shadow backdrop-blur-md inline-flex items-center justify-center cursor-default"
        >
          <Pin className="w-3 h-3 fill-slate-950" />
        </span>
      );
    }
    if (variant === 'popover-top') {
      return (
        <button
          type="button"
          disabled={isPinning}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(item);
          }}
          title={isPinned ? 'Remover dos Fixados' : 'Fixar em O Que Assistir Hoje'}
          aria-label={isPinned ? 'Remover dos Fixados' : 'Fixar filme'}
          className={`absolute top-2 right-2 z-20 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider shadow-lg backdrop-blur-md transition cursor-pointer inline-flex items-center gap-1 ${
            isPinned
              ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
              : 'bg-zinc-950/85 hover:bg-amber-400 hover:text-slate-950 border-white/25 text-zinc-100'
          }`}
        >
          <Pin className={`w-3 h-3 ${isPinned ? 'fill-slate-950' : ''}`} />
          <span>{isPinned ? 'Fixado' : 'Fixar'}</span>
        </button>
      );
    }
    if (variant === 'popover-bar') {
      return (
        <button
          type="button"
          disabled={isPinning}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(item);
          }}
          title={isPinned ? 'Remover dos Fixados' : 'Fixar em O Que Assistir Hoje'}
          aria-label={isPinned ? 'Remover dos Fixados' : 'Fixar filme'}
          className={`p-2 rounded-xl border transition cursor-pointer ${
            isPinned
              ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
              : 'bg-zinc-900 hover:bg-amber-500/20 border-white/15 hover:border-amber-400/60 text-zinc-200 hover:text-amber-200'
          }`}
        >
          <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-slate-950' : ''}`} />
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled={isPinning}
        onMouseEnter={stopAndCancelHover}
        onMouseMove={stopAndCancelHover}
        onClick={(e) => {
          e.stopPropagation();
          clearTimers();
          onTogglePin(item);
        }}
        title={isPinned ? 'Remover dos Fixados' : 'Fixar em O Que Assistir Hoje'}
        aria-label={isPinned ? 'Remover dos Fixados' : 'Fixar filme'}
        className={`p-1.5 rounded-full border shadow backdrop-blur-md transition cursor-pointer inline-flex items-center justify-center ${
          isPinned
            ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
            : 'bg-zinc-950/85 hover:bg-amber-400 hover:text-slate-950 border-white/30 text-zinc-100 opacity-95 sm:opacity-85 sm:group-hover:opacity-100'
        }`}
      >
        <Pin className={`w-3 h-3 ${isPinned ? 'fill-slate-950' : ''}`} />
      </button>
    );
  };

  const handleCardMouseEnter = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) return;
    clearTimers();
    hoverTimerRef.current = setTimeout(() => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const trackEl = cardRef.current.closest('[data-carousel-track]');
      const trackRect = trackEl ? trackEl.getBoundingClientRect() : null;
      setAnchorRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        right: rect.right,
        bottom: rect.bottom,
        trackLeft: trackRect ? trackRect.left : null,
        trackRight: trackRect ? trackRect.right : null,
        trackWidth: trackRect ? trackRect.width : null,
      });
      onSetActiveHoverKey(hoverKey);
    }, 520);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = setTimeout(() => {
      onSetActiveHoverKey((prev) => (prev === hoverKey ? null : prev));
    }, 120);
  };

  const handlePopoverMouseEnter = () => {
    clearTimers();
  };

  const renderFloatingPreview = () => {
    if (!isExpanded || !anchorRect || typeof document === 'undefined') return null;

    const previewWidth = 264;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const centerX = anchorRect.left + anchorRect.width / 2;
    let left = centerX - previewWidth / 2;
    let minLeft = 12;
    let maxLeft = vw - previewWidth - 12;
    if (anchorRect.trackWidth && anchorRect.trackWidth >= previewWidth + 116) {
      minLeft = Math.max(minLeft, anchorRect.trackLeft + 54);
      maxLeft = Math.min(maxLeft, anchorRect.trackRight - previewWidth - 54);
    }
    if (minLeft <= maxLeft) {
      left = Math.max(minLeft, Math.min(maxLeft, left));
    } else {
      left = Math.max(12, Math.min(vw - previewWidth - 12, left));
    }

    const estimatedHeight = isLocked ? 245 : 280;
    let top = anchorRect.top - 12;
    if (top + estimatedHeight > vh - 12) {
      top = Math.max(12, vh - estimatedHeight - 12);
    }
    if (top < 12) top = 12;

    const safeBackdrop = isLocked ? null : resolveItemBackdropUrl(item) || posterUrl;
    const safeSynopsis = isLocked ? null : item.synopsis || null;

    return createPortal(
      <div
        onMouseEnter={handlePopoverMouseEnter}
        onMouseLeave={scheduleClose}
        style={{
          position: 'fixed',
          top: `${top}px`,
          left: `${left}px`,
          width: `${previewWidth}px`,
          zIndex: 80,
        }}
        className={`rounded-2xl overflow-hidden border shadow-[0_24px_70px_rgba(0,0,0,0.92)] backdrop-blur-xl transition-all duration-200 ${
          isLocked
            ? 'border-purple-400/65 bg-gradient-to-b from-[#1e1033] via-zinc-950 to-zinc-950'
            : 'border-white/20 bg-zinc-950'
        }`}
      >
        {/* TOPO COMPACTO DA FICHA AO PASSAR O MOUSE (SEM TRAILER) */}
        <div className="relative w-full h-[122px] bg-black overflow-hidden">
          {isLocked ? (
            <div className="w-full h-full bg-gradient-to-br from-[#23103a] via-zinc-950 to-purple-950/60 flex flex-col items-center justify-center p-4 text-center gap-2">
              <div className="p-3 rounded-full bg-purple-500/20 border border-purple-300/60 text-purple-200 shadow-[0_0_25px_rgba(168,85,247,0.45)]">
                <Lock className="w-6 h-6" />
              </div>
              <div className="text-[11px] font-black uppercase tracking-widest text-amber-200">
                Sinopse &amp; Detalhes Travados
              </div>
              <p className="text-[10.5px] text-purple-200/85 max-w-[240px] leading-snug">
                Selo anti-spoiler ativo no Cofre da Cápsula do Futuro até você romper o selo.
              </p>
            </div>
          ) : (
            <div className="w-full h-full relative">
              {safeBackdrop ? (
                <img
                  src={safeBackdrop}
                  alt={item.title}
                  className="w-full h-full object-cover opacity-85"
                />
              ) : (
                <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-600">
                  <Film className="w-8 h-8" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/25 to-transparent" />
            </div>
          )}
          {renderPinToggleButton({ variant: 'popover-top' })}
        </div>

        {/* CORPO DA FICHA */}
        <div className="p-3 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-sm font-black text-white leading-snug break-words">
                {item.title}
              </h4>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-zinc-400 font-semibold mt-0.5">
                {item.releaseYear && <span>{item.releaseYear}</span>}
                {!isLocked && item.runtime && <span>• {item.runtime} min</span>}
                {!isLocked && isShortFilm && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[9.5px] font-black">
                    🎞️ Curta
                  </span>
                )}
                {!isLocked && countriesLabel && (
                  <span className="text-emerald-300">• 🌍 {countriesLabel}</span>
                )}
                {!isLocked && item.genres?.slice(0, 2).map((g) => (
                  <span key={g} className="text-zinc-300">• {g}</span>
                ))}
              </div>
            </div>
          </div>

          {!isLocked && item.connections?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {(isDnaMystery ? item.connections.slice(0, 1) : item.connections.slice(0, 3)).map((conn, idx) => {
                const st = getAccentStyle(conn.accent);
                return (
                  <button
                    key={`${conn.kind}_${idx}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetActiveHoverKey(null);
                      onNavigateTab(conn.tabTarget, conn.scopeTarget);
                    }}
                    className={`px-2 py-0.5 rounded-md border text-[9.5px] font-bold cursor-pointer transition ${st.pill}`}
                  >
                    {conn.label}
                  </button>
                );
              })}
            </div>
          )}

          {!isLocked && albumCount > 0 && (
            <div className="flex items-center gap-1.5 text-[10px] text-amber-200/90 font-semibold truncate">
              <Star className="w-3 h-3 fill-amber-300 text-amber-300 shrink-0" />
              <span className="truncate">
                Abre {albumCount} {albumCount === 1 ? 'álbum' : 'álbuns'}:{' '}
                {albumMatches.slice(0, 2).map((a) => a.name).join(', ')}
                {albumCount > 2 ? ` +${albumCount - 2} na Ficha` : ''}
              </span>
            </div>
          )}

          {isLocked ? (
            <div className="rounded-xl border border-purple-400/35 bg-purple-950/45 px-2.5 py-2 text-[11px] text-purple-100">
              <div className="font-bold text-amber-200">
                {item.capsuleMeta?.availabilityAlertLabel || '🔒 Cápsula Selada'}
              </div>
              {item.capsuleMeta?.channelBadge && (
                <div className="text-[10px] text-purple-200/80 mt-0.5">
                  {item.capsuleMeta.channelBadge}
                </div>
              )}
            </div>
          ) : (
            <p className="text-[10.5px] text-zinc-400 line-clamp-2 leading-relaxed">
              {safeSynopsis || 'Clique para abrir a ficha completa e conexões com o site.'}
            </p>
          )}

          <div className="flex items-center gap-1.5 pt-1">
            {isLocked ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetActiveHoverKey(null);
                    onNavigateTab('retrospective', 'future');
                  }}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-[10.5px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Abrir Cofre</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetActiveHoverKey(null);
                    onRegisterMovie(item);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3 stroke-[2.5]" />
                  <span>Romper</span>
                </button>
                {renderPinToggleButton({ variant: 'popover-bar' })}
              </>
            ) : (
              <>
                {item.watched ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetActiveHoverKey(null);
                      onEditMovie(item);
                    }}
                    className="flex-1 px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Ver / Editar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetActiveHoverKey(null);
                      onRegisterMovie(item);
                    }}
                    className="flex-1 px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 stroke-[2.5]" />
                    <span>Já Assisti</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetActiveHoverKey(null);
                    onOpenDetail(item);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  title="Abrir ficha completa"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>Ficha</span>
                </button>

                {renderPinToggleButton({ variant: 'popover-bar' })}

                {primaryConn && primaryConn.tabTarget !== 'catalog' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetActiveHoverKey(null);
                      onNavigateTab(primaryConn.tabTarget, primaryConn.scopeTarget);
                    }}
                    className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-zinc-200 cursor-pointer"
                    title={`Ir para ${primaryConn.label}`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <>
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onOpenDetail(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetail(item);
          }
        }}
        onMouseEnter={handleCardMouseEnter}
        onMouseLeave={scheduleClose}
        className={`group relative h-full flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer select-none shadow-lg ${
          isLocked
            ? 'border-purple-400/50 bg-[#170c26] hover:border-purple-300 hover:shadow-[0_0_24px_rgba(168,85,247,0.35)]'
            : isPinned
              ? 'border-amber-400/70 bg-zinc-900/95 ring-1 ring-amber-400/35 hover:border-amber-300 hover:-translate-y-1 hover:shadow-2xl'
              : 'border-white/10 bg-zinc-900/90 hover:border-amber-400/60 hover:-translate-y-1 hover:shadow-2xl'
        }`}
      >
        <div className="relative aspect-[2/3] w-full shrink-0 overflow-hidden bg-zinc-900">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={item.title}
              loading="lazy"
              className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                isLocked ? 'brightness-[0.68] saturate-75' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-zinc-800 via-zinc-900 to-zinc-950">
              <Film className="w-7 h-7 text-zinc-600 mb-2" />
              <span className="text-xs font-bold text-zinc-300 line-clamp-3">{item.title}</span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-black/45" />

          {isLocked ? (
            <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
              <span className="px-2 py-0.5 rounded-full bg-purple-950/90 border border-purple-300/65 text-purple-100 text-[9.5px] font-black uppercase tracking-wider inline-flex items-center gap-1 shadow">
                <Lock className="w-2.5 h-2.5" />
                <span>Travado</span>
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {item.capsuleMeta?.hasActiveReleaseAlert && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black animate-pulse">
                    🎟️
                  </span>
                )}
                {renderPinToggleButton({ variant: 'poster' })}
              </div>
            </div>
          ) : (
            <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
              {primaryConn ? (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[9px] font-black truncate min-w-0 backdrop-blur-md ${accentStyle.badge}`}
                >
                  {primaryConn.label}
                </span>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-1 shrink-0">
                {albumCount > 0 && (
                  <span
                    title={`Abre ${albumCount} ${albumCount === 1 ? 'álbum' : 'álbuns'} na Calçada da Fama`}
                    className="px-1.5 py-0.5 rounded-full bg-zinc-950/85 border border-amber-400/70 text-amber-200 text-[9.5px] font-black inline-flex items-center gap-0.5 shrink-0 shadow backdrop-blur-md"
                  >
                    <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                    <span>{albumCount}</span>
                  </span>
                )}
                {renderPinToggleButton({ variant: 'poster' })}
              </div>
            </div>
          )}

          {isLocked && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="p-2.5 rounded-full bg-purple-950/85 border border-purple-300/65 text-purple-100 shadow-[0_0_20px_rgba(168,85,247,0.55)]">
                <Lock className="w-5 h-5" />
              </div>
            </div>
          )}

          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-1.5">
            {isLocked ? (
              <span className="text-[10px] font-black text-amber-200 bg-purple-950/90 border border-purple-400/40 px-2 py-0.5 rounded-md truncate">
                {item.capsuleMeta?.status === 'ready_to_reveal'
                  ? '🔓 Romper Selo'
                  : item.capsuleMeta?.hasActiveReleaseAlert
                    ? '🎟️ Disponível!'
                    : '🔒 Cofre'}
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-1 min-w-0">
                {isShortFilm && (
                  <span className="px-1.5 py-0.5 rounded-md bg-sky-950/85 border border-sky-400/55 text-sky-200 text-[9.5px] font-black backdrop-blur-md">
                    🎞️ Curta
                  </span>
                )}
                {!isDnaMystery && item.connections?.length > 1 && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-[9.5px] font-black">
                    {item.connections.length} conexões
                  </span>
                )}
              </div>
            )}

            {item.releaseYear && (
              <span className="text-[10px] font-mono font-bold text-zinc-300 bg-black/70 px-1.5 py-0.5 rounded shrink-0">
                {item.releaseYear}
              </span>
            )}
          </div>
        </div>

        <div className="p-2.5 flex-1 flex flex-col justify-between gap-1 bg-zinc-950/90">
          <h3 className="text-xs font-bold text-zinc-100 leading-snug break-words group-hover:text-amber-300 transition">
            {item.title}
          </h3>
          <div className="flex flex-col gap-0.5 min-w-0">
            {!isLocked && (countriesLabel || isShortFilm) && (
              <span className="text-[10px] font-semibold text-emerald-300/90 leading-snug break-words">
                {countriesLabel ? `🌍 ${countriesLabel}` : ''}
                {countriesLabel && isShortFilm ? ' • ' : ''}
                {isShortFilm ? `🎞️ Curta${item.runtime ? ` (${item.runtime} min)` : ''}` : ''}
              </span>
            )}
            <span className="text-[10px] text-zinc-500 truncate">
              {isLocked
                ? 'Sinopse e detalhes travados'
                : item.watched
                  ? item.genres?.slice(0, 2).join(' • ') || 'Catálogo Pessoal'
                  : item.actionHint || 'Para Assistir'}
            </span>
          </div>
        </div>
      </div>

      {renderFloatingPreview()}
    </>
  );
}
