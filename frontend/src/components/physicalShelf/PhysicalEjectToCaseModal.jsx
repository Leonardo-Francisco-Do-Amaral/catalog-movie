import React, { useEffect, useState } from 'react';
import { CheckCircle2, Film, Lock } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import { playCaseSnap, playTrayEject } from '../../utils/shelfAudio';

const CASE_STYLE = {
  bluray_original: {
    label: 'Blu-ray Original',
    topBarCls:
      'bg-gradient-to-r from-sky-500 via-blue-600 to-sky-500 text-white border-b border-sky-300/70',
    frameCls: 'border-sky-400/75 shadow-[0_28px_80px_rgba(14,165,233,0.42)]',
    interiorCls: 'bg-gradient-to-br from-[#071830] via-[#0a1d3b] to-[#040c18]',
    topText: 'BLU-RAY',
    discRingCls: 'border-sky-300/90 shadow-[0_22px_55px_rgba(56,189,248,0.45)]',
    discBadge: 'BLU-RAY',
    snapGlow: 'rgba(56, 189, 248, 0.9)',
  },
  bluray_alternativo: {
    label: 'Blu-ray Alternativo',
    topBarCls:
      'bg-gradient-to-r from-violet-600 via-fuchsia-600 to-violet-600 text-violet-50 border-b border-violet-300/65',
    frameCls: 'border-violet-400/75 shadow-[0_28px_80px_rgba(139,92,246,0.42)]',
    interiorCls: 'bg-gradient-to-br from-[#170c2b] via-[#120b21] to-[#080510]',
    topText: 'BD ALT',
    discRingCls: 'border-violet-300/90 shadow-[0_22px_55px_rgba(167,139,250,0.45)]',
    discBadge: 'BD ALT',
    snapGlow: 'rgba(167, 139, 250, 0.9)',
  },
  dvd_original: {
    label: 'DVD Original',
    topBarCls:
      'bg-gradient-to-r from-zinc-800 via-zinc-900 to-zinc-800 text-amber-300 border-b border-amber-400/50',
    frameCls: 'border-zinc-500/80 shadow-[0_28px_80px_rgba(0,0,0,0.9)]',
    interiorCls: 'bg-gradient-to-br from-zinc-900 via-[#12100d] to-black',
    topText: 'DVD',
    discRingCls: 'border-amber-300/90 shadow-[0_22px_55px_rgba(251,191,36,0.42)]',
    discBadge: 'DVD',
    snapGlow: 'rgba(251, 191, 36, 0.9)',
  },
};

// Pontos aleatórios fora do estojo de onde o CD entra voando pela tela
const ENTRY_ORIGINS = [
  { x: '-44vw', y: '-34vh', rot: -140 },
  { x: '42vw', y: '-32vh', rot: 145 },
  { x: '-48vw', y: '8vh', rot: -115 },
  { x: '44vw', y: '28vh', rot: 120 },
  { x: '-30vw', y: '38vh', rot: -165 },
  { x: '18vw', y: '-42vh', rot: 95 },
];

function GiantDiscVisual({ posterUrl, title, ringCls, badge, isLocked, spinning = false }) {
  return (
    <div
      className={`relative w-36 h-36 sm:w-48 sm:h-48 rounded-full overflow-hidden border-[3px] bg-zinc-900 select-none ${
        isLocked ? 'border-purple-400/85 shadow-[0_22px_55px_rgba(168,85,247,0.45)]' : ringCls
      }`}
      style={spinning ? { animation: 'vinylLpSpin 3.8s linear infinite' } : undefined}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={title}
          className={`w-full h-full object-cover ${isLocked ? 'blur-[3px] brightness-50 saturate-50' : ''}`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-zinc-900">
          <Film className="w-12 h-12 text-zinc-600" />
        </div>
      )}

      {/* Brilho ótico arco-íris do disco */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'conic-gradient(from 35deg, rgba(255,255,255,0.3), transparent 20%, rgba(56,189,248,0.24) 42%, transparent 64%, rgba(255,255,255,0.24) 84%, transparent)',
        }}
      />

      {isLocked && (
        <div className="absolute inset-0 bg-purple-950/60 flex items-center justify-center">
          <Lock className="w-10 h-10 text-purple-100" />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-3.5 sm:bottom-4 flex justify-center pointer-events-none">
        <span className="px-2.5 py-0.5 rounded-full bg-black/85 border border-white/30 text-[9px] sm:text-[10px] font-black tracking-widest text-white shadow">
          {isLocked ? 'COFRE' : badge}
        </span>
      </div>

      {/* Anel transparente e furo central do disco */}
      <div className="absolute inset-0 m-auto w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-zinc-900/90 border-[5px] border-zinc-300/50 flex items-center justify-center shadow-inner">
        <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-zinc-950 border border-white/35" />
      </div>
    </div>
  );
}

/**
 * Cerimônia limpa e em tamanho grande — só o CD e o Estojo:
 * 1) CD gigante surge de uma borda aleatória da tela (`flying`)
 * 2) Assenta e encaixa no pino central dentro do estojo aberto (`snapping`)
 * 3) A tampa esquerda com o encarte dobra em 3D real (`rotateY 0 -> 180deg`) sobre a direita,
 *    revelando a capa da frente ao fechar e centralizando o estojo fechado (`closing` -> `done`).
 */
export default function PhysicalEjectToCaseModal({ ritualTarget, onFinished = () => {} }) {
  const item = ritualTarget?.item || null;
  const film = ritualTarget?.film || null;

  // 'spawn' -> 'flying' -> 'snapping' -> 'closing' -> 'done'
  const [phase, setPhase] = useState('spawn');
  const [entryOrigin, setEntryOrigin] = useState(ENTRY_ORIGINS[0]);

  useEffect(() => {
    if (!item || !film) return undefined;

    const picked = ENTRY_ORIGINS[Math.floor(Math.random() * ENTRY_ORIGINS.length)];
    setEntryOrigin(picked);
    setPhase('spawn');
    playTrayEject();

    const timers = [];

    // Pequeno tick no próximo quadro para disparar a transição suave da borda aleatória até o pino
    timers.push(
      setTimeout(() => {
        setPhase('flying');
      }, 60)
    );

    timers.push(
      setTimeout(() => {
        setPhase('snapping');
        playCaseSnap();
      }, 1180)
    );

    timers.push(
      setTimeout(() => {
        setPhase('closing');
      }, 1720)
    );

    timers.push(
      setTimeout(() => {
        playCaseSnap();
        setPhase('done');
      }, 2640)
    );

    timers.push(
      setTimeout(() => {
        onFinished(item, film);
      }, 3380)
    );

    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [item, film, onFinished]);

  if (!item || !film) return null;

  const caseTheme = CASE_STYLE[item.category] || CASE_STYLE.bluray_original;
  const isLocked = Boolean(film.capsuleLocked);
  const posterUrl = resolveBackendAssetUrl(film.posterUrl);
  const backdropUrl = isLocked
    ? null
    : resolveBackendAssetUrl(film.backdropUrl || film.posterUrl);

  const isDiscSeated = phase === 'snapping' || phase === 'closing' || phase === 'done';
  const isClosingOrDone = phase === 'closing' || phase === 'done';

  const wingStateClass =
    phase === 'closing' ? 'is-closing' : phase === 'done' ? 'is-closed' : '';

  const captionText =
    phase === 'spawn' || phase === 'flying'
      ? `Guardando "${film.title}" no estojo de ${caseTheme.label}...`
      : phase === 'snapping'
        ? 'Encaixando no pino central...'
        : phase === 'closing'
          ? 'Fechando o estojo...'
          : `✓ "${film.title}" guardado e estojo fechado!`;

  return (
    <div className="fixed inset-0 z-[105] bg-[radial-gradient(ellipse_at_center,rgba(12,18,32,0.92)_0%,rgba(2,3,6,0.97)_78%)] flex flex-col items-center justify-center p-4 overflow-hidden select-none">
      {/* Palco 3D Gigante do Estojo Aberto -> Fechando Centralizado */}
      <div
        className="relative flex items-center justify-center"
        style={{ perspective: '1600px' }}
      >
        <div
          className="relative flex items-stretch w-[320px] h-[250px] sm:w-[540px] sm:h-[380px] transition-transform duration-[880ms] ease-[cubic-bezier(0.28,0.78,0.25,1)]"
          style={{
            transformStyle: 'preserve-3d',
            willChange: 'transform',
            transform: isClosingOrDone
              ? 'translate3d(-25%, 0, 0) scale(1.06) rotateX(0deg)'
              : 'translate3d(0%, 0, 0) scale(1) rotateX(7deg)',
          }}
        >
          {/* ASA ESQUERDA DOBRÁVEL (Rotaciona 0 -> 180° pela dobradiça direita até fechar sobre o disco) */}
          <div
            className={`ps-case-wing-left ${wingStateClass} relative w-1/2 h-full z-30`}
          >
            {/* FACE INTERNA (visível com o estojo aberto: Encarte + Título) */}
            <div
              className={`absolute inset-0 rounded-l-2xl overflow-hidden border-2 border-r border-white/20 flex flex-col ${caseTheme.interiorCls}`}
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
                transform: 'rotateY(0deg)',
              }}
            >
              <div
                className={`h-7 sm:h-8 px-3 flex items-center justify-between text-[9px] sm:text-[10px] font-black tracking-[0.2em] ${caseTheme.topBarCls}`}
              >
                <span>{caseTheme.topText}</span>
                <span className="opacity-85 tracking-normal">ENCARTE</span>
              </div>

              <div className="flex-1 p-3 sm:p-5 flex flex-col items-center justify-center text-center gap-2.5 sm:gap-3 bg-black/30">
                {isLocked ? (
                  <div className="w-full aspect-video rounded-xl bg-purple-950/70 border border-purple-400/50 flex flex-col items-center justify-center gap-1.5 p-2">
                    <Lock className="w-6 h-6 sm:w-8 sm:h-8 text-purple-200" />
                    <span className="text-[10px] font-black text-amber-200 uppercase tracking-wider">
                      Cofre Anti-Spoiler
                    </span>
                  </div>
                ) : backdropUrl ? (
                  <img
                    src={backdropUrl}
                    alt={film.title}
                    className="w-full aspect-video object-cover rounded-xl border border-white/15 shadow-xl"
                  />
                ) : (
                  <div className="w-full aspect-video rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center">
                    <Film className="w-8 h-8 text-zinc-600" />
                  </div>
                )}

                <div className="text-xs sm:text-base font-black text-white leading-tight line-clamp-2">
                  {film.title}
                </div>
                {film.releaseYear && (
                  <span className="text-[10px] sm:text-xs font-mono text-zinc-400">
                    {film.releaseYear}
                  </span>
                )}
              </div>
            </div>

            {/* FACE EXTERNA FRONTAL (aparece quando passa de 90° e fecha sobre a caixa direita!) */}
            <div
              className={`absolute inset-0 rounded-2xl overflow-hidden border-2 flex flex-col bg-zinc-950 ${caseTheme.frameCls}`}
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <div
                className={`h-7 sm:h-9 px-3 flex items-center justify-between text-[9px] sm:text-[11px] font-black tracking-[0.22em] ${caseTheme.topBarCls}`}
              >
                <span>{caseTheme.topText}</span>
                {phase === 'done' && (
                  <span className="px-2 py-0.5 rounded-full bg-black/50 text-emerald-300 text-[9px] tracking-normal inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Guardado
                  </span>
                )}
              </div>

              <div className="relative flex-1 overflow-hidden bg-zinc-900 flex items-center justify-center">
                {posterUrl ? (
                  <img
                    src={posterUrl}
                    alt={film.title}
                    className={`w-full h-full object-cover ${
                      isLocked ? 'brightness-50 saturate-50 blur-[2px]' : ''
                    }`}
                  />
                ) : (
                  <Film className="w-12 h-12 text-zinc-600" />
                )}

                {isLocked && (
                  <div className="absolute inset-0 bg-purple-950/60 flex flex-col items-center justify-center gap-1.5">
                    <Lock className="w-9 h-9 text-purple-100 drop-shadow" />
                    <span className="px-2.5 py-0.5 rounded-full bg-black/75 border border-purple-300/50 text-[9.5px] font-black uppercase tracking-widest text-amber-200">
                      Cofre
                    </span>
                  </div>
                )}

                <div className="ps-case-sheen absolute inset-0" />
              </div>
            </div>
          </div>

          {/* ASA DIREITA: Berço Grande + Pino Central + CD Entrando */}
          <div
            className={`relative w-1/2 h-full rounded-r-2xl border-2 border-l-2 overflow-visible flex flex-col z-20 ${caseTheme.frameCls} ${caseTheme.interiorCls}`}
          >
            <div
              className={`h-7 sm:h-8 px-3 rounded-tr-[14px] flex items-center justify-between text-[9px] sm:text-[10px] font-black tracking-[0.2em] ${caseTheme.topBarCls}`}
            >
              <span>BERÇO</span>
              <span className="opacity-85 tracking-normal">
                {isDiscSeated ? '✓ NO PINO' : 'ABERTO'}
              </span>
            </div>

            <div className="relative flex-1 flex items-center justify-center p-3 sm:p-5">
              {/* Anel rebaixado da bandeja do estojo */}
              <div className="relative w-40 h-40 sm:w-52 sm:h-52 rounded-full border-2 border-white/15 bg-black/55 shadow-inner flex items-center justify-center">
                {/* Onda de choque no encaixe */}
                {phase === 'snapping' && (
                  <span
                    className="ps-disc-snap-ring"
                    style={{ borderColor: caseTheme.snapGlow }}
                  />
                )}

                {/* Pino central (sempre visível antes de fechar, coberto pelo centro do CD ao encaixar) */}
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-zinc-800/95 border-4 border-zinc-400/55 flex items-center justify-center shadow-inner">
                  <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-zinc-950 border border-white/30" />
                </div>

                {/* CD GIGANTE entrando de um ponto aleatório direto para o centro exato do pino! */}
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center z-40"
                  style={{
                    willChange: 'transform, opacity',
                    transform:
                      phase === 'spawn'
                        ? `translate3d(${entryOrigin.x}, ${entryOrigin.y}, 0) scale(1.25) rotate(${entryOrigin.rot}deg)`
                        : phase === 'flying'
                          ? 'translate3d(0px, -18px, 0) scale(1.08) rotate(8deg)'
                          : 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)',
                    opacity: phase === 'spawn' ? 0.15 : 1,
                    transition:
                      phase === 'flying'
                        ? 'transform 980ms cubic-bezier(0.18, 0.9, 0.28, 1), opacity 200ms ease-out'
                        : phase === 'snapping'
                          ? 'transform 440ms cubic-bezier(0.34, 1.56, 0.64, 1)'
                          : 'none',
                  }}
                >
                  <GiantDiscVisual
                    posterUrl={posterUrl}
                    title={film.title}
                    ringCls={caseTheme.discRingCls}
                    badge={caseTheme.discBadge}
                    isLocked={isLocked}
                    spinning={phase === 'spawn' || phase === 'flying'}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Legenda discreta abaixo do palco */}
      <div className="mt-7 sm:mt-9 flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs sm:text-sm font-bold text-zinc-200 shadow-lg">
        {phase === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
        <span>{captionText}</span>
      </div>
    </div>
  );
}
