import React, { useEffect, useState } from 'react';
import {
  ArrowUpFromLine,
  CheckCircle2,
  Clock,
  Disc3,
  Eye,
  Film,
  Hand,
  Lock,
  Play,
  Plus,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import { buildYoutubeEmbedUrl, fetchTrailerCached } from '../principal/streamingHelpers';
import { playCaseSnap } from '../../utils/shelfAudio';

const MEDIA_RING = {
  bluray_original: {
    ring: 'border-sky-400/60 shadow-[0_0_32px_rgba(56,189,248,0.28)]',
    badge: 'bg-sky-500/20 border-sky-400/50 text-sky-200',
    discLabel: 'BLU-RAY DISC',
  },
  bluray_alternativo: {
    ring: 'border-violet-400/60 shadow-[0_0_32px_rgba(167,139,250,0.28)]',
    badge: 'bg-violet-500/20 border-violet-400/50 text-violet-200',
    discLabel: 'BD-R AUTORADO',
  },
  dvd_original: {
    ring: 'border-amber-400/60 shadow-[0_0_32px_rgba(251,191,36,0.25)]',
    badge: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    discLabel: 'DVD VIDEO',
  },
};

export default function PhysicalDeckPlayer({
  activeInsertion,
  pendingQueue = [],
  completingRitual = false,
  soundEnabled = true,
  onToggleSound = () => {},
  onEject = () => {},
  onSelectPendingItem = () => {},
  onOpenCaseModal = () => {},
  onRegisterFilm = () => {},
  onEditCatalogFilm = () => {},
  onNavigateTab = () => {},
}) {
  const [trailerState, setTrailerState] = useState({ loading: false, data: null });
  const [playingTrailer, setPlayingTrailer] = useState(false);

  const item = activeInsertion?.item || null;
  const film = activeInsertion?.film || null;
  const isLocked = Boolean(film?.capsuleLocked || film?.trailerLocked);
  const isPendingInTray = Boolean(
    item &&
      film &&
      (item.pendingRituals || []).some(
        (r) => !r.tmdbId || Number(r.tmdbId) === Number(film.tmdbId)
      )
  );

  useEffect(() => {
    setPlayingTrailer(false);
    if (!film) {
      setTrailerState({ loading: false, data: null });
      return;
    }
    if (isLocked) {
      setTrailerState({ loading: false, data: { lockedByCapsule: true, youtubeKey: null } });
      return;
    }

    let cancelled = false;
    setTrailerState({ loading: true, data: null });
    fetchTrailerCached(
      {
        tmdbId: film.tmdbId,
        title: film.title,
        releaseYear: film.releaseYear,
        capsuleLocked: false,
      },
      false
    ).then((res) => {
      if (!cancelled) {
        setTrailerState({ loading: false, data: res });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [film, isLocked]);

  if (!item || !film) {
    return (
      <section className="rounded-2xl border border-white/10 bg-gradient-to-r from-zinc-950 via-slate-950/90 to-zinc-950 px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0">
            <Disc3 className="w-5 h-5 text-zinc-500" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400/80 animate-pulse" />
              <span className="text-[11px] font-mono font-black uppercase tracking-widest text-zinc-300">
                Bandeja de Mídia Física • Standby
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 truncate">
              Clique em um estojo e escolha &ldquo;Inserir na Bandeja&rdquo; para carregar o disco e projetar o trailer na tela.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          title={soundEnabled ? 'Desativar som da estante' : 'Ativar som da estante'}
          className="px-3 py-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-300" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
          <span>{soundEnabled ? 'Som Ativo' : 'Mudo'}</span>
        </button>
      </section>
    );
  }

  const mediaStyle = MEDIA_RING[item.category] || MEDIA_RING.bluray_original;
  const posterUrl = resolveBackendAssetUrl(film.posterUrl);
  const backdropUrl = isLocked
    ? null
    : resolveBackendAssetUrl(film.backdropUrl || trailerState.data?.backdropUrl || film.posterUrl);
  const youtubeKey = isLocked ? null : trailerState.data?.youtubeKey || null;
  const embedUrl =
    playingTrailer && youtubeKey
      ? buildYoutubeEmbedUrl(youtubeKey, { muted: false, autoplay: true, controls: true })
      : null;

  return (
    <section
      className={`rounded-3xl border overflow-hidden shadow-[0_22px_65px_rgba(0,0,0,0.8)] transition-all duration-500 ${
        isLocked
          ? 'border-purple-400/50 bg-gradient-to-br from-[#1d0f33] via-zinc-950 to-zinc-950'
          : 'border-white/15 bg-gradient-to-br from-slate-950 via-zinc-950 to-zinc-950'
      }`}
    >
      {/* Faixa superior do Deck (Display LED) */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-white/10 bg-black/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isLocked
                ? 'bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,0.9)]'
                : isPendingInTray
                  ? 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.95)] animate-pulse'
                  : 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
            }`}
          />
          <span className="text-[10.5px] font-mono font-black uppercase tracking-[0.2em] text-zinc-200 truncate">
            {isLocked
              ? 'COFRE ANTI-SPOILER • DISCO SELADO NA BANDEJA'
              : isPendingInTray
                ? `JÁ ASSISTIDO NO CATÁLOGO • NA BANDEJA (${film.title.toUpperCase()})`
                : `LENDO ${mediaStyle.discLabel} • ${film.title.toUpperCase()}`}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {pendingQueue.length > 1 && (
            <div className="flex items-center gap-1 mr-1">
              {pendingQueue.map((pq) => {
                const isCurrent = item?.id === pq.id;
                return (
                  <button
                    key={pq.id}
                    type="button"
                    onClick={() => onSelectPendingItem(pq)}
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-black cursor-pointer transition ${
                      isCurrent
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-zinc-900 text-zinc-300 border border-white/15 hover:border-sky-400/50'
                    }`}
                  >
                    {pq.displayTitle}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-300" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Som' : 'Mudo'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playCaseSnap();
              onOpenCaseModal(item);
            }}
            className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>Abrir Estojo 3D</span>
          </button>

          <button
            type="button"
            disabled={completingRitual}
            onClick={() => onEject(item, film, isPendingInTray)}
            title={
              isPendingInTray
                ? 'Retirar disco da bandeja porque você já assistiu e guardar no estojo'
                : 'Ejetar o disco da bandeja e guardar no estojo'
            }
            className={`px-3 py-1 rounded-lg text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50 ${
              isPendingInTray
                ? 'bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 hover:brightness-110 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.5)]'
                : 'border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200'
            }`}
          >
            {isPendingInTray ? (
              <>
                <Hand className="w-3.5 h-3.5" />
                <span>Retirar &amp; Guardar no Estojo</span>
              </>
            ) : (
              <>
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Ejetar &amp; Guardar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isPendingInTray && (
        <div className="px-4 sm:px-5 py-2.5 bg-gradient-to-r from-sky-500/18 via-cyan-500/10 to-amber-500/12 border-b border-sky-400/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-sky-100">
            <Disc3 className="w-4 h-4 text-sky-300 shrink-0 animate-spin" />
            <span>
              Você registrou <strong>{film.title}</strong> no catálogo! A retirada é obrigatória para colorir o filme na estante — clique em{' '}
              <strong>Retirar &amp; Guardar no Estojo</strong>.
            </span>
          </div>
        </div>
      )}

      {/* Palco do Deck: Bandeja com Disco Girando + Tela de Projeção */}
      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Bandeja Circular */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center gap-3 py-2">
          <div className="relative p-3 rounded-full bg-gradient-to-b from-zinc-900 to-black border border-white/10 shadow-inner">
            <div
              className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden border-2 ${
                isLocked ? 'border-purple-400/70 shadow-[0_0_32px_rgba(168,85,247,0.35)]' : mediaStyle.ring
              }`}
              style={{ animation: 'vinylLpSpin 16s linear infinite' }}
            >
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={film.title}
                  className={`w-full h-full object-cover ${isLocked ? 'blur-[2px] brightness-50 saturate-50' : ''}`}
                />
              ) : (
                <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                  <Film className="w-10 h-10 text-zinc-600" />
                </div>
              )}

              {/* Reflexo ótico do disco */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'conic-gradient(from 35deg, rgba(255,255,255,0.22), transparent 18%, rgba(56,189,248,0.18) 38%, transparent 58%, rgba(255,255,255,0.16) 78%, transparent)',
                }}
              />

              {isLocked && (
                <div className="absolute inset-0 bg-purple-950/55 flex items-center justify-center">
                  <Lock className="w-8 h-8 text-purple-100 drop-shadow" />
                </div>
              )}

              {/* Anel interno transparente + furo central do disco */}
              <div className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-zinc-950/75 border-4 border-white/25 flex items-center justify-center backdrop-blur-sm">
                <div className="w-5 h-5 rounded-full bg-zinc-950 border border-white/25" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${mediaStyle.badge}`}>
              {mediaStyle.discLabel}
            </span>
            {item.editionLabel && (
              <span className="px-2.5 py-0.5 rounded-full border border-white/15 bg-white/5 text-[10px] font-bold text-zinc-300">
                {item.editionLabel}
              </span>
            )}
          </div>
        </div>

        {/* Tela de Projeção */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative w-full aspect-video max-h-[300px] rounded-2xl overflow-hidden border border-white/15 bg-black shadow-2xl">
            {isLocked ? (
              <div className="w-full h-full bg-gradient-to-br from-[#23103b] via-zinc-950 to-purple-950/70 flex flex-col items-center justify-center p-6 text-center gap-3">
                <div className="p-3.5 rounded-full bg-purple-500/20 border border-purple-300/65 text-purple-100 shadow-[0_0_32px_rgba(168,85,247,0.45)]">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="text-xs sm:text-sm font-black uppercase tracking-widest text-amber-200">
                  Cofre Anti-Spoiler • Projeção Bloqueada
                </div>
                <p className="text-xs text-purple-200/85 max-w-md leading-relaxed">
                  Trailer, sinopse, imagens de cena, notas e conexões ficam totalmente travados enquanto{' '}
                  <strong className="text-white">{film.title}</strong> estiver selado na sua Cápsula do Futuro.
                </p>
                {film.capsuleMeta?.availabilityAlertLabel && (
                  <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-300/40 text-[11px] font-bold text-amber-200">
                    {film.capsuleMeta.availabilityAlertLabel}
                  </span>
                )}
              </div>
            ) : embedUrl ? (
              <iframe
                title={`Trailer ${film.title}`}
                src={embedUrl}
                className="w-full h-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="relative w-full h-full">
                {backdropUrl ? (
                  <img
                    src={backdropUrl}
                    alt={film.title}
                    className="w-full h-full object-cover opacity-75"
                  />
                ) : (
                  <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                    <Film className="w-10 h-10 text-zinc-700" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />

                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-white leading-tight drop-shadow">
                      {film.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-zinc-300">
                      {film.releaseYear && <span className="font-mono">{film.releaseYear}</span>}
                      {film.runtime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-400" />
                          {film.runtime} min
                        </span>
                      )}
                      {film.watched && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Assistido
                          {film.userRating ? ` • ★ ${Number(film.userRating).toFixed(2)}` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {youtubeKey ? (
                    <button
                      type="button"
                      onClick={() => setPlayingTrailer(true)}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xl cursor-pointer transition hover:scale-105"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Assistir Trailer</span>
                    </button>
                  ) : trailerState.loading ? (
                    <span className="text-[11px] text-zinc-400 font-bold">Buscando trailer...</span>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {/* Barra rápida abaixo da tela */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-zinc-400">
              {isLocked
                ? 'Selo ativo: libere na Cápsula do Futuro quando assistir.'
                : film.watched
                  ? 'Este disco já está registrado no seu catálogo principal.'
                  : 'Disco na estante física • ainda não registrado como assistido.'}
            </span>

            <div className="flex items-center gap-2">
              {isLocked ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('retrospective', 'future')}
                    className="px-3 py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Abrir na Cápsula</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRegisterFilm(film)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Cadastrar &amp; Romper Selo</span>
                  </button>
                </>
              ) : film.watched ? (
                <button
                  type="button"
                  onClick={() => onEditCatalogFilm(film)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Star className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Ver / Editar no Catálogo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRegisterFilm(film)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Registrar como Assistido</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
