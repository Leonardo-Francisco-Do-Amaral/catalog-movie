import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Film,
  Flame,
  Globe,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import CountryFlag from '../CountryFlag';

const BR_RATING_STYLE = {
  L: { bg: '#0c9447', text: '#ffffff', label: 'Livre para todos os públicos' },
  '10': { bg: '#0095da', text: '#ffffff', label: 'Não recomendado para menores de 10 anos' },
  '12': { bg: '#f6c915', text: '#111827', label: 'Não recomendado para menores de 12 anos' },
  '14': { bg: '#e67817', text: '#ffffff', label: 'Não recomendado para menores de 14 anos' },
  '16': { bg: '#d9232a', text: '#ffffff', label: 'Não recomendado para menores de 16 anos' },
  '18': { bg: '#18181b', text: '#ffffff', label: 'Não recomendado para menores de 18 anos' },
};

function ClassificacaoBox({ cert }) {
  const code = BR_RATING_STYLE[cert] ? cert : '14';
  const style = BR_RATING_STYLE[code];
  return (
    <div className="inline-flex items-stretch rounded overflow-hidden border border-white/20 bg-black/55 text-zinc-200 text-[8px] leading-tight shrink-0">
      <div
        className="w-8 h-8 flex items-center justify-center font-black text-sm shrink-0"
        style={{ backgroundColor: style.bg, color: style.text }}
      >
        {code}
      </div>
      <div className="px-1.5 py-1 flex flex-col justify-center max-w-[106px]">
        <span className="font-black uppercase text-[7px] tracking-wider opacity-75">
          Classificação
        </span>
        <span className="text-[7px] leading-tight line-clamp-2">{style.label}</span>
      </div>
    </div>
  );
}

function BarcodeStamp({ tmdbId, compact = false }) {
  const code = `7 89${String(tmdbId || 10000).padStart(9, '0')}`;
  const bars = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 2, 1, 2, 1, 3, 1, 2];
  return (
    <div
      className={`inline-flex flex-col items-center bg-zinc-200 text-zinc-950 rounded px-2 py-1 border border-zinc-400 shadow-sm shrink-0 ${
        compact ? 'scale-90 origin-right' : ''
      }`}
    >
      <div className="flex items-end gap-[1.5px] h-6">
        {bars.map((w, i) => (
          <span
            key={i}
            className="bg-zinc-950 inline-block"
            style={{ width: `${w}px`, height: i % 5 === 0 ? '24px' : '20px' }}
          />
        ))}
      </div>
      <span className="text-[7.5px] font-mono font-bold tracking-wider mt-0.5">{code}</span>
    </div>
  );
}

function StarRatingRow({ rating, size = 'sm', showScore = true }) {
  const numeric = Number(rating);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;

  const fiveScale = Math.max(0.5, Math.min(5, Math.round((numeric / 2) * 2) / 2));
  const iconCls = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40">
      <div className="flex items-center gap-0.5" title={`Nota ${numeric.toFixed(2)} / 10`}>
        {[1, 2, 3, 4, 5].map((idx) => {
          const full = fiveScale >= idx;
          const half = !full && fiveScale >= idx - 0.5;
          return (
            <span key={idx} className={`relative inline-block ${iconCls}`}>
              <Star className={`${iconCls} text-amber-200/25`} />
              {(full || half) && (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: full ? '100%' : '50%' }}
                >
                  <Star className={`${iconCls} fill-amber-400 text-amber-400`} />
                </span>
              )}
            </span>
          );
        })}
      </div>
      {showScore && (
        <span className="text-[10.5px] font-mono font-black text-amber-200">
          {numeric.toFixed(2)}
        </span>
      )}
    </div>
  );
}

function buildBillingLines(film) {
  const studio = film.studios?.[0] || 'ESTÚDIO OFICIAL';
  const director = film.directors?.[0] || 'DIREÇÃO';
  const cast = (film.cast || []).slice(0, 5);
  const writers = (film.writers || []).slice(0, 2);
  const music = (film.composers || []).slice(0, 1);
  const photo = (film.cinematographers || []).slice(0, 1);
  const producers = (film.producers || []).slice(0, 2);

  return {
    line1: `${studio} APRESENTA UM FILME DE ${director}`,
    line2: `"${film.originalTitle || film.title}" ${cast.join(' • ')}`,
    line3: [
      music.length ? `MÚSICA ${music.join(', ')}` : null,
      photo.length ? `FOTOGRAFIA ${photo.join(', ')}` : null,
      writers.length ? `ROTEIRO ${writers.join(', ')}` : null,
      producers.length ? `PRODUÇÃO ${producers.join(', ')}` : null,
      `DIREÇÃO ${director}`,
    ]
      .filter(Boolean)
      .join(' • '),
  };
}

function BillingBlock({ film, tone = 'dark' }) {
  const { line1, line2, line3 } = buildBillingLines(film);
  const textCls = tone === 'warm' ? 'text-amber-100/70' : 'text-zinc-400';
  return (
    <div
      className={`text-center uppercase tracking-[0.06em] leading-[1.35] font-semibold select-none ${textCls}`}
      style={{ fontStretch: 'condensed' }}
    >
      <div className="text-[8px]">{line1}</div>
      <div className="text-[9px] font-black tracking-[0.04em]">{line2}</div>
      <div className="text-[7.5px] opacity-85">{line3}</div>
    </div>
  );
}

function AlbumPortraitCard({ alb, onOpen, compact = false }) {
  const photo = resolveBackendAssetUrl(alb.photoUrl);
  const pct = Math.max(0, Math.min(100, Number(alb.percentage || 0)));

  return (
    <button
      type="button"
      onClick={onOpen}
      className="text-left px-2.5 py-2 rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-950/45 via-zinc-900/90 to-zinc-950 hover:border-amber-300/80 text-amber-100 flex items-center gap-2.5 cursor-pointer transition group"
    >
      <div className="relative shrink-0">
        <div
          className={`${
            compact ? 'w-10 h-10' : 'w-12 h-12'
          } rounded-full overflow-hidden border-2 ${
            alb.isStuck
              ? 'border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.4)]'
              : alb.isStickerUnlocked
                ? 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                : 'border-white/25'
          } bg-zinc-800`}
        >
          {photo ? (
            <img src={photo} alt={alb.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-base">
              {alb.icon || '⭐'}
            </div>
          )}
        </div>
        <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded-full bg-zinc-950 border border-amber-400/60 text-[8px] font-black text-amber-200">
          {alb.rpgRank}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-black text-white group-hover:text-amber-200 truncate">
          {alb.name}
        </div>
        <div className="text-[9.5px] text-amber-200/80 truncate">
          {alb.roleLabel} • {alb.watchedCount}/{alb.ceiling} ({pct}%)
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <div className="flex-1 h-1.5 rounded-full bg-black/60 overflow-hidden border border-white/10">
            <div
              className={`h-full ${
                alb.isStuck
                  ? 'bg-emerald-400'
                  : alb.isStickerUnlocked
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {alb.isStickerUnlocked && !alb.isStuck && (
            <span className="text-[8.5px] font-black uppercase tracking-wider shrink-0 text-amber-300">
              Liberada
            </span>
          )}
        </div>
      </div>

      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-amber-300 opacity-70 group-hover:opacity-100" />
    </button>
  );
}

/* Lista unificada em grade de 2 colunas ("quadrado" alinhando Álbum + Universo/Conexões lado a lado) */
function ConnectionsInteractiveList({
  film,
  onNavigateTab,
  onCloseModal,
  variant = 'dark',
}) {
  const connections = (film.connections || []).filter((c) => c.kind !== 'walk_of_fame');
  const albums = (film.albumMatches || []).slice(0, 4);

  if (connections.length === 0 && albums.length === 0) {
    return (
      <div className="text-[11px] italic text-zinc-400">
        Edição física independente no seu acervo • sem missões ou conexões pendentes no site.
      </div>
    );
  }

  const pillCls =
    variant === 'retro'
      ? 'bg-black/45 hover:bg-black/65 border-amber-200/35 text-amber-50'
      : 'bg-black/50 hover:bg-black/70 border-white/20 text-zinc-100';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
      {albums.map((alb) => (
        <AlbumPortraitCard
          key={alb.starId}
          alb={alb}
          compact
          onOpen={() => {
            onCloseModal();
            onNavigateTab('walk_of_fame', alb.scopeTarget);
          }}
        />
      ))}

      {connections.map((conn, idx) => (
        <button
          key={`${conn.kind}_${idx}`}
          type="button"
          onClick={() => {
            onCloseModal();
            onNavigateTab(conn.tabTarget, conn.scopeTarget);
          }}
          className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${pillCls}`}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-black truncate flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{conn.label}</span>
            </div>
            {conn.detail && <div className="text-[9.5px] opacity-80 truncate">{conn.detail}</div>}
          </div>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
        </button>
      ))}
    </div>
  );
}

function getStills(film) {
  const stills = Array.isArray(film.sceneStills) ? film.sceneStills.filter(Boolean) : [];
  if (stills.length > 0) return stills.map((u) => resolveBackendAssetUrl(u));
  if (film.backdropUrl) return [resolveBackendAssetUrl(film.backdropUrl)];
  return [];
}

function getHighlightBanner(film) {
  if (film.oscarWins > 0) {
    return `VENCEDOR DE ${film.oscarWins} OSCAR${film.oscarWins > 1 ? 'S' : ''}`;
  }
  if (film.oscarNominations > 0) {
    return `${film.oscarNominations} INDICAÇÕES AO OSCAR`;
  }
  if (film.userRating >= 9) return 'OBRA-PRIMA NO SEU CATÁLOGO';
  if (film.tagline) return film.tagline.toUpperCase();
  return `${film.genres?.slice(0, 2).join(' • ') || 'EDIÇÃO DE COLEÇÃO'}`.toUpperCase();
}

/* ============================================================================
   MODELO 1: SONY / PREMIAÇÕES
   ============================================================================ */
function SonyAwardsBackCover({ item, film, onNavigateTab, onCloseModal }) {
  const stills = getStills(film);
  const heroStill = stills[0] || resolveBackendAssetUrl(film.backdropUrl || film.posterUrl);
  const stripStills = stills.slice(0, 4);
  const formatName = item.category === 'dvd_original' ? 'DVD' : 'BLU-RAY';

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-stone-500/40 bg-[#1e1b19] text-stone-100 shadow-2xl">
      <div className="relative bg-zinc-900 text-white overflow-hidden">
        {heroStill && (
          <img src={heroStill} alt={film.title} className="absolute inset-0 w-full h-full object-cover opacity-50" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/95 via-zinc-950/78 to-zinc-950/35" />

        <div className="relative z-10 p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-md flex flex-col gap-2">
              <div className="text-lg sm:text-xl font-black uppercase tracking-tight text-rose-400 drop-shadow leading-none">
                {getHighlightBanner(film)}
              </div>
              {film.userRating > 0 && <StarRatingRow rating={film.userRating} size="sm" showScore />}
            </div>

            <div className="bg-[#c9ab2c] text-zinc-950 rounded px-3 py-1.5 border border-amber-900/50 shadow-md max-w-[265px] shrink-0">
              <div className="text-[9px] font-mono font-black uppercase tracking-wide leading-tight break-words text-center">
                {film.title}
              </div>
              <div className="mt-1 flex items-end justify-center gap-[1.5px] h-5 bg-zinc-200/85 px-1.5 rounded-sm">
                {[2, 1, 2, 1, 3, 1, 1, 2, 2, 1, 3, 1, 2, 1, 2, 1].map((w, i) => (
                  <span key={i} className="h-4 bg-zinc-950 inline-block" style={{ width: `${w}px` }} />
                ))}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-stone-200 leading-relaxed max-w-xl drop-shadow">
            {film.overview || 'Sinopse indisponível.'}
          </p>
        </div>
      </div>

      {stripStills.length > 0 && (
        <div
          className="grid gap-1 bg-zinc-950 p-1"
          style={{ gridTemplateColumns: `repeat(${Math.min(4, stripStills.length)}, minmax(0, 1fr))` }}
        >
          {stripStills.map((src, i) => (
            <div key={i} className="aspect-video overflow-hidden bg-zinc-900">
              <img src={src} alt={`Cena ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      )}

      <div className="bg-gradient-to-b from-[#5e2a23] to-[#431d18] px-4 py-3.5 border-y border-rose-300/20">
        <div className="text-center text-xs sm:text-sm font-black uppercase tracking-[0.16em] text-amber-100 mb-2.5">
          Apresentações Especiais &amp; Conexões do Site
        </div>
        <ConnectionsInteractiveList
          film={film}
          onNavigateTab={onNavigateTab}
          onCloseModal={onCloseModal}
          variant="retro"
        />
      </div>

      <div className="p-4 flex flex-col gap-3 bg-[#1c1917]">
        <BillingBlock film={film} tone="warm" />

        <div className="grid grid-cols-1 sm:grid-cols-12 border border-stone-600/60 text-[10px] text-stone-200 bg-black/35">
          <div className="sm:col-span-9 divide-y divide-stone-700/60">
            <div className="px-2.5 py-1 flex gap-2">
              <strong className="w-28 shrink-0 uppercase text-stone-400">Idiomas:</strong>
              <span>Português, Inglês (5.1 Dolby)</span>
            </div>
            <div className="px-2.5 py-1 flex gap-2">
              <strong className="w-28 shrink-0 uppercase text-stone-400">Legendas:</strong>
              <span>Português, Inglês</span>
            </div>
            <div className="px-2.5 py-1 flex flex-wrap gap-2 items-center">
              <strong className="w-28 shrink-0 uppercase text-stone-400">País / Ano:</strong>
              <span className="inline-flex items-center gap-2">
                {(film.countries || []).slice(0, 2).map((c) => (
                  <span key={c} className="inline-flex items-center gap-1 font-bold">
                    <CountryFlag country={c} imgClassName="w-3.5 h-2.5 rounded-[1px] object-cover" />
                    {c}
                  </span>
                ))}
                <span>• {film.releaseYear || '—'}</span>
              </span>
            </div>
          </div>
          <div className="sm:col-span-3 border-t sm:border-t-0 sm:border-l border-stone-600/60 p-2 flex flex-col items-center justify-center text-center font-black">
            <span className="text-[11px] text-amber-200">2.40:1</span>
            <span className="text-[8px] uppercase tracking-wider text-stone-300">Widescreen</span>
            <span className="text-[8px] text-stone-400 mt-0.5">
              {film.runtime ? `${film.runtime} min` : 'Duração N/D'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <ClassificacaoBox cert={film.certificationBr} />
          <div className="text-right text-[9.5px] font-mono text-stone-400">
            <div className="font-black uppercase text-stone-200">
              {formatName} • COLORIDO • {film.genres?.slice(0, 2).join(' / ') || 'FILME'}
            </div>
            <div>ACERVO FÍSICO • TMDB #{film.tmdbId}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   MODELO 2: FOX ÉPICO DARK/AZUL
   ============================================================================ */
function FoxEpicBackCover({ item, film, onNavigateTab, onCloseModal }) {
  const stills = getStills(film);
  const heroStill = stills[0] || resolveBackendAssetUrl(film.backdropUrl || film.posterUrl);

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-sky-400/45 bg-[#0e1726] text-white shadow-2xl">
      <div className="relative min-h-[200px] overflow-hidden">
        {heroStill && (
          <img src={heroStill} alt={film.title} className="absolute inset-0 w-full h-full object-cover opacity-55" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-[#0d192b]" />

        <div className="relative z-10 p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-sky-500/25 border border-sky-300/45 text-[10px] font-black uppercase tracking-widest text-sky-200">
                {item.category === 'dvd_original' ? 'DVD Edition' : 'Blu-ray High Definition'}
              </span>
              {film.watched && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[10px] font-black inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  ★ {film.userRating ? Number(film.userRating).toFixed(2) : 'Visto'}
                </span>
              )}
            </div>
            <BarcodeStamp tmdbId={film.tmdbId} compact />
          </div>

          <p className="text-xs sm:text-[13px] text-zinc-100 leading-relaxed max-w-2xl drop-shadow">
            {film.overview || 'Sinopse indisponível.'}
          </p>
        </div>
      </div>

      <div className="relative px-4 sm:px-5 py-4 bg-gradient-to-b from-[#10233d] via-[#132946] to-[#0b1320] border-y border-sky-300/25">
        <div className="text-center text-sm font-black uppercase tracking-[0.28em] text-sky-100 mb-3">
          Bônus &amp; Conexões
        </div>
        <ConnectionsInteractiveList
          film={film}
          onNavigateTab={onNavigateTab}
          onCloseModal={onCloseModal}
          variant="dark"
        />
      </div>

      <div className="p-4 bg-[#0b111c] flex flex-col gap-3">
        <BillingBlock film={film} tone="dark" />

        <div className="grid grid-cols-2 sm:grid-cols-4 border border-white/20 text-[9.5px] text-center bg-black/35">
          <div className="p-2 border-b sm:border-b-0 border-r border-white/15">
            <div className="text-zinc-400 uppercase font-bold">Áudio</div>
            <div className="text-white font-black">Português / Inglês</div>
          </div>
          <div className="p-2 border-b sm:border-b-0 sm:border-r border-white/15">
            <div className="text-zinc-400 uppercase font-bold">Legendas</div>
            <div className="text-white font-black">PT-BR / EN / ES</div>
          </div>
          <div className="p-2 border-r border-white/15">
            <div className="text-zinc-400 uppercase font-bold">Duração</div>
            <div className="text-white font-black">
              {film.runtime ? `${film.runtime} min` : 'N/D'} • {film.releaseYear || '—'}
            </div>
          </div>
          <div className="p-2">
            <div className="text-zinc-400 uppercase font-bold">Formato</div>
            <div className="text-white font-black">
              {item.category === 'dvd_original' ? 'DVD • Widescreen' : '50GB • 1080p HD'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-400">
            <span className="px-2 py-1 rounded border border-white/20 font-black text-sky-200">
              {item.category === 'dvd_original' ? 'DVD VIDEO' : 'Blu-ray Disc'}
            </span>
            <span>DTS-HD Master Audio</span>
            {(film.countries || []).slice(0, 1).map((c) => (
              <span key={c} className="inline-flex items-center gap-1 text-zinc-300">
                <CountryFlag country={c} imgClassName="w-3.5 h-2.5 rounded-[1px] object-cover" />
                {c}
              </span>
            ))}
          </div>
          <ClassificacaoBox cert={film.certificationBr} />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   MODELO 3: SEARCHLIGHT RETRÔ BICOLOR
   ============================================================================ */
function SearchlightRetroBackCover({ item, film, onNavigateTab, onCloseModal }) {
  const stills = getStills(film);
  const topFrames = stills.slice(0, 3);
  const mainFrame = stills[3] || stills[0] || resolveBackendAssetUrl(film.backdropUrl || film.posterUrl);
  const starCount = film.userRating ? Math.max(1, Math.min(5, Math.round(film.userRating / 2))) : 4;

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-amber-300/35 bg-[#221d1a] text-stone-100 shadow-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-12 bg-[#9c4935] text-white">
        <div
          className="sm:col-span-8 grid gap-0.5 bg-zinc-900"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, Math.min(3, topFrames.length))}, minmax(0, 1fr))`,
          }}
        >
          {topFrames.length > 0 ? (
            topFrames.map((src, i) => (
              <div key={i} className="aspect-video overflow-hidden">
                <img src={src} alt={`Cena ${i + 1}`} className="w-full h-full object-cover" />
              </div>
            ))
          ) : (
            <div className="aspect-video bg-zinc-800" />
          )}
        </div>

        <div className="sm:col-span-4 p-3 flex flex-col items-center justify-center text-center bg-gradient-to-b from-[#964430] to-[#743223]">
          <div className="text-[11px] font-black uppercase tracking-wider leading-tight">
            {getHighlightBanner(film)}
          </div>
          <div className="flex items-center gap-0.5 mt-1.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx < starCount ? 'fill-amber-200 text-amber-200' : 'text-white/25'
                }`}
              />
            ))}
          </div>
          {film.watched && (
            <span className="mt-1 text-[9.5px] font-mono font-black text-amber-200">
              Sua Nota: {film.userRating ? Number(film.userRating).toFixed(2) : 'Assistido'}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 bg-[#2d2b2a] text-zinc-100">
        <div className="sm:col-span-6 relative min-h-[165px] overflow-hidden bg-black">
          {mainFrame && <img src={mainFrame} alt={film.title} className="w-full h-full object-cover" />}
        </div>
        <div className="sm:col-span-6 p-4 flex flex-col justify-center gap-2">
          {film.tagline && (
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              {film.tagline}
            </div>
          )}
          <p className="text-xs leading-relaxed text-zinc-100">{film.overview || 'Sinopse indisponível.'}</p>
        </div>
      </div>

      <div className="bg-[#7b3b2c] text-white px-4 py-3 text-center border-y border-black/25 flex flex-col gap-2.5">
        <div className="text-[10px] leading-relaxed">
          <div className="font-black uppercase tracking-wider text-amber-100">
            Especificações Técnicas do Filme
          </div>
          <div>
            Vídeo: Widescreen • Áudio: Português, Inglês • Legendas: Português, Inglês • Duração:{' '}
            {film.runtime ? `${film.runtime} minutos aprox.` : 'N/D'} — Cor
          </div>
        </div>

        <div className="pt-2 border-t border-white/20 text-left">
          <div className="text-center text-[10.5px] font-black uppercase tracking-widest text-amber-100 mb-2">
            Bônus Especiais &amp; Conexões do Site
          </div>
          <ConnectionsInteractiveList
            film={film}
            onNavigateTab={onNavigateTab}
            onCloseModal={onCloseModal}
            variant="retro"
          />
        </div>
      </div>

      <div className="p-4 bg-[#221d1a] flex flex-col gap-3">
        <BillingBlock film={film} tone="warm" />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            <ClassificacaoBox cert={film.certificationBr} />
            <BarcodeStamp tmdbId={film.tmdbId} compact />
          </div>

          <div className="text-right text-[9.5px] font-mono text-stone-300">
            <div className="font-black uppercase text-amber-100">
              NTSC • {item.category === 'dvd_original' ? 'DVD' : 'Blu-ray Disc'} • DOLBY
            </div>
            <div className="inline-flex items-center gap-1.5 justify-end">
              {(film.countries || []).slice(0, 2).map((c) => (
                <span key={c} className="inline-flex items-center gap-1">
                  <CountryFlag country={c} imgClassName="w-3.5 h-2.5 rounded-[1px] object-cover" />
                  {c}
                </span>
              ))}
              <span>• {film.releaseYear || '—'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   MODELO 4: MARVEL / HQs (Visual página de quadrinhos 2 colunas — distinto da Sony)
   ============================================================================ */
function MarvelComicsBackCover({ item, film, onNavigateTab, onCloseModal }) {
  const stills = getStills(film);
  const splashArt = stills[0] || resolveBackendAssetUrl(film.backdropUrl || film.posterUrl);
  const comicPanels = stills.slice(1, 5);

  return (
    <div
      className="rounded-2xl overflow-hidden border-2 border-red-600/80 bg-[#0d0c12] text-white shadow-[0_20px_60px_rgba(220,38,38,0.28)]"
      style={{
        backgroundImage: 'radial-gradient(rgba(239, 68, 68, 0.14) 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }}
    >
      <div className="flex flex-wrap items-stretch justify-between border-b-2 border-black bg-[#16090e]">
        <div className="flex items-stretch">
          <div className="bg-red-600 text-white px-3.5 py-2 border-r-2 border-black flex flex-col justify-center items-center leading-none">
            <span className="text-[8px] font-black uppercase tracking-widest opacity-90">
              {item.category === 'dvd_original' ? 'DVD' : 'BLU-RAY'}
            </span>
            <span className="text-base font-black tracking-tighter">
              #{film.releaseYear || 'HQ'}
            </span>
          </div>
          <div className="px-3.5 py-2 flex flex-col justify-center">
            <div className="text-sm sm:text-base font-black uppercase italic tracking-tight text-amber-300 leading-tight">
              {film.title}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {(film.genres || []).slice(0, 3).join(' • ') || 'Ação & Aventura'}
              {film.runtime ? ` • ${film.runtime} min` : ''}
            </div>
          </div>
        </div>
        <div className="p-2 flex items-center gap-2 ml-auto">
          {film.userRating > 0 && <StarRatingRow rating={film.userRating} size="sm" showScore />}
          <BarcodeStamp tmdbId={film.tmdbId} compact />
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-5 flex flex-col">
          <div className="relative flex-1 min-h-[220px] rounded-md overflow-hidden border-2 border-black shadow-[4px_4px_0_#dc2626] bg-zinc-950">
            {splashArt ? (
              <img src={splashArt} alt={film.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Film className="w-10 h-10 text-zinc-600" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
            <div className="absolute bottom-2.5 inset-x-2.5 bg-[#facc15] text-zinc-950 border-2 border-black px-2.5 py-1.5 shadow-[3px_3px_0_#000] -rotate-1">
              <div className="text-[10px] font-black uppercase tracking-tight leading-tight">
                {getHighlightBanner(film)}
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col gap-3">
          {comicPanels.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {comicPanels.slice(0, 2).map((src, i) => (
                <div
                  key={i}
                  className="aspect-video overflow-hidden rounded border-2 border-black shadow-[3px_3px_0_#991b1b] bg-black"
                >
                  <img src={src} alt={`Quadro ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          <div className="border-2 border-red-600/60 bg-zinc-950/90 rounded-lg overflow-hidden shadow-lg flex-1 flex flex-col justify-between">
            <div>
              <div className="bg-gradient-to-r from-red-700 to-rose-700 px-3 py-1 border-b border-black flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                <span className="inline-flex items-center gap-1 text-amber-200">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Sinopse da Edição</span>
                </span>
                <span className="text-white/90">{film.studios?.[0] || 'EDIÇÃO FÍSICA'}</span>
              </div>
              <p className="p-3 text-xs sm:text-[13px] text-zinc-100 leading-relaxed">
                {film.overview || 'Sinopse indisponível.'}
              </p>
            </div>

            <div className="px-3 py-2 border-t border-white/10 bg-black/50 flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-300 font-mono">
              <span>Direção: <strong className="text-white">{film.directors?.[0] || '—'}</strong></span>
              <span className="inline-flex items-center gap-1.5">
                {(film.countries || []).slice(0, 2).map((c) => (
                  <span key={c} className="inline-flex items-center gap-1">
                    <CountryFlag country={c} imgClassName="w-3.5 h-2.5 rounded-[1px] object-cover" />
                    {c}
                  </span>
                ))}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#15090e] border-y-2 border-red-600/40 px-4 py-3.5 flex flex-col gap-2.5">
        <div className="text-[11px] font-black uppercase tracking-[0.2em] text-red-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Galeria de Heróis &amp; Conexões no Site</span>
        </div>
        <ConnectionsInteractiveList
          film={film}
          onNavigateTab={onNavigateTab}
          onCloseModal={onCloseModal}
          variant="dark"
        />
      </div>

      <div className="p-3.5 bg-[#08080c] flex flex-wrap items-center justify-between gap-3">
        <ClassificacaoBox cert={film.certificationBr} />
        <div className="flex-1 min-w-[220px]">
          <BillingBlock film={film} tone="dark" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   MODELO 5: TERROR / 35MM DARKROOM
   ============================================================================ */
function BlumhouseHorrorBackCover({ item, film, onNavigateTab, onCloseModal }) {
  const stills = getStills(film);
  const mainStill = stills[0] || resolveBackendAssetUrl(film.backdropUrl || film.posterUrl);
  const contactFrames = stills.slice(1, 4);
  if (contactFrames.length === 0 && mainStill) contactFrames.push(mainStill);

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-rose-950 bg-[#050304] text-zinc-100 shadow-[0_25px_75px_rgba(127,29,29,0.4)]">
      <div className="bg-black border-b border-rose-950 px-4 py-2 flex items-center justify-between text-[10px] font-mono text-zinc-400">
        <span className="inline-flex items-center gap-2 text-rose-400 font-black uppercase tracking-[0.24em]">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <span>35MM • {film.studios?.[0] || 'TERROR'} • {film.releaseYear || '—'}</span>
        </span>
        <span className="text-zinc-500 uppercase">
          {item.category === 'dvd_original' ? 'DVD' : 'BLU-RAY UNCUT'}
        </span>
      </div>

      <div className="p-4 sm:p-5 bg-gradient-to-b from-[#120407] via-[#090305] to-[#050304] border-b border-rose-900/40">
        {contactFrames.length > 0 && (
          <div
            className="grid gap-3 mb-4"
            style={{ gridTemplateColumns: `repeat(${contactFrames.length}, minmax(0, 1fr))` }}
          >
            {contactFrames.map((src, i) => (
              <div
                key={i}
                className={`bg-zinc-950 p-1.5 pb-4 rounded-sm border border-rose-900/60 shadow-2xl transition ${
                  i === 1 ? 'rotate-1' : i === 0 ? '-rotate-1' : ''
                }`}
              >
                <div className="aspect-video overflow-hidden bg-black">
                  <img
                    src={src}
                    alt={`Frame ${i + 1}`}
                    className="w-full h-full object-cover contrast-125 saturate-75"
                  />
                </div>
                <div className="mt-1 flex justify-between text-[8px] font-mono text-rose-300/60 px-0.5">
                  <span>NEG #{34 + i}A</span>
                  <span>{film.releaseYear || '1080p'}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-center max-w-2xl mx-auto">
          <p className="text-base sm:text-lg font-black italic tracking-wide text-rose-200 leading-snug drop-shadow">
            &ldquo;{film.tagline || getHighlightBanner(film)}&rdquo;
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#070305]">
        <div className="md:col-span-7 flex flex-col gap-3">
          <div className="rounded-xl border-l-4 border-rose-600 bg-[#120609] p-3.5 shadow-inner">
            <p className="text-xs sm:text-[13px] text-zinc-200 leading-relaxed">
              {film.overview || 'Sinopse indisponível.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {film.userRating > 0 && <StarRatingRow rating={film.userRating} size="sm" showScore />}
            <span className="px-2.5 py-1 rounded-lg border border-rose-900/60 bg-black/60 text-[10px] font-mono text-rose-200">
              {film.runtime ? `${film.runtime} min` : 'N/D'} • {film.genres?.slice(0, 2).join(' / ') || 'Terror'}
            </span>
            {(film.countries || []).slice(0, 2).map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-white/10 bg-black/40 text-[10px] text-zinc-300"
              >
                <CountryFlag country={c} imgClassName="w-3.5 h-2.5 rounded-[1px] object-cover" />
                {c}
              </span>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col gap-2.5 items-center">
          {mainStill && (
            <div className="w-full aspect-video rounded-lg overflow-hidden border border-rose-800/60 bg-black relative shadow-2xl">
              <img
                src={mainStill}
                alt={film.title}
                className="w-full h-full object-cover contrast-125 brightness-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            </div>
          )}
          <div className="w-full flex items-center justify-between gap-2 pt-1">
            <ClassificacaoBox cert={film.certificationBr} />
            <BarcodeStamp tmdbId={film.tmdbId} compact />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-b from-[#16060a] to-[#0a0406] p-4 border-y border-rose-900/45 flex flex-col gap-2.5">
        <div className="text-[11px] font-black uppercase tracking-[0.2em] text-rose-300 flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <span>Cenas &amp; Conexões do Catálogo</span>
        </div>
        <ConnectionsInteractiveList
          film={film}
          onNavigateTab={onNavigateTab}
          onCloseModal={onCloseModal}
          variant="dark"
        />
      </div>

      <div className="p-3.5 bg-[#040203]">
        <BillingBlock film={film} tone="dark" />
      </div>
    </div>
  );
}

export default function BackCoverTemplates({
  modelId,
  item,
  film,
  onNavigateTab,
  onCloseModal,
}) {
  if (modelId === 'sony_awards') {
    return (
      <SonyAwardsBackCover
        item={item}
        film={film}
        onNavigateTab={onNavigateTab}
        onCloseModal={onCloseModal}
      />
    );
  }
  if (modelId === 'searchlight_retro') {
    return (
      <SearchlightRetroBackCover
        item={item}
        film={film}
        onNavigateTab={onNavigateTab}
        onCloseModal={onCloseModal}
      />
    );
  }
  if (modelId === 'marvel_comics') {
    return (
      <MarvelComicsBackCover
        item={item}
        film={film}
        onNavigateTab={onNavigateTab}
        onCloseModal={onCloseModal}
      />
    );
  }
  if (modelId === 'blumhouse_terror') {
    return (
      <BlumhouseHorrorBackCover
        item={item}
        film={film}
        onNavigateTab={onNavigateTab}
        onCloseModal={onCloseModal}
      />
    );
  }
  return (
    <FoxEpicBackCover
      item={item}
      film={film}
      onNavigateTab={onNavigateTab}
      onCloseModal={onCloseModal}
    />
  );
}
