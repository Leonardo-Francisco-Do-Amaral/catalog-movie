import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Film,
  Info,
  Lock,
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
}) {
  const cardRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [anchorRect, setAnchorRect] = useState(null);

  const isExpanded = activeHoverKey === hoverKey;
  const isLocked = Boolean(item?.capsuleLocked);
  const posterUrl = resolveItemPosterUrl(item);
  const primaryConn = item?.connections?.[0] || null;
  const albumMatches = !isLocked && Array.isArray(item?.albumMatches) ? item.albumMatches : [];
  const albumCount = albumMatches.length;
  const accentStyle = getAccentStyle(primaryConn?.accent || (isLocked ? 'purple' : 'amber'));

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

  const handleCardMouseEnter = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) return;
    clearTimers();
    hoverTimerRef.current = setTimeout(() => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      setAnchorRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        right: rect.right,
        bottom: rect.bottom,
      });
      onSetActiveHoverKey(hoverKey);
    }, 280);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = setTimeout(() => {
      onSetActiveHoverKey((prev) => (prev === hoverKey ? null : prev));
    }, 180);
  };

  const handlePopoverMouseEnter = () => {
    clearTimers();
  };

  const renderFloatingPreview = () => {
    if (!isExpanded || !anchorRect || typeof document === 'undefined') return null;

    const previewWidth = 320;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const centerX = anchorRect.left + anchorRect.width / 2;
    let left = centerX - previewWidth / 2;
    left = Math.max(12, Math.min(vw - previewWidth - 12, left));

    const estimatedHeight = isLocked ? 315 : 355;
    let top = anchorRect.top - 18;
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
        {/* TOPO DA FICHA AO PASSAR O MOUSE (SEM TRAILER) */}
        <div className="relative w-full aspect-video bg-black overflow-hidden">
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
        </div>

        {/* CORPO DA FICHA */}
        <div className="p-3.5 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-sm font-black text-white leading-snug line-clamp-2">
                {item.title}
              </h4>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-zinc-400 font-semibold mt-0.5">
                {item.releaseYear && <span>{item.releaseYear}</span>}
                {!isLocked && item.runtime && <span>• {item.runtime} min</span>}
                {!isLocked && item.genres?.slice(0, 2).map((g) => (
                  <span key={g} className="text-zinc-300">• {g}</span>
                ))}
              </div>
            </div>
          </div>

          {!isLocked && item.connections?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.connections.slice(0, 3).map((conn, idx) => {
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
            <p className="text-[11px] text-zinc-400 line-clamp-3 leading-relaxed">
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
        className={`group relative flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer select-none shadow-lg ${
          isLocked
            ? 'border-purple-400/50 bg-[#170c26] hover:border-purple-300 hover:shadow-[0_0_24px_rgba(168,85,247,0.35)]'
            : 'border-white/10 bg-zinc-900/90 hover:border-amber-400/60 hover:-translate-y-1 hover:shadow-2xl'
        }`}
      >
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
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
              {item.capsuleMeta?.hasActiveReleaseAlert && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black animate-pulse">
                  🎟️
                </span>
              )}
            </div>
          ) : primaryConn || albumCount > 0 ? (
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
              {albumCount > 0 && (
                <span
                  title={`Abre ${albumCount} ${albumCount === 1 ? 'álbum' : 'álbuns'} na Calçada da Fama`}
                  className="px-1.5 py-0.5 rounded-full bg-zinc-950/85 border border-amber-400/70 text-amber-200 text-[9.5px] font-black inline-flex items-center gap-0.5 shrink-0 shadow backdrop-blur-md"
                >
                  <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                  <span>{albumCount}</span>
                </span>
              )}
            </div>
          ) : null}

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
            ) : item.connections?.length > 1 ? (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-[9.5px] font-black">
                {item.connections.length} conexões
              </span>
            ) : (
              <span />
            )}

            {item.releaseYear && (
              <span className="text-[10px] font-mono font-bold text-zinc-300 bg-black/70 px-1.5 py-0.5 rounded">
                {item.releaseYear}
              </span>
            )}
          </div>
        </div>

        <div className="p-2.5 flex flex-col gap-0.5 bg-zinc-950/90">
          <h3 className="text-xs font-bold text-zinc-100 truncate group-hover:text-amber-300 transition">
            {item.title}
          </h3>
          <span className="text-[10px] text-zinc-500 truncate">
            {isLocked
              ? 'Sinopse e detalhes travados'
              : item.watched
                ? item.genres?.slice(0, 2).join(' • ') || 'Catálogo Pessoal'
                : item.actionHint || 'Para Assistir'}
          </span>
        </div>
      </div>

      {renderFloatingPreview()}
    </>
  );
}
