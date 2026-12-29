import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Info,
  Lock,
  Pin,
  Play,
  Plus,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  buildYoutubeEmbedUrl,
  fetchTrailerCached,
  getAccentStyle,
  resolveItemBackdropUrl,
  resolveItemPosterUrl,
} from './streamingHelpers';

const HERO_GLOW_BY_ACCENT = {
  purple: 'from-purple-600/25 via-fuchsia-500/10 to-transparent',
  fuchsia: 'from-fuchsia-600/25 via-pink-500/10 to-transparent',
  emerald: 'from-emerald-500/25 via-teal-500/10 to-transparent',
  cyan: 'from-cyan-500/25 via-sky-500/10 to-transparent',
  indigo: 'from-indigo-500/25 via-blue-500/10 to-transparent',
  amber: 'from-amber-500/25 via-orange-500/10 to-transparent',
  rose: 'from-rose-500/25 via-red-500/10 to-transparent',
  sky: 'from-sky-500/25 via-cyan-500/10 to-transparent',
};

function getHeroQuickChipLabel(slide) {
  const id = String(slide?.id || '');
  if (id.startsWith('hero_secret_')) return 'Sessão Secreta';
  if (id.startsWith('hero_chimera_')) return 'Quimera';
  if (id.startsWith('hero_high_rated_')) return 'Nota 9+';
  if (id.startsWith('hero_last_')) return 'Último Visto';
  if (id.startsWith('hero_const_')) return 'Constelação';
  if (id.startsWith('hero_shelf_')) return 'Estante Física';
  if (id.startsWith('hero_tag_')) return 'Tag do Dia';
  if (id.startsWith('hero_brazil_')) return 'Brasil';
  if (id.startsWith('hero_dna_')) return 'Meu DNA';
  return slide?.eyebrow || 'Destaque';
}

export default function StreamingHeroStage({
  slides = [],
  includeLab = false,
  onOpenDetail = () => {},
  onRegisterMovie = () => {},
  onEditMovie = () => {},
  onNavigateTab = () => {},
  onTogglePin = null,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlayingTrailer, setIsPlayingTrailer] = useState(false);
  const [trailerMuted, setTrailerMuted] = useState(false);
  const [trailerState, setTrailerState] = useState({ loading: false, data: null });
  const [trailerUnavailable, setTrailerUnavailable] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] || null;
  const movie = activeSlide?.movie || null;

  useEffect(() => {
    setIsPlayingTrailer(false);
    setTrailerUnavailable(false);
    setTrailerState({ loading: false, data: null });
  }, [safeIndex, movie?.uid]);

  // Busca passiva de backdrop apenas se o slide ainda não tiver backdrop próprio (NUNCA para cápsula!)
  useEffect(() => {
    if (!movie || movie.capsuleLocked || movie.backdropUrl) return;
    let cancelled = false;
    fetchTrailerCached(movie, includeLab).then((res) => {
      if (cancelled || !res) return;
      setTrailerState({ loading: false, data: res });
    });
    return () => {
      cancelled = true;
    };
  }, [movie, includeLab]);

  // Auto-rotação suave dos slides quando o usuário não está assistindo trailer ou interagindo
  useEffect(() => {
    if (slides.length <= 1 || isPlayingTrailer || isHovered) return undefined;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 8500);
    return () => clearInterval(id);
  }, [slides.length, isPlayingTrailer, isHovered]);

  if (!activeSlide || !movie) {
    return null;
  }

  const isLocked = Boolean(movie.capsuleLocked);
  const isDnaMystery = !isLocked && Boolean(movie.dnaMystery);
  const heroCountries = !isLocked && Array.isArray(movie.countries) ? movie.countries.filter(Boolean) : [];
  const isHeroShort = !isLocked && Boolean(movie.isShort || (movie.runtime != null && movie.runtime > 0 && movie.runtime <= 40));
  const posterUrl = resolveItemPosterUrl(movie);
  const trueBackdropUrl = isLocked
    ? null
    : resolveItemBackdropUrl(movie) || trailerState.data?.backdropUrl || null;
  const backdropUrl = isLocked ? null : trueBackdropUrl || posterUrl;
  const hasTrueBackdrop = Boolean(trueBackdropUrl);
  const heroGlow = HERO_GLOW_BY_ACCENT[activeSlide.eyebrowAccent] || HERO_GLOW_BY_ACCENT.amber;
  const synopsisText = isLocked
    ? null
    : movie.synopsis || trailerState.data?.overview || null;

  const youtubeKey = isLocked ? null : trailerState.data?.youtubeKey || null;
  const embedUrl =
    isPlayingTrailer && youtubeKey
      ? buildYoutubeEmbedUrl(youtubeKey, {
          muted: trailerMuted,
          autoplay: true,
          controls: true,
        })
      : null;

  const accentStyle = getAccentStyle(activeSlide.eyebrowAccent);
  const redundantKindBySlide = activeSlide.id.startsWith('hero_secret_')
    ? 'secret_draw'
    : activeSlide.id.startsWith('hero_chimera_')
      ? 'chimera'
      : activeSlide.id.startsWith('hero_high_rated_') || activeSlide.id.startsWith('hero_last_')
        ? 'taste'
        : activeSlide.id.startsWith('hero_const_')
          ? 'observatory'
          : activeSlide.id.startsWith('hero_shelf_')
            ? 'physical_shelf'
            : activeSlide.id.startsWith('hero_tag_')
              ? 'tag'
              : activeSlide.id.startsWith('hero_dna_')
                ? 'taste'
                : null;
  const visibleConnections =
    isLocked || isDnaMystery
      ? []
      : (movie.connections || []).filter((c) => {
          if (c.kind === redundantKindBySlide) return false;
          if (
            activeSlide.id.startsWith('hero_brazil_') &&
            (c.kind === 'taste' || String(c.label || '').includes('🇧🇷'))
          ) {
            return false;
          }
          return true;
        });
  const primaryConn = isLocked ? null : visibleConnections[0] || movie.connections?.[0] || null;

  const handleWatchTrailer = async () => {
    if (isLocked) return;
    if (youtubeKey) {
      setTrailerUnavailable(false);
      setIsPlayingTrailer(true);
      return;
    }
    setTrailerUnavailable(false);
    setTrailerState((prev) => ({ ...prev, loading: true }));
    const res = await fetchTrailerCached(movie, includeLab);
    setTrailerState({ loading: false, data: res });
    if (res?.youtubeKey && !res?.lockedByCapsule) {
      setIsPlayingTrailer(true);
    } else {
      setTrailerUnavailable(true);
    }
  };

  return (
    <section
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group/hero relative w-full min-h-[420px] sm:min-h-[475px] lg:min-h-[515px] rounded-3xl overflow-hidden border shadow-[0_22px_70px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/10 flex items-end transition-all duration-500 ${
        isLocked
          ? 'border-purple-400/50 bg-gradient-to-br from-[#231138] via-zinc-950 to-zinc-950'
          : 'border-white/20 bg-zinc-950'
      }`}
    >
      {/* Fundo do Palco: Trailer embutido em Modo Cinema OU Backdrop Widescreen vibrante OU Cofre Selado */}
      {isPlayingTrailer && embedUrl ? (
        <div className="absolute inset-0 z-20 bg-black">
          <iframe
            title={`Trailer de ${movie.title}`}
            src={embedUrl}
            className="w-full h-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 to-transparent" />
        </div>
      ) : isLocked ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          <div className="absolute -top-24 -left-16 w-96 h-96 rounded-full bg-purple-600/25 blur-3xl" />
          <div className="absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-amber-500/20 blur-3xl" />
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 25%, rgba(192,132,252,0.34), transparent 45%), radial-gradient(circle at 82% 70%, rgba(251,191,36,0.22), transparent 45%)',
            }}
          />
        </div>
      ) : backdropUrl ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src={backdropUrl}
            alt={movie.title}
            className={`w-full h-full object-cover transition-transform duration-700 ${
              hasTrueBackdrop
                ? 'object-[65%_22%] opacity-95 saturate-[1.16] contrast-[1.06] brightness-[0.96] scale-[1.01] group-hover/hero:scale-[1.03]'
                : 'object-center opacity-70 blur-[2px] saturate-[1.15] scale-105'
            }`}
          />
          {/* Vinheta apenas nas bordas de leitura para manter o quadro do filme vivo e iluminado */}
          <div className="absolute inset-y-0 left-0 w-4/5 lg:w-[68%] bg-gradient-to-r from-zinc-950/95 via-zinc-950/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-zinc-950 via-zinc-950/45 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-zinc-950/60 to-transparent" />
          <div className={`absolute inset-y-0 left-0 w-2/3 bg-gradient-to-br ${heroGlow}`} />
        </div>
      ) : null}

      {/* Controles de Trailer ativo no topo direito */}
      {isPlayingTrailer && (
        <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTrailerMuted((m) => !m)}
            className="px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black border border-white/20 text-zinc-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
          >
            {trailerMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
            <span>{trailerMuted ? 'Com Som' : 'Mudo'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsPlayingTrailer(false)}
            className="px-3 py-1.5 rounded-xl bg-black/80 hover:bg-rose-600/85 border border-white/20 text-zinc-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
            title="Voltar ao destaque"
          >
            <X className="w-4 h-4" />
            <span>Fechar Trailer</span>
          </button>
        </div>
      )}

      {/* Barra Superior do Carrossel Hero */}
      {slides.length > 1 && (
        <div className="absolute top-4 inset-x-4 sm:inset-x-6 z-30 flex items-center justify-between gap-3 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label="Slide anterior"
              className="p-2 rounded-full bg-zinc-950/65 hover:bg-amber-400 hover:text-slate-950 text-zinc-100 border border-white/20 cursor-pointer transition backdrop-blur-md shadow-lg"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
              aria-label="Próximo slide"
              className="p-2 rounded-full bg-zinc-950/65 hover:bg-amber-400 hover:text-slate-950 text-zinc-100 border border-white/20 cursor-pointer transition backdrop-blur-md shadow-lg"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 ml-1 px-3 py-1.5 rounded-full bg-zinc-950/65 border border-white/15 backdrop-blur-md shadow-lg">
              {slides.map((sl, idx) => (
                <button
                  key={sl.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ir para destaque ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeIndex ? 'w-6 bg-amber-400' : 'w-1.5 bg-zinc-400/70 hover:bg-zinc-200'
                  }`}
                />
              ))}
              <span className="ml-1 text-[10px] font-mono text-zinc-200 font-bold">
                {safeIndex + 1}/{slides.length}
              </span>
            </div>
          </div>

          {/* Seletor Rápido dos Destaques de Hoje no topo direito */}
          {!isPlayingTrailer && (
            <div className="hidden lg:flex flex-wrap justify-end items-center gap-1 max-w-[66%] p-1 rounded-2xl bg-zinc-950/60 border border-white/15 backdrop-blur-md shadow-lg pointer-events-auto">
              {slides.map((sl, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`px-2 py-1 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider transition cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'text-zinc-200 hover:text-white hover:bg-white/10'
                    }`}
                    title={sl.movie?.title || sl.eyebrow}
                  >
                    {getHeroQuickChipLabel(sl)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Conteúdo Principal do Slide (oculta enquanto o trailer estiver tocando em tela cheia no destaque) */}
      {!isPlayingTrailer && (
        <div className="relative z-10 w-full p-5 sm:p-8 lg:p-10 pt-20 flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5 max-w-4xl min-w-0 flex-1">
          {/* Pôster de Apoio */}
          {posterUrl && (
            <div className="relative hidden sm:block w-36 md:w-44 aspect-[2/3] rounded-2xl overflow-hidden border border-white/30 ring-1 ring-white/15 shadow-[0_22px_50px_rgba(0,0,0,0.85)] shrink-0 bg-zinc-900">
              <img
                src={posterUrl}
                alt={movie.title}
                className={`w-full h-full object-cover ${isLocked ? 'brightness-75 contrast-110' : ''}`}
              />
              {isLocked && (
                <div className="absolute inset-0 bg-gradient-to-t from-purple-950/90 via-purple-950/25 to-transparent flex flex-col items-center justify-center p-2 text-center">
                  <span className="p-2.5 rounded-full bg-purple-950/90 border border-purple-300/60 text-purple-200 shadow-lg">
                    <Lock className="w-5 h-5" />
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Bloco Textual */}
          <div className="flex flex-col gap-2.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border backdrop-blur-md shadow-md text-[10px] font-black uppercase tracking-widest ${accentStyle.badge}`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{activeSlide.eyebrow}</span>
              </span>

              {visibleConnections.slice(0, 3).map((conn, idx) => {
                const st = getAccentStyle(conn.accent);
                return (
                  <button
                    key={`${conn.kind}_${idx}`}
                    type="button"
                    onClick={() => onNavigateTab(conn.tabTarget, conn.scopeTarget)}
                    className={`px-2.5 py-1 rounded-full border backdrop-blur-md shadow-md text-[10px] font-bold cursor-pointer transition ${st.pill}`}
                  >
                    {conn.label}
                  </button>
                );
              })}
            </div>

            <div>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]">
                {movie.title}
              </h2>
              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="text-xs sm:text-sm italic text-zinc-200/90 mt-0.5 drop-shadow">
                  {movie.originalTitle}
                </p>
              )}
            </div>

            {/* Metadados Seguros */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-300 font-semibold">
              {movie.releaseYear && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900/85 border border-white/10">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{movie.releaseYear}</span>
                </span>
              )}

              {!isLocked && movie.runtime && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900/85 border border-white/10">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{movie.runtime} min</span>
                </span>
              )}

              {isHeroShort && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/45 text-sky-200 font-black">
                  <span>🎞️ Curta</span>
                </span>
              )}

              {heroCountries.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{heroCountries.slice(0, 3).join(', ')}</span>
                </span>
              )}

              {!isLocked && !isDnaMystery && Array.isArray(movie.albumMatches) && movie.albumMatches.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenDetail(movie)}
                  title="Ver todos os álbuns conectados na Ficha"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-black cursor-pointer transition"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  <span>
                    {movie.albumMatches.length}{' '}
                    {movie.albumMatches.length === 1 ? 'álbum' : 'álbuns'}
                  </span>
                </button>
              )}

              {!isLocked &&
                movie.genres?.slice(0, 3).map((g) => (
                  <span
                    key={g}
                    className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] uppercase tracking-wider text-zinc-300"
                  >
                    {g}
                  </span>
                ))}

              {isLocked && movie.capsuleMeta?.channelBadge && (
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-300/40 text-purple-100 text-[11px] font-bold">
                  {movie.capsuleMeta.channelBadge}
                </span>
              )}
            </div>

            {/* Sinopse OU Bloqueio Estrito da Cápsula */}
            {isLocked ? (
              <div className="rounded-2xl border border-purple-400/45 bg-purple-950/55 px-4 py-3 flex items-start gap-3 max-w-2xl backdrop-blur-sm">
                <Lock className="w-4 h-4 text-purple-200 shrink-0 mt-0.5" />
                <div className="text-xs text-purple-100 leading-relaxed">
                  <strong className="uppercase tracking-wider text-[11px] block text-amber-200">
                    Selo Anti-Spoiler Travado • Sinopse e Trailer Bloqueados
                  </strong>
                  <span>
                    {movie.capsuleMeta?.availabilityAlertLabel ||
                      'Este filme está selado no seu Cofre (Cápsula do Futuro).'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-zinc-100/95 line-clamp-3 max-w-2xl leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {synopsisText || activeSlide.headlineNote || 'Descubra este título conectado às suas missões do catálogo.'}
              </p>
            )}
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-col items-stretch lg:items-end gap-2 w-full lg:w-auto shrink-0">
          {trailerUnavailable && (
            <div className="px-3 py-1.5 rounded-xl border border-amber-400/40 bg-amber-950/80 text-[11px] font-bold text-amber-200 flex items-center gap-2">
              <span>Trailer oficial não disponível no TMDB.</span>
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.title} ${movie.releaseYear || ''} trailer`)}`}
                target="_blank"
                rel="noreferrer"
                className="underline text-white hover:text-amber-300"
              >
                Buscar no YouTube ↗
              </a>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {!isLocked && (
            <button
              type="button"
              onClick={handleWatchTrailer}
              disabled={trailerState.loading}
              className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-white hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_30px_rgba(255,255,255,0.22)] transition"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>{trailerState.loading ? 'Buscando...' : 'Assistir Trailer'}</span>
            </button>
          )}

          {isLocked ? (
            <>
              <button
                type="button"
                onClick={() => onNavigateTab('retrospective', 'future')}
                className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer shadow-xl transition"
              >
                <Lock className="w-4 h-4" />
                <span>Abrir no Cofre</span>
              </button>
              <button
                type="button"
                onClick={() => onRegisterMovie(movie)}
                className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_10px_25px_rgba(245,158,11,0.3)] transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Romper Selo / Cadastrar</span>
              </button>
            </>
          ) : movie.watched ? (
            <button
              type="button"
              onClick={() => onEditMovie(movie)}
              className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_10px_25px_rgba(245,158,11,0.3)] transition"
            >
              <span>Ver / Editar Ficha</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRegisterMovie(movie)}
              className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_10px_25px_rgba(245,158,11,0.3)] transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Já Assisti</span>
            </button>
          )}

          {!isLocked && primaryConn && primaryConn.tabTarget !== 'catalog' && (
            <button
              type="button"
              onClick={() => onNavigateTab(primaryConn.tabTarget, primaryConn.scopeTarget)}
              className="px-4 py-3 rounded-xl border border-white/25 bg-zinc-950/75 hover:bg-white/15 text-zinc-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition"
            >
              <span>Ir para Ala</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {onTogglePin && !movie.watched && (
            movie.pinnedByChimera ? (
              <span
                title="Fixado lá nas Quimeras — para desafixar, acesse a aba Quimeras"
                className="px-3.5 py-3 rounded-xl border border-emerald-400/55 bg-emerald-500/20 text-emerald-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 backdrop-blur-md cursor-default"
              >
                <Pin className="w-4 h-4 fill-emerald-200 text-emerald-200" />
                <span>Fixado • Quimera</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onTogglePin(movie)}
                className={`px-3.5 py-3 rounded-xl border text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition ${
                  movie.isPinned
                    ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
                    : 'border-white/25 bg-zinc-950/75 hover:bg-amber-400/20 hover:border-amber-400/60 text-zinc-100 hover:text-amber-200'
                }`}
                title={movie.isPinned ? 'Remover dos Fixados' : 'Fixar em O Que Assistir Hoje'}
              >
                <Pin className={`w-4 h-4 ${movie.isPinned ? 'fill-slate-950' : ''}`} />
                <span>{movie.isPinned ? 'Fixado' : 'Fixar'}</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => onOpenDetail(movie)}
            className="px-3.5 py-3 rounded-xl border border-white/25 bg-zinc-950/75 hover:bg-white/15 text-zinc-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-md transition"
            title="Mais informações"
          >
            <Info className="w-4 h-4" />
            <span className="hidden sm:inline">Detalhes</span>
          </button>
          </div>
        </div>
        </div>
      )}
    </section>
  );
}
