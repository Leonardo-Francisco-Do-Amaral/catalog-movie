import React, { useId } from 'react';
import { Award, Trophy } from 'lucide-react';

const STAR_TIER_GRADIENTS = {
  oscar_won: ['#fff7b2', '#facc15', '#b45309'],
  top2: ['#ffffff', '#cbd5e1', '#475569'],
  top3: ['#ffedd5', '#ea580c', '#7c2d12'],
  stuck: ['#a7f3d0', '#10b981', '#065f46'],
  unlocked: ['#fef08a', '#f59e0b', '#92400e'],
  oscar_nominated: ['#fef9c3', '#f59e0b', '#78350f'],
  album_member: ['#e4e4e7', '#71717a', '#27272a'],
};

const STAR_POINTS =
  '12 1.8 15.15 8.2 22.2 9.22 17.1 14.18 18.3 21.2 12 17.88 5.7 21.2 6.9 14.18 1.8 9.22 8.85 8.2 12 1.8';

export function CastTierStarIcon({ entry, size = 12 }) {
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  if (!entry) return null;

  const boxSize = size + 2;

  if (entry.isRgb) {
    const outerFilter = entry.hasGoldRing
      ? 'drop-shadow(0 0 4px rgba(250, 204, 21, 0.95)) drop-shadow(0 1px 2px rgba(0,0,0,0.95))'
      : 'drop-shadow(0 0 3px rgba(56, 189, 248, 0.72)) drop-shadow(0 1px 2px rgba(0,0,0,0.95))';
    return (
      <span
        title={entry.tooltip}
        aria-label={entry.tooltip}
        className="relative inline-block shrink-0"
        style={{ width: boxSize, height: boxSize, filter: outerFilter }}
      >
        <span className="ps-cast-star-clip block w-full h-full bg-[#050507] relative">
          <span className="ps-cast-star-clip ps-cast-star-rgb-core">
            <span className="ps-cast-star-rgb-spin" />
            <span className="ps-cast-star-rgb-gloss" />
          </span>
        </span>
      </span>
    );
  }

  const stops = STAR_TIER_GRADIENTS[entry.tier] || [entry.color, entry.color, entry.color];
  const gradId = `ps_star_grad_${safeUid}`;

  return (
    <svg
      viewBox="0 0 24 24"
      width={boxSize}
      height={boxSize}
      aria-label={entry.tooltip}
      className="shrink-0 overflow-visible"
      style={{
        filter: entry.glow
          ? `drop-shadow(${entry.glow}) drop-shadow(0 1px 2px rgba(0,0,0,0.92))`
          : 'drop-shadow(0 1px 2px rgba(0,0,0,0.92))',
      }}
    >
      <title>{entry.tooltip}</title>
      <defs>
        <linearGradient id={gradId} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={stops[0]} />
          <stop offset="52%" stopColor={stops[1]} />
          <stop offset="100%" stopColor={stops[2]} />
        </linearGradient>
      </defs>
      <polygon
        points={STAR_POINTS}
        fill={`url(#${gradId})`}
        stroke="#050507"
        strokeWidth="2.9"
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      />
      {/* Facetas 3D sutis para aspecto esmaltado / joia */}
      <polygon points="12 2.4 14.95 8.5 12 12.1 9.05 8.5" fill="rgba(255,255,255,0.42)" />
      <polygon points="12 12.1 16.9 14.15 18 20.6 12 17.5" fill="rgba(0,0,0,0.22)" />
    </svg>
  );
}

export function CastStarsCluster({ castStars = [], maxVisible = 3, size = 12, className = '' }) {
  if (!Array.isArray(castStars) || castStars.length === 0) return null;
  const visible = castStars.slice(0, maxVisible);

  return (
    <div className={`flex flex-nowrap items-center justify-center gap-[3px] ${className}`}>
      {visible.map((entry) => (
        <CastTierStarIcon key={entry.key} entry={entry} size={size} />
      ))}
    </div>
  );
}

export function OscarSummaryBadge({ oscarWins = 0, oscarNominations = 0, compact = true }) {
  const wins = Number(oscarWins || 0);
  const noms = Number(oscarNominations || 0);

  if (wins <= 0 && noms <= 0) return null;

  if (wins > 0) {
    const title =
      noms > 0
        ? `🏆 ${wins} ${wins === 1 ? 'Oscar vencido' : 'Oscars vencidos'} (${noms} indicações ao todo)`
        : `🏆 ${wins} ${wins === 1 ? 'Oscar vencido' : 'Oscars vencidos'}`;
    return (
      <span
        title={title}
        className="inline-flex items-center gap-0.5 px-1.5 py-[1.5px] rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 border-2 border-[#050507] text-[8.5px] font-mono font-black text-slate-950 leading-none shadow-[0_2px_8px_rgba(0,0,0,0.95),0_0_10px_rgba(251,191,36,0.5)]"
      >
        <Trophy className="w-2.5 h-2.5 fill-slate-950 text-slate-950 shrink-0" />
        <span>{compact ? wins : `${wins} Oscar${wins === 1 ? '' : 's'}`}</span>
      </span>
    );
  }

  return (
    <span
      title={`✨ ${noms} ${noms === 1 ? 'indicação' : 'indicações'} ao Oscar (0 vitórias)`}
      className="inline-flex items-center gap-0.5 px-1.5 py-[1.5px] rounded-full bg-zinc-950/92 border border-amber-300/60 ring-1 ring-[#050507] text-[7.5px] font-mono font-bold text-amber-200 leading-none shadow-[0_2px_6px_rgba(0,0,0,0.92)]"
    >
      <Award className="w-2.5 h-2.5 text-amber-300 shrink-0" />
      <span>{noms} ind.</span>
    </span>
  );
}
