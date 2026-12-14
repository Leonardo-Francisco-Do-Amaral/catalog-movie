import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const pctStyle = (slot) => ({
  left: `${slot.left}%`,
  top: `${slot.top}%`,
  width: `${slot.width}%`,
  height: `${slot.height}%`,
});

/** Calcula o recorte da imagem da fachada para cada folha da porta (mesma imagem, alinhada ao pixel). */
function leafImageStyle(door, side) {
  const leafW = door.width / 2;
  const offsetX = side === 'left' ? door.left : door.left + leafW;
  return {
    width: `${(100 / leafW) * 100}%`,
    height: `${(100 / door.height) * 100}%`,
    left: `${-(offsetX / leafW) * 100}%`,
    top: `${-(door.top / door.height) * 100}%`,
  };
}

function NeonMarquee({ title, rating, label }) {
  const trackRef = useRef(null);
  const measureRef = useRef(null);
  const [scrolling, setScrolling] = useState(false);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const measure = measureRef.current;
    if (!track || !measure) return undefined;
    const check = () => setScrolling(measure.scrollWidth > track.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(track);
    return () => ro.disconnect();
  }, [title]);

  const duration = Math.max(9, String(title || '').length * 0.42);
  const empty = !title;
  const text = title || 'Em breve nesta sala';

  return (
    <>
      <div className="sb-marquee-label">
        {label}
        {rating ? ` · ★ ${rating}` : ''}
      </div>
      <div
        ref={trackRef}
        className={`sb-marquee-track ${scrolling ? 'scrolling' : 'static'}`}
        style={{ '--sb-scroll-duration': `${duration}s` }}
      >
        {/* medidor invisível do texto */}
        <span
          ref={measureRef}
          className={`sb-neon-text ${empty ? 'empty' : ''}`}
          style={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none', paddingRight: 0 }}
          aria-hidden="true"
        >
          {text}
        </span>
        <div className="sb-marquee-scroller">
          <span className={`sb-neon-text ${empty ? 'empty' : ''}`}>{text}</span>
          {scrolling && (
            <span className={`sb-neon-text ${empty ? 'empty' : ''}`} aria-hidden="true">
              {text}
            </span>
          )}
        </div>
      </div>
    </>
  );
}

function PosterWindow({ slot, item }) {
  const label = item
    ? `${item.title}${item.year ? ` (${item.year})` : ''} — ${
        item.source === 'watchlist' ? 'Na sua lista para assistir' : 'Sugestão do estúdio (TMDB)'
      }`
    : 'Vitrine vazia';
  return (
    <div className="sb-slot sb-poster" style={pctStyle(slot)} title={label}>
      {item?.posterUrl ? (
        <img src={item.posterUrl} alt={item.title} loading="lazy" draggable={false} />
      ) : (
        <div className="sb-poster-empty">Em<br />breve</div>
      )}
      {item && (
        <span className="sb-poster-tag">{item.source === 'watchlist' ? '★ Na sua lista' : 'Em breve'}</span>
      )}
    </div>
  );
}

/**
 * Fachada de cinema de um estúdio com elementos dinâmicos encaixados.
 */
export default function StudioFacade({
  studio,
  level = 1,
  topMovie = null,
  posters = [],
  debug = false,
  doorSignal = 0,
  openHallOnEnter = true,
  onEnter,
  showHint = true,
}) {
  const { slots, theme } = studio;
  const doorRef = useRef(null);
  const timersRef = useRef([]);
  const [phase, setPhase] = useState('idle'); // idle | opening | entering
  const [flash, setFlash] = useState(null); // { x, y, out }

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };
  useEffect(() => clearTimers, []);

  const runDoorSequence = useCallback(() => {
    if (phase !== 'idle') return;
    clearTimers();
    const later = (fn, ms) => timersRef.current.push(setTimeout(fn, ms));
    setPhase('opening');
    later(() => {
      const r = doorRef.current?.getBoundingClientRect();
      const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
      const y = r ? r.top + r.height * 0.45 : window.innerHeight / 2;
      setPhase('entering');
      setFlash({ x, y, out: false });
    }, 700);
    later(() => {
      if (openHallOnEnter && onEnter) onEnter();
      setFlash((f) => (f ? { ...f, out: true } : f));
      setPhase('idle');
    }, 700 + 1000);
    later(() => setFlash(null), 700 + 1000 + 650);
  }, [phase, openHallOnEnter, onEnter]);

  // Disparo externo (botão do Laboratório)
  const lastSignal = useRef(doorSignal);
  useEffect(() => {
    if (doorSignal !== lastSignal.current) {
      lastSignal.current = doorSignal;
      runDoorSequence();
    }
  }, [doorSignal, runDoorSequence]);

  const door = slots.door;
  const doorOrigin = `${door.left + door.width / 2}% ${door.top + door.height / 2}%`;
  const rating = topMovie?.user_rating ? Number(topMovie.user_rating).toFixed(2) : null;

  return (
    <div
      className={`sb-stage ${debug ? 'sb-debug' : ''}`}
      data-level={level}
      data-entering={phase === 'entering' ? 'true' : 'false'}
      style={{
        '--sb-neon': theme.neon,
        '--sb-neon-hot': theme.neonHot,
        '--sb-neon-deep': theme.neonDeep,
        '--sb-amber': theme.amber,
        '--sb-glow-rgb': theme.glowRgb,
        '--sb-amber-rgb': theme.amberRgb,
      }}
    >
      <div className="sb-sky" />
      <div className="sb-spotlights" aria-hidden="true">
        <div className="sb-beam b1" />
        <div className="sb-beam b2" />
        <div className="sb-beam b3" />
      </div>
      <div className="sb-fog back" aria-hidden="true" />
      <div className="sb-ground" aria-hidden="true" />

      <div
        className="sb-facade"
        style={{ aspectRatio: `${studio.imageWidth} / ${studio.imageHeight}`, transformOrigin: doorOrigin }}
      >
        <img
          className="sb-facade-img"
          src={studio.image}
          alt={`Fachada do cinema ${studio.name}`}
          draggable={false}
        />
        <div className="sb-sign-glow" aria-hidden="true" />
        <div className="sb-bulbs-glow" aria-hidden="true" />

        <div className="sb-slot sb-marquee" style={pctStyle(slots.marquee)}>
          <NeonMarquee title={topMovie?.title || ''} rating={rating} label="★ Em cartaz ★" />
        </div>

        <PosterWindow slot={slots.posterLeft} item={posters[0]} />
        <PosterWindow slot={slots.posterRight} item={posters[1]} />

        <button
          ref={doorRef}
          type="button"
          className="sb-door"
          style={pctStyle(door)}
          data-open={phase !== 'idle' ? 'true' : 'false'}
          onClick={runDoorSequence}
          aria-label={`Entrar no salão ${studio.name}`}
          title={`Entrar no salão ${studio.name}`}
        >
          <div className="sb-door-halo" />
          <div className="sb-door-interior" />
          <div className="sb-door-leaf left">
            <img src={studio.image} alt="" draggable={false} style={leafImageStyle(door, 'left')} />
          </div>
          <div className="sb-door-leaf right">
            <img src={studio.image} alt="" draggable={false} style={leafImageStyle(door, 'right')} />
          </div>
          <div className="sb-door-leak" />
          {showHint && <span className="sb-door-hint">Entrar ▸</span>}
        </button>
      </div>

      <div className="sb-fog front" aria-hidden="true" />

      <div className="sb-seal" aria-hidden={level < 4}>
        <span className="sb-seal-top">Estúdio</span>
        <span className="sb-seal-main">Dominado</span>
        <span className="sb-seal-stars">★★★★★</span>
      </div>

      {flash &&
        createPortal(
          <div
            className={`sb-enter-flash ${flash.out ? 'out' : ''}`}
            style={{ '--sb-fx': `${flash.x}px`, '--sb-fy': `${flash.y}px` }}
          />,
          document.body
        )}
    </div>
  );
}
