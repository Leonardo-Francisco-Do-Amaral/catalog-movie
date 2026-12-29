import React, { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAccentStyle, getStreamingPinKey } from './streamingHelpers';
import StreamingPosterCard from './StreamingPosterCard';

export default function StreamingCarouselRow({
  row,
  activeHoverKey,
  onSetActiveHoverKey = () => {},
  includeLab = false,
  onOpenDetail = () => {},
  onRegisterMovie = () => {},
  onEditMovie = () => {},
  onNavigateTab = () => {},
  onTogglePin = null,
  pinningKeys = null,
}) {
  const scrollRef = useRef(null);

  if (!row || !Array.isArray(row.items) || row.items.length === 0) {
    return null;
  }

  const accentStyle = getAccentStyle(row.accent);

  const scrollRow = (direction) => {
    onSetActiveHoverKey(null);
    if (!scrollRef.current) return;
    const { clientWidth } = scrollRef.current;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -clientWidth * 0.78 : clientWidth * 0.78,
      behavior: 'smooth',
    });
  };

  return (
    <section className="relative flex flex-col gap-2.5 group/row">
      {/* Cabeçalho da Fileira */}
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-lg">{row.icon}</span>
            <h3 className={`text-sm sm:text-base font-black uppercase tracking-wider ${accentStyle.title}`}>
              {row.title}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-white/10 text-[10px] font-mono text-zinc-400">
              {row.items.length} {row.items.length === 1 ? 'título' : 'títulos'}
            </span>
          </div>
          {row.subtitle && (
            <p className="text-[11px] text-zinc-400 mt-0.5">{row.subtitle}</p>
          )}
        </div>

        {row.portalTab && row.portalLabel && (
          <button
            type="button"
            onClick={() => onNavigateTab(row.portalTab, row.portalScope)}
            className={`px-3 py-1.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition shrink-0 ${accentStyle.pill}`}
          >
            <span>{row.portalLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Carrossel Horizontal */}
      <div data-carousel-track="1" className="relative w-full">
        <button
          type="button"
          onMouseEnter={() => onSetActiveHoverKey(null)}
          onClick={() => scrollRow('left')}
          aria-label={`Rolar ${row.title} para esquerda`}
          className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-zinc-950/90 hover:bg-amber-500 hover:text-slate-950 text-zinc-200 border border-white/20 items-center justify-center shadow-xl opacity-70 group-hover/row:opacity-100 transition cursor-pointer backdrop-blur-md"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide scroll-smooth py-2 px-1"
        >
          {row.items.map((item) => {
            const hoverKey = `${row.id}::${item.uid}`;
            const pinKey = getStreamingPinKey(item);
            return (
              <div
                key={hoverKey}
                className="flex-shrink-0 w-[142px] sm:w-[164px] md:w-[178px] lg:w-[186px]"
              >
                <StreamingPosterCard
                  item={item}
                  hoverKey={hoverKey}
                  activeHoverKey={activeHoverKey}
                  onSetActiveHoverKey={onSetActiveHoverKey}
                  includeLab={includeLab}
                  onOpenDetail={onOpenDetail}
                  onRegisterMovie={onRegisterMovie}
                  onEditMovie={onEditMovie}
                  onNavigateTab={onNavigateTab}
                  onTogglePin={onTogglePin}
                  isPinning={Boolean(pinningKeys?.has(pinKey))}
                />
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onMouseEnter={() => onSetActiveHoverKey(null)}
          onClick={() => scrollRow('right')}
          aria-label={`Rolar ${row.title} para direita`}
          className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-zinc-950/90 hover:bg-amber-500 hover:text-slate-950 text-zinc-200 border border-white/20 items-center justify-center shadow-xl opacity-70 group-hover/row:opacity-100 transition cursor-pointer backdrop-blur-md"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}
