import React from 'react';

const STAR_PARTICLES = [
  { id: 1, glyph: '✦', left: '14%', bottom: '12%', delay: '0.08s', size: 'text-sm text-amber-200' },
  { id: 2, glyph: '★', left: '72%', bottom: '18%', delay: '0.24s', size: 'text-xs text-sky-200' },
  { id: 3, glyph: '✧', left: '36%', bottom: '28%', delay: '0.4s', size: 'text-base text-yellow-200' },
  { id: 4, glyph: '✦', left: '62%', bottom: '40%', delay: '0.58s', size: 'text-sm text-amber-300' },
  { id: 5, glyph: '★', left: '22%', bottom: '52%', delay: '0.76s', size: 'text-base text-white' },
  { id: 6, glyph: '✧', left: '76%', bottom: '62%', delay: '0.94s', size: 'text-sm text-sky-200' },
  { id: 7, glyph: '✦', left: '44%', bottom: '72%', delay: '1.12s', size: 'text-lg text-amber-200' },
  { id: 8, glyph: '★', left: '28%', bottom: '82%', delay: '1.3s', size: 'text-sm text-yellow-100' },
  { id: 9, glyph: '✨', left: '56%', bottom: '90%', delay: '1.48s', size: 'text-sm' },
];

/**
 * Estrelas cintilantes 100% GPU-composited que acompanham a subida de cor e o carimbo da nota.
 * (O feixe prismático principal viaja preso ao topo da cortina `.ps-reveal-curtain-outer`!)
 */
export default function PhysicalRevealStarsOverlay({ phase = 'scrolling' }) {
  if (phase !== 'colorizing' && phase !== 'rating') return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-visible">
      {phase === 'colorizing' &&
        STAR_PARTICLES.map((st) => (
          <span
            key={st.id}
            className={`ps-star-particle ${st.size}`}
            style={{
              left: st.left,
              bottom: st.bottom,
              animationDelay: st.delay,
            }}
          >
            {st.glyph}
          </span>
        ))}

      {phase === 'rating' && (
        <>
          <span
            className="ps-star-particle text-lg text-amber-200"
            style={{ left: '15%', bottom: '18%', animationDelay: '0s' }}
          >
            ✦
          </span>
          <span
            className="ps-star-particle text-xl text-yellow-200"
            style={{ left: '50%', bottom: '22%', animationDelay: '0.07s' }}
          >
            ★
          </span>
          <span
            className="ps-star-particle text-lg text-sky-200"
            style={{ left: '78%', bottom: '16%', animationDelay: '0.14s' }}
          >
            ✧
          </span>
        </>
      )}
    </div>
  );
}
