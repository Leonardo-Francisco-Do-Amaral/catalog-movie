import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  ChevronDown,
  Crown,
  Gift,
  Layers,
  Sparkles,
  Users,
  Upload,
  RotateCcw,
} from 'lucide-react';
import { FoilEffectOverlays } from './WalkOfFameStickerCard';
import {
  WALK_RANK_DISPLAY_META,
  buildCrispImagePreviewUrl,
  extractMemberPrincipalFilm,
  getCollectiveThemePreset,
  getThemeForTier,
  isSameOriginCanvasReadableUrl,
  resolveCollectiveMemberPhotoUrl,
  resolveCollectiveMvpMember,
  resolveEffectiveImmortalAura,
  resolveWalkMediaUrl,
  resolveWalkRpgRank,
  resolveWalkRpgRankFromTier,
  sortCollectiveMembersOldestFirst,
} from '../utils/walkOfFameStickers';

function useStickerTilt(isDiamond) {
  const [pointer, setPointer] = useState({ x: 50, y: 35, rx: 0, ry: 0, active: false });

  const handleMouseMove = useCallback(
    (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      const maxAngle = isDiamond ? 10 : 8;
      const rx = ((50 - yPct) / 50) * maxAngle;
      const ry = ((xPct - 50) / 50) * maxAngle;
      setPointer({ x: xPct, y: yPct, rx, ry, active: true });
    },
    [isDiamond]
  );

  const handleMouseLeave = useCallback(() => {
    setPointer({ x: 50, y: 35, rx: 0, ry: 0, active: false });
  }, []);

  return { pointer, handleMouseMove, handleMouseLeave };
}

function CollectiveMemberStickerCard({
  member,
  index,
  totalMembers,
  effectiveStar,
  tierTheme,
  aura,
  isUnlocked,
  isStuck,
  isLocalSim,
  hasPendingPack,
  isDiamond,
  rpgRank,
  rankMeta,
  isMvp,
  justStuck = false,
  signatureWritingKey,
  onSelectStar,
  onStick,
  onOpenPendingPack,
}) {
  const { pointer, handleMouseMove, handleMouseLeave } = useStickerTilt(isDiamond);

  const photoUrl = resolveCollectiveMemberPhotoUrl(member);
  const watched = Number(member?.watchedCount || 0);
  const tmdbMemberTotal = Number(member?.tmdbTotalFeatureCount || 0);
  const hasWatchedFilm = watched > 0;
  // Integrantes sem nenhum filme assistido ficam em preto e branco
  const isColorMember = Boolean(isUnlocked && hasWatchedFilm);
  const topFilm = member?.topUserFilm || null;
  const fallbackFilm = extractMemberPrincipalFilm(member);
  const ageText =
    member?.lifespanLabel ||
    (member?.age ? `${member.age} anos` : member?.dominantGenre ? `Destaque: ${member.dominantGenre}` : 'Elenco do catálogo');
  const natCode = member?.nationalityCode || effectiveStar.nationalityCode || 'br';
  const oscarWins = Number(member?.oscarWins || 0);
  const oscarNominations = Number(member?.oscarNominations || 0);
  const memberSlotLabel = `${index + 1}/${totalMembers}`;
  const cascadeDelayMs = index * 240;
  const subtleTilt =
    totalMembers <= 3
      ? index % 2 === 0
        ? -0.25
        : 0.25
      : index % 2 === 0
      ? -0.45
      : 0.45;
  const isCompactCard = totalMembers <= 3;
  const pct = Number(effectiveStar.percentage || 0);
  const isLongName = String(member?.name || '').length > 22;
  const isLongAutograph = String(member?.name || '').length > 20;
  const accentColor = !isColorMember
    ? '#71717a'
    : isDiamond
    ? aura.accent
    : tierTheme.accentHex || '#fbbf24';

  const memberPasteAnim = Boolean(justStuck && isStuck && isColorMember);

  // =========================================================================
  // ESTADO 1 (0%–14%): BLOQUEADA IGUAL AO ÁLBUM
  // =========================================================================
  if (!isUnlocked) {
    const missingTo15 =
      effectiveStar.nextMilestone?.remainingFilms ||
      Math.max(1, Math.round(((15 - pct) / 100) * (effectiveStar.ceiling || 10)));
    return (
      <div className="relative min-w-0 aspect-[3/4]">
        <button
          type="button"
          onClick={() => onSelectStar?.(effectiveStar)}
          title={`${member.name} — Bloqueada (${pct}%). Alcance 15% no elenco para liberar. Clique para ver o Dossiê.`}
          className="group relative z-10 w-full h-full rounded-2xl border-2 border-dashed border-zinc-700/80 bg-zinc-900/55 hover:bg-zinc-900/85 hover:border-zinc-500 p-2.5 flex flex-col justify-between text-center transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-[9px] font-mono text-zinc-400">
            <div className="flex items-center gap-[3px] min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 font-black">
                {memberSlotLabel}
              </span>
              <span className="inline-flex items-center px-[3px] py-[2px] rounded bg-zinc-950/90 border border-white/15 shrink-0">
                <img
                  src={`https://flagcdn.com/w40/${String(natCode).toLowerCase()}.png`}
                  alt={natCode}
                  className="w-3 h-2 object-cover rounded-[2px] grayscale"
                />
              </span>
              {oscarWins > 0 ? (
                <span className="inline-flex items-center gap-[2px] px-1 py-[2px] rounded border bg-zinc-950/90 border-zinc-800 text-[8px] font-semibold text-zinc-400">
                  🏆{oscarWins}
                </span>
              ) : oscarNominations > 0 ? (
                <span className="inline-flex items-center gap-[2px] px-1 py-[2px] rounded border bg-zinc-950/90 border-zinc-800 text-[8px] font-semibold text-zinc-500">
                  🎬{oscarNominations}
                </span>
              ) : null}
            </div>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-950/90 border border-zinc-800 text-zinc-400 font-bold shrink-0">
              <Lock className="w-2.5 h-2.5" /> {pct}%
            </span>
          </div>

          <div className="flex flex-col items-center gap-1.5 my-auto w-full px-1">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-zinc-700 bg-zinc-950/90 flex items-center justify-center text-xl opacity-65 group-hover:opacity-90 transition-opacity">
              {effectiveStar.icon}
            </div>
            <p
              className={`${
                isLongName ? 'text-[11px]' : 'text-xs'
              } font-black text-zinc-200 group-hover:text-white leading-tight break-words`}
              title={member.name}
            >
              {member.name}
            </p>
            <p className="text-[9.5px] font-sans font-semibold text-amber-300/75 leading-tight truncate max-w-full">
              {ageText}
            </p>
            <div className="w-full h-1.5 rounded-full bg-zinc-800 mt-1 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500/70 transition-all"
                style={{ width: `${Math.min(100, Math.round((pct / 15) * 100))}%` }}
              />
            </div>
            <p className="text-[9.5px] text-zinc-400 font-mono mt-0.5 leading-tight">
              {watched > 0 ? `${watched} visto${watched > 1 ? 's' : ''} • ` : ''}
              {effectiveStar.watchedCount}/{effectiveStar.ceiling} ({pct}%)
            </p>
            <p className="text-[9.5px] text-zinc-500 leading-tight">
              Falta{missingTo15 === 1 ? '' : 'm'}{' '}
              <strong className="text-amber-400">{missingTo15}</strong> p/ 15% + Aliança
            </p>
          </div>

          <span className="text-[9.5px] font-bold text-zinc-500 group-hover:text-amber-300 transition-colors">
            Figurinha Bloqueada • Dossiê →
          </span>
        </button>
      </div>
    );
  }

  // =========================================================================
  // ESTADO 2 (≥ 15%, AINDA NÃO COLADA NO ÁLBUM): VAGA DOURADA TRACEJADA
  // =========================================================================
  if (!isStuck) {
    return (
      <div className="relative min-w-0 aspect-[3/4]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectStar?.(effectiveStar)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStar?.(effectiveStar)}
          title={`${member.name} — Figurinha liberada e aguardando colagem no álbum. Clique para abrir o Dossiê.`}
          className="group relative z-10 w-full h-full rounded-2xl border-2 border-dashed border-amber-400/75 bg-gradient-to-b from-amber-500/10 via-zinc-900/90 to-zinc-950 p-2.5 flex flex-col justify-between text-center cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.16)] hover:border-amber-300 transition-all focus:outline-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] font-mono">
            <div className="flex items-center gap-[3px] min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-black">
                {memberSlotLabel}
              </span>
              <span className="inline-flex items-center px-[3px] py-[2px] rounded bg-zinc-950/90 border border-white/20 shrink-0">
                <img
                  src={`https://flagcdn.com/w40/${String(natCode).toLowerCase()}.png`}
                  alt={natCode}
                  className={`w-3 h-2 object-cover rounded-[2px] ${!hasWatchedFilm ? 'grayscale' : ''}`}
                />
              </span>
              <span
                className={`px-1 py-[2px] rounded border text-[8px] font-black uppercase tracking-wider ${
                  hasWatchedFilm
                    ? rankMeta.badgeClass
                    : 'bg-zinc-900/90 text-zinc-400 border-zinc-700'
                }`}
              >
                {rpgRank}
              </span>
            </div>
            <div className="flex items-center gap-1 ml-auto shrink-0">
              {isMvp && (
                <span className="px-1 py-[1px] rounded bg-amber-400/25 border border-amber-300/60 text-amber-200 font-black text-[8px]">
                  👑
                </span>
              )}
              <span className="px-1.5 py-[2px] rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-[8px] animate-pulse">
                LIBERADA!
              </span>
            </div>
          </div>

          <div className="relative my-auto flex flex-col items-center gap-1 w-full px-0.5">
            <div
              className="relative w-14 h-[72px] sm:w-[66px] sm:h-[84px] rounded-xl overflow-hidden p-[2px] shadow-2xl rotate-3 group-hover:rotate-0 transition-transform"
              style={{
                background: !hasWatchedFilm
                  ? 'linear-gradient(135deg, #3f3f46 0%, #71717a 50%, #27272a 100%)'
                  : isDiamond
                  ? aura.frameBg
                  : tierTheme.frameBackground,
              }}
            >
              <div className="w-full h-full rounded-[10px] overflow-hidden bg-zinc-900">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={member.name}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full object-cover object-top ${
                      !hasWatchedFilm ? 'grayscale contrast-115 brightness-90' : ''
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl">
                    {effectiveStar.icon}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full px-0.5">
              <p
                className={`${
                  isLongName ? 'text-[11px]' : 'text-xs'
                } font-black text-white leading-tight line-clamp-1`}
                title={member.name}
              >
                {member.name}
              </p>
              <p
                className={`text-[9px] font-sans font-semibold leading-tight truncate mt-0.5 ${
                  hasWatchedFilm ? 'text-amber-300/95' : 'text-zinc-400'
                }`}
              >
                {ageText}
              </p>
              {(topFilm?.title || fallbackFilm) && (
                <p className="text-[8.5px] font-semibold text-zinc-300/90 leading-[1.15] break-words mt-0.5">
                  {topFilm?.title ? `🏆 ${topFilm.title}` : `🎬 ${fallbackFilm}`}
                </p>
              )}
              <p
                className="text-[9.5px] font-mono font-bold mt-0.5 flex items-center justify-center gap-1"
                style={{ color: hasWatchedFilm ? tierTheme.accentHex : '#a1a1aa' }}
              >
                <span>
                  {watched > 0 ? `${watched} visto${watched > 1 ? 's' : ''}` : '0 vistos'} • {pct}%
                </span>
              </p>
            </div>
          </div>

          {!isLocalSim && hasPendingPack && onOpenPendingPack ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPendingPack();
              }}
              className="w-full py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 font-black text-[10.5px] shadow-lg flex items-center justify-center gap-1 transition-transform active:scale-95 cursor-pointer"
            >
              <Gift className="w-3 h-3 shrink-0" />
              <span>Abrir Pacote!</span>
            </button>
          ) : !isLocalSim && onStick ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStick(effectiveStar.id);
              }}
              className="w-full py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-zinc-950 font-black text-[10.5px] shadow-lg flex items-center justify-center gap-1 transition-transform active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Colar Figurinha!</span>
            </button>
          ) : (
            <span className="text-[9.5px] font-bold text-amber-300/90 group-hover:text-amber-200 transition-colors">
              ✨ Pronta para Colar • Dossiê →
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative min-w-0 aspect-[3/4]"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {memberPasteAnim && (
        <div
          aria-hidden="true"
          className="absolute -inset-1 rounded-3xl border-2 pointer-events-none z-20 sticker-paste-ring"
          style={{ borderColor: accentColor }}
        />
      )}
      <div
        className={`relative w-full h-full transition-transform duration-200 ${
          memberPasteAnim ? 'sticker-peel-unroll' : ''
        }`}
        style={{
          transform: pointer.active
            ? `perspective(750px) rotateX(${pointer.rx.toFixed(2)}deg) rotateY(${pointer.ry.toFixed(2)}deg) scale(1.04)`
            : `rotate(${subtleTilt}deg)`,
        }}
      >
        <button
          type="button"
          onClick={() => onSelectStar?.(effectiveStar)}
          title={`${member.name} — ${
            topFilm?.title
              ? `Maior nota vista: ${topFilm.title}${
                  typeof topFilm.userRating === 'number'
                    ? ` (★ ${topFilm.userRating.toFixed(1)})`
                    : ''
                }`
              : fallbackFilm
              ? `Ainda não visto • Filme: ${fallbackFilm}`
              : 'Ainda não visto no catálogo'
          }. Clique para abrir o Dossiê.`}
          className={`group relative z-10 w-full h-full rounded-2xl ${
            isCompactCard ? 'p-[5px]' : 'p-[6px]'
          } text-left cursor-pointer focus:outline-none ${
            isColorMember ? 'sticker-holo-border' : ''
          } ${memberPasteAnim ? 'ring-2 ring-amber-300/85' : ''}`}
          style={{
            background: !isUnlocked
              ? 'linear-gradient(135deg, #27272a 0%, #3f3f46 50%, #18181b 100%)'
              : !hasWatchedFilm
              ? 'linear-gradient(135deg, #27272a 0%, #52525b 48%, #18181b 100%)'
              : isDiamond
              ? aura.frameBg
              : tierTheme.frameBackground,
            boxShadow: isDiamond && isColorMember
              ? aura.shadow
              : isColorMember
              ? tierTheme.boxShadow || '0 10px 24px rgba(0,0,0,0.65)'
              : '0 8px 18px rgba(0,0,0,0.55)',
          }}
        >
        <div
          className="relative w-full h-full rounded-[10px] border overflow-hidden bg-zinc-950 flex flex-col"
          style={{
            borderColor: !isColorMember
              ? 'rgba(113, 113, 122, 0.5)'
              : isDiamond
              ? `${aura.accent}aa`
              : tierTheme.innerTrimColor || 'rgba(251, 191, 36, 0.45)',
          }}
        >
          {/* Retrato Fixo do Integrante (P&B quando 0 vistos, colorido se visto) */}
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={member.name}
              loading="lazy"
              decoding="async"
              className={`w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105 ${
                !isColorMember ? 'grayscale contrast-115 brightness-90' : ''
              }`}
            />
          ) : (
            <div
              className={`w-full h-full bg-gradient-to-br from-emerald-950 via-zinc-900 to-amber-950 flex items-center justify-center text-4xl ${
                !isColorMember ? 'grayscale brightness-75' : ''
              }`}
            >
              {effectiveStar.icon}
            </div>
          )}

          {/* Efeitos Oficiais do Tier (somente para integrantes com filme visto / coloridos) */}
          {isColorMember && (
            <FoilEffectOverlays
              effectId={tierTheme.metallicType}
              pointer={pointer}
            />
          )}

          {/* Brilho holográfico sutil seguindo o cursor + feixe prismático */}
          {isColorMember && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-color-dodge transition-opacity duration-200"
              style={{
                opacity: pointer.active ? 0.55 : 0.14,
                background: `radial-gradient(circle 120px at ${pointer.x}% ${pointer.y}%, rgba(254, 240, 138, 0.8), rgba(52, 211, 153, 0.35) 42%, transparent 80%)`,
              }}
            />
          )}

          {isColorMember && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-10 w-16 alliance-cascade-beam mix-blend-screen"
              style={{
                animationDelay: `${cascadeDelayMs}ms`,
                background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.6), ${accentColor}bb, rgba(16,185,129,0.5), transparent)`,
              }}
            />
          )}

          {memberPasteAnim && (
            <div
              aria-hidden="true"
              className="absolute left-0 right-0 h-14 pointer-events-none z-20 sticker-peel-unroll-wiper"
              style={{
                background:
                  'linear-gradient(0deg, transparent, rgba(255,255,255,0.92) 48%, rgba(186,230,253,0.62) 62%, transparent)',
              }}
            />
          )}

          {/* Gradiente de legibilidade idêntico ao de Atores e Casais */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-black/35 pointer-events-none"
          />

          {/* TOPO: Mesmas fontes e pílulas de WalkOfFameStickerCard */}
          <div className="absolute top-1.5 left-1.5 right-1.5 flex flex-nowrap items-center justify-between gap-1 z-10">
            <div className="flex items-center gap-[3px] shrink-0">
              <span className="px-1 py-[2px] rounded bg-black/80 border border-white/25 font-mono text-[8.5px] leading-none font-black text-amber-300">
                {memberSlotLabel}
              </span>
              <span className="inline-flex items-center gap-[2px] px-[3px] py-[2px] rounded bg-zinc-950/90 border border-white/20 shadow-sm shrink-0">
                <img
                  src={`https://flagcdn.com/w40/${String(natCode).toLowerCase()}.png`}
                  alt={natCode}
                  className={`w-3 h-2 object-cover rounded-[2px] ${!isColorMember ? 'grayscale' : ''}`}
                />
              </span>
              {oscarWins > 0 ? (
                <span
                  title={`Oscar individual: ${oscarWins} ${oscarWins === 1 ? 'vitória' : 'vitórias'} / ${oscarNominations} ${oscarNominations === 1 ? 'indicação' : 'indicações'}`}
                  className="inline-flex items-center gap-[2px] px-1 py-[2px] rounded border bg-black/60 border-amber-400/35 text-[8px] font-mono font-semibold leading-none text-amber-200/90 shrink-0"
                >
                  <span>🏆</span>
                  <span>{oscarWins}</span>
                </span>
              ) : oscarNominations > 0 ? (
                <span
                  title={`Oscar individual: ${oscarNominations} ${oscarNominations === 1 ? 'indicação' : 'indicações'}`}
                  className="inline-flex items-center gap-[2px] px-1 py-[2px] rounded border bg-black/60 border-sky-400/30 text-[8px] font-mono font-semibold leading-none text-sky-200/80 shrink-0"
                >
                  <span>🎬</span>
                  <span>{oscarNominations}</span>
                </span>
              ) : null}
              {member?.isDeceased && (
                <span
                  className="px-[3px] py-[2px] rounded bg-zinc-950/85 border border-amber-400/40 text-[8.5px] leading-none shrink-0"
                  title="Em Memória"
                >
                  🕊️
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-[3px] shrink-0 min-w-0">
              {isMvp && (
                <span
                  className="inline-flex items-center gap-0.5 px-1.5 py-[2px] rounded bg-zinc-950/95 border border-cyan-300/85 text-[8.5px] leading-none font-black sticker-hue-cycle"
                  style={{
                    boxShadow: '0 0 8px rgba(0, 229, 255, 0.7), 0 0 12px rgba(255, 0, 127, 0.55)',
                  }}
                >
                  <Crown className="w-2.5 h-2.5 text-yellow-300" />
                  <span
                    className="bg-gradient-to-r from-pink-400 via-yellow-200 to-cyan-300 bg-clip-text text-transparent"
                    style={{ filter: 'drop-shadow(0 0 3px rgba(0,229,255,0.6))' }}
                  >
                    MVP
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* PLACA INFERIOR: MESMO LAYOUT & TIPOGRAFIA DOS ATORES NO ÁLBUM */}
          <div className={`absolute bottom-0 left-0 right-0 ${isCompactCard ? 'p-2' : 'p-2.5'} z-10 flex flex-col gap-1`}>
            {isDiamond && isColorMember && (
              <div
                key={signatureWritingKey > 0 ? `sig-${signatureWritingKey}` : 'sig-static'}
                className="pointer-events-none flex justify-end mb-0.5"
              >
                <div
                  className="relative inline-block max-w-full select-none text-right -rotate-3"
                  style={{
                    textShadow: `0 0 12px ${aura.accent}, 0 2px 6px rgba(0,0,0,0.98)`,
                  }}
                >
                  <span
                    className={`${
                      isLongAutograph ? 'text-xs sm:text-[13px]' : 'text-base sm:text-[17px]'
                    } italic font-semibold tracking-wide block leading-none truncate pr-1`}
                    style={{
                      fontFamily: "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', Georgia, serif",
                      color: '#fef08a',
                    }}
                  >
                    {member.name}
                  </span>
                  <svg viewBox="0 0 120 10" className="w-24 h-2 opacity-95 ml-auto">
                    <path
                      d="M4 7 Q 55 1, 116 5"
                      fill="none"
                      stroke={aura.accent}
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            )}

            {/* Pílula do Filme Principal / Maior Nota (omite se não houver filme) */}
            {topFilm?.title ? (
              <div
                className="px-1.5 py-0.5 rounded-md bg-black/85 border text-[8.5px] leading-[1.2] font-bold text-amber-200 flex items-center justify-between gap-1 shadow"
                style={{ borderColor: `${accentColor}88` }}
                title={`Maior nota vista: ${topFilm.title}`}
              >
                <span className="break-words min-w-0">🏆 {topFilm.title}</span>
                {typeof topFilm.userRating === 'number' && (
                  <span className="font-mono font-black text-amber-300 shrink-0">
                    ★{topFilm.userRating.toFixed(1)}
                  </span>
                )}
              </div>
            ) : fallbackFilm ? (
              <div
                className="px-1.5 py-0.5 rounded-md bg-black/85 border border-zinc-700/75 text-[8.5px] leading-[1.2] font-bold text-zinc-300 flex items-center justify-between gap-1 shadow"
                title={`Filme no catálogo TMDB: ${fallbackFilm}`}
              >
                <span className="break-words min-w-0">🎬 {fallbackFilm}</span>
              </div>
            ) : null}

            {/* Rank + Média do Ator + % (exatamente como Atores & Casais) */}
            <div className="flex items-center justify-between gap-1">
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${
                  isColorMember
                    ? rankMeta.badgeClass
                    : 'bg-zinc-900/90 text-zinc-400 border-zinc-700'
                }`}
              >
                RANK {rpgRank}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {typeof member?.avgUserRating === 'number' && (
                  <span
                    className="px-1.5 py-0.5 rounded bg-black/75 border border-amber-400/40 font-mono text-[9px] font-black text-amber-300"
                    title="Sua nota média com este integrante"
                  >
                    ★{member.avgUserRating.toFixed(1)}
                  </span>
                )}
                <span
                  className="font-mono text-xs font-black shrink-0 drop-shadow"
                  style={{
                    color: isColorMember ? accentColor : '#a1a1aa',
                  }}
                >
                  {pct}%
                </span>
              </div>
            </div>

            {/* Nome do Ator (mesmo tamanho/fonte das outras figurinhas) */}
            <h3
              className={`${
                isLongName ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'
              } font-black text-white leading-tight break-words drop-shadow min-w-0`}
              title={member.name}
            >
              {member.name}
            </h3>

            {/* Idade / Subtítulo em font-sans + Vistos em font-mono (padrão WalkOfFameStickerCard) */}
            <div className="flex items-end justify-between gap-1.5 text-[9.5px] leading-[1.15] text-zinc-300/90">
              <span
                className={`font-sans font-semibold break-words min-w-0 ${
                  isColorMember ? 'text-amber-200/95' : 'text-zinc-400'
                }`}
              >
                {ageText}
              </span>
              <span className="font-mono font-semibold shrink-0 whitespace-nowrap">
                {tmdbMemberTotal > 0
                  ? `${watched}/${tmdbMemberTotal} f.`
                  : `${watched} ${watched === 1 ? 'filme' : 'filmes'}`}
              </span>
            </div>
          </div>
        </div>
      </button>
      </div>
    </div>
  );
}

/**
 * Protótipo de exibição para Elencos, Trios & Duplas:
 * - Carta Mestre fixa representa todo o grupo (MVP antes de 30%; Foto do Computador liberada em 30%+ / Rank C);
 * - Integrantes com 0 filmes assistidos ficam em preto e branco; com filmes assistidos ganham o Rank do grupo;
 * - O Dossiê libera Frase (15%), Foto na Capa (30%), Curiosidade (45%), Síntese & Radar (60%), Linha do Tempo (75%) e Auras/Assinatura (90%+).
 */
export default function WalkOfFameCollectiveShowcase({
  star,
  collapsed = false,
  onToggleCollapse,
  onSelectStar,
  onStick,
  onUnstick,
  onOpenPendingPack,
  uploadedPhotoUrl = null,
  uploadedPhotoLabel = null,
  uploadError = null,
  onUploadCustomPhoto,
  onClearCustomPhoto,
  isStuckOverride = false,
  justStuck = false,
  forceUnlocked = false,
  highlighted = false,
  sectionId = undefined,
}) {
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [localUploadError, setLocalUploadError] = useState(null);
  const fileInputRef = useRef(null);

  const effectiveStar = useMemo(() => {
    if (!star) return null;
    const pctVal = Number(star.percentage || 0);
    const hasCustom = pctVal >= 30 && Boolean(uploadedPhotoUrl);
    return {
      ...star,
      customSkinUrl: hasCustom ? uploadedPhotoUrl : star.customSkinUrl || null,
      customSkinLabel: hasCustom
        ? uploadedPhotoLabel || 'Foto do Computador'
        : star.customSkinLabel || null,
      selectedSkinUrl: hasCustom ? uploadedPhotoUrl : star.selectedSkinUrl || null,
      selectedSkinLabel: hasCustom
        ? uploadedPhotoLabel || 'Foto do Computador'
        : star.selectedSkinLabel || null,
      activePhotoUrl: hasCustom ? uploadedPhotoUrl : star.activePhotoUrl || star.photoUrl,
    };
  }, [star, uploadedPhotoUrl, uploadedPhotoLabel]);

  const members = useMemo(
    () => sortCollectiveMembersOldestFirst(effectiveStar?.groupMembers),
    [effectiveStar]
  );

  const avgImdbRating = useMemo(() => {
    if (!effectiveStar) return null;
    if (typeof effectiveStar.avgImdbRating === 'number') {
      return effectiveStar.avgImdbRating;
    }
    const films = Array.isArray(effectiveStar.watchedFilms) ? effectiveStar.watchedFilms : [];
    const rated = films.filter((f) => typeof f?.imdbRating === 'number' && Number(f.imdbRating) > 0);
    if (rated.length === 0) return null;
    return Number(
      (rated.reduce((acc, f) => acc + Number(f.imdbRating), 0) / rated.length).toFixed(1)
    );
  }, [effectiveStar]);

  const mvpMemberPreview = useMemo(() => resolveCollectiveMvpMember(members), [members]);
  const pctVal = Number(effectiveStar?.percentage || 0);
  const hasUploadedDossierCover = Boolean(pctVal >= 30 && uploadedPhotoUrl);
  const rawTopThumbUrl = useMemo(() => {
    if (!effectiveStar) return null;
    if (hasUploadedDossierCover) {
      return resolveWalkMediaUrl(uploadedPhotoUrl);
    }
    return (
      resolveCollectiveMemberPhotoUrl(mvpMemberPreview) ||
      resolveWalkMediaUrl(effectiveStar.activePhotoUrl || effectiveStar.photoUrl)
    );
  }, [effectiveStar, hasUploadedDossierCover, uploadedPhotoUrl, mvpMemberPreview]);

  const [crispTopThumbUrl, setCrispTopThumbUrl] = useState(rawTopThumbUrl);
  useEffect(() => {
    setCrispTopThumbUrl(rawTopThumbUrl);
    if (!rawTopThumbUrl || !isSameOriginCanvasReadableUrl(rawTopThumbUrl)) {
      return undefined;
    }
    let cancelled = false;
    buildCrispImagePreviewUrl(rawTopThumbUrl, 240).then((res) => {
      if (!cancelled && res?.previewUrl) {
        setCrispTopThumbUrl(res.previewUrl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [rawTopThumbUrl]);

  if (!effectiveStar || members.length === 0) return null;

  const isLocalSim = Boolean(effectiveStar.isSimulated);
  const isUnlocked = Boolean(forceUnlocked || effectiveStar.isStickerUnlocked);
  const isStuck = Boolean(isStuckOverride || (effectiveStar.isStuck && isUnlocked));
  const hasPendingPack = Boolean(!isLocalSim && effectiveStar.pendingPackId);
  const hasRarityUpgrade = Boolean(
    !isLocalSim &&
      !hasPendingPack &&
      isStuck &&
      effectiveStar.hasRarityUpgradeToStick &&
      effectiveStar.stuckTier
  );
  const tierKey = isUnlocked ? effectiveStar.stuckTier || effectiveStar.statusTierKey || 'bronze' : 'carving';
  const tierTheme = getThemeForTier(tierKey, false);
  const pct = Number(effectiveStar.percentage || 0);
  const extraStars = Number(effectiveStar.extraStars || 0);
  const liveRpgRank = effectiveStar.rpgRank || resolveWalkRpgRank(pct, extraStars, false, false);
  const rpgRank = hasRarityUpgrade
    ? resolveWalkRpgRankFromTier(tierKey, extraStars, false, false)
    : liveRpgRank;
  const rankMeta =
    WALK_RANK_DISPLAY_META[rpgRank] || WALK_RANK_DISPLAY_META.E || WALK_RANK_DISPLAY_META.D;
  const themePreset = getCollectiveThemePreset(effectiveStar);
  const aura = resolveEffectiveImmortalAura(effectiveStar.immortalAura || 'prism', extraStars);
  const isDiamond = Boolean(tierKey === 'diamond' && isUnlocked);
  const unlocksSkins = pct >= 30;
  const oscarWins = Number(effectiveStar.oscarWins || 0);
  const oscarNominations = Number(effectiveStar.oscarNominations || 0);

  const albumLabel = `#${String(effectiveStar.albumNumber || 0).padStart(3, '0')}`;
  const mvpMember = mvpMemberPreview;
  const mvpRawParts = String(mvpMember?.name || '').trim().split(/\s+/);
  const mvpShortName =
    mvpRawParts.length > 1 && /^(sir|dame|dr\.?|mr\.?|ms\.?)$/i.test(mvpRawParts[0])
      ? mvpRawParts[1]
      : mvpRawParts[0] || '';
  const isDuoLayout = members.length === 2;
  const isTrioLayout = members.length === 3;
  const isCompactLayout = isDuoLayout || isTrioLayout;

  const nextMilestone = effectiveStar.nextMilestone || null;
  const nextRankCode = nextMilestone
    ? resolveWalkRpgRank(nextMilestone.thresholdPct, 0, false, false)
    : null;
  const filmsRemaining = nextMilestone
    ? Math.max(1, Number(nextMilestone.remainingFilms || 1))
    : rpgRank === 'S' && Number(effectiveStar.filmsToNextExtraStar || 0) > 0
    ? Number(effectiveStar.filmsToNextExtraStar)
    : 0;

  const tmdbTotal = Number(effectiveStar.tmdbTotalFeatureCount || 0) || (
    (Number(effectiveStar.watchedFilms?.length || 0) + Number(effectiveStar.pendingFilms?.length || 0)) || null
  );

  const handleComputerFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadCustomPhoto) return;
    setLocalUploadError(null);
    setUploadingPhoto(true);
    try {
      const cleanLabel = file.name.replace(/\.[^.]+$/, '') || 'Foto do Computador';
      const res = await onUploadCustomPhoto(
        effectiveStar.id,
        { file, label: cleanLabel },
        Boolean(effectiveStar.isSimulated)
      );
      if (res && res.ok === false && res.error) {
        setLocalUploadError(res.error);
      }
    } catch (err) {
      setLocalUploadError(err?.message || 'Não foi possível carregar a imagem.');
    } finally {
      setUploadingPhoto(false);
      if (e.target) e.target.value = '';
    }
  };

  return (
    <section
      id={sectionId}
      className={`relative min-w-0 w-full h-full flex flex-col rounded-2xl p-[2px] shadow-xl overflow-hidden transition-all duration-300 ${
        highlighted
          ? 'ring-2 ring-amber-400 shadow-[0_0_28px_rgba(245,158,11,0.45)]'
          : !isUnlocked
          ? 'border border-dashed border-zinc-700/80'
          : !isStuck
          ? 'border border-dashed border-amber-400/70'
          : ''
      }`}
      style={{
        background: !isUnlocked
          ? 'linear-gradient(135deg, rgba(63,63,70,0.45), rgba(24,24,27,0.7))'
          : !isStuck
          ? 'linear-gradient(135deg, rgba(245,158,11,0.35), rgba(24,24,27,0.85))'
          : isDiamond
          ? aura.frameBg
          : tierTheme.frameBackground,
        boxShadow: isStuck && isDiamond ? aura.shadow : isStuck && isUnlocked ? tierTheme.boxShadow : undefined,
      }}
    >
      <div
        className={`rounded-[14px] ${themePreset.panelBgClass} ${
          isCompactLayout ? 'p-3 gap-2.5' : 'p-3 sm:p-4 gap-3'
        } min-w-0 w-full flex-1 flex flex-col justify-between`}
      >
        {/* INPUT OCULTO PARA CAPA DO DOSSIÊ (COMPUTADOR • LIBERADO NO RANK C 30%+) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          disabled={uploadingPhoto || !unlocksSkins}
          onChange={handleComputerFileChange}
          className="sr-only"
        />

        {/* TOPO UNIFICADO: IDENTIDADE + CAPA DO DOSSIÊ + TOTAL GERAL + AÇÕES */}
        <div className="flex flex-col gap-2 min-w-0">
          <div
            className={`flex ${
              isCompactLayout
                ? 'flex-col gap-2'
                : 'items-start justify-between gap-2.5 flex-wrap'
            } min-w-0`}
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelectStar?.(effectiveStar)}
                title={
                  !isUnlocked
                    ? `${effectiveStar.name} bloqueada (${pct}%). Alcance 15% para liberar.`
                    : !isStuck
                    ? 'Grupo liberado e aguardando colagem no álbum — clique para abrir o Dossiê'
                    : hasUploadedDossierCover
                    ? 'Capa do Dossiê personalizada ativa — clique para abrir o Dossiê e ver ampliada'
                    : mvpMember
                    ? `Usando retrato do MVP (${mvpMember.name}) — clique para abrir o Dossiê`
                    : 'Abrir Dossiê'
                }
                className={`relative ${
                  isCompactLayout ? 'w-10 h-[52px]' : 'w-11 h-14'
                } rounded-xl overflow-hidden bg-zinc-950 shrink-0 shadow-md cursor-pointer group ${
                  !isUnlocked
                    ? 'border border-dashed border-zinc-700'
                    : !isStuck
                    ? 'border border-dashed border-amber-400/75'
                    : 'border border-white/25 hover:border-amber-400'
                } ${justStuck ? 'sticker-peel-unroll ring-2 ring-amber-300/90' : ''}`}
              >
                {!isUnlocked ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 text-zinc-400">
                    <span className="text-sm leading-none opacity-75">{effectiveStar.icon}</span>
                    <Lock className="w-2.5 h-2.5 text-zinc-500" />
                  </div>
                ) : crispTopThumbUrl ? (
                  <img
                    src={crispTopThumbUrl}
                    alt={effectiveStar.name}
                    className={`w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105 ${
                      !isStuck ? 'opacity-85' : ''
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-lg">
                    {effectiveStar.icon}
                  </div>
                )}
              </button>

              <div className="min-w-0 flex-1">
                {isCompactLayout ? (
                  <>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/15 font-mono text-[9px] font-black text-amber-300">
                        {albumLabel}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${rankMeta.badgeClass}`}
                      >
                        RANK {rpgRank}
                      </span>
                      {isStuck ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-950/85 border border-emerald-400/50 text-[9px] font-bold text-emerald-300">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>Colada</span>
                        </span>
                      ) : isUnlocked ? (
                        <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-400/45 text-[9px] font-bold text-amber-200">
                          🔓 Liberada
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900/90 border border-zinc-700 text-[9px] font-bold text-zinc-400">
                          🔒 &lt;15%
                        </span>
                      )}
                      {isTrioLayout && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-mono font-black ${themePreset.badgeBgClass} truncate max-w-[160px]`}
                        >
                          <span className="truncate">{themePreset.headerBadge}</span>
                        </span>
                      )}
                    </div>
                    <h2
                      className="text-sm font-black text-white tracking-tight leading-snug line-clamp-2 mt-1"
                      title={effectiveStar.name}
                    >
                      {effectiveStar.name}
                    </h2>
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/15 font-mono text-[9px] font-black text-amber-300">
                      {albumLabel}
                    </span>
                    <h2
                      className="text-base sm:text-lg font-black text-white tracking-tight truncate"
                      title={effectiveStar.name}
                    >
                      {effectiveStar.name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-mono font-black ${themePreset.badgeBgClass}`}
                    >
                      <span>{themePreset.headerBadge}</span>
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${rankMeta.badgeClass}`}
                    >
                      RANK {rpgRank}
                    </span>
                    {isStuck ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-950/85 border border-emerald-400/50 text-[9px] font-bold text-emerald-300">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Colada</span>
                      </span>
                    ) : isUnlocked ? (
                      <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-400/45 text-[9px] font-bold text-amber-200">
                        🔓 Liberada
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-zinc-900/90 border border-zinc-700 text-[9px] font-bold text-zinc-400">
                        🔒 &lt;15%
                      </span>
                    )}
                  </div>
                )}
                {!isCompactLayout && effectiveStar.tagline && (
                  <p className="text-[10.5px] text-zinc-300/90 leading-snug mt-0.5">
                    {effectiveStar.tagline}
                  </p>
                )}
              </div>
            </div>

            {isCompactLayout && effectiveStar.tagline && (
              <p className="text-[10.5px] text-zinc-300/90 leading-snug">
                {effectiveStar.tagline}
              </p>
            )}

            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              {unlocksSkins ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    title="Enviar imagem do computador para a Capa do Dossiê (também usada ao abrir pacotinhos)"
                    className={`inline-flex items-center gap-1 ${
                      isCompactLayout ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
                    } rounded-xl bg-emerald-950/85 hover:bg-emerald-900 border border-emerald-400/55 font-bold text-emerald-100 cursor-pointer transition-colors disabled:opacity-50`}
                  >
                    <Upload className="w-3 h-3 text-emerald-300" />
                    <span>
                      {uploadingPhoto
                        ? 'Enviando...'
                        : hasUploadedDossierCover
                        ? isCompactLayout
                          ? 'Trocar Capa'
                          : 'Trocar Capa do Dossiê'
                        : isCompactLayout
                        ? 'Capa (PC)'
                        : 'Capa do Dossiê (PC)'}
                    </span>
                  </button>
                  {hasUploadedDossierCover && onClearCustomPhoto && (
                    <button
                      type="button"
                      onClick={() =>
                        onClearCustomPhoto(effectiveStar.id, Boolean(effectiveStar.isSimulated))
                      }
                      title="Remover Capa do Dossiê e voltar para foto do MVP"
                      className="p-1.5 rounded-xl bg-zinc-900 hover:bg-rose-950/70 border border-zinc-700 hover:border-rose-400/50 text-zinc-300 hover:text-rose-200 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <span
                  title="Alcance 30% (Rank C) para enviar uma imagem do computador para a Capa do Dossiê"
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[10.5px]'
                  } rounded-xl bg-zinc-900/75 border border-zinc-800 font-bold text-zinc-400`}
                >
                  <Lock className="w-3 h-3 text-amber-400" />
                  <span>{isCompactLayout ? 'Capa 30%+' : 'Capa do Dossiê (30%+)'}</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => onSelectStar?.(effectiveStar)}
                className={`inline-flex items-center gap-1 ${
                  isCompactLayout ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                } rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-zinc-950 font-black shadow cursor-pointer transition-transform active:scale-95`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Dossiê</span>
              </button>

              {!isLocalSim && hasRarityUpgrade && onStick && (
                <button
                  type="button"
                  onClick={() => onStick(effectiveStar.id)}
                  title={`Atualizar edição colada para Rank ${liveRpgRank}`}
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                  } rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-110 text-zinc-950 font-black shadow animate-pulse cursor-pointer`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{isCompactLayout ? `Colar Rank ${liveRpgRank}` : `Colar Rank ${liveRpgRank} por cima!`}</span>
                </button>
              )}

              {!isLocalSim && hasPendingPack && onOpenPendingPack ? (
                <button
                  type="button"
                  onClick={onOpenPendingPack}
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                  } rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 font-black shadow cursor-pointer`}
                >
                  <span>{isCompactLayout ? '🎁 Abrir' : '🎁 Abrir Pacote'}</span>
                </button>
              ) : !isLocalSim && isUnlocked && !isStuck && !hasPendingPack && onStick ? (
                <button
                  type="button"
                  onClick={() => onStick(effectiveStar.id)}
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                  } rounded-xl bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/55 text-emerald-100 font-black cursor-pointer`}
                >
                  <span>✨ Colar</span>
                </button>
              ) : !isLocalSim && isStuck && onUnstick && !effectiveStar.isSimulated ? (
                <button
                  type="button"
                  onClick={() => onUnstick(effectiveStar.id)}
                  title="Descolar figurinha do álbum"
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-xs'
                  } rounded-xl bg-zinc-900/90 hover:bg-rose-950/70 border border-zinc-700 text-zinc-300 hover:text-rose-200 font-bold cursor-pointer`}
                >
                  <span>Descolar</span>
                </button>
              ) : null}

              {onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  title={collapsed ? 'Mostrar figurinhas do elenco' : 'Recolher figurinhas'}
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-xs'
                  } rounded-xl bg-zinc-900/90 border border-zinc-700 font-bold text-zinc-300 hover:text-white cursor-pointer`}
                >
                  <span>{collapsed ? (isCompactLayout ? `(${members.length})` : `Mostrar (${members.length})`) : (isCompactLayout ? '' : 'Recolher')}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${collapsed ? '' : 'rotate-180'}`}
                  />
                </button>
              )}
            </div>
          </div>

          {/* FAIXA DE TOTAIS GERAIS DO ELENCO (ASSISTIDOS/TETO, TMDB, SUA NOTA, IMDB, MVP, OSCARS) */}
          <div
            className={`rounded-xl bg-black/45 border border-white/10 ${
              isCompactLayout ? 'px-2.5 py-2 flex flex-col gap-1.5' : 'px-3 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5'
            }`}
          >
            <div className={`flex items-center gap-2 ${isCompactLayout ? 'w-full justify-between' : 'flex-wrap'}`}>
              <div className={`flex items-center gap-2 ${isCompactLayout ? 'flex-1 min-w-0' : ''}`}>
                <span className="font-mono text-xs font-black text-white shrink-0">
                  {effectiveStar.watchedCount}/{effectiveStar.ceiling}
                  {extraStars > 0 ? `+${extraStars}★` : ''}{' '}
                  <span className="text-amber-300">({pct}%)</span>
                </span>
                <div
                  className={`${
                    isCompactLayout ? 'flex-1 min-w-[84px] h-2' : 'w-28 sm:w-36 h-1.5'
                  } rounded-full bg-zinc-800 overflow-hidden`}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(pct, effectiveStar.watchedCount > 0 ? 4 : 0)}%`,
                      background: isDiamond
                        ? 'linear-gradient(90deg, #38bdf8, #a855f7, #fbbf24)'
                        : tierTheme.accentHex,
                    }}
                  />
                </div>
              </div>
              <span className="text-[10.5px] font-semibold text-zinc-300 shrink-0">
                {nextMilestone
                  ? isCompactLayout
                    ? `-${filmsRemaining} p/ ${nextRankCode}`
                    : filmsRemaining === 1
                    ? `Falta 1 filme p/ Rank ${nextRankCode} (${nextMilestone.thresholdPct}%)`
                    : `Faltam ${filmsRemaining} filmes p/ Rank ${nextRankCode} (${nextMilestone.thresholdPct}%)`
                  : rpgRank === 'S' && filmsRemaining > 0
                  ? `Faltam ${filmsRemaining} p/ SS`
                  : `${tierTheme.label}`}
              </span>
            </div>

            <div className={`flex items-center flex-wrap ${isCompactLayout ? 'gap-1 text-[9.5px]' : 'gap-1.5 text-[11px]'}`}>
              <span
                className={`inline-flex items-center gap-1 ${
                  isCompactLayout ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
                } rounded-lg bg-sky-500/15 border border-sky-400/35 font-bold text-sky-200 whitespace-nowrap shrink-0`}
                title="Total de longas combinados do elenco no TMDB (sem duplicidade)"
              >
                <span>🎬</span>
                <span>{tmdbTotal ? `${tmdbTotal} ${isCompactLayout ? 'TMDB' : 'no TMDB'}` : 'TMDB —'}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isCompactLayout ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
                } rounded-lg bg-amber-500/15 border border-amber-400/40 font-bold text-amber-200 whitespace-nowrap shrink-0`}
                title="Sua média de notas nos filmes assistidos do elenco"
              >
                <span>★ {isCompactLayout ? 'Sua' : 'Sua:'}</span>
                <span className="font-mono font-black">
                  {typeof effectiveStar.avgUserRating === 'number'
                    ? effectiveStar.avgUserRating.toFixed(1)
                    : '—'}
                </span>
              </span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isCompactLayout ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
                } rounded-lg bg-yellow-500/15 border border-yellow-400/40 font-bold text-yellow-200 whitespace-nowrap shrink-0`}
                title="Média IMDb dos filmes assistidos do elenco"
              >
                <span>⭐ {isCompactLayout ? 'IMDb' : 'IMDb:'}</span>
                <span className="font-mono font-black">
                  {typeof avgImdbRating === 'number' ? avgImdbRating.toFixed(1) : '—'}
                </span>
              </span>
              {mvpMember && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
                  } rounded-lg bg-amber-950/60 border border-amber-400/45 font-bold text-amber-100 whitespace-nowrap shrink-0`}
                  title={`MVP: ${mvpMember.name}`}
                >
                  <span>👑 MVP: {mvpShortName}</span>
                </span>
              )}
              {(oscarWins > 0 || oscarNominations > 0) && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    isCompactLayout ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
                  } rounded-lg bg-black/60 border border-amber-400/40 font-bold text-amber-200 whitespace-nowrap shrink-0`}
                  title={`Oscars do elenco: ${oscarWins} vitórias / ${oscarNominations} indicações`}
                >
                  <span>🏆{oscarWins}</span>
                  {oscarNominations > 0 && (
                    <span className="text-sky-200">/🎬{oscarNominations}</span>
                  )}
                </span>
              )}
              {!isCompactLayout && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 font-bold text-zinc-300">
                  <Users className="w-3 h-3 text-emerald-300" />
                  <span>{members.length} figurinhas</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {(localUploadError || uploadError) && (
          <p className="text-[11px] font-bold text-rose-300">
            ⚠️ {localUploadError || uploadError}
          </p>
        )}

        {/* GRADE UNIFORME ADAPTADA AO TAMANHO (4–8+ em 6 col, Trios em 3 col, Duplas em 2 col) */}
        {!collapsed && (
          <div
            className={`mt-auto min-w-0 w-full ${isCompactLayout ? 'px-1 pb-0.5' : ''} grid ${
              isDuoLayout
                ? 'gap-3 grid-cols-2'
                : isTrioLayout
                ? 'gap-2.5 grid-cols-2 sm:grid-cols-3'
                : 'gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
            }`}
          >
            {members.map((member, idx) => (
              <CollectiveMemberStickerCard
                key={member.name}
                member={member}
                index={idx}
                totalMembers={members.length}
                effectiveStar={effectiveStar}
                tierTheme={tierTheme}
                aura={aura}
                isUnlocked={isUnlocked}
                isStuck={isStuck}
                isLocalSim={isLocalSim}
                hasPendingPack={hasPendingPack}
                isDiamond={isDiamond}
                rpgRank={rpgRank}
                rankMeta={rankMeta}
                isMvp={Boolean(mvpMember && mvpMember.name === member.name)}
                justStuck={justStuck}
                signatureWritingKey={0}
                onSelectStar={onSelectStar}
                onStick={onStick}
                onOpenPendingPack={onOpenPendingPack}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
