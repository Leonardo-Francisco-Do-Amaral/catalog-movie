import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Disc3, Film, Hand, Lock, Sparkles } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import { playCaseSnap, playTrayEject } from '../../utils/shelfAudio';

const CASE_VISUAL_THEME = {
  bluray_original: {
    shellCls:
      'border-sky-400/65 bg-gradient-to-br from-sky-950/90 via-[#0a1d3b] to-zinc-950 shadow-[0_18px_45px_rgba(14,165,233,0.28)]',
    topBarCls: 'bg-gradient-to-r from-sky-500/95 via-blue-600/95 to-sky-500/95 text-white border-b border-sky-300/60',
    topText: 'BLU-RAY DISC CASE',
    hubRingCls: 'border-sky-300/75 shadow-[0_0_24px_rgba(56,189,248,0.45)]',
    discRingCls: 'border-sky-400/75',
    discBadge: 'BLU-RAY',
    snapGlow: 'rgba(56, 189, 248, 0.75)',
  },
  bluray_alternativo: {
    shellCls:
      'border-violet-400/65 bg-gradient-to-br from-violet-950/85 via-[#18102b] to-zinc-950 shadow-[0_18px_45px_rgba(139,92,246,0.28)]',
    topBarCls:
      'bg-gradient-to-r from-violet-600/95 via-fuchsia-700/80 to-violet-600/95 text-violet-100 border-b border-violet-300/50',
    topText: 'BD-R AUTORADO CASE',
    hubRingCls: 'border-violet-300/75 shadow-[0_0_24px_rgba(167,139,250,0.45)]',
    discRingCls: 'border-violet-400/75',
    discBadge: 'BD ALT',
    snapGlow: 'rgba(167, 139, 250, 0.75)',
  },
  dvd_original: {
    shellCls:
      'border-zinc-500/70 bg-gradient-to-br from-zinc-900 via-[#151311] to-black shadow-[0_18px_45px_rgba(0,0,0,0.85)]',
    topBarCls: 'bg-gradient-to-r from-zinc-800 via-zinc-900 to-zinc-800 text-amber-200 border-b border-amber-400/40',
    topText: 'DVD VIDEO CASE',
    hubRingCls: 'border-amber-300/75 shadow-[0_0_24px_rgba(251,191,36,0.4)]',
    discRingCls: 'border-amber-400/75',
    discBadge: 'DVD',
    snapGlow: 'rgba(251, 191, 36, 0.75)',
  },
};

function DiscArtworkFace({
  posterUrl,
  title,
  ringCls,
  discBadge,
  isLocked,
  sizeCls = 'w-28 h-28 sm:w-32 sm:h-32',
  spinning = false,
}) {
  return (
    <div
      className={`relative ${sizeCls} rounded-full overflow-hidden border-2 bg-zinc-900 shadow-[0_14px_34px_rgba(0,0,0,0.88)] select-none ${
        isLocked ? 'border-purple-400/80' : ringCls
      }`}
      style={spinning ? { animation: 'vinylLpSpin 6s linear infinite' } : undefined}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={title}
          className={`w-full h-full object-cover ${isLocked ? 'blur-[2px] brightness-50 saturate-50' : ''}`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-zinc-900">
          <Film className="w-7 h-7 text-zinc-600" />
        </div>
      )}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'conic-gradient(from 40deg, rgba(255,255,255,0.26), transparent 22%, rgba(56,189,248,0.22) 45%, transparent 66%, rgba(255,255,255,0.2) 86%, transparent)',
        }}
      />

      {isLocked && (
        <div className="absolute inset-0 bg-purple-950/60 flex items-center justify-center">
          <Lock className="w-6 h-6 text-purple-100" />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-2.5 flex justify-center pointer-events-none">
        <span className="px-1.5 py-0.5 rounded-full bg-black/85 border border-white/25 text-[7.5px] font-black tracking-widest text-white">
          {isLocked ? 'COFRE' : discBadge}
        </span>
      </div>

      {/* Furo central do disco ótico */}
      <div className="absolute inset-0 m-auto w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zinc-900/90 border-4 border-zinc-300/45 flex items-center justify-center shadow-inner">
        <div className="w-3.5 h-3.5 rounded-full bg-zinc-950 border border-white/30" />
      </div>
    </div>
  );
}

/**
 * Palco interativo "Abrir Caixinha":
 * - Mostra o estojo aberto de Blu-ray / BD Alternativo / DVD (encarte + pino central) e a base externa.
 * - Quando o filme tem pendência pós-catálogo (assistido na vida real), o disco fica aguardando fora da caixa.
 * - Ao clicar em "Pegar CD e Colocar na Caixa", executa a animação da mão pegando o CD, levando até a caixa
 *   e encaixando no pino central, limpando a notificação em tempo real.
 */
export default function PhysicalCaseBoxRitual({
  item,
  activeFilm,
  isLocked = false,
  isTwoDiscEdition = false,
  isCurrentlyInDeck = false,
  hasPendingReturn = false,
  completingRitual = false,
  onInsertIntoDeck = () => {},
  onEjectFromDeckToCase = () => {},
  onCompleteReturnRitual = async () => {},
}) {
  const caseTheme = CASE_VISUAL_THEME[item?.category] || CASE_VISUAL_THEME.bluray_original;
  const posterUrl = resolveBackendAssetUrl(activeFilm?.posterUrl);
  const backdropUrl = isLocked
    ? null
    : resolveBackendAssetUrl(activeFilm?.backdropUrl || activeFilm?.posterUrl);

  const stageRef = useRef(null);
  const trayRef = useRef(null);
  const dockRef = useRef(null);
  const timersRef = useRef([]);

  const [discLocation, setDiscLocation] = useState(() =>
    hasPendingReturn || isCurrentlyInDeck ? 'outside' : 'inside'
  );
  // animState: null | { mode: 'storing' | 'taking', phase: 'picking'|'moving'|'snapping', originRect: {left, top, width, height}, dx: number, dy: number }
  const [animState, setAnimState] = useState(null);
  const [justCompleted, setJustCompleted] = useState(false);

  const clearAnimTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearAnimTimers();
    setAnimState(null);
    setJustCompleted(false);
    setDiscLocation(hasPendingReturn || isCurrentlyInDeck ? 'outside' : 'inside');
    return clearAnimTimers;
  }, [item?.id, activeFilm?.tmdbId, hasPendingReturn, isCurrentlyInDeck]);

  const measureGeometry = (fromEl, toEl) => {
    if (!stageRef.current || !fromEl || !toEl) return null;
    const stageRect = stageRef.current.getBoundingClientRect();
    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();
    const fromCenterX = fromRect.left + fromRect.width / 2;
    const fromCenterY = fromRect.top + fromRect.height / 2;
    const toCenterX = toRect.left + toRect.width / 2;
    const toCenterY = toRect.top + toRect.height / 2;
    return {
      left: fromRect.left - stageRect.left,
      top: fromRect.top - stageRect.top,
      width: fromRect.width,
      height: fromRect.height,
      dx: toCenterX - fromCenterX,
      dy: toCenterY - fromCenterY,
    };
  };

  const handleStoreDiscInBox = () => {
    if (animState || discLocation === 'inside' || completingRitual) return;
    const geom = measureGeometry(dockRef.current, trayRef.current);
    if (!geom) {
      playCaseSnap();
      setDiscLocation('inside');
      if (hasPendingReturn) {
        onCompleteReturnRitual(item, activeFilm);
      }
      return;
    }

    clearAnimTimers();
    playTrayEject();
    setAnimState({ mode: 'storing', phase: 'picking', ...geom });

    timersRef.current.push(
      setTimeout(() => {
        setAnimState((prev) => (prev ? { ...prev, phase: 'moving' } : prev));
      }, 360)
    );

    timersRef.current.push(
      setTimeout(() => {
        setAnimState((prev) => (prev ? { ...prev, phase: 'snapping' } : prev));
        playCaseSnap();
      }, 1180)
    );

    timersRef.current.push(
      setTimeout(async () => {
        setAnimState(null);
        setDiscLocation('inside');
        if (hasPendingReturn) {
          await onCompleteReturnRitual(item, activeFilm);
        }
        setJustCompleted(true);
      }, 1740)
    );
  };

  const handleTakeDiscOut = () => {
    if (animState || discLocation === 'outside' || completingRitual) return;
    const geom = measureGeometry(trayRef.current, dockRef.current);
    setJustCompleted(false);
    if (!geom) {
      playTrayEject();
      setDiscLocation('outside');
      return;
    }

    clearAnimTimers();
    playTrayEject();
    setAnimState({ mode: 'taking', phase: 'picking', ...geom });

    timersRef.current.push(
      setTimeout(() => {
        setAnimState((prev) => (prev ? { ...prev, phase: 'moving' } : prev));
      }, 300)
    );

    timersRef.current.push(
      setTimeout(() => {
        setAnimState(null);
        setDiscLocation('outside');
      }, 1050)
    );
  };

  // Calcula transform do disco + mão voadores durante a animação
  let floatingTransform = 'translate3d(0px, 0px, 0px) scale(1)';
  if (animState) {
    const { phase, dx, dy, mode } = animState;
    if (phase === 'picking') {
      floatingTransform = 'translate3d(0px, -24px, 0px) scale(1.09) rotate(-8deg)';
    } else if (phase === 'moving') {
      floatingTransform =
        mode === 'storing'
          ? `translate3d(${dx}px, ${dy - 26}px, 0px) scale(1.1) rotate(10deg)`
          : `translate3d(${dx}px, ${dy - 14}px, 0px) scale(1.04) rotate(-8deg)`;
    } else if (phase === 'snapping') {
      floatingTransform = `translate3d(${dx}px, ${dy}px, 0px) scale(1) rotate(0deg)`;
    }
  }

  const discShownInCase =
    discLocation === 'inside' && (!animState || animState.mode !== 'taking');
  const discShownOutside =
    discLocation === 'outside' && (!animState || animState.mode !== 'storing');

  return (
    <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-zinc-900/95 via-zinc-950 to-black p-4 sm:p-5 flex flex-col gap-4">
      {/* Banner de notificação ou disco na bandeja */}
      {(hasPendingReturn || isCurrentlyInDeck) && (
        <div className="rounded-2xl border-2 border-sky-400/70 bg-gradient-to-r from-sky-500/18 via-cyan-500/12 to-amber-500/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_0_25px_rgba(56,189,248,0.2)]">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="p-2 rounded-xl bg-sky-500/20 border border-sky-300/50 text-sky-200 shrink-0 animate-pulse">
              <Disc3 className="w-4 h-4 animate-spin" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wider text-sky-200">
                {hasPendingReturn
                  ? 'Assistido no Catálogo • Disco na Bandeja do Player'
                  : 'Disco Carregado na Bandeja do Player'}
              </div>
              <p className="text-[11px] text-zinc-200 leading-snug mt-0.5">
                Retire o CD da bandeja do aparelho para encaixá-lo de volta nesta caixa de Blu-ray / DVD.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={completingRitual}
            onClick={() => onEjectFromDeckToCase(item, activeFilm)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-amber-300 hover:brightness-110 disabled:opacity-50 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-sky-500/25 transition shrink-0"
          >
            <Hand className="w-4 h-4" />
            <span>Retirar da Bandeja &amp; Guardar</span>
          </button>
        </div>
      )}

      {!hasPendingReturn && justCompleted && (
        <div className="rounded-2xl border border-emerald-400/55 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            Disco encaixado na caixinha com segurança e notificação retirada da estante!
          </span>
        </div>
      )}

      {/* Cabeçalho informativo da edição */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-white">
            Interior do Estojo •{' '}
            {item.isBoxSet
              ? 'Box Trilogia (3 Discos)'
              : isTwoDiscEdition
                ? 'Edição Especial de 2 Discos'
                : '1 Disco'}
          </h3>
          <p className="text-xs text-zinc-400">
            {hasPendingReturn || isCurrentlyInDeck
              ? 'O disco encontra-se agora na Bandeja — clique em "Retirar da Bandeja & Guardar" para devolvê-lo ao estojo.'
              : discLocation === 'outside'
                ? 'Disco retirado fora da caixa — clique no pino ou no botão para encaixá-lo no estojo.'
                : 'Disco encaixado no pino central. Você pode retirá-lo da caixa ou inserir direto na bandeja.'}
          </p>
        </div>

        {!(hasPendingReturn || isCurrentlyInDeck) && (
          <div className="flex flex-wrap items-center gap-2">
            {discLocation === 'outside' ? (
              <button
                type="button"
                disabled={Boolean(animState) || completingRitual}
                onClick={handleStoreDiscInBox}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-sky-400 hover:brightness-110 disabled:opacity-50 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Colocar CD na Caixinha</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(animState)}
                onClick={handleTakeDiscOut}
                className="px-3.5 py-2 rounded-xl border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 text-amber-100 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Retirar CD da Caixa</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* PALCO DA ANIMAÇÃO FÍSICA (Caixinha Aberta + Mão + Base Externa) */}
      <div
        ref={stageRef}
        className="relative grid grid-cols-1 lg:grid-cols-12 gap-4 items-center py-2 overflow-visible"
      >
        {/* LADO ESQUERDO/CENTRO (8 cols): Caixinha Aberta de Blu-ray / DVD */}
        <div className="lg:col-span-8 rounded-2xl border-2 overflow-hidden transition-all duration-300 select-none bg-zinc-950/90 border-white/15">
          <div className={`px-3.5 py-1.5 flex items-center justify-between text-[10px] font-black tracking-[0.2em] ${caseTheme.topBarCls}`}>
            <span>{caseTheme.topText}</span>
            <span className="tracking-normal opacity-90">
              {discShownInCase ? 'DISCO NO PINO' : 'AGUARDANDO DISCO'}
            </span>
          </div>

          <div
            className={`relative grid grid-cols-1 sm:grid-cols-11 items-stretch border-t border-white/10 ${caseTheme.shellCls}`}
          >
            {/* Aba esquerda: Encarte Interno */}
            <div className="sm:col-span-5 p-4 flex flex-col justify-center items-center text-center gap-2 bg-black/35 border-b sm:border-b-0 sm:border-r border-white/10">
              <div className="text-[9px] font-black uppercase tracking-[0.22em] text-zinc-400">
                Encarte Interno
              </div>
              {isLocked ? (
                <div className="w-full max-w-[175px] aspect-video rounded-xl bg-purple-950/65 border border-purple-400/50 flex flex-col items-center justify-center gap-1 p-2">
                  <Lock className="w-5 h-5 text-purple-200" />
                  <span className="text-[9.5px] font-black text-amber-200">Cofre Lacrado</span>
                </div>
              ) : backdropUrl ? (
                <img
                  src={backdropUrl}
                  alt={activeFilm.title}
                  className="w-full max-w-[185px] aspect-video object-cover rounded-xl border border-white/15 shadow-lg"
                />
              ) : (
                <div className="w-full max-w-[175px] aspect-video rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center">
                  <Film className="w-6 h-6 text-zinc-600" />
                </div>
              )}
              <div className="text-xs font-black text-white line-clamp-2">{activeFilm.title}</div>
              <div className="text-[10px] font-mono text-zinc-400">
                {activeFilm.releaseYear || '—'}
                {!isLocked && activeFilm.runtime ? ` • ${activeFilm.runtime} min` : ''}
              </div>
            </div>

            {/* Dobradiça central da caixa plástica */}
            <div className="hidden sm:flex sm:col-span-1 flex-col items-center justify-between py-3 bg-black/55 border-x border-white/10">
              <div className="w-2 h-8 rounded-full bg-white/10 border border-white/15" />
              <span className="text-[8px] font-mono uppercase tracking-[0.3em] text-zinc-500 rotate-90 whitespace-nowrap">
                {caseTheme.discBadge}
              </span>
              <div className="w-2 h-8 rounded-full bg-white/10 border border-white/15" />
            </div>

            {/* Aba direita: Berço circular e pino central onde o CD encaixa */}
            <div className="sm:col-span-5 p-4 flex flex-col items-center justify-center gap-2.5 min-h-[196px]">
              <div
                ref={trayRef}
                onClick={
                  hasPendingReturn || isCurrentlyInDeck
                    ? () => onEjectFromDeckToCase(item, activeFilm)
                    : discLocation === 'outside'
                      ? handleStoreDiscInBox
                      : () => onInsertIntoDeck(activeFilm)
                }
                className={`relative w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all duration-300 ${
                  discShownInCase
                    ? 'border-transparent'
                    : animState?.mode === 'storing'
                      ? `${caseTheme.hubRingCls} bg-black/60 scale-105`
                      : 'border-dashed border-white/30 bg-black/50 hover:border-sky-300/80'
                }`}
              >
                {/* Onda de choque ao encaixar o CD */}
                {animState?.mode === 'storing' && animState.phase === 'snapping' && (
                  <span
                    className="ps-disc-snap-ring"
                    style={{ borderColor: caseTheme.snapGlow }}
                  />
                )}

                {discShownInCase ? (
                  <DiscArtworkFace
                    posterUrl={posterUrl}
                    title={activeFilm.title}
                    ringCls={caseTheme.discRingCls}
                    discBadge={caseTheme.discBadge}
                    isLocked={isLocked}
                    sizeCls="w-32 h-32 sm:w-36 sm:h-36"
                  />
                ) : (
                  /* Pino plástico central vazio da caixa */
                  <div className="relative flex flex-col items-center justify-center gap-1 pointer-events-none">
                    <div className="w-11 h-11 rounded-full bg-zinc-800/90 border-4 border-zinc-400/55 flex items-center justify-center shadow-inner animate-pulse">
                      <div className="w-4 h-4 rounded-full bg-zinc-950 border border-white/30" />
                    </div>
                    <span className="text-[8.5px] font-black uppercase tracking-widest text-zinc-400">
                      Pino Central
                    </span>
                  </div>
                )}
              </div>

              <span className="text-[10px] font-bold text-zinc-300 text-center">
                {discShownInCase
                  ? 'Clique no disco para inserir na Bandeja'
                  : 'Pino pronto para receber o disco'}
              </span>
            </div>
          </div>
        </div>

        {/* LADO DIREITO (4 cols): Bandeja / Em Mãos */}
        <div className="lg:col-span-4 rounded-2xl border border-white/15 bg-black/55 p-4 flex flex-col items-center justify-center gap-3 min-h-[218px]">
          <span className="text-[9.5px] font-black uppercase tracking-[0.2em] text-zinc-400">
            {hasPendingReturn || isCurrentlyInDeck
              ? 'Na Bandeja do Player'
              : 'Fora da Caixa • Em Mãos'}
          </span>

          <div
            ref={dockRef}
            onClick={
              discShownOutside
                ? hasPendingReturn || isCurrentlyInDeck
                  ? () => onEjectFromDeckToCase(item, activeFilm)
                  : handleStoreDiscInBox
                : undefined
            }
            className={`relative w-32 h-32 sm:w-36 sm:h-36 rounded-full flex items-center justify-center transition-all duration-300 ${
              discShownOutside
                ? 'cursor-pointer hover:scale-105'
                : 'border border-dashed border-zinc-700/80 bg-zinc-900/45'
            }`}
          >
            {discShownOutside ? (
              <div className="relative flex items-center justify-center">
                <DiscArtworkFace
                  posterUrl={posterUrl}
                  title={activeFilm.title}
                  ringCls={caseTheme.discRingCls}
                  discBadge={caseTheme.discBadge}
                  isLocked={isLocked}
                  sizeCls="w-32 h-32 sm:w-36 sm:h-36"
                  spinning
                />
                {hasPendingReturn && (
                  <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-sky-400 text-slate-950 text-[8.5px] font-black uppercase tracking-wider shadow animate-bounce">
                    Guardar
                  </span>
                )}
              </div>
            ) : (
              <div className="text-center px-3 flex flex-col items-center gap-1">
                <Sparkles className="w-5 h-5 text-zinc-600" />
                <span className="text-[10px] font-semibold text-zinc-500 leading-tight">
                  Base livre • Disco está guardado na caixinha
                </span>
              </div>
            )}
          </div>

          <span className="text-[10px] font-semibold text-zinc-400 text-center">
            {discShownOutside
              ? 'Clique no CD para colocá-lo na caixinha'
              : 'Retire o CD da caixa se quiser segurá-lo aqui'}
          </span>
        </div>

        {/* CAMADA VOADORA ANIMADA: Mão pegando o CD e levando até o pino da caixa */}
        {animState && (
          <div
            className="pointer-events-none absolute z-50 flex items-center justify-center"
            style={{
              left: `${animState.left}px`,
              top: `${animState.top}px`,
              width: `${animState.width}px`,
              height: `${animState.height}px`,
              transform: floatingTransform,
              transition:
                animState.phase === 'moving'
                  ? 'transform 800ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : animState.phase === 'snapping'
                    ? 'transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1)'
                    : 'transform 340ms ease-out',
            }}
          >
            {/* Sombra suave projetada abaixo enquanto levantado */}
            {animState.phase !== 'snapping' && (
              <div className="absolute -bottom-4 w-24 h-4 rounded-full bg-black/70 blur-md" />
            )}

            <DiscArtworkFace
              posterUrl={posterUrl}
              title={activeFilm.title}
              ringCls={caseTheme.discRingCls}
              discBadge={caseTheme.discBadge}
              isLocked={isLocked}
              sizeCls="w-32 h-32 sm:w-36 sm:h-36"
              spinning={animState.phase !== 'snapping'}
            />

            {/* Mão/pinça segurando a borda superior do CD */}
            <div
              className={`absolute -top-5 -right-2 px-2.5 py-1.5 rounded-full border shadow-2xl flex items-center gap-1 transition-all duration-300 ${
                animState.phase === 'snapping'
                  ? 'opacity-0 scale-75 -translate-y-2'
                  : 'opacity-100 scale-100 bg-amber-400 text-slate-950 border-white/80'
              }`}
            >
              <Hand className="w-4 h-4 stroke-[2.5]" />
              <span className="text-[9px] font-black uppercase tracking-wider">
                {animState.mode === 'storing' ? 'Guardando' : 'Retirando'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
