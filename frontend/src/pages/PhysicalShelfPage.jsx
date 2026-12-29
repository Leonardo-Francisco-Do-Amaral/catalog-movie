import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  Disc3,
  Film,
  Filter,
  LayoutGrid,
  Library,
  Lock,
  PackageOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Table2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../utils/apiConfig';
import {
  CastStarsCluster,
  CastTierStarIcon,
  OscarSummaryBadge,
} from '../components/physicalShelf/PhysicalShelfBadges';
import { buildShelfCastAndOscarSummary } from '../components/physicalShelf/physicalShelfBadgesUtils';
import PhysicalDeckPlayer from '../components/physicalShelf/PhysicalDeckPlayer';
import PhysicalEjectToCaseModal from '../components/physicalShelf/PhysicalEjectToCaseModal';
import PhysicalRevealStarsOverlay from '../components/physicalShelf/PhysicalRevealStarsOverlay';
import PhysicalShelfAddModal from '../components/physicalShelf/PhysicalShelfAddModal';
import PhysicalShelfBatchModal from '../components/physicalShelf/PhysicalShelfBatchModal';
import { SHELF_PENDING_OPEN_STORAGE_KEY } from '../components/physicalShelf/PhysicalShelfMatchedToast';
import PhysicalShelfModal from '../components/physicalShelf/PhysicalShelfModal';
import {
  isShelfSoundEnabled,
  playCaseFlip,
  playCaseSnap,
  playLockedVaultTone,
  setShelfSoundEnabled,
} from '../utils/shelfAudio';
import '../components/physicalShelf/physicalShelf.css';

const VIEW_MODE_STORAGE_KEY = 'cine_physical_shelf_view_mode_v3';
const DARK_TEXT_OUTLINE_SHADOW =
  '-1px -1px 0 #050507, 1px -1px 0 #050507, -1px 1px 0 #050507, 1px 1px 0 #050507, 0 -1px 0 #050507, 0 1px 0 #050507, -1px 0 0 #050507, 1px 0 0 #050507';

const CATEGORY_THEME = {
  bluray_original: {
    shortTag: 'BLU-RAY',
    fullLabel: 'Blu-ray Original',
    caseTopClass:
      'bg-gradient-to-b from-sky-500/95 via-blue-600/95 to-blue-800/95 border-b border-sky-300/60 text-white',
    caseFrameClass:
      'border-sky-400/50 hover:border-sky-300/95 shadow-[0_12px_28px_rgba(14,165,233,0.22)]',
    spineCapClass:
      'bg-gradient-to-b from-sky-400/95 to-blue-700/95 border-b border-sky-200/45 text-white',
    spineHeightClass: 'h-[296px] sm:h-[330px]',
    coverAspectClass: 'aspect-[2/3]',
    capText: 'BLU-RAY',
    frontCapText: 'BLU-RAY',
  },
  bluray_alternativo: {
    shortTag: 'BD ALT',
    fullLabel: 'Blu-ray Alternativo',
    caseTopClass:
      'bg-gradient-to-b from-violet-600/90 via-zinc-900 to-zinc-950 border-b border-violet-300/45 text-violet-100',
    caseFrameClass:
      'border-violet-400/50 hover:border-violet-300/95 shadow-[0_12px_28px_rgba(139,92,246,0.22)]',
    spineCapClass:
      'bg-gradient-to-b from-violet-500/90 to-zinc-900 border-b border-violet-300/40 text-violet-100',
    spineHeightClass: 'h-[296px] sm:h-[330px]',
    coverAspectClass: 'aspect-[2/3]',
    capText: 'BD ALT',
    frontCapText: 'BLU-RAY • ALT',
  },
  dvd_original: {
    shortTag: 'DVD',
    fullLabel: 'DVD Original',
    caseTopClass:
      'bg-gradient-to-b from-zinc-800 via-zinc-900 to-black border-b border-zinc-500/50 text-amber-200',
    caseFrameClass:
      'border-zinc-600/75 hover:border-amber-400/85 shadow-[0_12px_28px_rgba(0,0,0,0.8)]',
    spineCapClass:
      'bg-gradient-to-b from-zinc-700 to-zinc-950 border-b border-zinc-500/45 text-amber-200',
    spineHeightClass: 'h-[328px] sm:h-[364px]',
    coverAspectClass: 'aspect-[2/3.18]',
    capText: 'DVD',
    frontCapText: 'DVD',
  },
};

function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getSpineTitleSizeClass(title, isBoxSet) {
  const len = String(title || '').length;
  if (isBoxSet) return 'text-[13px] sm:text-[14px]';
  if (len <= 18) return 'text-[12.5px] sm:text-[13.5px]';
  if (len <= 28) return 'text-[11px] sm:text-[12px]';
  return 'text-[10px] sm:text-[10.5px]';
}

function packRowsForBookcase(items, interiorWidth, viewMode) {
  if (!items.length) return [];
  const safeWidth = Math.max(interiorWidth || 900, 260);
  const isCompact = safeWidth < 640;

  if (viewMode === 'covers') {
    const cardW = isCompact ? 130 : 148;
    const gap = isCompact ? 12 : 16;
    const usableW = Math.max(cardW * 2 + gap, safeWidth - (isCompact ? 26 : 44));
    const perRow = Math.max(2, Math.floor((usableW + gap) / (cardW + gap)));
    const rows = [];
    for (let i = 0; i < items.length; i += perRow) {
      rows.push(items.slice(i, i + perRow));
    }
    return rows;
  }

  // Modo Lombadas XL: largura real variável (caixinha normal vs Box Trilogia)
  const gap = isCompact ? 8 : 10;
  const standardW = isCompact ? 60 : 70;
  const boxW = isCompact ? 114 : 132;
  const maxRowWidth = safeWidth - (isCompact ? 26 : 44);

  const rows = [];
  let current = [];
  let used = 0;

  for (const item of items) {
    const w = item.isBoxSet ? boxW : standardW;
    const needed = current.length === 0 ? w : used + gap + w;
    if (current.length > 0 && needed > maxRowWidth) {
      rows.push(current);
      current = [item];
      used = w;
    } else {
      current.push(item);
      used = needed;
    }
  }
  if (current.length > 0) rows.push(current);
  return rows;
}

function SpineXlFace({
  item,
  theme,
  posterUrl,
  isLocked,
  spineBg,
  spineAccent,
  isGrayscale,
  displayRating,
  ratingPopping = false,
  castOscarSummary = null,
}) {
  // Sem borda colorida especial em volta: visual limpo com P&B nos não vistos e visual próprio no Cofre
  const rimCls = isLocked
    ? 'border border-purple-400/65'
    : isGrayscale
      ? 'border border-zinc-700/70'
      : 'border border-white/25';

  const titleColor = isLocked ? '#f3e8ff' : isGrayscale ? '#f4f4f5' : spineAccent || '#ffffff';
  const showWatchedBadges = !isLocked && !isGrayscale;
  const castStars = showWatchedBadges ? castOscarSummary?.castStars || [] : [];
  const oscarWins = showWatchedBadges ? Number(castOscarSummary?.oscarWins || 0) : 0;
  const oscarNominations = showWatchedBadges ? Number(castOscarSummary?.oscarNominations || 0) : 0;
  const hasOscarMarker = oscarWins > 0 || oscarNominations > 0;

  return (
    <div
      className={`ps-spine-xl w-full h-full overflow-hidden ${rimCls} ${
        item.isBoxSet ? 'ps-box-grooves' : ''
      }`}
      style={{
        background: isLocked
          ? `linear-gradient(180deg, ${spineBg} 0%, #09090b 100%)`
          : isGrayscale
            ? 'linear-gradient(180deg, #18181b 0%, #09090b 100%)'
            : `linear-gradient(180deg, ${spineAccent}44 0%, ${spineBg} 50%, ${spineAccent}33 100%)`,
        borderColor: !isLocked && !isGrayscale && spineAccent ? `${spineAccent}80` : undefined,
      }}
    >
      {/* Fundo da lombada: imagem + cor bem visíveis nos vistos, P&B discreto nos não vistos */}
      <div
        className={`absolute inset-0 pointer-events-none ${isGrayscale ? 'ps-bw-unwatched' : ''}`}
      >
        {posterUrl && (
          <img
            src={posterUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover ${
              isLocked ? 'opacity-10' : isGrayscale ? 'opacity-20' : 'opacity-55'
            }`}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: isLocked
              ? `linear-gradient(180deg, ${spineBg}df 0%, #09090be0 55%, #050507f5 100%)`
              : isGrayscale
                ? 'linear-gradient(180deg, rgba(24,24,27,0.78) 0%, rgba(9,9,11,0.76) 55%, rgba(5,5,7,0.88) 100%)'
                : `linear-gradient(180deg, ${spineAccent}55 0%, rgba(9,9,11,0.46) 50%, ${spineAccent}42 100%)`,
          }}
        />
      </div>

      {/* Cabeçalho da caixinha em P&B nos filmes não vistos */}
      <div className={`relative z-10 w-full flex flex-col shrink-0 ${isGrayscale ? 'ps-bw-unwatched' : ''}`}>
        <div
          className={`w-full h-7 sm:h-8 flex items-center justify-center text-[8px] sm:text-[8.5px] font-black tracking-[0.16em] ${theme.spineCapClass}`}
        >
          {item.isBoxSet ? 'BOX 3x' : theme.capText}
        </div>

        <span
          className="w-full h-[3px] opacity-90"
          style={{ backgroundColor: spineAccent }}
        />

        {(isLocked || item.editionLabel || hasOscarMarker) && (
          <div className="pt-1.5 px-1 flex flex-col items-center gap-1">
            {isLocked ? (
              <span className="px-1.5 py-0.5 rounded bg-purple-500/30 border border-purple-300/60 text-purple-100 text-[8px] font-black inline-flex items-center gap-0.5">
                <Lock className="w-2.5 h-2.5" />
                COFRE
              </span>
            ) : (
              <>
                {item.editionLabel && (
                  <span className="px-1 py-0.5 rounded bg-amber-400/15 border border-amber-300/40 text-amber-200 text-[7.5px] font-black uppercase tracking-tight leading-none text-center max-w-full truncate">
                    {item.editionLabel === 'Edição de 2 discos' ? '2 DISCOS' : item.editionLabel}
                  </span>
                )}
                {hasOscarMarker && (
                  <OscarSummaryBadge
                    oscarWins={oscarWins}
                    oscarNominations={oscarNominations}
                    compact
                  />
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Letreiro: branco nos não vistos (P&B) e colorido com contorno escuro + glow nos vistos */}
      <div className="relative z-20 flex-1 w-full flex items-center justify-center px-1.5 py-1.5 overflow-hidden">
        <span
          className={`ps-spine-title-xl font-black tracking-wide select-none ${
            castStars.length > 0 ? 'max-h-[168px] sm:max-h-[188px]' : 'max-h-[176px] sm:max-h-[196px]'
          } ${getSpineTitleSizeClass(item.displayTitle, item.isBoxSet)}`}
          style={{
            color: titleColor,
            textShadow:
              !isLocked && !isGrayscale
                ? `${DARK_TEXT_OUTLINE_SHADOW}, 0 2px 6px rgba(0,0,0,0.95), 0 0 12px ${
                    spineAccent || '#ffffff'
                  }66`
                : '0 2px 8px rgba(0,0,0,0.95)',
          }}
        >
          {item.displayTitle}
        </span>
      </div>

      {/* Rodapé da caixinha: até 3 estrelas maiores do elenco + mini-pôster + nota + ano */}
      <div
        className={`relative z-10 w-full pb-2.5 pt-1 px-1 flex flex-col items-center gap-1.5 shrink-0 ${
          isGrayscale ? 'ps-bw-unwatched' : ''
        }`}
      >
        {castStars.length > 0 && (
          <CastStarsCluster castStars={castStars} maxVisible={3} size={12} />
        )}

        <div className="relative w-7 h-10 sm:w-8 sm:h-11 rounded overflow-hidden border-2 border-[#050507] bg-zinc-900 shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={item.displayTitle}
              loading="lazy"
              className={`w-full h-full object-cover ${isLocked ? 'brightness-50 saturate-50' : ''}`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Film className="w-3 h-3 text-zinc-600" />
            </div>
          )}
          {isLocked && (
            <div className="absolute inset-0 bg-purple-950/50 flex items-center justify-center">
              <Lock className="w-3 h-3 text-purple-100" />
            </div>
          )}
        </div>

        {!isLocked && displayRating > 0 && (
          <span
            title={`Nota no catálogo: ${Number(displayRating).toFixed(2)}`}
            className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded bg-[#141008]/92 border-2 border-[#050507] text-[8.5px] font-mono font-black text-amber-300 leading-none shadow-[0_2px_8px_rgba(0,0,0,0.95),inset_0_0_8px_rgba(251,191,36,0.22)] ${
              ratingPopping ? 'ps-rating-stamp-pop' : ''
            }`}
            style={{ textShadow: DARK_TEXT_OUTLINE_SHADOW }}
          >
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            <span>{Number(displayRating).toFixed(1)}</span>
          </span>
        )}

        <span
          className="text-[9.5px] font-mono font-bold text-zinc-100 leading-none"
          style={{ textShadow: `${DARK_TEXT_OUTLINE_SHADOW}, 0 2px 6px rgba(0,0,0,0.98)` }}
        >
          {item.isBoxSet ? '07–11' : item.releaseYear || '—'}
        </span>
      </div>
    </div>
  );
}

function SpineXlItem({
  item,
  idxInRow,
  rowLength,
  isHovered,
  revealState,
  registerRef,
  onHoverChange,
  onSelect,
}) {
  const theme = CATEGORY_THEME[item.category] || CATEGORY_THEME.bluray_original;
  const posterUrl = resolveBackendAssetUrl(item.primaryPosterUrl);
  const isLocked = Boolean(item.anyCapsuleLocked);
  const spineBg = isLocked ? '#1e1033' : item.spineStyle?.bg || '#18181b';
  const spineAccent = isLocked ? '#c084fc' : item.spineStyle?.accent || '#38bdf8';

  const revealPhase = revealState?.itemId === item.id ? revealState.phase : null;
  const isNaturallyColored = isLocked || (item.allWatched && !item.hasPendingReturn);
  const isBwNormally = !isLocked && !isNaturallyColored;

  const alignRight = idxInRow >= rowLength - 2 && rowLength > 4;
  const alignLeft = idxInRow <= 1 && rowLength > 4;

  const widthClass = item.isBoxSet ? 'w-[114px] sm:w-[132px]' : 'w-[60px] sm:w-[70px]';
  const ratingForReveal = revealState?.ratingValue ?? item.bestUserRating;
  const castOscarSummary = useMemo(() => buildShelfCastAndOscarSummary(item), [item]);
  const hasCastOrOscar =
    !isLocked &&
    !isBwNormally &&
    (castOscarSummary.castStars.length > 0 ||
      castOscarSummary.oscarWins > 0 ||
      castOscarSummary.oscarNominations > 0);

  return (
    <div
      ref={(el) => registerRef(item.id, el)}
      className={`relative shrink-0 ${revealPhase ? 'z-30' : ''}`}
      onMouseEnter={() => onHoverChange(item.id)}
      onMouseLeave={() => onHoverChange(null)}
    >
      {/* Preview flutuante ao passar o mouse na lombada */}
      {isHovered && !revealPhase && (
        <div
          className={`pointer-events-none hidden sm:flex flex-col gap-2 absolute bottom-[calc(100%+18px)] z-50 w-64 rounded-2xl border border-amber-300/30 bg-zinc-950/95 backdrop-blur-md p-2.5 shadow-[0_20px_55px_rgba(0,0,0,0.95)] ${
            alignRight ? 'right-0' : alignLeft ? 'left-0' : 'left-1/2 -translate-x-1/2'
          }`}
        >
          <div className="flex gap-2.5 items-center">
            <div className="relative w-12 h-[72px] rounded-lg overflow-hidden bg-zinc-900 border border-white/15 shrink-0">
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={item.displayTitle}
                  className={`w-full h-full object-cover ${
                    isLocked
                      ? 'brightness-50 saturate-50'
                      : isBwNormally
                        ? 'ps-bw-unwatched'
                        : ''
                  }`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Film className="w-4 h-4 text-zinc-600" />
                </div>
              )}
              {isLocked && (
                <div className="absolute inset-0 bg-purple-950/55 flex items-center justify-center">
                  <Lock className="w-3.5 h-3.5 text-purple-100" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <div className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">
                {theme.fullLabel}
              </div>
              <div className="text-[11.5px] font-black text-white leading-tight line-clamp-2">
                {item.displayTitle}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                <span>{item.isBoxSet ? '2007–2011' : item.releaseYear || '—'}</span>
                {item.editionLabel && (
                  <span className="text-amber-300 truncate">• {item.editionLabel}</span>
                )}
              </div>
              <div className="text-[10px] font-bold">
                {isLocked ? (
                  <span className="text-purple-200 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Cofre Anti-Spoiler
                  </span>
                ) : item.hasPendingReturn ? (
                  <span className="text-sky-300 inline-flex items-center gap-1">
                    <Disc3 className="w-3 h-3" />
                    Na Bandeja • Retirar &amp; Guardar
                  </span>
                ) : item.isBoxSet ? (
                  <span className="text-emerald-300">
                    {item.watchedCount}/{item.totalFilms} assistidos
                  </span>
                ) : item.allWatched ? (
                  <span className="text-emerald-300 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Assistido
                    {item.bestUserRating ? ` • ★ ${Number(item.bestUserRating).toFixed(1)}` : ''}
                  </span>
                ) : (
                  <span className="text-zinc-400">Na estante • Não visto (P&amp;B)</span>
                )}
              </div>
            </div>
          </div>

          {hasCastOrOscar && (
            <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
              {(castOscarSummary.oscarWins > 0 || castOscarSummary.oscarNominations > 0) && (
                <div className="flex items-center gap-1.5">
                  <OscarSummaryBadge
                    oscarWins={castOscarSummary.oscarWins}
                    oscarNominations={castOscarSummary.oscarNominations}
                    compact={false}
                  />
                </div>
              )}
              {castOscarSummary.castStars.length > 0 && (
                <div className="flex flex-col gap-1">
                  {castOscarSummary.castStars.slice(0, 3).map((st) => (
                    <div key={st.key} className="flex items-center gap-1.5 text-[10px] leading-tight">
                      <CastTierStarIcon entry={st} size={11} />
                      <span className="text-zinc-100 font-bold truncate flex-1">{st.name}</span>
                      <span className="text-zinc-400 text-[9px] shrink-0">{st.shortTag}</span>
                    </div>
                  ))}
                  {castOscarSummary.castStars.length > 3 && (
                    <span className="text-[9px] text-zinc-500 font-semibold">
                      +{castOscarSummary.castStars.length - 3} na aba ⭐ Elenco
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={`${item.displayTitle} (${theme.fullLabel})`}
        className={`relative block shrink-0 cursor-pointer text-left focus:outline-none ${theme.spineHeightClass} ${widthClass}`}
      >
        {revealPhase && <span className="ps-target-spotlight-ring" />}

        {revealPhase ? (
          <>
            {/* Base P&B (antes ou por baixo da subida da cor) */}
            <SpineXlFace
              item={item}
              theme={theme}
              posterUrl={posterUrl}
              isLocked={isLocked}
              spineBg={spineBg}
              spineAccent={spineAccent}
              isGrayscale
              displayRating={null}
              castOscarSummary={castOscarSummary}
            />

            {/* Camada colorida subindo de baixo p/ cima via cortina 100% GPU */}
            {revealPhase === 'colorizing' && (
              <div className="ps-reveal-curtain-outer">
                <div className="ps-reveal-beam" />
                <div className="ps-reveal-curtain-inner">
                  <SpineXlFace
                    item={item}
                    theme={theme}
                    posterUrl={posterUrl}
                    isLocked={isLocked}
                    spineBg={spineBg}
                    spineAccent={spineAccent}
                    isGrayscale={false}
                    displayRating={null}
                    castOscarSummary={castOscarSummary}
                  />
                </div>
              </div>
            )}

            {revealPhase === 'rating' && (
              <div className="pointer-events-none absolute inset-0">
                <SpineXlFace
                  item={item}
                  theme={theme}
                  posterUrl={posterUrl}
                  isLocked={isLocked}
                  spineBg={spineBg}
                  spineAccent={spineAccent}
                  isGrayscale={false}
                  displayRating={ratingForReveal}
                  ratingPopping
                  castOscarSummary={castOscarSummary}
                />
              </div>
            )}

            <PhysicalRevealStarsOverlay phase={revealPhase} />
          </>
        ) : (
          <SpineXlFace
            item={item}
            theme={theme}
            posterUrl={posterUrl}
            isLocked={isLocked}
            spineBg={spineBg}
            spineAccent={spineAccent}
            isGrayscale={isBwNormally}
            displayRating={isLocked || isBwNormally ? null : item.bestUserRating}
            castOscarSummary={castOscarSummary}
          />
        )}
      </button>
    </div>
  );
}

function FrontCoverBody({
  item,
  theme,
  posterUrl,
  films,
  isLocked,
  connCount,
  isGrayscale,
  displayRating,
  ratingPopping = false,
  castOscarSummary = null,
}) {
  const showWatchedOscar =
    !isLocked &&
    !isGrayscale &&
    ((castOscarSummary?.oscarWins || 0) > 0 || (castOscarSummary?.oscarNominations || 0) > 0);
  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-zinc-900 transition-all duration-300 group-hover:-translate-y-1.5 ${
        isLocked
          ? 'border-2 border-purple-400/65 shadow-[0_14px_30px_rgba(168,85,247,0.3)]'
          : isGrayscale
            ? 'border-2 border-zinc-700/75 shadow-[0_12px_26px_rgba(0,0,0,0.65)]'
            : `border-2 ${theme.caseFrameClass}`
      }`}
    >
      {/* Toda a caixinha não vista fica em P&B (sem efeito extra em volta) */}
      <div className={isGrayscale ? 'ps-bw-unwatched' : ''}>
        <div
          className={`h-5 px-2 flex items-center justify-between text-[8.5px] font-black tracking-[0.18em] ${theme.caseTopClass}`}
        >
          <span>{theme.frontCapText}</span>
          {item.isBoxSet ? (
            <span className="px-1.5 rounded bg-amber-400 text-slate-950 tracking-normal">
              BOX 3x
            </span>
          ) : item.editionLabel ? (
            <span className="text-[7.5px] font-bold tracking-normal opacity-90 truncate max-w-[70px]">
              {item.editionLabel === 'Edição de 2 discos' ? '2 DISCOS' : item.editionLabel}
            </span>
          ) : null}
        </div>

        <div className={`relative w-full bg-zinc-900 overflow-hidden ${theme.coverAspectClass}`}>
        {item.isBoxSet && films.length === 3 ? (
          <div className="w-full h-full grid grid-cols-3 gap-0.5 bg-zinc-950">
            {films.map((f) => {
              const fPoster = resolveBackendAssetUrl(f.posterUrl);
              return (
                <div key={f.tmdbId} className="relative h-full overflow-hidden">
                  {fPoster ? (
                    <img
                      src={fPoster}
                      alt={f.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                      <Film className="w-4 h-4 text-zinc-500" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : posterUrl ? (
          <img
            src={posterUrl}
            alt={item.displayTitle}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
              isLocked ? 'brightness-55 saturate-50' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
            <Film className="w-6 h-6 text-zinc-500 mb-1" />
            <span className="text-[10px] font-bold text-zinc-400 line-clamp-3">
              {item.displayTitle}
            </span>
          </div>
        )}

        {isLocked && (
          <div className="absolute inset-0 bg-purple-950/50 flex flex-col items-center justify-center gap-1">
            <Lock className="w-6 h-6 text-purple-100 drop-shadow" />
            <span className="px-2 py-0.5 rounded-full bg-black/75 border border-purple-300/50 text-[8.5px] font-black uppercase tracking-widest text-amber-200">
              Cofre
            </span>
          </div>
        )}

        <div className="ps-case-sheen absolute inset-0" />

        {!isGrayscale && item.hasPendingReturn ? (
          <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-sky-400 text-slate-950 text-[8.5px] font-black uppercase tracking-wider shadow-lg animate-pulse inline-flex items-center gap-0.5">
            <Disc3 className="w-2.5 h-2.5" />
            <span>Na Bandeja</span>
          </div>
        ) : null}

        {!isLocked && !isGrayscale && connCount > 0 && (
          <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 border border-amber-400/40 text-[9px] font-black text-amber-200">
            ✨ {connCount}
          </div>
        )}

        {showWatchedOscar && (
          <div className="absolute bottom-1.5 left-1.5 z-10">
            <OscarSummaryBadge
              oscarWins={castOscarSummary.oscarWins}
              oscarNominations={castOscarSummary.oscarNominations}
              compact
            />
          </div>
        )}

        {isLocked ? (
          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-purple-950/90 border border-purple-300/50 text-[9px] font-black text-purple-100">
            Anti-Spoiler
          </div>
        ) : isGrayscale ? (
          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/80 border border-white/15 text-[9px] font-bold text-zinc-300">
            {item.hasPendingReturn ? 'Na bandeja' : 'Na estante'}
          </div>
        ) : item.isBoxSet ? (
          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/85 border border-emerald-400/50 text-[9.5px] font-mono font-black text-emerald-300">
            {item.watchedCount}/{item.totalFilms} vistos
          </div>
        ) : (
          <div
            className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/85 border border-emerald-400/55 text-[9.5px] font-mono font-black text-emerald-300 inline-flex items-center gap-1 ${
              ratingPopping ? 'ps-rating-stamp-pop' : ''
            }`}
          >
            <CheckCircle2 className="w-2.5 h-2.5" />
            {displayRating > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-amber-300">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                {Number(displayRating).toFixed(1)}
              </span>
            ) : (
              <span>Visto</span>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

function FrontCoverCase({ item, revealState, registerRef, onSelect }) {
  const theme = CATEGORY_THEME[item.category] || CATEGORY_THEME.bluray_original;
  const posterUrl = resolveBackendAssetUrl(item.primaryPosterUrl);
  const films = Array.isArray(item.films) ? item.films : [];
  const isLocked = Boolean(item.anyCapsuleLocked);
  const connCount = !isLocked ? (films[0]?.connections || []).length : 0;

  const revealPhase = revealState?.itemId === item.id ? revealState.phase : null;
  const isNaturallyColored = isLocked || (item.allWatched && !item.hasPendingReturn);
  const isBwNormally = !isLocked && !isNaturallyColored;
  const ratingForReveal = revealState?.ratingValue ?? item.bestUserRating;
  const isUnwatchedCover = isBwNormally && !revealPhase;
  const castOscarSummary = useMemo(() => buildShelfCastAndOscarSummary(item), [item]);

  return (
    <button
      ref={(el) => registerRef(item.id, el)}
      type="button"
      onClick={() => onSelect(item)}
      className="group w-[130px] sm:w-[148px] shrink-0 text-left flex flex-col gap-1.5 cursor-pointer focus:outline-none"
    >
      <div className="relative w-full">
        {revealPhase && <span className="ps-target-spotlight-ring" />}
        {item.isBoxSet && (
          <>
            <div className="absolute -top-1.5 -right-1.5 inset-0 rounded-xl border border-amber-400/35 bg-zinc-900/90 translate-x-1 -translate-y-1 pointer-events-none" />
            <div className="absolute -top-0.5 -right-0.5 inset-0 rounded-xl border border-amber-300/45 bg-zinc-900/95 translate-x-0.5 -translate-y-0.5 pointer-events-none" />
          </>
        )}

        {revealPhase ? (
          <div className="relative w-full">
            <FrontCoverBody
              item={item}
              theme={theme}
              posterUrl={posterUrl}
              films={films}
              isLocked={isLocked}
              connCount={connCount}
              isGrayscale
              displayRating={null}
              castOscarSummary={castOscarSummary}
            />

            {revealPhase === 'colorizing' && (
              <div className="ps-reveal-curtain-outer rounded-xl">
                <div className="ps-reveal-beam" />
                <div className="ps-reveal-curtain-inner">
                  <FrontCoverBody
                    item={item}
                    theme={theme}
                    posterUrl={posterUrl}
                    films={films}
                    isLocked={isLocked}
                    connCount={connCount}
                    isGrayscale={false}
                    displayRating={null}
                    castOscarSummary={castOscarSummary}
                  />
                </div>
              </div>
            )}

            {revealPhase === 'rating' && (
              <div className="pointer-events-none absolute inset-0">
                <FrontCoverBody
                  item={item}
                  theme={theme}
                  posterUrl={posterUrl}
                  films={films}
                  isLocked={isLocked}
                  connCount={connCount}
                  isGrayscale={false}
                  displayRating={ratingForReveal}
                  ratingPopping
                  castOscarSummary={castOscarSummary}
                />
              </div>
            )}

            <PhysicalRevealStarsOverlay phase={revealPhase} />
          </div>
        ) : (
          <FrontCoverBody
            item={item}
            theme={theme}
            posterUrl={posterUrl}
            films={films}
            isLocked={isLocked}
            connCount={connCount}
            isGrayscale={isBwNormally}
            displayRating={isLocked || isBwNormally ? null : item.bestUserRating}
            castOscarSummary={castOscarSummary}
          />
        )}
      </div>

      {/* Plaquinha abaixo do estojo: neutra nos não vistos, colorida e limpa nos vistos */}
      <div className="px-0.5 pb-1">
        <div
          className="text-[11px] font-black leading-tight line-clamp-2"
          style={{
            color: isLocked
              ? '#f3e8ff'
              : isUnwatchedCover
                ? '#d4d4d8'
                : item.spineStyle?.accent || '#f4f4f5',
            textShadow:
              !isLocked && !isUnwatchedCover ? '0 1px 3px rgba(0,0,0,0.95)' : undefined,
          }}
        >
          {item.displayTitle}
        </div>
        <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-zinc-400 mt-0.5">
          <span>{item.isBoxSet ? '2007–2011' : item.releaseYear || '—'}</span>
          {item.editionLabel && (
            <span
              className={`truncate ${
                isBwNormally && !revealPhase ? 'text-zinc-500' : 'text-amber-300/90'
              }`}
            >
              • {item.editionLabel}
            </span>
          )}
        </div>
        {!isLocked && !isUnwatchedCover && castOscarSummary.castStars.length > 0 && (
          <CastStarsCluster
            castStars={castOscarSummary.castStars}
            maxVisible={3}
            size={14}
            className="justify-start mt-1"
          />
        )}
      </div>
    </button>
  );
}

export default function PhysicalShelfPage({
  movies = [],
  onOpenMovieFormPrefilled = null,
  onEditCatalogMovie = null,
  onNavigateTab = () => {},
}) {
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'watched' | 'unwatched' | 'locked'
  const [formatFilter, setFormatFilter] = useState('all'); // 'all' | 'bluray_original' | 'bluray_alternativo' | 'dvd_original'
  const [minRatingFilter, setMinRatingFilter] = useState('all'); // 'all' | 'rated' | '9' | '8' | '7' | '6'
  const [genreFilter, setGenreFilter] = useState('all');
  const [sortBy, setSortBy] = useState('alpha'); // 'alpha' | 'rating_desc' | 'rating_asc' | 'year_desc' | 'year_asc' | 'format'

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedInitialFace, setSelectedInitialFace] = useState('front');
  const [completingRitual, setCompletingRitual] = useState(false);
  const [ejectRitualTarget, setEjectRitualTarget] = useState(null);
  const [revealState, setRevealState] = useState(null); // { itemId, phase: 'scrolling'|'colorizing'|'rating', ratingValue }
  const [activeInsertion, setActiveInsertion] = useState(null);
  const [hoveredSpineId, setHoveredSpineId] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(() => isShelfSoundEnabled());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);
  const hasLoadedRef = useRef(false);
  const deckAnchorRef = useRef(null);
  const interiorRef = useRef(null);
  const itemRefsMap = useRef(new Map());
  const revealTimersRef = useRef([]);
  const completingItemIdsRef = useRef(new Set());
  const [interiorWidth, setInteriorWidth] = useState(960);

  const registerItemRef = useCallback((id, el) => {
    if (el) {
      itemRefsMap.current.set(id, el);
    } else {
      itemRefsMap.current.delete(id);
    }
  }, []);

  const clearRevealTimers = useCallback(() => {
    revealTimersRef.current.forEach((id) => clearTimeout(id));
    revealTimersRef.current = [];
  }, []);

  useEffect(() => () => clearRevealTimers(), [clearRevealTimers]);

  const [viewMode, setViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      return saved === 'covers' ? 'covers' : 'spines';
    } catch {
      return 'spines';
    }
  });

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setShelfSoundEnabled(next);
  };

  const handleChangeViewMode = (mode) => {
    playCaseFlip();
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  const fetchShelf = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const includeLab =
        typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';
      const res = await axios.get(`${API_BASE_URL}/physical-shelf`, {
        params: { includeLab: includeLab ? '1' : '0' },
        timeout: 20000,
      });
      if (res.data?.success && res.data?.data) {
        hasLoadedRef.current = true;
        setPayload(res.data.data);
      } else {
        setError('Não foi possível carregar sua Estante Física.');
      }
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Erro ao carregar Estante Física.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShelf({ silent: hasLoadedRef.current });
  }, [movies.length, fetchShelf]);

  // Atualiza silenciosamente sempre que Cofre, Sessão Secreta, Quimera, Observatório ou Estante mudarem
  useEffect(() => {
    const onExternalSync = (ev) => {
      if (ev?.type === 'cine-physical-shelf-sync' && ev?.detail?.completedItemId) {
        return;
      }
      fetchShelf({ silent: true });
    };
    const syncEvents = [
      'cine-future-capsules-sync',
      'cine-secret-draw-sync',
      'cine-chimera-sync',
      'cine-observatory-sync',
      'cine-physical-shelf-sync',
    ];
    syncEvents.forEach((ev) => window.addEventListener(ev, onExternalSync));
    return () => {
      syncEvents.forEach((ev) => window.removeEventListener(ev, onExternalSync));
    };
  }, [fetchShelf]);

  const handleShelfSaved = useCallback(
    (result) => {
      playCaseSnap();
      if (result?.mode === 'single' && result?.item) {
        const lockedMsg = result.capsuleLocked
          ? ' Já entrou trancado automaticamente pelo Cofre.'
          : '';
        setSaveFeedback({
          tone: result.capsuleLocked ? 'purple' : 'emerald',
          text: `"${result.item.displayTitle}" foi adicionado à Estante Física.${lockedMsg}`,
        });
      } else if (result?.mode === 'batch') {
        const createdCount = Number(result.createdCount || 0);
        const skippedCount = Number(result.skippedCount || 0);
        const lockedCount = Number(result.lockedCount || 0);
        const parts = [
          `${createdCount} filme${createdCount === 1 ? '' : 's'} adicionado${createdCount === 1 ? '' : 's'} à Estante Física`,
        ];
        if (lockedCount > 0) {
          parts.push(`${lockedCount} já entrou trancado pelo Cofre`);
        }
        if (skippedCount > 0) {
          parts.push(`${skippedCount} ignorado${skippedCount === 1 ? '' : 's'} por duplicidade`);
        }
        setSaveFeedback({
          tone: lockedCount > 0 ? 'purple' : 'emerald',
          text: `${parts.join(' • ')}.`,
        });
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('cine-physical-shelf-sync'));
      }
      fetchShelf({ silent: true });
    },
    [fetchShelf]
  );

  useEffect(() => {
    const el = interiorRef.current;
    if (!el) return undefined;
    const measure = () => setInteriorWidth(el.clientWidth || 960);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [payload]);

  const handleSelectCase = useCallback((item, initialFace = 'front') => {
    if (item?.anyCapsuleLocked) {
      playLockedVaultTone();
    } else {
      playCaseSnap();
    }
    setSelectedInitialFace(initialFace);
    setSelectedItem(item);
  }, []);

  const handleInsertIntoDeck = (item, film) => {
    setActiveInsertion({ item, film });
    deckAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const allItems = useMemo(() => {
    const shelves = payload?.shelves || [];
    return shelves.flatMap((s) => s.items || []);
  }, [payload]);

  const resolvePendingFilmForItem = useCallback((item) => {
    if (!item) return null;
    const films = Array.isArray(item.films) ? item.films : [];
    const targetTmdb = item.pendingRituals?.[0]?.tmdbId;
    if (targetTmdb != null) {
      const exact = films.find((f) => Number(f.tmdbId) === Number(targetTmdb));
      if (exact) return exact;
    }
    return films[0] || null;
  }, []);

  // Mantém o estojo aberto e a bandeja sincronizados após atualizar payload
  useEffect(() => {
    if (allItems.length === 0) return;
    if (selectedItem?.id) {
      const updated = allItems.find((it) => it.id === selectedItem.id);
      if (updated && updated !== selectedItem) {
        setSelectedItem(updated);
      }
    }
    if (activeInsertion?.item?.id) {
      const updatedItem = allItems.find((it) => it.id === activeInsertion.item.id);
      if (updatedItem && updatedItem !== activeInsertion.item) {
        const updatedFilm =
          (updatedItem.films || []).find(
            (f) => Number(f.tmdbId) === Number(activeInsertion.film?.tmdbId)
          ) || updatedItem.films?.[0];
        if (updatedFilm) {
          setActiveInsertion({ item: updatedItem, film: updatedFilm });
        }
      }
    }
  }, [allItems, selectedItem, activeInsertion]);

  const pendingItemsList = useMemo(
    () => allItems.filter((it) => it.hasPendingReturn),
    [allItems]
  );

  // Quando há disco aguardando na bandeja (assistido no catálogo), carrega automaticamente na Bandeja!
  useEffect(() => {
    if (ejectRitualTarget || revealState || completingRitual) return;
    if (pendingItemsList.length === 0 || activeInsertion) return;
    const nextPending = pendingItemsList.find((it) => !completingItemIdsRef.current.has(it.id));
    if (!nextPending) return;
    const targetFilm = resolvePendingFilmForItem(nextPending);
    if (targetFilm) {
      setActiveInsertion({ item: nextPending, film: targetFilm });
    }
  }, [
    ejectRitualTarget,
    revealState,
    completingRitual,
    pendingItemsList,
    activeInsertion,
    resolvePendingFilmForItem,
  ]);

  // Atende clique em notificação externa ("Ir p/ Bandeja & Retirar") ou pedido de abertura de estojo
  useEffect(() => {
    if (allItems.length === 0) return undefined;
    const tryConsumePendingOpen = (rawReq = null) => {
      let req = rawReq;
      if (!req) {
        try {
          const saved = window.sessionStorage.getItem(SHELF_PENDING_OPEN_STORAGE_KEY);
          if (saved) req = JSON.parse(saved);
        } catch {
          req = null;
        }
      }
      if (!req?.itemId) return;
      const target = allItems.find((it) => it.id === req.itemId);
      if (target) {
        try {
          window.sessionStorage.removeItem(SHELF_PENDING_OPEN_STORAGE_KEY);
        } catch {
          // ignore
        }
        if (req.mode === 'tray') {
          const targetFilm =
            (target.films || []).find((f) => req.tmdbId && Number(f.tmdbId) === Number(req.tmdbId)) ||
            resolvePendingFilmForItem(target);
          if (targetFilm) {
            setSelectedItem(null);
            setActiveInsertion({ item: target, film: targetFilm });
            setTimeout(() => {
              deckAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 80);
          }
          return;
        }
        handleSelectCase(target, req.face || 'inside');
      }
    };

    tryConsumePendingOpen();
    const onOpenRequest = (ev) => tryConsumePendingOpen(ev?.detail);
    window.addEventListener('cine-physical-shelf-open-case', onOpenRequest);
    return () => window.removeEventListener('cine-physical-shelf-open-case', onOpenRequest);
  }, [allItems, handleSelectCase, resolvePendingFilmForItem]);

  const markItemReturnedLocally = useCallback((itemId) => {
    if (!itemId) return;
    setPayload((prev) => {
      if (!prev?.shelves) return prev;
      let removedCount = 0;
      const nextShelves = prev.shelves.map((shelf) => ({
        ...shelf,
        items: (shelf.items || []).map((it) => {
          if (it.id !== itemId || (!it.hasPendingReturn && !(it.pendingRituals || []).length)) {
            return it;
          }
          removedCount += 1;
          return {
            ...it,
            hasPendingReturn: false,
            pendingRituals: [],
          };
        }),
      }));
      if (removedCount === 0) return prev;
      const prevPending = Number(prev.summary?.pendingReturnCount || 0);
      return {
        ...prev,
        summary: prev.summary
          ? {
              ...prev.summary,
              pendingReturnCount: Math.max(0, prevPending - removedCount),
            }
          : prev.summary,
        shelves: nextShelves,
      };
    });
  }, []);

  const handleCompleteReturnRitual = useCallback(
    async (targetItem, targetFilm, { silentFeedback = false } = {}) => {
      if (!targetItem?.id || completingRitual) return;
      const includeLab =
        typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';
      completingItemIdsRef.current.add(targetItem.id);
      markItemReturnedLocally(targetItem.id);
      setActiveInsertion((prev) => (prev?.item?.id === targetItem.id ? null : prev));
      setCompletingRitual(true);
      try {
        const res = await axios.post(`${API_BASE_URL}/physical-shelf/rituals/complete`, {
          itemId: targetItem.id,
          tmdbId: targetFilm?.tmdbId ?? null,
          includeLab,
        });
        const nextPendingCount = Number(res.data?.data?.pendingCount ?? 0);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('cine-physical-shelf-sync', {
              detail: { pendingCount: nextPendingCount, completedItemId: targetItem.id },
            })
          );
        }
        if (!silentFeedback) {
          setSaveFeedback({
            tone: 'emerald',
            text: `"${targetItem.displayTitle}" foi retirado da bandeja e guardado na caixinha!`,
          });
        }
        await fetchShelf({ silent: true });
        setActiveInsertion((prev) => (prev?.item?.id === targetItem.id ? null : prev));
      } catch (err) {
        setSaveFeedback({
          tone: 'purple',
          text: err?.response?.data?.error || 'Não foi possível retirar a pendência do disco.',
        });
      } finally {
        completingItemIdsRef.current.delete(targetItem.id);
        setCompletingRitual(false);
      }
    },
    [completingRitual, fetchShelf, markItemReturnedLocally]
  );

  const handleTriggerEjectToCase = useCallback((targetItem, targetFilm) => {
    if (!targetItem || !targetFilm) {
      setActiveInsertion(null);
      return;
    }
    setEjectRitualTarget({ item: targetItem, film: targetFilm });
  }, []);

  const runPostCloseShelfReveal = useCallback(
    (targetItem, targetRating = null) => {
      if (!targetItem?.id) return;
      clearRevealTimers();

      // Se algum filtro esconder o item recém-assistido (ex: "Não vistos"), limpa para a câmera achá-lo!
      if (statusFilter === 'unwatched' || statusFilter === 'locked') {
        setStatusFilter('all');
      }

      const resolvedRating =
        targetRating ?? targetItem.bestUserRating ?? targetItem.films?.[0]?.userRating ?? null;

      setRevealState({
        itemId: targetItem.id,
        phase: 'scrolling',
        ratingValue: resolvedRating,
      });

      revealTimersRef.current.push(
        setTimeout(() => {
          const targetEl = itemRefsMap.current.get(targetItem.id);
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
          }
        }, 90)
      );

      // 1) A câmera chega e começa a ganhar cor devagar de baixo p/ cima com estrelas
      revealTimersRef.current.push(
        setTimeout(() => {
          setRevealState((prev) => (prev ? { ...prev, phase: 'colorizing' } : prev));
        }, 720)
      );

      // 2) Ao terminar de colorir, coloca e carimba a nota!
      revealTimersRef.current.push(
        setTimeout(() => {
          playCaseSnap();
          setRevealState((prev) => (prev ? { ...prev, phase: 'rating' } : prev));
        }, 3120)
      );

      // 3) Encerra revelação deixando o filme colorido na estante
      revealTimersRef.current.push(
        setTimeout(() => {
          setRevealState(null);
          setSaveFeedback({
            tone: 'emerald',
            text: `"${targetItem.displayTitle}" colorido na estante!`,
          });
        }, 4550)
      );
    },
    [clearRevealTimers, statusFilter]
  );

  const handleEjectAnimationFinished = useCallback(
    async (targetItem, targetFilm) => {
      const wasPending = Boolean(
        (targetItem?.pendingRituals || []).some(
          (r) => !r.tmdbId || Number(r.tmdbId) === Number(targetFilm?.tmdbId)
        ) || targetItem?.hasPendingReturn
      );

      if (targetItem?.id) {
        completingItemIdsRef.current.add(targetItem.id);
        markItemReturnedLocally(targetItem.id);
      }
      setEjectRitualTarget(null);
      setActiveInsertion(null);

      if (wasPending) {
        await handleCompleteReturnRitual(targetItem, targetFilm, { silentFeedback: true });
        runPostCloseShelfReveal(
          targetItem,
          targetFilm?.userRating ?? targetItem?.bestUserRating
        );
      } else {
        if (targetItem?.id) {
          completingItemIdsRef.current.delete(targetItem.id);
        }
        setSaveFeedback({
          tone: 'emerald',
          text: `"${targetItem.displayTitle}" foi guardado de volta no estojo!`,
        });
      }
    },
    [handleCompleteReturnRitual, markItemReturnedLocally, runPostCloseShelfReveal]
  );

  // Gêneros disponíveis (apenas de filmes NÃO travados no Cofre para nunca vazar spoiler!)
  const availableGenres = useMemo(() => {
    const set = new Set();
    for (const item of allItems) {
      if (item.anyCapsuleLocked) continue;
      for (const f of item.films || []) {
        if (f.capsuleLocked) continue;
        for (const g of f.genres || []) {
          if (g) set.add(g);
        }
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [allItems]);

  const filteredAndSortedItems = useMemo(() => {
    const q = stripAccents(searchTerm.trim());

    const filtered = allItems.filter((item) => {
      if (q) {
        const hitTitle = stripAccents(item.displayTitle).includes(q);
        const hitEdition = item.editionLabel && stripAccents(item.editionLabel).includes(q);
        const hitInner = (item.films || []).some(
          (f) => stripAccents(f.title).includes(q) || stripAccents(f.originalTitle).includes(q)
        );
        if (!hitTitle && !hitEdition && !hitInner) return false;
      }

      if (formatFilter !== 'all' && item.category !== formatFilter) return false;

      if (statusFilter === 'watched' && !item.anyWatched) return false;
      if (statusFilter === 'unwatched' && (item.anyCapsuleLocked || item.watchedCount > 0)) return false;
      if (statusFilter === 'locked' && !item.anyCapsuleLocked) return false;

      if (minRatingFilter !== 'all') {
        if (item.anyCapsuleLocked || item.bestUserRating === null) return false;
        if (minRatingFilter !== 'rated' && item.bestUserRating < Number(minRatingFilter)) {
          return false;
        }
      }

      if (genreFilter !== 'all') {
        if (item.anyCapsuleLocked) return false;
        const hasGenre = (item.films || []).some(
          (f) => !f.capsuleLocked && (f.genres || []).includes(genreFilter)
        );
        if (!hasGenre) return false;
      }

      return true;
    });

    const formatOrder = { bluray_original: 0, bluray_alternativo: 1, dvd_original: 2 };
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'rating_desc') {
        const ra = a.bestUserRating ?? -1;
        const rb = b.bestUserRating ?? -1;
        if (rb !== ra) return rb - ra;
      } else if (sortBy === 'rating_asc') {
        const ra = a.bestUserRating ?? 999;
        const rb = b.bestUserRating ?? 999;
        if (ra !== rb) return ra - rb;
      } else if (sortBy === 'year_desc') {
        const ya = a.releaseYear ?? 0;
        const yb = b.releaseYear ?? 0;
        if (yb !== ya) return yb - ya;
      } else if (sortBy === 'year_asc') {
        const ya = a.releaseYear ?? 9999;
        const yb = b.releaseYear ?? 9999;
        if (ya !== yb) return ya - yb;
      } else if (sortBy === 'format') {
        const fa = formatOrder[a.category] ?? 9;
        const fb = formatOrder[b.category] ?? 9;
        if (fa !== fb) return fa - fb;
      }
      return a.displayTitle.localeCompare(b.displayTitle, 'pt-BR');
    });

    return sorted;
  }, [allItems, searchTerm, statusFilter, formatFilter, minRatingFilter, genreFilter, sortBy]);

  const shelfRows = useMemo(
    () => packRowsForBookcase(filteredAndSortedItems, interiorWidth, viewMode),
    [filteredAndSortedItems, interiorWidth, viewMode]
  );

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    statusFilter !== 'all' ||
    formatFilter !== 'all' ||
    minRatingFilter !== 'all' ||
    genreFilter !== 'all' ||
    sortBy !== 'alpha';

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setFormatFilter('all');
    setMinRatingFilter('all');
    setGenreFilter('all');
    setSortBy('alpha');
  };

  if (loading && !payload) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 rounded-3xl border border-white/10 bg-zinc-950/80 p-8">
        <RefreshCw className="w-7 h-7 text-amber-400 animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
          Arrumando sua Estante Física...
        </span>
      </div>
    );
  }

  if (error && !payload) {
    return (
      <div className="rounded-3xl border border-rose-500/40 bg-rose-950/20 p-6 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-rose-200 font-semibold">{error}</p>
        <button
          type="button"
          onClick={() => fetchShelf()}
          className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const summary = payload?.summary || { totalCases: 0, totalFilms: 0, watchedFilms: 0, lockedFilms: 0 };
  const displayedFilmsCount = filteredAndSortedItems.reduce((sum, it) => sum + (it.totalFilms || 1), 0);

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* Cabeçalho + Modos + Barra de Filtros da Estante */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#1f140d]/80 via-zinc-950 to-zinc-950 p-4 sm:p-5 shadow-xl flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 shrink-0">
              <Disc3 className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black uppercase tracking-wider text-white">
                  Estante Física
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/15 text-[10.5px] font-mono font-bold text-zinc-300">
                  {summary.totalFilms} filmes • {summary.totalCases} caixinhas
                </span>
                {summary.lockedFilms > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/45 text-[10.5px] font-bold text-purple-200 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    {summary.lockedFilms} no Cofre
                  </span>
                )}
                {(summary.pendingReturnCount || pendingItemsList.length) > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/60 text-[10.5px] font-black text-sky-200 inline-flex items-center gap-1 animate-pulse">
                    <Disc3 className="w-3 h-3" />
                    {summary.pendingReturnCount || pendingItemsList.length} p/ guardar na caixa
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 max-w-2xl">
                Blu-rays Originais, Alternativos e DVDs reunidos em uma única estante. Use os filtros
                para explorar por status, nota, formato ou gênero e alterne entre Lombadas XL e Capas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 hover:brightness-110 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Adicionar Filme</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBatchOpen(true)}
              title="Adicionar vários filmes por linha (nome do filme e tipo)"
              className="px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Adicionar em Lote</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              title={soundEnabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros'}
              className="p-2 rounded-xl border border-white/10 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 cursor-pointer transition"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              )}
            </button>

            {/* Alternador dos 2 modos: Lombadas XL vs Capas */}
            <div className="inline-flex items-center p-1 rounded-xl border border-white/10 bg-zinc-900/90">
              <button
                type="button"
                onClick={() => handleChangeViewMode('spines')}
                className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition ${
                  viewMode === 'spines'
                    ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Library className="w-3.5 h-3.5" />
                <span>Lombadas XL</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeViewMode('covers')}
                className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition ${
                  viewMode === 'covers'
                    ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Capas</span>
              </button>
            </div>
          </div>
        </div>

        {/* Notificação na Estante quando há filmes assistidos carregados na Bandeja */}
        {pendingItemsList.length > 0 && (
          <div className="rounded-2xl border-2 border-sky-400/60 bg-gradient-to-r from-sky-500/15 via-cyan-500/10 to-amber-500/12 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="p-2 rounded-xl bg-sky-500/20 border border-sky-300/50 text-sky-200 shrink-0 animate-pulse">
                <PackageOpen className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-black uppercase tracking-wider text-sky-200">
                  Notificação da Estante • Filme(s) Assistido(s) na Bandeja
                </div>
                <p className="text-[11px] text-zinc-200">
                  Ao cadastrar no catálogo, o disco foi direto para a bandeja! Retirar e ejetar guarda no estojo:
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {pendingItemsList.map((pItem) => (
                <button
                  key={pItem.id}
                  type="button"
                  onClick={() => {
                    const targetFilm = resolvePendingFilmForItem(pItem);
                    if (targetFilm) {
                      setActiveInsertion({ item: pItem, film: targetFilm });
                      deckAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:brightness-110 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Disc3 className="w-3.5 h-3.5" />
                  <span>Na Bandeja: {pItem.displayTitle}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Barra de Filtros e Ordenação */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2.5">
          {/* Busca */}
          <div className="relative flex-1 min-w-[190px] sm:max-w-[240px]">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar título na estante..."
              className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-white/10 bg-zinc-900/90 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Pills de Status (Assistidos / Não Assistidos / Cofre) */}
          <div className="inline-flex items-center flex-wrap gap-1 p-1 rounded-xl border border-white/10 bg-zinc-900/80">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'watched', label: '✓ Assistidos' },
              { id: 'unwatched', label: '⏳ Não Assistidos' },
              { id: 'locked', label: '🔒 Cofre' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                  statusFilter === opt.id
                    ? opt.id === 'locked'
                      ? 'bg-purple-500 text-white'
                      : 'bg-emerald-500 text-slate-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Filtro por Nota */}
          <select
            value={minRatingFilter}
            onChange={(e) => setMinRatingFilter(e.target.value)}
            aria-label="Filtrar por nota"
            className="px-3 py-1.5 rounded-xl border border-white/10 bg-zinc-900/90 text-xs font-bold text-zinc-200 focus:outline-none focus:border-amber-400/60 cursor-pointer"
          >
            <option value="all">⭐ Nota: Todas</option>
            <option value="rated">⭐ Apenas com minha nota</option>
            <option value="9">⭐ Nota 9.0+</option>
            <option value="8">⭐ Nota 8.0+</option>
            <option value="7">⭐ Nota 7.0+</option>
            <option value="6">⭐ Nota 6.0+</option>
          </select>

          {/* Filtro por Mídia / Formato */}
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            aria-label="Filtrar por formato físico"
            className="px-3 py-1.5 rounded-xl border border-white/10 bg-zinc-900/90 text-xs font-bold text-zinc-200 focus:outline-none focus:border-amber-400/60 cursor-pointer"
          >
            <option value="all">📀 Formato: Todos</option>
            <option value="bluray_original">Blu-ray Original</option>
            <option value="bluray_alternativo">Blu-ray Alternativo</option>
            <option value="dvd_original">DVD Original</option>
          </select>

          {/* Filtro por Gênero */}
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            aria-label="Filtrar por gênero"
            className="px-3 py-1.5 rounded-xl border border-white/10 bg-zinc-900/90 text-xs font-bold text-zinc-200 focus:outline-none focus:border-amber-400/60 cursor-pointer"
          >
            <option value="all">🎭 Gênero: Todos</option>
            {availableGenres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          {/* Ordenação */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Ordenar estante"
            className="px-3 py-1.5 rounded-xl border border-white/10 bg-zinc-900/90 text-xs font-bold text-amber-200 focus:outline-none focus:border-amber-400/60 cursor-pointer"
          >
            <option value="alpha">Ordenar: A–Z (Misturado)</option>
            <option value="rating_desc">Ordenar: Maior Nota Minha</option>
            <option value="rating_asc">Ordenar: Menor Nota Minha</option>
            <option value="year_desc">Ordenar: Mais Recentes (Ano)</option>
            <option value="year_asc">Ordenar: Mais Antigos (Ano)</option>
            <option value="format">Ordenar: Por Formato</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpar</span>
            </button>
          )}
        </div>
      </section>

      {/* Bandeja / Reprodutor de Mídia Física */}
      <div ref={deckAnchorRef}>
        <PhysicalDeckPlayer
          activeInsertion={activeInsertion}
          pendingQueue={pendingItemsList}
          completingRitual={completingRitual}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onSelectPendingItem={(pqItem) => {
            const targetFilm = resolvePendingFilmForItem(pqItem);
            if (targetFilm) setActiveInsertion({ item: pqItem, film: targetFilm });
          }}
          onEject={(targetItem, targetFilm) => handleTriggerEjectToCase(targetItem, targetFilm)}
          onOpenCaseModal={handleSelectCase}
          onRegisterFilm={(film) => {
            if (onOpenMovieFormPrefilled) {
              onOpenMovieFormPrefilled({
                tmdbId: film.tmdbId,
                title: film.title,
                originalTitle: film.originalTitle,
                releaseYear: film.releaseYear,
              });
            }
          }}
          onEditCatalogFilm={(film) => {
            if (onEditCatalogMovie) {
              onEditCatalogMovie({ movieId: film.movieId });
            }
          }}
          onNavigateTab={onNavigateTab}
        />
      </div>

      {/* ESTANTE DE VERDADE (Moldura de Madeira Escura + Prateleiras Empilhadas) */}
      <section className="ps-bookcase">
        {/* Cornija Superior com Plaquinha e Legenda Discreta dos Pontinhos */}
        <div className="ps-bookcase-crown px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-black/45 border border-amber-300/30 text-[10.5px] font-mono font-black uppercase tracking-[0.2em] text-amber-200">
              Acervo Físico • Estante Única
            </span>
            <span className="text-xs font-mono font-bold text-amber-100/80">
              Exibindo {displayedFilmsCount} filmes ({filteredAndSortedItems.length} itens)
              {hasActiveFilters ? ` de ${summary.totalCases}` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-amber-100/80">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-tr from-sky-400 to-amber-400" />
              Em Cores + Nota: Assistido
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-zinc-500 grayscale" />
              Preto &amp; Branco: Não visto
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-purple-300" />
              Cofre
            </span>
            <span className="hidden md:inline-flex items-center gap-1 text-amber-100/70">
              • ★ Elenco: RGB Top 1 | Ouro Oscar | Prata Top 2 | Bronze Top 3 | Verde Colada | Âmbar Lib. | Cinza Bloq. | 🏆 Oscars
            </span>
          </div>
        </div>

        {/* Corpo com Pilares Laterais e Nichos Empilhados */}
        <div className="ps-bookcase-body">
          <div className="ps-bookcase-pillar" />

          <div ref={interiorRef} className="flex-1 min-w-0 flex flex-col">
            {shelfRows.length === 0 ? (
              <div className="ps-compartment-back py-16 px-4 flex flex-col items-center justify-center gap-3 text-center">
                <Filter className="w-7 h-7 text-amber-300/60" />
                <p className="text-sm font-bold text-zinc-200">
                  Nenhum disco encontrado na estante com esses filtros.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer transition"
                >
                  Mostrar Toda a Estante
                </button>
              </div>
            ) : (
              shelfRows.map((rowItems, rowIdx) => (
                <div key={`bookcase_row_${rowIdx}`} className="flex flex-col">
                  <div className="ps-compartment-back">
                    {/* Fita de LED quente iluminando o nicho */}
                    <div className="ps-compartment-led" />

                    {viewMode === 'spines' ? (
                      <div className="px-3 sm:px-5 pt-7 pb-0 flex items-end justify-start gap-2 sm:gap-2.5 min-h-[348px] sm:min-h-[388px]">
                        {rowItems.map((item, idxInRow) => (
                          <SpineXlItem
                            key={item.id}
                            item={item}
                            idxInRow={idxInRow}
                            rowLength={rowItems.length}
                            isHovered={hoveredSpineId === item.id}
                            revealState={revealState}
                            registerRef={registerItemRef}
                            onHoverChange={setHoveredSpineId}
                            onSelect={handleSelectCase}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="px-3 sm:px-5 pt-6 pb-2 flex items-end justify-start gap-3 sm:gap-4">
                        {rowItems.map((item) => (
                          <FrontCoverCase
                            key={item.id}
                            item={item}
                            revealState={revealState}
                            registerRef={registerItemRef}
                            onSelect={handleSelectCase}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Prateleira grossa de madeira atravessando de pilar a pilar */}
                  <div className="ps-bookcase-plank" />
                </div>
              ))
            )}
          </div>

          <div className="ps-bookcase-pillar ps-bookcase-pillar-right" />
        </div>

        {/* Rodapé sólido da estante */}
        <div className="ps-bookcase-plinth" />
      </section>

      {saveFeedback && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2.5 ${
            saveFeedback.tone === 'purple'
              ? 'border-purple-400/60 bg-purple-950/90 text-purple-100'
              : 'border-emerald-400/60 bg-emerald-950/90 text-emerald-100'
          }`}
        >
          {saveFeedback.tone === 'purple' ? (
            <Lock className="w-4 h-4 text-purple-300 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          )}
          <span className="flex-1">{saveFeedback.text}</span>
          <button
            type="button"
            onClick={() => setSaveFeedback(null)}
            className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <PhysicalShelfAddModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSaved={handleShelfSaved}
      />

      <PhysicalShelfBatchModal
        isOpen={isBatchOpen}
        onClose={() => setIsBatchOpen(false)}
        onSaved={handleShelfSaved}
      />

      <PhysicalEjectToCaseModal
        ritualTarget={ejectRitualTarget}
        onFinished={handleEjectAnimationFinished}
      />

      {/* Estojo Interativo 3D (Frente • Contracapa • Abrir Caixinha) */}
      <PhysicalShelfModal
        item={selectedItem}
        initialFace={selectedInitialFace}
        activeInsertion={activeInsertion}
        completingRitual={completingRitual}
        onClose={() => {
          setSelectedItem(null);
          setSelectedInitialFace('front');
        }}
        onInsertIntoDeck={handleInsertIntoDeck}
        onEjectFromDeckToCase={handleTriggerEjectToCase}
        onCompleteReturnRitual={handleCompleteReturnRitual}
        onRegisterFilm={(film) => {
          if (onOpenMovieFormPrefilled) {
            onOpenMovieFormPrefilled({
              tmdbId: film.tmdbId,
              title: film.title,
              originalTitle: film.originalTitle,
              releaseYear: film.releaseYear,
            });
          }
        }}
        onEditCatalogFilm={(film) => {
          if (onEditCatalogMovie) {
            onEditCatalogMovie({ movieId: film.movieId });
          }
        }}
        onSelectShelfItem={(itemId) => {
          const found = allItems.find((it) => it.id === itemId);
          if (found) handleSelectCase(found);
        }}
        onNavigateTab={onNavigateTab}
      />
    </div>
  );
}
