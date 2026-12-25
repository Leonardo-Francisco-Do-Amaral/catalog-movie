import React from 'react';
import {
  ArrowRight,
  Award,
  Cake,
  Clapperboard,
  Compass,
  Dices,
  Disc3,
  Dna,
  Film,
  Mic,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';

const REC_SOURCE_META = {
  physical_shelf: {
    icon: Disc3,
    cls: 'border-sky-400/45 bg-sky-950/35 hover:bg-sky-900/45 text-sky-100',
    badgeCls: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  },
  secret_draw: {
    icon: Dices,
    cls: 'border-fuchsia-400/45 bg-fuchsia-950/35 hover:bg-fuchsia-900/45 text-fuchsia-100',
    badgeCls: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
  },
  chimera_pinned: {
    icon: Dna,
    cls: 'border-emerald-400/45 bg-emerald-950/35 hover:bg-emerald-900/45 text-emerald-100',
    badgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  observatory: {
    icon: Compass,
    cls: 'border-cyan-400/45 bg-cyan-950/35 hover:bg-cyan-900/45 text-cyan-100',
    badgeCls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
  },
};

function StarPhotoWithNeon({ star, photo, oscarFilm }) {
  const rank = star.userRanking?.rankInActorFilms || null;
  const oscarWon = oscarFilm?.status === 'won';

  let innerNeonClass = 'border-2 border-white/25';
  if (oscarWon) {
    innerNeonClass = 'ps-neon-oscar';
  } else if (rank === 2) {
    innerNeonClass = 'ps-neon-silver';
  } else if (rank === 3) {
    innerNeonClass = 'ps-neon-bronze';
  } else if (star.isStuck) {
    innerNeonClass = 'border-2 border-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.4)]';
  } else if (star.isStickerUnlocked) {
    innerNeonClass = 'border-2 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.45)]';
  } else if (oscarFilm) {
    innerNeonClass = 'border-2 border-amber-300/75 shadow-[0_0_16px_rgba(251,191,36,0.35)]';
  }

  const imageCore = (
    <div
      className={`relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-[13px] overflow-hidden bg-zinc-800 ${
        rank === 1 && !oscarWon ? '' : innerNeonClass
      }`}
    >
      {photo ? (
        <img src={photo} alt={star.name} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-3xl">
          {star.icon || '⭐'}
        </div>
      )}
    </div>
  );

  // Anel externo especial para Top #1 (RGB colorido girando) ou Top #2/#3 combinado com Oscar Dourado
  if (rank === 1) {
    return (
      <div className="relative shrink-0 mx-auto sm:mx-0">
        <div className="ps-neon-rgb-wrap" title="Top #1 no seu ranking pessoal!">
          <div className="ps-neon-rgb-ring" />
          {imageCore}
        </div>
        <span className="absolute -bottom-2 -right-2 z-20 px-2 py-0.5 rounded-full bg-zinc-950 border border-amber-400/70 text-[10px] font-black text-amber-200 shadow">
          Rank {star.rpgRank}
        </span>
      </div>
    );
  }

  if (oscarWon && (rank === 2 || rank === 3)) {
    const outerMedalCls = rank === 2 ? 'ps-neon-silver p-[2px] rounded-[16px]' : 'ps-neon-bronze p-[2px] rounded-[16px]';
    return (
      <div className="relative shrink-0 mx-auto sm:mx-0">
        <div className={outerMedalCls}>{imageCore}</div>
        <span className="absolute -bottom-2 -right-2 z-20 px-2 py-0.5 rounded-full bg-zinc-950 border border-amber-400/70 text-[10px] font-black text-amber-200 shadow">
          Rank {star.rpgRank}
        </span>
      </div>
    );
  }

  return (
    <div className="relative shrink-0 mx-auto sm:mx-0">
      <div
        className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-zinc-800 ${innerNeonClass}`}
      >
        {photo ? (
          <img src={photo} alt={star.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">
            {star.icon || '⭐'}
          </div>
        )}
      </div>
      <span className="absolute -bottom-2 -right-2 z-20 px-2 py-0.5 rounded-full bg-zinc-950 border border-amber-400/70 text-[10px] font-black text-amber-200 shadow">
        Rank {star.rpgRank}
      </span>
    </div>
  );
}

function AlbumStarDossierCard({ star, filmTitle, onNavigateTab, onCloseModal }) {
  const photo = resolveBackendAssetUrl(star.photoUrl);
  const pct = Math.max(0, Math.min(100, Number(star.percentage || 0)));
  const oscarFilm = star.oscarInFilm || null;

  return (
    <div
      className={`rounded-2xl overflow-hidden border transition ${
        oscarFilm?.status === 'won'
          ? 'border-amber-300/80 bg-gradient-to-br from-amber-950/50 via-[#1b140a] to-zinc-950 shadow-[0_0_32px_rgba(251,191,36,0.28)]'
          : oscarFilm
            ? 'border-amber-300/55 bg-gradient-to-br from-amber-950/30 via-[#16110a] to-zinc-950 shadow-[0_0_20px_rgba(251,191,36,0.16)]'
            : 'border-amber-400/35 bg-gradient-to-br from-amber-950/20 via-zinc-900/90 to-zinc-950 shadow-lg'
      }`}
    >
      <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3.5 items-start border-b border-white/10">
        <StarPhotoWithNeon star={star} photo={photo} oscarFilm={oscarFilm} />

        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="text-base font-black text-white">{star.name}</h4>
                <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[9.5px] font-black uppercase text-amber-200">
                  {star.roleLabel}
                </span>
                {star.isStickerUnlocked && !star.isStuck && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/25 border border-amber-400/45 text-amber-200 text-[9.5px] font-black uppercase">
                    Liberada
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {oscarFilm?.status === 'won' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 text-[10px] font-black shadow-[0_0_16px_rgba(251,191,36,0.6)] animate-pulse">
                    <Trophy className="w-3 h-3 fill-slate-950" />
                    <span>{oscarFilm.label}</span>
                  </span>
                )}
                {oscarFilm?.status === 'nominated' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px] font-black shadow-[0_0_12px_rgba(251,191,36,0.3)]">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>{oscarFilm.label}</span>
                  </span>
                )}

                {star.groupMembership && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/45 text-indigo-200 text-[10px] font-bold">
                    <Users className="w-3 h-3" />
                    <span>
                      {star.groupMembership.alameda === 'casais' ? 'Casal no Álbum: ' : 'Grupo no Álbum: '}
                      {star.groupMembership.groupName}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onCloseModal();
                onNavigateTab(
                  'walk_of_fame',
                  star.groupMembership ? star.groupMembership.scopeTarget : star.scopeTarget
                );
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/45 text-[10px] font-black text-amber-200 inline-flex items-center gap-1 cursor-pointer transition shrink-0"
            >
              <span>Abrir no Álbum</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-black/65 overflow-hidden border border-white/10">
              <div
                className={`h-full ${
                  star.isStuck
                    ? 'bg-emerald-400'
                    : star.isStickerUnlocked
                      ? 'bg-amber-400'
                      : 'bg-sky-400'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[10px] font-mono font-bold text-zinc-300 shrink-0">
              {star.watchedCount}/{star.ceiling} ({pct}%)
            </span>
          </div>
        </div>
      </div>

      <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 bg-black/35">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(star.ageNote || star.placeOfBirth) && (
            <div className="rounded-xl border border-white/10 bg-zinc-900/75 px-3 py-2 flex items-start gap-2">
              <Cake className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">
                  Na época de {filmTitle}
                </div>
                {star.ageNote && <div className="text-xs font-black text-amber-100">{star.ageNote}</div>}
                {star.placeOfBirth && (
                  <div className="text-[10px] text-zinc-400 truncate">{star.placeOfBirth}</div>
                )}
              </div>
            </div>
          )}

          {(star.characterName || star.billingLabel) && (
            <div className="rounded-xl border border-white/10 bg-zinc-900/75 px-3 py-2 flex items-start gap-2">
              <Clapperboard className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">
                  {star.billingLabel || 'Créditos neste filme'}
                </div>
                {star.characterName && (
                  <div className="text-xs font-black text-white truncate">{star.characterName}</div>
                )}
              </div>
            </div>
          )}
        </div>

        {star.creditCreativeNote && (
          <div className="rounded-xl border border-sky-400/25 bg-sky-950/20 px-3 py-2 text-xs text-sky-100 font-semibold leading-relaxed">
            {star.creditCreativeNote}
          </div>
        )}

        {star.careerNote && (
          <div className="rounded-xl border border-white/10 bg-zinc-900/60 px-3 py-2 text-[11.5px] text-zinc-200 leading-relaxed">
            {star.careerNote}
          </div>
        )}

        {star.userRanking && (
          <div
            className={`rounded-xl border px-3 py-2.5 text-xs font-bold leading-relaxed ${
              star.userRanking.rankInActorFilms === 1
                ? 'border-amber-400/60 bg-gradient-to-r from-amber-500/20 to-yellow-500/5 text-amber-100'
                : star.userRanking.rankInActorFilms <= 3
                  ? 'border-emerald-400/45 bg-emerald-950/30 text-emerald-100'
                  : 'border-white/15 bg-white/5 text-zinc-200'
            }`}
          >
            {star.userRanking.creativePhrase}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PhysicalAlbumCastTab({
  film,
  onNavigateTab,
  onSelectShelfItem = () => {},
  onCloseModal,
}) {
  if (!film || film.capsuleLocked) return null;

  const dossier = Array.isArray(film.albumDossier) ? film.albumDossier : [];
  const actorsAndDirectors = dossier.filter((d) => d.kind === 'actor' || d.kind === 'director');
  const dubladores = dossier.filter((d) => d.kind === 'dublador');
  const recs = Array.isArray(film.watchNowRecommendations) ? film.watchNowRecommendations : [];

  return (
    <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#17120c] via-[#0e0c0a] to-black p-4 sm:p-5 flex flex-col gap-5 text-zinc-100 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-amber-300">
            <Award className="w-3.5 h-3.5" />
            <span>Elenco &amp; Álbum da Fama neste Filme</span>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Participações do seu Álbum ligadas diretamente a <strong className="text-zinc-200">{film.title}</strong>.
          </p>
        </div>
      </div>

      {/* 1. Atores & Diretores */}
      {actorsAndDirectors.length > 0 && (
        <div className="flex flex-col gap-3.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-300">
            <Sparkles className="w-4 h-4" />
            <span>Elenco &amp; Direção no Álbum ({actorsAndDirectors.length})</span>
          </div>

          {actorsAndDirectors.map((star) => (
            <AlbumStarDossierCard
              key={star.starId}
              star={star}
              filmTitle={film.title}
              onNavigateTab={onNavigateTab}
              onCloseModal={onCloseModal}
            />
          ))}
        </div>
      )}

      {/* 2. Dubladores */}
      {dubladores.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-300">
              <Mic className="w-4 h-4 text-amber-400" />
              <span>
                {actorsAndDirectors.length > 0
                  ? 'E você também ouviu a voz no Álbum'
                  : 'Vozes Especiais no Álbum'}
              </span>
            </span>
            <span className="text-[10px] text-zinc-400">Dublagem Brasileira</span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {dubladores.map((dub) => (
              <AlbumStarDossierCard
                key={dub.starId}
                star={dub}
                filmTitle={film.title}
                onNavigateTab={onNavigateTab}
                onCloseModal={onCloseModal}
              />
            ))}
          </div>
        </div>
      )}

      {/* Caso sem estrelas do Álbum neste filme */}
      {actorsAndDirectors.length === 0 && dubladores.length === 0 && (
        <div className="rounded-2xl border border-amber-400/25 bg-zinc-900/70 p-4 flex flex-col gap-2">
          <div className="text-xs font-black uppercase tracking-widest text-amber-300">
            Ficha Artística do Filme
          </div>
          <p className="text-xs text-zinc-400">
            Nenhuma estrela deste elenco ou equipe possui figurinha no Álbum da Fama no momento.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(film.directors || []).map((d) => (
              <span
                key={d}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] font-bold text-amber-200"
              >
                Direção: {d}
              </span>
            ))}
            {(film.cast || []).slice(0, 6).map((actor) => (
              <span
                key={actor}
                className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-zinc-200"
              >
                {actor}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3. Se gostou deste filme, pode assistir agora (APENAS pessoas do Álbum) */}
      {recs.length > 0 && (
        <div className="flex flex-col gap-3 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-sky-300">
              <Film className="w-4 h-4" />
              <span>Se gostou deste filme, você pode assistir agora:</span>
            </span>
            <span className="text-[10px] text-zinc-400">
              Estante • Sorteados • Quimera Fixada • Observatório
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recs.map((rec) => {
              const meta = REC_SOURCE_META[rec.source] || REC_SOURCE_META.physical_shelf;
              const IconComp = meta.icon;
              const thumb = resolveBackendAssetUrl(rec.posterUrl);
              return (
                <button
                  key={rec.uid}
                  type="button"
                  onClick={() => {
                    if (rec.tabTarget === 'physical_shelf' && rec.shelfItemId) {
                      onSelectShelfItem(rec.shelfItemId);
                    } else {
                      onCloseModal();
                      onNavigateTab(rec.tabTarget, rec.scopeTarget);
                    }
                  }}
                  className={`rounded-xl border p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition group ${meta.cls}`}
                >
                  <div className="w-11 h-16 rounded-lg overflow-hidden bg-black/60 border border-white/15 shrink-0">
                    {thumb ? (
                      <img src={thumb} alt={rec.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-4 h-4 text-zinc-500" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider w-fit ${meta.badgeCls}`}
                    >
                      <IconComp className="w-2.5 h-2.5" />
                      <span>{rec.sourceLabel}</span>
                    </span>
                    <div className="text-xs font-black text-white group-hover:underline truncate">
                      {rec.title}
                      {rec.year ? ` (${rec.year})` : ''}
                    </div>
                    <div className="text-[10px] opacity-90 truncate">{rec.reason}</div>
                    {rec.extraBadge && (
                      <div className="text-[9.5px] opacity-75 truncate">{rec.extraBadge}</div>
                    )}
                  </div>

                  <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-70 group-hover:opacity-100" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
