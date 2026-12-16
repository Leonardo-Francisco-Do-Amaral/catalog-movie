import React, { useId } from 'react';
import { Film } from 'lucide-react';

const ARCANE_SHARDS = [
  { dx: '-125px', dy: '-95px', rot: '-42deg', size: '18px', color: '#e879f9', delay: '0ms' },
  { dx: '132px', dy: '-88px', rot: '48deg', size: '16px', color: '#fbbf24', delay: '30ms' },
  { dx: '-148px', dy: '18px', rot: '-68deg', size: '14px', color: '#c084fc', delay: '45ms' },
  { dx: '150px', dy: '26px', rot: '64deg', size: '20px', color: '#f472b6', delay: '20ms' },
  { dx: '-98px', dy: '124px', rot: '-34deg', size: '15px', color: '#fde047', delay: '55ms' },
  { dx: '108px', dy: '118px', rot: '52deg', size: '17px', color: '#a855f7', delay: '35ms' },
  { dx: '0px', dy: '-142px', rot: '15deg', size: '19px', color: '#f5d0fe', delay: '15ms' },
  { dx: '-12px', dy: '142px', rot: '-25deg', size: '16px', color: '#fbbf24', delay: '40ms' },
];

/**
 * Selo oficial da Cápsula do Futuro (Modelo 5 — Jaula Rúnica Arcana).
 * Suporta estados: 'sealed' | 'ready' | 'charging' | 'cracking' | 'shattered'.
 */
export default function SealedVaultLockVisual({
  posterUrl = null,
  title = '',
  compact = false,
  size = 'md', // 'sm' | 'md' | 'hero'
  sealState = 'sealed',
  hideBottomLabel = false,
}) {
  const gradId = useId().replace(/:/g, '');
  const isHero = size === 'hero';
  const isSm = size === 'sm';

  const sizeCls = isHero
    ? 'w-48 h-72 sm:w-56 sm:h-84'
    : compact
      ? 'w-full aspect-[2/3]'
      : isSm
        ? 'w-14 h-[84px]'
        : 'w-24 h-36 sm:w-28 sm:h-42';

  const isReady = sealState === 'ready';
  const isCharging = sealState === 'charging';
  const isCracking = sealState === 'cracking';
  const isShattered = sealState === 'shattered';

  return (
    <div
      className={`relative ${sizeCls} rounded-2xl overflow-hidden bg-[#06030d] shrink-0 select-none transition-all duration-500 ${
        isShattered
          ? 'border-2 border-amber-300 shadow-[0_0_65px_rgba(251,191,36,0.65)]'
          : isCracking
            ? 'border-2 border-fuchsia-300 shadow-[0_0_55px_rgba(232,121,249,0.75)] capsule-seal-tremor'
            : isCharging
              ? 'border-2 border-purple-300 shadow-[0_0_46px_rgba(192,132,252,0.65)]'
              : isReady
                ? 'border-2 border-fuchsia-400/80 shadow-[0_0_32px_rgba(217,70,239,0.45)]'
                : 'border border-purple-400/60 shadow-[0_0_26px_rgba(192,132,252,0.3)]'
      }`}
    >
      {/* Pôster de fundo: clareia dramaticamente quando o selo estoura */}
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={title}
          className={`w-full h-full object-cover transition-all duration-700 ${
            isShattered
              ? 'brightness-100 saturate-110 scale-105'
              : isCracking
                ? 'brightness-75 saturate-100 scale-[1.03]'
                : isCharging
                  ? 'brightness-50 saturate-90'
                  : isReady
                    ? 'brightness-[0.48] saturate-90'
                    : 'brightness-[0.36] saturate-75'
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-700">
          <Film className={isHero ? 'w-12 h-12' : 'w-7 h-7'} />
        </div>
      )}

      {/* Véu arcano radial */}
      {!isShattered && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            isCracking
              ? 'bg-[radial-gradient(circle_at_center,rgba(232,121,249,0.38),rgba(10,4,22,0.72))]'
              : isReady
                ? 'bg-[radial-gradient(circle_at_center,rgba(217,70,239,0.28),rgba(8,4,18,0.84))]'
                : 'bg-[radial-gradient(circle_at_center,rgba(147,51,234,0.34),rgba(5,5,12,0.9))]'
          }`}
        />
      )}

      {/* Jaula Rúnica Arcana SVG */}
      {!isShattered && (
        <svg viewBox="0 0 120 180" className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <linearGradient id={`arcaneCrystal_${gradId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isCracking || isReady ? '#f5d0fe' : '#e879f9'} />
              <stop offset="50%" stopColor={isCracking ? '#f59e0b' : '#9333ea'} />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>
            <linearGradient id={`crackGold_${gradId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>

          {/* Cantoneiras rúnicas de contenção */}
          <path d="M10 22 V10 H22" fill="none" stroke="#c084fc" strokeWidth="1.5" opacity="0.65" />
          <path d="M98 10 H110 V22" fill="none" stroke="#c084fc" strokeWidth="1.5" opacity="0.65" />
          <path d="M10 158 V170 H22" fill="none" stroke="#c084fc" strokeWidth="1.5" opacity="0.65" />
          <path d="M98 170 H110 V158" fill="none" stroke="#c084fc" strokeWidth="1.5" opacity="0.65" />

          {/* Anel externo giratório */}
          <circle
            cx="60"
            cy="88"
            r="43"
            fill="none"
            stroke={isReady || isCharging || isCracking ? '#e879f9' : '#c084fc'}
            strokeWidth={isCracking ? '2.2' : '1.5'}
            strokeDasharray="6 5"
            opacity="0.9"
            className={
              isCharging || isCracking
                ? 'animate-[spin_1.6s_linear_infinite]'
                : isReady
                  ? 'animate-[spin_8s_linear_infinite]'
                  : 'animate-[spin_16s_linear_infinite]'
            }
            style={{ transformOrigin: '60px 88px' }}
          />

          {/* Anel interno dourado contra-giratório */}
          <circle
            cx="60"
            cy="88"
            r="32"
            fill="none"
            stroke="#fbbf24"
            strokeWidth={isCracking ? '2' : '1.3'}
            strokeDasharray="3 6"
            opacity="0.85"
            className={
              isCharging || isCracking
                ? 'animate-[spin_1.1s_linear_infinite_reverse]'
                : 'animate-[spin_12s_linear_infinite_reverse]'
            }
            style={{ transformOrigin: '60px 88px' }}
          />

          {/* Losango cristalino */}
          <polygon
            points="60,52 90,88 60,124 30,88"
            fill={isCracking ? 'rgba(232,121,249,0.28)' : 'rgba(168,85,247,0.18)'}
            stroke={isCracking ? '#fde047' : '#e879f9'}
            strokeWidth="1.6"
          />

          {/* Argola e Corpo do Cadeado de Cristal */}
          <path
            d="M50 85 V77 C50 70, 70 70, 70 77 V85"
            fill="none"
            stroke="#fde68a"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect
            x="44"
            y="84"
            width="32"
            height="24"
            rx="6"
            fill={`url(#arcaneCrystal_${gradId})`}
            stroke="#f5d0fe"
            strokeWidth="1.6"
          />
          <circle cx="60" cy="95" r="3.6" fill="#fef08a" />

          {/* Linhas de rachadura luminosa na fase de rompimento */}
          {isCracking && (
            <g stroke={`url(#crackGold_${gradId})`} strokeWidth="2.4" strokeLinecap="round">
              <path d="M60 88 L36 62 L24 44" fill="none" />
              <path d="M60 88 L88 64 L104 42" fill="none" />
              <path d="M60 95 L32 118 L18 142" fill="none" />
              <path d="M60 95 L92 120 L106 144" fill="none" />
              <path d="M60 52 L64 26 L58 10" fill="none" />
              <path d="M60 124 L56 150 L62 170" fill="none" />
            </g>
          )}
        </svg>
      )}

      {/* Onda de choque + fragmentos ao estourar o selo */}
      {isShattered && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
          <span className="w-24 h-24 rounded-full border-2 border-amber-300 capsule-shockwave-ring" />
          <span
            className="w-16 h-16 rounded-full border-2 border-fuchsia-300 capsule-shockwave-ring"
            style={{ animationDelay: '90ms' }}
          />
          {ARCANE_SHARDS.map((sh, i) => (
            <span
              key={i}
              className="capsule-shard-fly absolute rounded-sm"
              style={{
                width: sh.size,
                height: sh.size,
                backgroundColor: sh.color,
                boxShadow: `0 0 12px ${sh.color}`,
                clipPath: 'polygon(50% 0%, 100% 60%, 28% 100%, 0% 35%)',
                '--shard-dx': sh.dx,
                '--shard-dy': sh.dy,
                '--shard-rot': sh.rot,
                animationDelay: sh.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Rodapé compacto opcional (ocultado no modo Hero e Sm) */}
      {!hideBottomLabel && !isHero && !isSm && !isShattered && (
        <div
          className={`absolute bottom-1.5 inset-x-1.5 text-center px-1 py-0.5 rounded border text-[8px] font-black uppercase tracking-widest ${
            isReady
              ? 'bg-fuchsia-950/95 border-amber-300/75 text-amber-200 animate-pulse'
              : 'bg-purple-950/90 border-purple-400/55 text-purple-200'
          }`}
        >
          {isReady ? '⚡ Pronta' : '🔮 Selada'}
        </div>
      )}
    </div>
  );
}
