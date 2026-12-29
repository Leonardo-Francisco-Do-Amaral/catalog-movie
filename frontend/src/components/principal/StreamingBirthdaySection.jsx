import React, { useRef } from 'react';
import { ArrowRight, Cake, ChevronLeft, ChevronRight, Sparkles, Trophy, User } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import { getStreamingPinKey } from './streamingHelpers';
import StreamingPosterCard from './StreamingPosterCard';

function getRankBadgeClass(rank) {
  const r = String(rank || '').toUpperCase();
  if (r.startsWith('X') || r === 'SS' || r === 'S') {
    return 'bg-gradient-to-r from-fuchsia-500/25 via-amber-400/25 to-cyan-400/25 border-amber-300/60 text-amber-100';
  }
  if (r.startsWith('A')) {
    return 'bg-amber-500/20 border-amber-400/55 text-amber-200';
  }
  if (r === 'B' || r === 'C') {
    return 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200';
  }
  return 'bg-zinc-800/80 border-white/15 text-zinc-200';
}

function BirthdayPersonRow({
  person,
  activeHoverKey,
  onSetActiveHoverKey = () => {},
  includeLab = false,
  onOpenDetail = () => {},
  onRegisterMovie = () => {},
  onEditMovie = () => {},
  onNavigateTab = () => {},
  onOpenAlbum = () => {},
  onTogglePin = null,
  pinningKeys = null,
}) {
  const scrollRef = useRef(null);
  const photoUrl = person.photoUrl ? resolveBackendAssetUrl(person.photoUrl) : null;

  const scrollRow = (dir) => {
    onSetActiveHoverKey(null);
    if (!scrollRef.current) return;
    const { clientWidth } = scrollRef.current;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -clientWidth * 0.78 : clientWidth * 0.78,
      behavior: 'smooth',
    });
  };

  const headlineText = person.isBirthdayToday
    ? person.isDeceased
      ? `Hoje seria aniversário de ${person.name} • Homenagem`
      : `Hoje é aniversário de ${person.name}${person.age ? ` (${person.age} anos)` : ''}!`
    : `Próximo aniversário: ${person.name} • ${person.birthdayBr?.slice(0, 5)} (em ${person.daysUntilBirthday} dia${person.daysUntilBirthday === 1 ? '' : 's'})`;

  return (
    <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-950/20 via-zinc-950 to-zinc-950 p-4 sm:p-5 flex flex-col gap-3.5 shadow-xl group/bday">
      {/* Cabeçalho da Pessoa */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={person.name}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-amber-400/60 shadow-lg shrink-0"
            />
          ) : (
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-zinc-900 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <User className="w-6 h-6" />
            </div>
          )}

          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                <Cake className="w-3 h-3" />
                <span>{person.isBirthdayToday ? 'Aniversariante de Hoje' : 'Próximo no Calendário'}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-200 text-[10px] font-bold">
                {person.icon} {person.roleLabel}
              </span>
              {person.birthdayBr && (
                <span className="text-[10.5px] font-mono text-zinc-400">
                  • {person.birthdayBr}
                </span>
              )}
            </div>

            <h3 className="text-sm sm:text-base font-black text-white leading-snug">
              {headlineText}
            </h3>
            <p className="text-[11px] text-zinc-400 truncate">
              Filmes de <strong className="text-amber-200">{person.name}</strong> no Álbum da Fama para você assistir
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenAlbum(person)}
          className="px-3 py-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition shrink-0 self-start sm:self-center"
        >
          <span>Ver no Álbum</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Cartão Criativo de Progresso no Álbum da Fama */}
      {person.albumProgress && (
        <div className="rounded-2xl border border-amber-400/25 bg-zinc-950/75 px-3.5 py-3 flex flex-col gap-2.5 shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10.5px] font-black uppercase tracking-wider ${getRankBadgeClass(
                  person.albumProgress.rpgRank
                )}`}
              >
                <Trophy className="w-3 h-3" />
                <span>
                  Rank {person.albumProgress.rpgRank}
                  {person.albumProgress.rpgClassLabel
                    ? ` • ${person.albumProgress.rpgClassLabel}`
                    : ''}
                </span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-100 text-[10.5px] font-bold">
                <span>
                  {person.albumProgress.watchedCount} / {person.albumProgress.ceiling} filmes
                </span>
                <span className="text-amber-300 font-black">
                  ({person.albumProgress.percentage}%)
                </span>
              </span>

              {person.albumProgress.statusTierLabel && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[10.5px] font-bold">
                  <Sparkles className="w-3 h-3" />
                  <span>{person.albumProgress.statusTierLabel}</span>
                </span>
              )}

              {person.albumProgress.extraStars > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-200 text-[10.5px] font-black">
                  +{person.albumProgress.extraStars} ★ extra
                </span>
              )}

              {person.albumProgress.nextRank && person.albumProgress.filmsToNextRank != null && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[10.5px] font-extrabold">
                  <span>
                    {person.albumProgress.nextRankIsExtraStar
                      ? `Próx. +1 ★ Extra: faltam ${person.albumProgress.filmsToNextRank} ${
                          person.albumProgress.filmsToNextRank === 1 ? 'filme' : 'filmes'
                        }`
                      : `Próx. Rank ${person.albumProgress.nextRank}: ${
                          person.albumProgress.filmsToNextRank === 1 ? 'falta' : 'faltam'
                        } ${person.albumProgress.filmsToNextRank} ${
                          person.albumProgress.filmsToNextRank === 1 ? 'filme' : 'filmes'
                        }`}
                  </span>
                </span>
              )}
            </div>

            {person.albumProgress.albumNumber != null && (
              <span className="text-[10.5px] font-mono text-zinc-400">
                Figurinha #{person.albumProgress.albumNumber}
              </span>
            )}
          </div>

          <div className="h-1.5 w-full rounded-full bg-zinc-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-700"
              style={{
                width: `${Math.min(100, Math.max(person.albumProgress.watchedCount > 0 ? 5 : 2, person.albumProgress.percentage || 0))}%`,
              }}
            />
          </div>

          <p className="text-xs sm:text-[13px] text-amber-50/95 font-medium leading-relaxed">
            {person.albumProgress.creativeLine}
          </p>
        </div>
      )}

      {/* Carrossel dos Filmes Para Assistir dessa Pessoa */}
      <div data-carousel-track="1" className="relative w-full">
        <button
          type="button"
          onMouseEnter={() => onSetActiveHoverKey(null)}
          onClick={() => scrollRow('left')}
          aria-label={`Rolar filmes de ${person.name} para esquerda`}
          className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-zinc-950/90 hover:bg-amber-500 hover:text-slate-950 text-zinc-200 border border-white/20 items-center justify-center shadow-xl opacity-70 group-hover/bday:opacity-100 transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide scroll-smooth py-1.5 px-0.5"
        >
          {person.items.map((item) => {
            const hoverKey = `bday_${person.starId}::${item.uid}`;
            const pinKey = getStreamingPinKey(item);
            return (
              <div
                key={hoverKey}
                className="flex-shrink-0 w-[140px] sm:w-[160px] md:w-[174px]"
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
          aria-label={`Rolar filmes de ${person.name} para direita`}
          className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-zinc-950/90 hover:bg-amber-500 hover:text-slate-950 text-zinc-200 border border-white/20 items-center justify-center shadow-xl opacity-70 group-hover/bday:opacity-100 transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function StreamingBirthdaySection({
  celebrations = [],
  activeHoverKey,
  onSetActiveHoverKey = () => {},
  includeLab = false,
  onOpenDetail = () => {},
  onRegisterMovie = () => {},
  onEditMovie = () => {},
  onNavigateTab = () => {},
  onOpenAlbum = () => {},
  onTogglePin = null,
  pinningKeys = null,
}) {
  if (!Array.isArray(celebrations) || celebrations.length === 0) return null;

  const hasToday = celebrations.some((p) => p.isBirthdayToday);

  return (
    <section className="flex flex-col gap-3.5 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300">
            <Cake className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-200">
              {hasToday
                ? 'Aniversariantes de Hoje no Álbum da Fama'
                : 'Próximo Aniversário no Álbum da Fama'}
            </h3>
            <p className="text-[11px] text-zinc-400">
              {hasToday
                ? `Comemorando ${celebrations.length} ${celebrations.length === 1 ? 'estrela individual' : 'estrelas individuais'} (ator, diretor, dublador ou compositor)`
                : 'Nenhuma estrela individual faz aniversário hoje — em destaque o próximo aniversário do calendário'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {celebrations.map((person) => (
          <BirthdayPersonRow
            key={person.starId}
            person={person}
            activeHoverKey={activeHoverKey}
            onSetActiveHoverKey={onSetActiveHoverKey}
            includeLab={includeLab}
            onOpenDetail={onOpenDetail}
            onRegisterMovie={onRegisterMovie}
            onEditMovie={onEditMovie}
            onNavigateTab={onNavigateTab}
            onOpenAlbum={onOpenAlbum}
            onTogglePin={onTogglePin}
            pinningKeys={pinningKeys}
          />
        ))}
      </div>
    </section>
  );
}
