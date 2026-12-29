import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Film,
  Gift,
  Lock,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  getRisingStarTheme,
  getThemeForTier,
  resolveWalkMediaUrl,
} from '../utils/walkOfFameStickers';

const SUBCATEGORY_META = {
  solo: { label: 'Solo', icon: '🌟', badgeClass: 'bg-zinc-800/90 border-zinc-600/60 text-zinc-200' },
  casais: { label: 'Casal / Família', icon: '💑', badgeClass: 'bg-rose-500/20 border-rose-400/50 text-rose-200' },
  duplas: { label: 'Dupla', icon: '🎭', badgeClass: 'bg-purple-500/20 border-purple-400/50 text-purple-200' },
  trios: { label: 'Trio', icon: '⚜️', badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200' },
  elencos: { label: 'Elenco', icon: '👥', badgeClass: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' },
  diretores: { label: 'Direção / Roteiro', icon: '🎬', badgeClass: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200' },
  compositores: { label: 'Compositor', icon: '🎼', badgeClass: 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200' },
  dubladores: { label: 'Dublagem BR/Int.', icon: '🎙️', badgeClass: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
};

const SCOPE_PILLS = [
  { id: 'all', icon: '🌐', label: 'Todos os Álbuns' },
  { id: 'actors', icon: '🎭', label: 'Atores, Casais & Elencos' },
  { id: 'directors', icon: '🎬', label: 'Diretores' },
  { id: 'composers', icon: '🎼', label: 'Compositores' },
  { id: 'dubladores', icon: '🎙️', label: 'Dubladores' },
];

function resolveItemTierTheme(tierKey, item) {
  const isDir = item?.kind === 'director' || item?.albumScope === 'directors';
  if (isDir && item?.isNewEraVisionary) {
    return getRisingStarTheme(tierKey);
  }
  return getThemeForTier(tierKey, isDir);
}

function getOrderSlotLabel(orderIndex) {
  if (orderIndex === 1) return { tag: '#1 MAIS RECENTE', cls: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200' };
  if (orderIndex === 2) return { tag: '#2 PENÚLTIMO', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' };
  return { tag: '#3 ANTEPENÚLTIMO', cls: 'bg-violet-500/20 border-violet-400/50 text-violet-200' };
}

function ParticipatingCastBlock({ item, compact = false }) {
  const participating = Array.isArray(item.participatingMembers) ? item.participatingMembers : [];
  const totalGroup = Number(item.totalGroupMembers || 0);
  const allMembers = Array.isArray(item.groupMembers) ? item.groupMembers : [];
  const participatingSet = new Set(participating.map((m) => m.name));
  const absentCount = Math.max(0, totalGroup - participating.length);

  // Caso coletivo: casal, dupla, trio, elenco, dupla de diretores/dubladores
  if (participating.length > 0 || totalGroup >= 2) {
    const isAllTogether = totalGroup >= 2 && participating.length >= totalGroup;
    const isCouple = item.subCategory === 'casais';
    const headerText =
      participating.length === 0
        ? `${totalGroup} integrantes no conjunto`
        : isAllTogether
        ? totalGroup === 2
          ? isCouple
            ? '💑 Os 2 do casal juntos neste filme!'
            : '🤝 A dupla inteira junta neste filme!'
          : `🔥 Todos os ${participating.length} juntos neste filme!`
        : participating.length >= 2
        ? `👥 ${participating.length} de ${totalGroup} integrantes estiveram neste filme`
        : isCouple
        ? `💑 Participação no conjunto (1 de ${totalGroup})`
        : `👤 ${participating.length} de ${totalGroup} integrante(s) esteve neste filme`;

    return (
      <div
        className={`rounded-xl border ${
          isAllTogether
            ? 'bg-emerald-950/35 border-emerald-400/40'
            : 'bg-purple-950/25 border-purple-400/30'
        } ${compact ? 'p-2' : 'p-2.5'} flex flex-col gap-1.5`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
              isAllTogether ? 'text-emerald-300' : 'text-purple-200'
            }`}
          >
            <Users className="w-3 h-3 shrink-0" />
            <span>{headerText}</span>
          </span>
          {absentCount > 0 && (
            <span
              className="text-[9.5px] text-zinc-400 font-medium"
              title={`Não participaram deste filme: ${allMembers
                .filter((gm) => !participatingSet.has(gm.name))
                .map((gm) => gm.name)
                .join(', ')}`}
            >
              +{absentCount} ausente{absentCount === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {participating.map((member) => {
            const mPhoto = resolveWalkMediaUrl(member.photoUrl);
            return (
              <div
                key={member.name}
                className="flex items-center gap-2 px-2 py-1 rounded-lg bg-zinc-950/85 border border-white/10 max-w-full"
              >
                {mPhoto ? (
                  <img
                    src={mPhoto}
                    alt={member.name}
                    loading="lazy"
                    decoding="async"
                    className="w-6 h-6 rounded-full object-cover object-top border border-purple-300/60 shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] shrink-0">
                    🎭
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[11px] font-black text-white leading-tight truncate max-w-[175px]">
                      {member.name}
                    </span>
                    {member.roleLabel && (
                      <span className="text-[9px] text-zinc-400 truncate max-w-[120px]">
                        • {member.roleLabel}
                      </span>
                    )}
                  </div>
                  {member.character && (
                    <p className="text-[10px] font-semibold text-amber-200/95 leading-tight truncate max-w-[230px]">
                      {item.kind === 'director' || item.kind === 'composer'
                        ? member.character
                        : `como ${member.character}`}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Solo: mostra personagem ou papel (Diretor / Roteirista / Compositor / Dublador)
  if (!item.character) return null;
  const isRoleIcon =
    item.kind === 'director' || item.kind === 'composer' || item.kind === 'dublador';
  return (
    <div className="inline-flex items-center gap-1.5 self-start px-2 py-1 rounded-lg bg-zinc-900/90 border border-zinc-700/75 text-[10.5px] font-semibold text-zinc-200 max-w-full">
      <span className="shrink-0">
        {item.kind === 'director'
          ? '🎬'
          : item.kind === 'composer'
          ? '🎼'
          : item.kind === 'dublador'
          ? '🎙️'
          : '🎭'}
      </span>
      <span className="truncate">
        {isRoleIcon ? item.character : `como ${item.character}`}
      </span>
    </div>
  );
}

function DualProgressTrack({ beforePct, afterPct, accentHex, highlightColor = '#34d399' }) {
  const safeBefore = Math.max(0, Math.min(100, Number(beforePct || 0)));
  const safeAfter = Math.max(safeBefore, Math.min(100, Number(afterPct || 0)));
  const gainWidth = Math.max(0, safeAfter - safeBefore);
  return (
    <div className="relative h-2 w-full rounded-full overflow-hidden bg-zinc-900 border border-zinc-800/90">
      {safeBefore > 0 && (
        <div
          className="absolute inset-y-0 left-0 bg-zinc-500/70 transition-all duration-500"
          style={{ width: `${safeBefore}%` }}
        />
      )}
      {gainWidth > 0 && (
        <div
          className="absolute inset-y-0 transition-all duration-700 shadow-[0_0_10px_currentColor]"
          style={{
            left: `${safeBefore}%`,
            width: `${Math.max(2, gainWidth)}%`,
            background: `linear-gradient(90deg, ${highlightColor}, ${accentHex || highlightColor})`,
          }}
        />
      )}
    </div>
  );
}

function SealedMysteryRecentCard({ item, linkedPack, onOpenPack, showMovieTag }) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-amber-950/40 via-zinc-950 to-zinc-900 border border-amber-400/50 p-3.5 flex flex-col justify-between gap-3 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-12 h-14 rounded-xl bg-gradient-to-br from-amber-500/30 via-yellow-500/20 to-zinc-900 border border-amber-300/60 flex items-center justify-center shadow-inner shrink-0">
            <Gift className="w-6 h-6 text-amber-300 animate-bounce" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200">
              <Lock className="w-2.5 h-2.5" />
              <span>Pacote Misterioso Lacrado</span>
            </span>
            <p className="text-xs font-black text-white mt-1">
              {item.unlockedStickerNow
                ? '✨ Nova figurinha desbloqueada!'
                : item.extraStarDelta > 0
                ? '★ Nova estrela bônus conquistada!'
                : '⬆️ Evolução de raridade conquistada!'}
            </p>
            <p className="text-[10.5px] text-zinc-400">
              Abra o pacotinho para revelar a estrela sem spoiler.
            </p>
          </div>
        </div>
        {showMovieTag && item.movieTitle && (
          <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-300 shrink-0 max-w-[140px] truncate">
            🎬 {item.movieTitle}
          </span>
        )}
      </div>

      {linkedPack && onOpenPack && (
        <button
          type="button"
          onClick={() => onOpenPack(linkedPack)}
          className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer"
        >
          <Gift className="w-3.5 h-3.5" />
          <span>Abrir Pacote Misterioso!</span>
        </button>
      )}
    </div>
  );
}

function UnlockSpotlightCard({
  item,
  liveStar,
  linkedPack,
  showMovieTag,
  onOpenPack,
  onStickStar,
  onSelectStar,
}) {
  const beforeTheme = resolveItemTierTheme(item.beforeTier, item);
  const afterTheme = resolveItemTierTheme(item.afterTier, item);
  const subMeta = SUBCATEGORY_META[item.subCategory] || SUBCATEGORY_META.solo;
  const photoSrc = resolveWalkMediaUrl(liveStar?.activePhotoUrl || liveStar?.photoUrl || item.photoUrl);

  const isStuck = Boolean(liveStar?.isStuck);
  const hasRarityToStick = Boolean(liveStar?.hasRarityUpgradeToStick);
  const hasPending = Boolean(linkedPack);
  const needsStickAction = !hasPending && item.isStickerUnlocked && (!isStuck || hasRarityToStick);

  const conquestBadge = item.unlockedStickerNow
    ? {
        label: '🆕 FIGURINHA LIBERADA!',
        cls: 'bg-emerald-500/20 border-emerald-400/65 text-emerald-200',
      }
    : item.upgradedTierNow
    ? {
        label: `⬆️ SUBIU PARA ${String(afterTheme.label || item.afterTier).toUpperCase()}`,
        cls: 'bg-amber-500/20 border-amber-400/65 text-amber-200',
      }
    : {
        label: `★ +${item.extraStarDelta} ESTRELA BÔNUS`,
        cls: 'bg-yellow-500/25 border-yellow-300/70 text-yellow-100',
      };

  return (
    <div
      className="rounded-2xl bg-zinc-950/90 border p-3.5 flex flex-col gap-3 shadow-xl transition-all hover:brightness-105"
      style={{
        borderColor: `${afterTheme.accentHex || '#f59e0b'}66`,
        boxShadow: `0 10px 28px -12px ${afterTheme.accentHex || '#f59e0b'}44`,
      }}
    >
      {/* Topo: Retrato com moldura do novo tier + Badges */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onSelectStar?.(item)}
          className="relative w-14 h-[72px] rounded-xl p-[2px] shrink-0 shadow-lg cursor-pointer hover:scale-105 transition-transform"
          style={{ background: afterTheme.frameBackground }}
          title={`Abrir dossiê de ${item.name}`}
        >
          <div className="w-full h-full rounded-[9px] overflow-hidden bg-zinc-900">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xl">
                {item.icon}
              </div>
            )}
          </div>
          <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded bg-zinc-950/95 border border-white/25 font-mono text-[8.5px] font-black text-white">
            #{String(item.albumNumber).padStart(3, '0')}
          </span>
        </button>

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-full border ${conquestBadge.cls}`}>
              {conquestBadge.label}
            </span>
            <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-md border ${subMeta.badgeClass}`}>
              {subMeta.icon} {subMeta.label}
            </span>
            {item.xpDelta > 0 && (
              <span className="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/45 text-amber-200">
                +{item.xpDelta} XP
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectStar?.(item)}
            className="text-left text-sm font-black text-white hover:text-amber-300 transition-colors leading-snug break-words cursor-pointer"
          >
            {item.name}
          </button>

          {showMovieTag && item.movieTitle && (
            <span className="text-[10px] font-semibold text-cyan-300/90 truncate">
              🎬 Via: {item.movieTitle}
            </span>
          )}
        </div>
      </div>

      {/* Barra Antes -> Depois + Transição de Tier */}
      <div className="rounded-xl bg-zinc-900/70 border border-zinc-800/80 p-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400 font-bold">
              {beforeTheme.icon} {item.beforePct}%
            </span>
            <span className="text-zinc-500">➔</span>
            <span className="font-black" style={{ color: afterTheme.accentHex }}>
              {afterTheme.icon} {item.afterPct}%
            </span>
            {item.afterExtraStars > 0 && (
              <span className="text-yellow-300 font-black">
                {'★'.repeat(Math.min(5, item.afterExtraStars))}
              </span>
            )}
            {item.pctDelta > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-black text-[9.5px]">
                +{item.pctDelta}%
              </span>
            )}
          </div>
          <span className="text-zinc-400 font-bold">
            {item.beforeCount} → <strong className="text-white">{item.afterCount}</strong>/{item.ceiling}
          </span>
        </div>

        <DualProgressTrack
          beforePct={item.beforePct}
          afterPct={item.afterPct}
          accentHex={afterTheme.accentHex}
          highlightColor="#34d399"
        />

        {Array.isArray(item.unlockedMilestones) && item.unlockedMilestones.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {item.unlockedMilestones.map((um) => (
              <span
                key={`${item.starId}_ms_${um.thresholdPct}`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-400/35 text-[9.5px] font-bold text-emerald-200"
              >
                <span>🔓</span>
                <span>
                  {um.thresholdPct}% • {um.label}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Quem participou no filme (Casal / Dupla / Elenco / Solo) */}
      <ParticipatingCastBlock item={item} />

      {/* Ações diretas */}
      <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {hasPending && onOpenPack ? (
            <button
              type="button"
              onClick={() => onOpenPack(linkedPack)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 font-black text-[11px] flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Abrir Pacote!</span>
            </button>
          ) : needsStickAction && onStickStar ? (
            <button
              type="button"
              onClick={() => onStickStar(item.starId)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-110 text-zinc-950 font-black text-[11px] flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{hasRarityToStick ? 'Atualizar Cola!' : 'Colar Agora!'}</span>
            </button>
          ) : isStuck ? (
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold text-[10.5px]">
              ✓ Colada no Álbum
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onSelectStar?.(item)}
          className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-[11px] font-bold text-zinc-200 hover:text-white transition-colors cursor-pointer ml-auto"
        >
          {item.subCategory === 'duplas' ||
          item.subCategory === 'trios' ||
          item.subCategory === 'elencos'
            ? '👥 Ver Conjunto'
            : '📖 Ver Dossiê'}
        </button>
      </div>
    </div>
  );
}

function ProgressedCompactCard({ item, liveStar, showMovieTag, onSelectStar }) {
  const afterTheme = resolveItemTierTheme(item.afterTier, item);
  const subMeta = SUBCATEGORY_META[item.subCategory] || SUBCATEGORY_META.solo;
  const photoSrc = resolveWalkMediaUrl(liveStar?.activePhotoUrl || liveStar?.photoUrl || item.photoUrl);

  const nextHint =
    item.nextTarget?.kind === 'milestone'
      ? item.nextTarget.unlocksSticker
        ? `Falta ${item.nextTarget.remainingFilms} filme${item.nextTarget.remainingFilms === 1 ? '' : 's'} para 🎟️ Liberar Figurinha (${item.nextTarget.nextPct}%)!`
        : `Falta ${item.nextTarget.remainingFilms} filme${item.nextTarget.remainingFilms === 1 ? '' : 's'} para ${item.nextTarget.nextIcon} ${item.nextTarget.nextPct}% • ${item.nextTarget.nextLabel}`
      : item.nextTarget?.kind === 'extra_star'
      ? `Falta ${item.nextTarget.filmsToNextExtraStar} filme${item.nextTarget.filmsToNextExtraStar === 1 ? '' : 's'} para ★ #${item.nextTarget.nextExtraStarNumber}`
      : null;

  return (
    <div
      onClick={() => onSelectStar?.(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelectStar?.(item)}
      className="rounded-2xl bg-zinc-950/85 hover:bg-zinc-900/95 border border-zinc-800 hover:border-cyan-400/55 p-3 flex flex-col gap-2.5 transition-all cursor-pointer group"
    >
      <div className="flex items-start gap-2.5">
        <div
          className="relative w-11 h-14 rounded-lg p-[1.5px] shrink-0 overflow-hidden shadow"
          style={{ background: afterTheme.frameBackground }}
        >
          <div className="w-full h-full rounded-[7px] overflow-hidden bg-zinc-900">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-base">
                {item.icon}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${subMeta.badgeClass}`}>
              {subMeta.icon} {subMeta.label}
            </span>
            <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/45 text-cyan-200">
              {item.pctDelta > 0 ? `+${item.pctDelta}%` : '+1 filme'}
            </span>
          </div>

          <p className="text-xs font-black text-white group-hover:text-cyan-200 transition-colors leading-snug truncate">
            {item.name}
          </p>

          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
            <span className="text-zinc-400">
              {item.beforePct}% ➔ <strong className="text-cyan-300">{item.afterPct}%</strong>
            </span>
            <span className="text-zinc-400">
              {item.beforeCount} → <strong className="text-zinc-200">{item.afterCount}</strong>/{item.ceiling}
            </span>
          </div>

          {showMovieTag && item.movieTitle && (
            <span className="text-[9.5px] font-semibold text-zinc-400 truncate">
              🎬 {item.movieTitle}
            </span>
          )}
        </div>
      </div>

      <DualProgressTrack
        beforePct={item.beforePct}
        afterPct={item.afterPct}
        accentHex="#38bdf8"
        highlightColor="#22d3ee"
      />

      {nextHint && (
        <p
          className={`text-[10px] font-semibold leading-snug ${
            item.nextTarget?.unlocksSticker && item.nextTarget?.remainingFilms === 1
              ? 'text-emerald-300'
              : 'text-zinc-400'
          }`}
        >
          🎯 {nextHint}
        </p>
      )}

      <ParticipatingCastBlock item={item} compact />
    </div>
  );
}

export default function WalkOfFameRecentMoviesSpotlight({
  recentMoviesActivity = [],
  activeScope = 'actors',
  starsById,
  pendingPacks = [],
  onOpenPack,
  onStickStar,
  onSelectStar,
  isExpanded = true,
  onToggleExpanded,
}) {
  const [selectedView, setSelectedView] = useState(() =>
    recentMoviesActivity[0]?.movieId ? String(recentMoviesActivity[0].movieId) : 'all'
  );
  const [impactFilter, setImpactFilter] = useState('all'); // 'all' | 'unlocks' | 'progress' | 'collectives'
  const [scopeFilter, setScopeFilter] = useState('all'); // 'all' | 'actors' | 'directors' | 'composers' | 'dubladores'
  const [hideSealedSpoilers, setHideSealedSpoilers] = useState(false);

  const pendingPackByStarId = useMemo(() => {
    const map = new Map();
    for (const p of pendingPacks || []) {
      const sid = p?.starId || p?.star?.id;
      if (sid && !map.has(sid)) map.set(sid, p);
    }
    return map;
  }, [pendingPacks]);

  const effectiveSelectedMovieId = useMemo(() => {
    if (selectedView === 'all') return 'all';
    const found = recentMoviesActivity.some((m) => String(m.movieId) === String(selectedView));
    return found
      ? String(selectedView)
      : recentMoviesActivity[0]?.movieId
      ? String(recentMoviesActivity[0].movieId)
      : 'all';
  }, [selectedView, recentMoviesActivity]);

  const aggregateStats = useMemo(() => {
    let unlocked = 0;
    let upgraded = 0;
    let extraStars = 0;
    let progressed = 0;
    let collectives = 0;
    let sealedCount = 0;
    for (const m of recentMoviesActivity) {
      unlocked += Number(m?.summary?.unlockedStickersCount || 0);
      upgraded += Number(m?.summary?.upgradedRarityCount || 0);
      extraStars += Number(m?.summary?.extraStarsGainedCount || 0);
      progressed += Number(m?.summary?.progressedOnlyCount || 0);
      collectives += Number(m?.summary?.collectiveAffectedCount || 0);
      sealedCount += Number(m?.summary?.sealedPendingPacksCount || 0);
    }
    return { unlocked, upgraded, extraStars, progressed, collectives, sealedCount };
  }, [recentMoviesActivity]);

  const currentItemsPool = useMemo(() => {
    if (effectiveSelectedMovieId === 'all') {
      return recentMoviesActivity.flatMap((m) =>
        (m.items || []).map((it) => ({
          ...it,
          movieTitle: m.title,
          movieOrderIndex: m.orderIndex,
        }))
      );
    }
    const foundMovie = recentMoviesActivity.find(
      (m) => String(m.movieId) === effectiveSelectedMovieId
    );
    return (foundMovie?.items || []).map((it) => ({
      ...it,
      movieTitle: foundMovie?.title || null,
      movieOrderIndex: foundMovie?.orderIndex || 1,
    }));
  }, [recentMoviesActivity, effectiveSelectedMovieId]);

  const filterCounts = useMemo(() => {
    const scopeFiltered =
      scopeFilter === 'all'
        ? currentItemsPool
        : currentItemsPool.filter((it) => it.albumScope === scopeFilter);

    const byScope = {
      all: currentItemsPool.length,
      actors: currentItemsPool.filter((it) => it.albumScope === 'actors').length,
      directors: currentItemsPool.filter((it) => it.albumScope === 'directors').length,
      composers: currentItemsPool.filter((it) => it.albumScope === 'composers').length,
      dubladores: currentItemsPool.filter((it) => it.albumScope === 'dubladores').length,
    };

    let unlocks = 0;
    let progress = 0;
    let collectives = 0;
    for (const it of scopeFiltered) {
      if (it.unlockedStickerNow || it.upgradedTierNow || it.extraStarDelta > 0) unlocks += 1;
      else progress += 1;
      if (
        it.subCategory === 'casais' ||
        it.subCategory === 'duplas' ||
        it.subCategory === 'trios' ||
        it.subCategory === 'elencos'
      ) {
        collectives += 1;
      }
    }
    return {
      total: scopeFiltered.length,
      unlocks,
      progress,
      collectives,
      byScope,
    };
  }, [currentItemsPool, scopeFilter]);

  const visibleItems = useMemo(() => {
    return currentItemsPool.filter((it) => {
      if (scopeFilter !== 'all' && it.albumScope !== scopeFilter) return false;
      if (impactFilter === 'unlocks') {
        return Boolean(it.unlockedStickerNow || it.upgradedTierNow || it.extraStarDelta > 0);
      }
      if (impactFilter === 'progress') {
        return !it.unlockedStickerNow && !it.upgradedTierNow && !(it.extraStarDelta > 0);
      }
      if (impactFilter === 'collectives') {
        return (
          it.subCategory === 'casais' ||
          it.subCategory === 'duplas' ||
          it.subCategory === 'trios' ||
          it.subCategory === 'elencos'
        );
      }
      return true;
    });
  }, [currentItemsPool, scopeFilter, impactFilter]);

  const unlockItems = useMemo(
    () =>
      visibleItems.filter(
        (it) => it.unlockedStickerNow || it.upgradedTierNow || it.extraStarDelta > 0
      ),
    [visibleItems]
  );

  const progressItems = useMemo(
    () =>
      visibleItems.filter(
        (it) => !it.unlockedStickerNow && !it.upgradedTierNow && !(it.extraStarDelta > 0)
      ),
    [visibleItems]
  );

  if (!Array.isArray(recentMoviesActivity) || recentMoviesActivity.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl bg-gradient-to-br from-cyan-950/30 via-zinc-950 to-amber-950/20 border border-cyan-500/35 p-4 sm:p-5 shadow-2xl flex flex-col gap-4">
      {/* Cabeçalho compacto */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/25 to-amber-500/20 border border-cyan-400/45 flex items-center justify-center shrink-0">
            <Film className="w-4 h-4 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-white tracking-tight">
                🎬 Raio-X dos 3 Últimos Filmes na Calçada
              </h2>
              {aggregateStats.unlocked > 0 && (
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
                  ✨ {aggregateStats.unlocked} liberada{aggregateStats.unlocked === 1 ? '' : 's'}
                </span>
              )}
              {aggregateStats.upgraded > 0 && (
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200">
                  ⬆️ {aggregateStats.upgraded} raridade{aggregateStats.upgraded === 1 ? '' : 's'}
                </span>
              )}
              {aggregateStats.progressed > 0 && (
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                  📈 {aggregateStats.progressed} progresso{aggregateStats.progressed === 1 ? '' : 's'}
                </span>
              )}
              {aggregateStats.collectives > 0 && (
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/45 text-purple-200">
                  👥 {aggregateStats.collectives} conjunto{aggregateStats.collectives === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Veja exatamente quais figurinhas evoluíram, liberaram ou subiram de raridade nos 3 últimos cadastros — incluindo qual ator participou em duplas, casais e elencos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isExpanded && aggregateStats.sealedCount > 0 && (
            <button
              type="button"
              onClick={() => setHideSealedSpoilers((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                hideSealedSpoilers
                  ? 'bg-amber-500/20 border-amber-400/55 text-amber-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
              }`}
              title="Alterna entre ocultar pacotes ainda lacrados (sem spoilers) ou revelar tudo no Raio-X"
            >
              {hideSealedSpoilers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>
                {hideSealedSpoilers
                  ? `Revelar Lacrados (${aggregateStats.sealedCount})`
                  : `Modo Surpresa (${aggregateStats.sealedCount})`}
              </span>
            </button>
          )}
          {onToggleExpanded && (
            <button
              type="button"
              onClick={onToggleExpanded}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <span>{isExpanded ? 'Recolher' : 'Expandir Raio-X'}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Quando recolhido: faixa clicável com os 3 últimos filmes */}
      {!isExpanded ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {recentMoviesActivity.map((m) => {
            const sum = m.summary || {};
            const poster = resolveWalkMediaUrl(m.posterUrl);
            const hits = (sum.unlockedStickersCount || 0) + (sum.upgradedRarityCount || 0) + (sum.extraStarsGainedCount || 0);
            return (
              <button
                key={m.movieId}
                type="button"
                onClick={() => {
                  setSelectedView(String(m.movieId));
                  onToggleExpanded?.();
                }}
                className="rounded-xl bg-zinc-900/80 hover:bg-zinc-800/80 border border-zinc-800 hover:border-cyan-400/50 p-2 flex items-center gap-2.5 text-left transition-all cursor-pointer"
              >
                {poster ? (
                  <img
                    src={poster}
                    alt={m.title}
                    loading="lazy"
                    decoding="async"
                    className="w-8 h-11 rounded-md object-cover shrink-0 border border-white/10"
                  />
                ) : (
                  <span className="w-8 h-11 rounded-md bg-zinc-800 flex items-center justify-center text-xs shrink-0">
                    🎬
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-black text-white truncate">{m.title}</p>
                  <p className="text-[9.5px] font-mono text-zinc-400 truncate">
                    {hits > 0 ? `✨ ${hits} conquista(s) • ` : ''}
                    📈 {sum.totalAffectedStars || 0} impacto(s)
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {/* Seletor dos 3 últimos filmes + Modo Conjunto */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {recentMoviesActivity.map((m) => {
              const selected = effectiveSelectedMovieId === String(m.movieId);
              const slot = getOrderSlotLabel(m.orderIndex);
              const poster = resolveWalkMediaUrl(m.posterUrl);
              const backdrop = resolveWalkMediaUrl(m.backdropUrl);
              const sum = m.summary || {};

              return (
                <button
                  key={m.movieId}
                  type="button"
                  onClick={() => setSelectedView(String(m.movieId))}
                  className={`relative overflow-hidden rounded-2xl border p-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                    selected
                      ? 'border-cyan-400/80 bg-zinc-900 shadow-[0_0_24px_rgba(34,211,238,0.18)] ring-1 ring-cyan-400/40'
                      : 'border-zinc-800/90 bg-zinc-950/85 hover:border-zinc-600 hover:bg-zinc-900/70'
                  }`}
                >
                  {backdrop && (
                    <img
                      src={backdrop}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
                    />
                  )}
                  <div className="relative z-10 shrink-0">
                    {poster ? (
                      <img
                        src={poster}
                        alt={m.title}
                        loading="lazy"
                        decoding="async"
                        className="w-12 h-[68px] rounded-xl object-cover border border-white/15 shadow-md"
                      />
                    ) : (
                      <div className="w-12 h-[68px] rounded-xl bg-zinc-800 flex items-center justify-center text-lg">
                        🎬
                      </div>
                    )}
                  </div>

                  <div className="relative z-10 min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${slot.cls}`}>
                        {slot.tag}
                      </span>
                      {typeof m.userRating === 'number' && (
                        <span className="text-[10px] font-mono font-black text-amber-300 flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                          {m.userRating.toFixed(1)}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-[13px] font-black text-white leading-tight truncate">
                      {m.title}
                      {m.releaseYear ? (
                        <span className="text-zinc-400 font-semibold"> ({m.releaseYear})</span>
                      ) : null}
                    </p>

                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      {(sum.unlockedStickersCount || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-200">
                          ✨ {sum.unlockedStickersCount}
                        </span>
                      )}
                      {(sum.upgradedRarityCount || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-amber-200">
                          ⬆️ {sum.upgradedRarityCount}
                        </span>
                      )}
                      {(sum.extraStarsGainedCount || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded bg-yellow-500/20 border border-yellow-400/45 text-yellow-200">
                          ★ +{sum.extraStarsGainedCount}
                        </span>
                      )}
                      {(sum.progressedOnlyCount || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
                          📈 {sum.progressedOnlyCount}
                        </span>
                      )}
                      {(sum.collectiveAffectedCount || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-400/35 text-purple-200">
                          👥 {sum.collectiveAffectedCount}
                        </span>
                      )}
                      {(sum.totalPotentialXpGained || 0) > 0 && (
                        <span className="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300">
                          ⚡ +{sum.totalPotentialXpGained} XP
                        </span>
                      )}
                      {(sum.totalAffectedStars || 0) === 0 && (
                        <span className="text-[9.5px] text-zinc-500">Sem estrelas ligadas</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Barra de Filtros do Raio-X + Botão Ver Todos os 3 */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1 border-t border-zinc-800/80">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', icon: '🎯', label: 'Tudo', count: filterCounts.total },
                { id: 'unlocks', icon: '✨', label: 'Liberou & Subiu', count: filterCounts.unlocks },
                { id: 'progress', icon: '📈', label: 'Só Evoluiu %', count: filterCounts.progress },
                {
                  id: 'collectives',
                  icon: '💑🎭',
                  label: 'Casais, Duplas & Elencos',
                  count: filterCounts.collectives,
                },
              ].map((pill) => {
                const active = impactFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setImpactFilter(pill.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100 shadow-sm'
                        : pill.count === 0
                        ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-600 opacity-55'
                        : 'bg-zinc-900/85 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <span>{pill.icon}</span>
                    <span>{pill.label}</span>
                    <span className="font-mono text-[10px] font-black px-1 rounded bg-black/35">
                      {pill.count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setSelectedView((curr) =>
                    curr === 'all' && recentMoviesActivity[0]?.movieId
                      ? String(recentMoviesActivity[0].movieId)
                      : 'all'
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                  effectiveSelectedMovieId === 'all'
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                    : 'bg-zinc-900/85 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <span>🌐</span>
                <span>Combinar os 3 Filmes</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {SCOPE_PILLS.map((sp) => {
                const count = filterCounts.byScope[sp.id] ?? 0;
                if (sp.id !== 'all' && count === 0) return null;
                const active = scopeFilter === sp.id;
                const isCurrentTab = sp.id === activeScope;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setScopeFilter(sp.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-white/10 border-white/40 text-white'
                        : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span>{sp.icon}</span>
                    <span>{sp.label}</span>
                    {isCurrentTab && sp.id !== 'all' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Aba ativa" />
                    )}
                    <span className="font-mono text-[9.5px] px-1 rounded bg-black/35 text-zinc-300">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conteúdo: Zona 1 (Liberadas / Subiram Raridade) + Zona 2 (Evoluções %) */}
          {visibleItems.length === 0 ? (
            <div className="rounded-2xl bg-zinc-950/75 border border-zinc-800 p-6 text-center text-xs text-zinc-400">
              Nenhuma figurinha neste recorte para o filtro selecionado.
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {unlockItems.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        Liberaram Figurinha, Subiram de Raridade ou Bônus ({unlockItems.length})
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {unlockItems.map((item) => {
                      const liveStar = starsById?.get(item.starId) || null;
                      const linkedPack =
                        pendingPackByStarId.get(item.starId) || null;
                      const isMaskedSealed = Boolean(hideSealedSpoilers && linkedPack);
                      const key = `${item.movieId}_${item.starId}`;
                      if (isMaskedSealed) {
                        return (
                          <SealedMysteryRecentCard
                            key={key}
                            item={item}
                            linkedPack={linkedPack}
                            onOpenPack={onOpenPack}
                            showMovieTag={effectiveSelectedMovieId === 'all'}
                          />
                        );
                      }
                      return (
                        <UnlockSpotlightCard
                          key={key}
                          item={item}
                          liveStar={liveStar}
                          linkedPack={linkedPack}
                          showMovieTag={effectiveSelectedMovieId === 'all'}
                          onOpenPack={onOpenPack}
                          onStickStar={onStickStar}
                          onSelectStar={onSelectStar}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {progressItems.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Aumentaram no Álbum ({progressItems.length})</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {progressItems.map((item) => {
                      const liveStar = starsById?.get(item.starId) || null;
                      return (
                        <ProgressedCompactCard
                          key={`${item.movieId}_${item.starId}`}
                          item={item}
                          liveStar={liveStar}
                          showMovieTag={effectiveSelectedMovieId === 'all'}
                          onSelectStar={onSelectStar}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
