import React, { useId } from 'react';
import { resolveSyncPhaseClient } from '../../utils/retrospectiveHelpers';

const STAR_PATH =
  'M12 2.25l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.15l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z';

function SingleStarSvg({ variant, uid, sizeClass = 'w-5 h-5' }) {
  if (variant === 'colorful') {
    const gradId = `rainbow_${uid}`;
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeClass} drop-shadow-[0_0_8px_rgba(244,114,182,0.7)] shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="32%" stopColor="#f472b6" />
            <stop offset="68%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
        <path
          d={STAR_PATH}
          fill={`url(#${gradId})`}
          stroke="#fef08a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'yellow_full') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeClass} drop-shadow-[0_0_7px_rgba(250,204,21,0.55)] shrink-0`}
        aria-hidden="true"
      >
        <path
          d={STAR_PATH}
          fill="#facc15"
          stroke="#fef08a"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'yellow_half') {
    const clipId = `half_${uid}`;
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${sizeClass} drop-shadow-[0_0_6px_rgba(250,204,21,0.45)] shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
        <path
          d={STAR_PATH}
          fill="rgba(250,204,21,0.12)"
          stroke="#fde047"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d={STAR_PATH}
          fill="#facc15"
          stroke="#fef08a"
          strokeWidth="1.15"
          strokeLinejoin="round"
          clipPath={`url(#${clipId})`}
        />
      </svg>
    );
  }

  // variant === 'black'
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${sizeClass} drop-shadow-[0_0_6px_rgba(0,0,0,0.95)] shrink-0`}
      aria-hidden="true"
    >
      <path
        d={STAR_PATH}
        fill="#050507"
        stroke="#cbd5e1"
        strokeOpacity="0.85"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Renderiza as estrelas oficiais da Cápsula do Futuro com base na porcentagem de acerto:
 * - >= 90%: 2 estrelas coloridas
 * - >= 80%: 1 estrela e meia amarela
 * - >= 70%: 1 estrela amarela
 * - >= 60%: meia estrela amarela
 * - 41%..59% (50%): nada
 * - 26%..40% (40%): 1 estrela preta
 * - <= 25%: 2 estrelas pretas
 */
export default function CapsuleStarRating({
  accuracy,
  size = 'md',
  showLabel = false,
  showEmptyDash = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '_');
  const meta = resolveSyncPhaseClient(Number(accuracy || 0));

  const sizeClass =
    size === 'lg'
      ? 'w-6 h-6'
      : size === 'sm'
        ? 'w-4 h-4'
        : 'w-5 h-5';

  let stars = [];
  if (meta.starTier === 'colorful_2') {
    stars = ['colorful', 'colorful'];
  } else if (meta.starTier === 'yellow_1_5') {
    stars = ['yellow_full', 'yellow_half'];
  } else if (meta.starTier === 'yellow_1') {
    stars = ['yellow_full'];
  } else if (meta.starTier === 'yellow_0_5') {
    stars = ['yellow_half'];
  } else if (meta.starTier === 'black_1') {
    stars = ['black'];
  } else if (meta.starTier === 'black_2') {
    stars = ['black', 'black'];
  }

  if (stars.length === 0 && !showLabel && !showEmptyDash) {
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${className}`}
      title={`${meta.label} (${Math.round(Number(accuracy || 0))}%)`}
    >
      {stars.length > 0 ? (
        <span className="inline-flex items-center gap-0.5">
          {stars.map((variant, idx) => (
            <SingleStarSvg
              key={`${variant}_${idx}`}
              variant={variant}
              uid={`${uid}_${idx}`}
              sizeClass={sizeClass}
            />
          ))}
        </span>
      ) : showEmptyDash ? (
        <span className="text-[11px] font-mono text-zinc-500">—</span>
      ) : null}

      {showLabel && (
        <span className="text-xs font-black tracking-wide text-zinc-100">
          {meta.label}
        </span>
      )}
    </div>
  );
}
