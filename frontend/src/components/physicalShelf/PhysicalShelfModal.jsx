import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Disc3,
  Film,
  Layers,
  Lock,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import BackCoverTemplates from './BackCoverTemplates';
import PhysicalAlbumCastTab from './PhysicalAlbumCastTab';
import PhysicalCaseBoxRitual from './PhysicalCaseBoxRitual';
import {
  BACK_COVER_MODELS,
  resolveDefaultBackCoverModel,
} from './backCoverModels';
import { playCaseFlip, playCaseSnap, playLockedVaultTone, playTrayEject } from '../../utils/shelfAudio';

const CATEGORY_BADGE = {
  bluray_original: {
    label: 'Blu-ray Original',
    pill: 'bg-sky-500/20 border-sky-400/55 text-sky-200',
    caseTop: 'bg-gradient-to-b from-sky-500/90 to-blue-700/95 border-sky-300/60 text-white',
    caseTopText: 'BLU-RAY',
    frameBorder: 'border-sky-400/55 shadow-[0_18px_50px_rgba(14,165,233,0.3)]',
    discRing: 'border-sky-400/60',
    discBadge: 'BLU-RAY',
  },
  bluray_alternativo: {
    label: 'Blu-ray Alternativo / Autorado',
    pill: 'bg-violet-500/20 border-violet-400/55 text-violet-200',
    caseTop: 'bg-gradient-to-b from-violet-600/85 to-zinc-900 border-violet-300/50 text-violet-100',
    caseTopText: 'BD ALT',
    frameBorder: 'border-violet-400/55 shadow-[0_18px_50px_rgba(139,92,246,0.3)]',
    discRing: 'border-violet-400/60',
    discBadge: 'BD ALT',
  },
  dvd_original: {
    label: 'DVD Original',
    pill: 'bg-amber-500/20 border-amber-400/55 text-amber-200',
    caseTop: 'bg-gradient-to-b from-zinc-800 to-zinc-950 border-zinc-500/60 text-amber-200',
    caseTopText: 'DVD',
    frameBorder: 'border-zinc-500/70 shadow-[0_18px_50px_rgba(0,0,0,0.8)]',
    discRing: 'border-amber-400/60',
    discBadge: 'DVD',
  },
};

export default function PhysicalShelfModal({
  item,
  initialFace = 'front',
  activeInsertion = null,
  completingRitual = false,
  onClose = () => {},
  onInsertIntoDeck = () => {},
  onEjectFromDeckToCase = () => {},
  onRegisterFilm = () => {},
  onEditCatalogFilm = () => {},
  onSelectShelfItem = () => {},
  onCompleteReturnRitual = async () => {},
  onNavigateTab = () => {},
}) {
  const [selectedFilmIndex, setSelectedFilmIndex] = useState(0);
  const [caseFace, setCaseFace] = useState(initialFace || 'front'); // 'front' | 'back' | 'cast' | 'inside'
  const [backModelOverride, setBackModelOverride] = useState('auto');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    const filmsArr = Array.isArray(item?.films) ? item.films : [];
    const pendingMatchIdx =
      item?.pendingRituals?.[0]?.tmdbId != null
        ? filmsArr.findIndex((f) => Number(f.tmdbId) === Number(item.pendingRituals[0].tmdbId))
        : -1;
    setSelectedFilmIndex(pendingMatchIdx >= 0 ? pendingMatchIdx : 0);
    setCaseFace(initialFace || 'front');
    setBackModelOverride('auto');
    setTilt({ rx: 0, ry: 0 });
    if (!item) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        playCaseSnap();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, initialFace, onClose]);

  if (!item) return null;

  const catMeta = CATEGORY_BADGE[item.category] || CATEGORY_BADGE.bluray_original;
  const films = Array.isArray(item.films) ? item.films : [];
  const activeFilm = films[selectedFilmIndex] || films[0];
  if (!activeFilm) return null;

  const isLocked = Boolean(activeFilm.capsuleLocked);
  const posterUrl = resolveBackendAssetUrl(activeFilm.posterUrl);
  const backdropUrl = isLocked ? null : resolveBackendAssetUrl(activeFilm.backdropUrl || activeFilm.posterUrl);
  const isTwoDiscEdition = Boolean(
    item.editionLabel && item.editionLabel.toLowerCase().includes('2 discos')
  );

  const handleFaceSwitch = (nextFace) => {
    if (nextFace === caseFace) return;
    if (nextFace === 'inside') playCaseSnap();
    else playCaseFlip();
    setCaseFace(nextFace);
  };

  const handleInsertDeck = (targetFilm = activeFilm) => {
    if (targetFilm?.capsuleLocked) {
      playLockedVaultTone();
    } else {
      playTrayEject();
    }
    onInsertIntoDeck(item, targetFilm);
    onClose();
  };

  const handleTiltMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 12, ry: x * 16 });
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={() => {
        playCaseSnap();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-4xl rounded-3xl overflow-hidden border shadow-[0_25px_90px_rgba(0,0,0,0.92)] my-auto ${
          isLocked
            ? 'border-purple-400/55 bg-gradient-to-b from-[#1d0f33] via-zinc-950 to-zinc-950'
            : 'border-white/15 bg-zinc-950'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            playCaseSnap();
            onClose();
          }}
          aria-label="Fechar detalhes da mídia física"
          className="absolute top-3 right-3 z-30 p-2 rounded-full bg-black/75 hover:bg-rose-600/80 border border-white/20 text-white cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Cabeçalho com Backdrop (travado se for Cofre) + Seletor de Faces 3D */}
        <div className="relative px-5 pt-5 pb-4 border-b border-white/10 overflow-hidden bg-zinc-900">
          {backdropUrl && (
            <img
              src={backdropUrl}
              alt={activeFilm.title}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/90 to-zinc-950/75" />

          <div className="relative z-10 flex flex-col gap-3 pr-10">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full border text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${catMeta.pill}`}
              >
                <Disc3 className="w-3.5 h-3.5" />
                <span>{catMeta.label}</span>
              </span>

              {item.editionLabel && (
                <span className="px-2.5 py-1 rounded-full border border-white/20 bg-black/60 text-zinc-100 text-[10.5px] font-bold inline-flex items-center gap-1">
                  <Layers className="w-3 h-3 text-amber-300" />
                  <span>{item.editionLabel}</span>
                </span>
              )}

              {isLocked && (
                <span className="px-2.5 py-1 rounded-full border border-purple-400/60 bg-purple-500/20 text-purple-100 text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Cofre Anti-Spoiler</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                  {item.isBoxSet ? activeFilm.title : item.displayTitle}
                </h2>
                {activeFilm.originalTitle &&
                  activeFilm.originalTitle.toLowerCase() !==
                    (item.isBoxSet ? activeFilm.title : item.displayTitle).toLowerCase() && (
                    <p className="text-xs italic text-zinc-400">{activeFilm.originalTitle}</p>
                  )}
              </div>

              {/* Abas do Estojo 3D: Frente • Contracapa • Elenco • Abrir Caixinha */}
              <div className="inline-flex flex-wrap items-center p-1 rounded-xl border border-white/15 bg-black/65">
                {[
                  { id: 'front', label: '📀 Frente' },
                  { id: 'back', label: '📄 Contracapa' },
                  { id: 'cast', label: '⭐ Elenco' },
                  {
                    id: 'inside',
                    label: item.hasPendingReturn ? '💿 Abrir Caixinha • 1!' : '💿 Abrir Caixinha',
                    hasAlert: Boolean(item.hasPendingReturn),
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleFaceSwitch(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider cursor-pointer transition inline-flex items-center gap-1 ${
                      caseFace === tab.id
                        ? isLocked
                          ? 'bg-purple-500 text-white shadow'
                          : 'bg-sky-400 text-slate-950 shadow'
                        : tab.hasAlert
                          ? 'text-sky-200 bg-sky-500/15 ring-1 ring-sky-400/50 animate-pulse'
                          : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Corpo Principal */}
        <div className="p-5 sm:p-6 flex flex-col gap-5">
          {/* Seletor dos filmes caso seja Box Set */}
          {item.isBoxSet && films.length > 1 && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/5 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-black uppercase tracking-widest text-amber-200">
                  {item.displayTitle} • Filmes do Box ({films.length})
                </span>
                <span className="text-zinc-400">
                  {item.watchedCount}/{item.totalFilms} assistidos
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {films.map((film, idx) => {
                  const isActive = idx === selectedFilmIndex;
                  const fPoster = resolveBackendAssetUrl(film.posterUrl);
                  return (
                    <button
                      key={film.tmdbId}
                      type="button"
                      onClick={() => {
                        playCaseFlip();
                        setSelectedFilmIndex(idx);
                      }}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition ${
                        isActive
                          ? 'border-amber-400 bg-amber-500/15 shadow'
                          : 'border-white/10 bg-zinc-900/70 hover:border-white/25'
                      }`}
                    >
                      <div className="w-10 h-14 rounded-md overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                        {fPoster ? (
                          <img src={fPoster} alt={film.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Film className="w-4 h-4 text-zinc-500" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-black text-white leading-tight line-clamp-2">
                          {film.title}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                          <span className="font-mono text-zinc-400">{film.releaseYear || '—'}</span>
                          {film.watched ? (
                            <span className="text-emerald-300 font-bold inline-flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" />
                              {film.userRating ? Number(film.userRating).toFixed(1) : 'Visto'}
                            </span>
                          ) : (
                            <span className="text-zinc-500">Na estante</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FACE 1: FRENTE DO ESTOJO EM 3D INTERATIVO */}
          {caseFace === 'front' && (
            <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
              <div
                className="w-52 sm:w-56 shrink-0"
                style={{ perspective: '1000px' }}
                onMouseMove={handleTiltMove}
                onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              >
                <div
                  className={`rounded-2xl overflow-hidden border-2 bg-zinc-900 transition-transform duration-200 ease-out ${
                    isLocked ? 'border-purple-400/70 shadow-[0_18px_50px_rgba(168,85,247,0.3)]' : catMeta.frameBorder
                  }`}
                  style={{
                    transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <div
                    className={`h-7 px-3 flex items-center justify-between border-b text-[10px] font-black tracking-[0.22em] ${catMeta.caseTop}`}
                  >
                    <span>{catMeta.caseTopText}</span>
                    {item.isBoxSet && <span className="text-amber-300 tracking-normal">BOX 3x</span>}
                  </div>
                  <div className="relative aspect-[2/3] w-full bg-zinc-900 overflow-hidden">
                    {posterUrl ? (
                      <img
                        src={posterUrl}
                        alt={activeFilm.title}
                        className={`w-full h-full object-cover ${isLocked ? 'brightness-60 saturate-50' : ''}`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-10 h-10 text-zinc-600" />
                      </div>
                    )}
                    {isLocked && (
                      <div className="absolute inset-0 bg-purple-950/55 flex flex-col items-center justify-center p-4 text-center gap-2">
                        <div className="p-3 rounded-full bg-purple-500/25 border border-purple-300/60 text-purple-100">
                          <Lock className="w-6 h-6" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-200">
                          Selo Anti-Spoiler
                        </span>
                      </div>
                    )}
                    <div className="ps-case-sheen absolute inset-0" />
                  </div>
                </div>
                <p className="text-[10px] text-center text-zinc-500 mt-2">
                  Passe o mouse no estojo para inclinar em 3D
                </p>
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                  {activeFilm.releaseYear && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{activeFilm.releaseYear}</span>
                    </span>
                  )}
                  {!isLocked && activeFilm.runtime && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10">
                      <Clock className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{activeFilm.runtime} min</span>
                    </span>
                  )}
                  {!isLocked && activeFilm.voteAverage && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10">
                      <span className="text-[10px] font-black text-sky-300">TMDB</span>
                      <span className="font-mono font-bold">{activeFilm.voteAverage}</span>
                    </span>
                  )}
                </div>

                {!isLocked && activeFilm.genres?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeFilm.genres.map((g) => (
                      <span
                        key={g}
                        className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-300"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                {isLocked ? (
                  <div className="rounded-2xl border border-purple-400/45 bg-purple-950/45 p-4 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-200">
                      <Lock className="w-4 h-4 text-purple-200" />
                      <span>Cofre Anti-Spoiler • Tudo Travado</span>
                    </div>
                    <p className="text-xs text-purple-200/85 leading-relaxed">
                      Sinopse, gêneros, duração, imagens de cena, trailer, elenco no Álbum e conexões estão
                      protegidos porque este título está selado na sua <strong className="text-white">Cápsula do Futuro</strong>.
                    </p>
                    {activeFilm.capsuleMeta?.availabilityAlertLabel && (
                      <div className="text-[11px] font-bold text-amber-200">
                        {activeFilm.capsuleMeta.availabilityAlertLabel}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {activeFilm.overview || 'Sinopse indisponível no momento.'}
                  </p>
                )}

                {/* Status no catálogo (apenas quando desbloqueado) */}
                {!isLocked && (
                  <div
                    className={`rounded-2xl border p-3.5 flex flex-col gap-2 ${
                      activeFilm.watched
                        ? 'border-emerald-400/40 bg-emerald-500/10'
                        : 'border-white/10 bg-zinc-900/70'
                    }`}
                  >
                    {activeFilm.watched ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-200">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>Já assistido no seu catálogo</span>
                          </span>
                          {activeFilm.userRating > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-mono font-black">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {Number(activeFilm.userRating).toFixed(2)}
                            </span>
                          )}
                        </div>
                        {activeFilm.platformsWatched?.length > 0 && (
                          <div className="text-[11px] text-zinc-300">
                            Registrado via: <strong className="text-white">{activeFilm.platformsWatched.join(', ')}</strong>
                          </div>
                        )}
                        {activeFilm.tags?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Tag className="w-3 h-3 text-zinc-400 shrink-0" />
                            {activeFilm.tags.slice(0, 6).map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded bg-black/40 border border-white/10 text-[10px] text-zinc-300"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-zinc-400">
                        Este filme já está na sua <strong className="text-zinc-200">estante física</strong>,
                        aguardando sua sessão para entrar no catálogo principal.
                      </div>
                    )}
                  </div>
                )}

                {/* Botão rápido para virar contracapa / abrir caixinha / inserir na bandeja */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleInsertDeck(activeFilm)}
                    className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-sky-200" />
                    <span>{isLocked ? 'Inserir Disco Selado na Bandeja' : 'Inserir na Bandeja & Trailer'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFaceSwitch('back')}
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-zinc-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Ver Contracapa &amp; Conexões</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFaceSwitch('cast')}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/35 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-300" />
                    <span>Elenco no Álbum</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FACE 2: VERSO / CONTRACAPA EDITORIAL + 5 MODELOS + CONEXÕES COM O SITE */}
          {caseFace === 'back' && (
            isLocked ? (
              <div className="rounded-2xl border border-purple-400/55 bg-gradient-to-br from-[#211038] via-zinc-950 to-purple-950/50 p-8 text-center flex flex-col items-center gap-3">
                <div className="p-4 rounded-full bg-purple-500/20 border border-purple-300/60 text-purple-100 shadow-[0_0_32px_rgba(168,85,247,0.4)]">
                  <Lock className="w-8 h-8" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-amber-200">
                  Contracapa Lacrada • Cofre Anti-Spoiler
                </h3>
                <p className="text-xs text-purple-200/85 max-w-lg leading-relaxed">
                  Sinopse, ficha técnica, cenas do filme, participações no Álbum da Fama e conexões com os outros
                  módulos do site ficam ocultos enquanto <strong className="text-white">{activeFilm.title}</strong> estiver
                  selado na Cápsula do Futuro.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Seletor para testar todos os 5 modelos de contracapa */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-zinc-900/75 px-3 py-2">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-zinc-400">
                    Modelo de Contracapa:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        playCaseFlip();
                        setBackModelOverride('auto');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition ${
                        backModelOverride === 'auto'
                          ? 'bg-amber-400 text-slate-950 font-black'
                          : 'bg-white/5 text-zinc-400 hover:text-white'
                      }`}
                    >
                      Auto
                    </button>
                    {BACK_COVER_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playCaseFlip();
                          setBackModelOverride(m.id);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition ${
                          backModelOverride === m.id
                            ? 'bg-sky-400 text-slate-950 font-black'
                            : 'bg-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <BackCoverTemplates
                  modelId={
                    backModelOverride === 'auto'
                      ? resolveDefaultBackCoverModel(item, activeFilm)
                      : backModelOverride
                  }
                  item={item}
                  film={activeFilm}
                  onNavigateTab={onNavigateTab}
                  onCloseModal={onClose}
                />
              </div>
            )
          )}

          {/* ABA DEDICADA: ELENCO & ÁLBUM DA FAMA (COM TRAVA ESTRITA DO COFRE!) */}
          {caseFace === 'cast' && (
            isLocked ? (
              <div className="rounded-2xl border border-purple-400/55 bg-gradient-to-br from-[#211038] via-zinc-950 to-purple-950/50 p-8 text-center flex flex-col items-center gap-3">
                <div className="p-4 rounded-full bg-purple-500/20 border border-purple-300/60 text-purple-100 shadow-[0_0_32px_rgba(168,85,247,0.4)]">
                  <Lock className="w-8 h-8" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-amber-200">
                  Elenco &amp; Álbum Lacrados • Cofre Anti-Spoiler
                </h3>
                <p className="text-xs text-purple-200/85 max-w-lg leading-relaxed">
                  Participações no Álbum da Fama, elenco, direção, dubladores e recomendações ficam ocultos enquanto{' '}
                  <strong className="text-white">{activeFilm.title}</strong> estiver selado na Cápsula do Futuro.
                </p>
              </div>
            ) : (
              <PhysicalAlbumCastTab
                film={activeFilm}
                onNavigateTab={onNavigateTab}
                onSelectShelfItem={onSelectShelfItem}
                onCloseModal={onClose}
              />
            )
          )}

          {/* FACE 3: INTERIOR DA CAIXINHA (RITUAL DE PEGAR CD & GUARDAR NA CAIXA) */}
          {caseFace === 'inside' && (
            <PhysicalCaseBoxRitual
              item={item}
              activeFilm={activeFilm}
              isLocked={isLocked}
              isTwoDiscEdition={isTwoDiscEdition}
              isCurrentlyInDeck={Boolean(
                activeInsertion?.item?.id === item.id &&
                  (!activeInsertion?.film?.tmdbId ||
                    Number(activeInsertion.film.tmdbId) === Number(activeFilm.tmdbId))
              )}
              hasPendingReturn={Boolean(
                (item.pendingRituals || []).some(
                  (r) => !r.tmdbId || Number(r.tmdbId) === Number(activeFilm.tmdbId)
                ) || item.hasPendingReturn
              )}
              completingRitual={completingRitual}
              onInsertIntoDeck={handleInsertDeck}
              onEjectFromDeckToCase={(targetItem, targetFilm) => {
                onClose();
                onEjectFromDeckToCase(targetItem, targetFilm);
              }}
              onCompleteReturnRitual={onCompleteReturnRitual}
            />
          )}

          {/* Rodapé de Ações */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => handleInsertDeck(activeFilm)}
              className="px-4 py-2 rounded-xl border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Disc3 className="w-4 h-4" />
              <span>Inserir na Bandeja</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playCaseSnap();
                  onClose();
                }}
                className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer transition"
              >
                Fechar
              </button>

              {isLocked ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateTab('retrospective', 'future');
                    }}
                    className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Abrir na Cápsula</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRegisterFilm(activeFilm);
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Cadastrar &amp; Romper Selo</span>
                  </button>
                </>
              ) : activeFilm.watched ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditCatalogFilm(activeFilm);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Ver / Editar no Catálogo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRegisterFilm(activeFilm);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Registrar como Assistido</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
