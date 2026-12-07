import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Clock,
  Disc,
  Eye,
  Film,
  Headphones,
  Mail,
  MonitorPlay,
  Play,
  RotateCcw,
  Sparkles,
  Ticket,
  Volume2,
} from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';
import { resolveCountryFlag } from '../../utils/countryFlags';
import { getMovieKey } from '../../utils/retrospectiveHelpers';

const THEATER_CABINET_THEMES = {
  cinema: {
    icon: Ticket,
    eyebrow: 'SESSÃO VIP NA TELONA',
    title: 'Filmes Vistos no Cinema',
    emptyText: 'Nenhuma ida às salas de cinema registrada nesta temporada — maratona 100% em casa!',
    unitSingular: 'sessão',
    unitPlural: 'sessões',
    cardHeader: '🎟️ CINEMA',
    containerClass:
      'border-amber-400/40 bg-gradient-to-br from-[#24090e] via-[#0c0708] to-[#1a1104]',
    headerBadgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    accentTextClass: 'text-amber-300',
    itemBorderClass: 'border-amber-400/35 hover:border-amber-300/75 bg-zinc-950/90',
    topStripClass: 'bg-gradient-to-r from-rose-600 via-amber-400 to-rose-600 text-zinc-950',
    spotlightClass: 'border-amber-400/40 bg-amber-950/30',
  },
  bluray: {
    icon: Disc,
    eyebrow: 'BLU-RAY DISC™ • ALTA DEFINIÇÃO',
    title: 'Coleção Assistida em Blu-ray',
    emptyText: 'Nenhum filme registrado em disco Blu-ray nesta temporada.',
    unitSingular: 'disco',
    unitPlural: 'discos',
    cardHeader: '💿 BLU-RAY',
    containerClass:
      'border-sky-400/40 bg-gradient-to-br from-[#061835] via-[#070b14] to-[#051a24]',
    headerBadgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
    accentTextClass: 'text-sky-300',
    itemBorderClass: 'border-sky-400/35 hover:border-cyan-300/75 bg-zinc-950/90',
    topStripClass: 'bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-600 text-white',
    spotlightClass: 'border-sky-400/40 bg-sky-950/30',
  },
};

function TheaterFormatCabinet({ kind, movies = [], expanded = false }) {
  const theme = THEATER_CABINET_THEMES[kind] || THEATER_CABINET_THEMES.cinema;
  const IconComp = theme.icon;
  const rated = movies.filter((m) => Number(m.user_rating) > 0);
  const avgRating =
    rated.length > 0
      ? rated.reduce((sum, m) => sum + Number(m.user_rating), 0) / rated.length
      : 0;
  const totalMin = movies.reduce((sum, m) => sum + Math.max(0, Number(m.runtime) || 0), 0);
  const highlight = movies[0] || null;
  const gridColsClass = expanded
    ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'
    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-4 flex flex-col gap-3.5 shadow-xl ${theme.containerClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-widest ${theme.headerBadgeClass}`}
          >
            <IconComp className="w-3 h-3" />
            <span>{theme.eyebrow}</span>
          </span>
          <h4 className="text-base font-black text-white mt-1.5 leading-tight">{theme.title}</h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
          <span className="px-2 py-1 rounded-lg bg-black/55 border border-white/10 font-black text-white">
            {movies.length} {movies.length === 1 ? theme.unitSingular : theme.unitPlural}
          </span>
          {avgRating > 0 && (
            <span className={`px-2 py-1 rounded-lg bg-black/55 border border-white/10 font-black ${theme.accentTextClass}`}>
              ⭐ {avgRating.toFixed(2)}
            </span>
          )}
          {totalMin > 0 && (
            <span className="px-2 py-1 rounded-lg bg-black/55 border border-white/10 text-zinc-300">
              ⏱️ {formatRuntime(totalMin)}
            </span>
          )}
        </div>
      </div>

      {movies.length > 0 ? (
        <>
          {highlight && (
            <div className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${theme.spotlightClass}`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm shrink-0">👑</span>
                <span className="text-zinc-300 truncate">
                  Destaque do formato: <strong className="text-white">{highlight.title}</strong>
                </span>
              </div>
              {Number(highlight.user_rating) > 0 && (
                <span className={`font-mono font-black shrink-0 ${theme.accentTextClass}`}>
                  ★ {Number(highlight.user_rating).toFixed(1)}
                </span>
              )}
            </div>
          )}

          <div className={`grid ${gridColsClass} gap-2.5 max-h-[380px] overflow-y-auto pr-1`}>
            {movies.map((m) => {
              const pUrl = resolvePosterUrl(m.poster_url);
              const rating = Number(m.user_rating || 0);
              return (
                <div
                  key={getMovieKey(m)}
                  className={`group rounded-xl border overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 shadow-lg ${theme.itemBorderClass}`}
                >
                  {/* Tarja estilo Steelbook Blu-ray ou Bilhete VIP de Cinema */}
                  <div className={`px-1.5 py-0.5 text-[8.5px] font-mono font-black tracking-wider flex items-center justify-between ${theme.topStripClass}`}>
                    <span>{theme.cardHeader}</span>
                    {m.release_year ? <span>{m.release_year}</span> : null}
                  </div>

                  <div className="relative w-full aspect-[2/3] bg-zinc-900 overflow-hidden">
                    {pUrl ? (
                      <img
                        src={pUrl}
                        alt={m.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600">
                        <Film className="w-5 h-5" />
                      </div>
                    )}
                    {rating > 0 && (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/85 border border-white/15 text-[10px] font-mono font-black text-amber-300 shadow">
                        ★ {rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="p-2 flex flex-col gap-0.5">
                    <div className="text-[11px] font-black text-white leading-tight line-clamp-2" title={m.title}>
                      {m.title}
                    </div>
                    <div className="text-[9.5px] text-zinc-400 truncate">
                      {m.audio_type || m.platform}
                      {m.runtime ? ` • ${m.runtime}m` : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-white/15 bg-black/40 py-8 px-4 text-center text-xs text-zinc-400">
          {theme.emptyText}
        </div>
      )}
    </div>
  );
}

const WAVE_BARS_LEFT = [34, 62, 85, 48, 92, 68, 42, 76];
const WAVE_BARS_RIGHT = [74, 44, 88, 56, 95, 60, 78, 38];

function resolvePlatformVisual(platformName) {
  const n = String(platformName || '').toLowerCase();
  if (n.includes('cinema') || n.includes('imax') || n.includes('sala')) {
    return {
      emoji: '🎟️',
      barClass: 'from-amber-400 to-yellow-300',
      badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    };
  }
  if (n.includes('netflix')) {
    return {
      emoji: '🟥',
      barClass: 'from-rose-500 to-red-400',
      badgeClass: 'border-rose-400/45 bg-rose-500/15 text-rose-200',
    };
  }
  if (n.includes('prime') || n.includes('amazon')) {
    return {
      emoji: '💠',
      barClass: 'from-sky-400 to-cyan-300',
      badgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
    };
  }
  if (n.includes('stremio') || n.includes('torrent') || n.includes('plex')) {
    return {
      emoji: '🟣',
      barClass: 'from-purple-400 to-fuchsia-400',
      badgeClass: 'border-purple-400/45 bg-purple-500/15 text-purple-200',
    };
  }
  if (n.includes('disney')) {
    return {
      emoji: '🏰',
      barClass: 'from-indigo-400 to-blue-400',
      badgeClass: 'border-indigo-400/45 bg-indigo-500/15 text-indigo-200',
    };
  }
  if (n.includes('max') || n.includes('hbo')) {
    return {
      emoji: '🎬',
      barClass: 'from-violet-400 to-purple-300',
      badgeClass: 'border-violet-400/45 bg-violet-500/15 text-violet-200',
    };
  }
  return {
    emoji: '📺',
    barClass: 'from-emerald-400 to-teal-300',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
  };
}

export default function RetroAct4AwardsStage({
  dnaData,
  selectedYear,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const onCompleteRef = useRef(onSequenceComplete);
  const triggeredAutoTokenRef = useRef(0);

  useEffect(() => {
    onCompleteRef.current = onSequenceComplete;
  }, [onSequenceComplete]);
  const envelopes = useMemo(() => {
    if (!dnaData) return [];
    const list = [];
    const usedIds = new Set();
    const pushEnv = (item) => {
      if (!item || usedIds.has(item.id) || list.length >= 12) return;
      usedIds.add(item.id);
      list.push(item);
    };

    // Fileira 1: Criadores & Passaporte
    if (dnaData.topDirector) {
      pushEnv({
        id: 'director',
        category: '🎬 Direção do Ano',
        winnerTitle: dnaData.topDirector.name,
        statBadge: `${dnaData.topDirector.count} filmes • ⭐ ${dnaData.topDirector.avgRating.toFixed(2)}`,
        quote: `A voz de comando mais recorrente nas suas telas de ${selectedYear}.`,
        movie: dnaData.topDirector.movies[0],
        accentClass: 'border-amber-400/55 bg-gradient-to-b from-amber-950/60 via-zinc-950 to-black',
      });
    }

    if (dnaData.passportChampionCountry) {
      const targetCountry = dnaData.passportChampionCountry;
      const flagInfo = resolveCountryFlag(targetCountry.name, 'w40');
      const fallbackIsoUrl =
        !flagInfo.flagUrl && targetCountry.iso && targetCountry.iso.length === 2
          ? `https://flagcdn.com/w40/${targetCountry.iso.toLowerCase()}.png`
          : null;
      const resolvedFlagUrl = flagInfo.flagUrl || fallbackIsoUrl;

      pushEnv({
        id: 'country',
        category: dnaData.topCountryIsUsa
          ? '🌍 Passaporte Campeão (#2)'
          : '🌍 Passaporte Campeão',
        winnerTitle: targetCountry.name,
        flagUrl: resolvedFlagUrl,
        statBadge: `${targetCountry.count} ${targetCountry.count === 1 ? 'filme' : 'filmes'} (único)`,
        quote:
          dnaData.topCountryIsUsa && dnaData.topCountry && targetCountry.name !== dnaData.topCountry.name
            ? `2º lugar atrás apenas de ${dnaData.topCountry.name} (${dnaData.topCountry.count}) • país único (Desafio 195).`
            : `Maior representante único entre ${dnaData.countries.length} países do Desafio 195.`,
        movie: targetCountry.movies[0],
        accentClass: 'border-sky-400/50 bg-gradient-to-b from-sky-950/55 via-zinc-950 to-black',
      });
    }

    if (dnaData.topWriter) {
      pushEnv({
        id: 'writer',
        category: '✍️ Pena de Ouro (Roteiro)',
        winnerTitle: dnaData.topWriter.name,
        statBadge: `${dnaData.topWriter.count} roteiros • ⭐ ${dnaData.topWriter.avgRating.toFixed(2)}`,
        quote: 'A mente criativa que mais escreveu histórias para o seu ano.',
        movie: dnaData.topWriter.movies[0],
        accentClass: 'border-teal-400/50 bg-gradient-to-b from-teal-950/55 via-zinc-950 to-black',
      });
    }

    // Fileira 2: Viagem no Tempo
    if (dnaData.favoriteDecade) {
      pushEnv({
        id: 'decade',
        category: '🕰️ Década Rainha',
        winnerTitle: `Anos ${dnaData.favoriteDecade.decadeNum}`,
        statBadge: `${dnaData.favoriteDecade.count} filmes • ⭐ ${dnaData.favoriteDecade.avgRating.toFixed(2)}`,
        quote: 'A era da história do cinema em que você mais morou este ano.',
        movie: dnaData.favoriteDecade.bestMovie,
        accentClass: 'border-purple-400/50 bg-gradient-to-b from-purple-950/55 via-zinc-950 to-black',
      });
    }

    if (dnaData.oldestMovie) {
      pushEnv({
        id: 'oldest',
        category: '🏺 Relíquia Ancestral',
        winnerTitle: dnaData.oldestMovie.title,
        statBadge: `Ano ${dnaData.oldestMovie.release_year}`,
        quote: `Sua viagem mais profunda ao passado (${Number(selectedYear) - Number(dnaData.oldestMovie.release_year)} anos atrás).`,
        movie: dnaData.oldestMovie,
        accentClass: 'border-yellow-400/50 bg-gradient-to-b from-yellow-950/50 via-zinc-950 to-black',
      });
    }

    if (dnaData.newestMovie) {
      pushEnv({
        id: 'newest',
        category: '🚀 Frescor da Temporada',
        winnerTitle: dnaData.newestMovie.title,
        statBadge: `Ano ${dnaData.newestMovie.release_year}`,
        quote:
          dnaData.spanYears > 0
            ? `A produção mais recente do ano — salto de ${dnaData.spanYears} anos da relíquia mais antiga.`
            : 'O lançamento mais contemporâneo assistido neste ciclo.',
        movie: dnaData.newestMovie,
        accentClass: 'border-emerald-400/50 bg-gradient-to-b from-emerald-950/50 via-zinc-950 to-black',
      });
    }

    // Fileira 3: Duração & Popularidade (Mais Longo, Menor Duração, Mais Votos IMDb)
    if (dnaData.longestMovie) {
      pushEnv({
        id: 'longest',
        category: '⏳ Grande Épico',
        winnerTitle: dnaData.longestMovie.title,
        statBadge: `${dnaData.longestMovie.runtime} min (${formatRuntime(dnaData.longestMovie.runtime)})`,
        quote: 'A maratona mais longa e imersiva enfrentada na temporada.',
        movie: dnaData.longestMovie,
        accentClass: 'border-rose-400/50 bg-gradient-to-b from-rose-950/55 via-zinc-950 to-black',
      });
    }

    if (dnaData.shortestMovie) {
      pushEnv({
        id: 'shortest',
        category: '⚡ Sessão Tiro Curto',
        winnerTitle: dnaData.shortestMovie.title,
        statBadge: `${dnaData.shortestMovie.runtime} min`,
        quote: 'Menor duração do ano — enxuto, direto ao ponto e sem enrolação.',
        movie: dnaData.shortestMovie,
        accentClass: 'border-cyan-400/50 bg-gradient-to-b from-cyan-950/55 via-zinc-950 to-black',
      });
    }

    if (dnaData.mostVotedEntry) {
      pushEnv({
        id: 'most_votes',
        category: '🌋 Fenômeno no IMDb',
        winnerTitle: dnaData.mostVotedEntry.movie.title,
        statBadge: `${dnaData.mostVotedEntry.votes.toLocaleString('pt-BR')} votos`,
        quote: 'O filme mais votado no IMDb em toda a sua temporada — fenômeno de massa.',
        movie: dnaData.mostVotedEntry.movie,
        accentClass: 'border-orange-400/50 bg-gradient-to-b from-orange-950/55 via-zinc-950 to-black',
      });
    }

    // Fileira 4: Lado Oculto, Academia & Bônus Criativos (Menos Votos + Academia + Estúdio/Quimera)
    if (dnaData.leastVotedEntry) {
      pushEnv({
        id: 'least_votes',
        category: '🕳️ Sussurro Invisível (IMDb)',
        winnerTitle: dnaData.leastVotedEntry.movie.title,
        statBadge: `${dnaData.leastVotedEntry.votes.toLocaleString('pt-BR')} votos`,
        quote: 'Menos votos no IMDb em todo o ano — quase ninguém no planeta catalogou isso!',
        movie: dnaData.leastVotedEntry.movie,
        accentClass: 'border-violet-400/50 bg-gradient-to-b from-violet-950/55 via-zinc-950 to-black',
      });
    }

    if (dnaData.oscarKingMovie) {
      pushEnv({
        id: 'oscar',
        category: '🏆 Imã da Academia',
        winnerTitle: dnaData.oscarKingMovie.title,
        statBadge:
          Number(dnaData.oscarKingMovie.oscar_wins) > 0
            ? `${dnaData.oscarKingMovie.oscar_wins} Oscars • ${dnaData.oscarKingMovie.oscar_nominations || dnaData.oscarKingMovie.oscar_wins} ind.`
            : `${dnaData.oscarKingMovie.oscar_nominations} indicações`,
        quote: 'O maior colecionador de estatuetas e holofotes do Oscar neste ano.',
        movie: dnaData.oscarKingMovie,
        accentClass: 'border-yellow-300/55 bg-gradient-to-b from-yellow-950/55 via-zinc-950 to-black',
      });
    }

    if (dnaData.topStudio) {
      pushEnv({
        id: 'studio',
        category: '🎥 Estúdio Residente',
        winnerTitle: dnaData.topStudio.name,
        statBadge: `${dnaData.topStudio.count} filmes • ⭐ ${dnaData.topStudio.avgRating.toFixed(2)}`,
        quote: 'O selo/produtora que mais carimbou o projetor da sua sala.',
        movie: dnaData.topStudio.movies[0],
        accentClass: 'border-fuchsia-400/50 bg-gradient-to-b from-fuchsia-950/50 via-zinc-950 to-black',
      });
    }

    // Backups criativos para fechar exatamente 12 envelopes (4 fileiras de 3) se algum dado opcional faltar
    if (dnaData.rewatchedEntry) {
      pushEnv({
        id: 'rewatch',
        category: '🔄 Obsessão em Dose Dupla',
        winnerTitle: dnaData.rewatchedEntry.movie.title,
        statBadge: `${dnaData.rewatchedEntry.sessions}x no ano`,
        quote: 'Tão marcante que voltou para a tela dentro do mesmo ano!',
        movie: dnaData.rewatchedEntry.movie,
        accentClass: 'border-pink-400/50 bg-gradient-to-b from-pink-950/50 via-zinc-950 to-black',
      });
    }

    if (dnaData.mostComplexEntry) {
      pushEnv({
        id: 'complex',
        category: '🧬 Quimera do Catálogo',
        winnerTitle: dnaData.mostComplexEntry.movie.title,
        statBadge: `${dnaData.mostComplexEntry.gCount} gêneros + ${dnaData.mostComplexEntry.tCount} tags`,
        quote: 'A obra mais híbrida e multifacetada cruzando temas e gêneros.',
        movie: dnaData.mostComplexEntry.movie,
        accentClass: 'border-lime-400/50 bg-gradient-to-b from-lime-950/50 via-zinc-950 to-black',
      });
    }

    if (dnaData.highestImdbEntry) {
      pushEnv({
        id: 'imdb_peak',
        category: '⭐ Consenso de Ouro IMDb',
        winnerTitle: dnaData.highestImdbEntry.title,
        statBadge: `IMDb ${Number(dnaData.highestImdbEntry.imdb_rating).toFixed(1)}`,
        quote: 'A maior nota global do público IMDb que cruzou o seu ano.',
        movie: dnaData.highestImdbEntry,
        accentClass: 'border-amber-300/50 bg-gradient-to-b from-amber-950/50 via-zinc-950 to-black',
      });
    }

    return list;
  }, [dnaData, selectedYear]);

  const [openedIds, setOpenedIds] = useState({});
  const [openingAll, setOpeningAll] = useState(false);
  const [selectedDecade, setSelectedDecade] = useState(
    dnaData?.favoriteDecade?.decadeNum ?? dnaData?.decades?.[0]?.decadeNum ?? null
  );
  const [shelfFormatMode, setShelfFormatMode] = useState('both'); // 'both' | 'cinema' | 'bluray'

  const timersRef = useRef([]);
  const runIdRef = useRef(0);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    clearTimers();
    runIdRef.current += 1;
    setOpenedIds({});
    setOpeningAll(false);
    setSelectedDecade(
      dnaData?.favoriteDecade?.decadeNum ?? dnaData?.decades?.[0]?.decadeNum ?? null
    );
    setShelfFormatMode('both');
  }, [clearTimers, dnaData, selectedYear]);

  const openSequentially = useCallback(() => {
    if (envelopes.length === 0) return;
    clearTimers();
    const myRun = ++runIdRef.current;
    if (soundEnabled && audioEngine) audioEngine.unlock();
    setOpenedIds({});
    setOpeningAll(true);

    envelopes.forEach((env, idx) => {
      const t = setTimeout(() => {
        if (runIdRef.current !== myRun) return;
        setOpenedIds((prev) => ({ ...prev, [env.id]: true }));
        if (soundEnabled && audioEngine) {
          if (idx === envelopes.length - 1) audioEngine.playFinale(false);
          else audioEngine.playGoldLock(0);
        }
        if (idx === envelopes.length - 1) {
          setOpeningAll(false);
          const notifyT = setTimeout(() => {
            if (runIdRef.current !== myRun) return;
            onCompleteRef.current?.();
          }, 1100);
          timersRef.current.push(notifyT);
        }
      }, 220 + idx * 450);
      timersRef.current.push(t);
    });
  }, [audioEngine, clearTimers, envelopes, soundEnabled]);

  useEffect(() => {
    if (autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        if (envelopes.length > 0) {
          openSequentially();
        } else {
          onCompleteRef.current?.();
        }
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, envelopes.length, openSequentially]);

  const openOne = useCallback(
    (id, idx) => {
      if (openingAll) return;
      setOpenedIds((prev) => {
        const nextVal = !prev[id];
        if (nextVal && soundEnabled && audioEngine) {
          audioEngine.unlock();
          audioEngine.playGoldLock(idx % 3);
        }
        return { ...prev, [id]: nextVal };
      });
    },
    [audioEngine, openingAll, soundEnabled]
  );

  const openAllInstant = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setOpeningAll(false);
    const next = {};
    envelopes.forEach((e) => {
      next[e.id] = true;
    });
    setOpenedIds(next);
    if (soundEnabled && audioEngine) {
      audioEngine.unlock();
      audioEngine.playFinale(false);
    }
  }, [audioEngine, clearTimers, envelopes, soundEnabled]);

  const resetCeremony = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setOpeningAll(false);
    setOpenedIds({});
  }, [clearTimers]);

  if (!dnaData || dnaData.totalMovies === 0) return null;

  const openedCount = envelopes.filter((e) => openedIds[e.id]).length;
  const allOpen = envelopes.length > 0 && openedCount === envelopes.length;

  const maxDecadeCount = Math.max(1, ...dnaData.decades.map((d) => d.count));
  const activeDecadeObj =
    dnaData.decades.find((d) => d.decadeNum === selectedDecade) || dnaData.favoriteDecade;

  const topPlatforms = dnaData.platforms.slice(0, 5);
  const { audio } = dnaData;
  const dubbedPct = audio.dubbedPct || 0;
  const subtitledPct = audio.subtitledPct || 0;

  let audioMoodLabel = '🎛️ Equilibrista da Cabine';
  let audioMoodNote = 'Alternou entre dublagem e áudio original conforme o clima do filme.';
  if (audio.audioTagged === 0) {
    audioMoodLabel = '🔇 Sem registros de áudio';
    audioMoodNote = 'Preencha o tipo de áudio nos filmes para analisar dublado vs. legendado.';
  } else if (subtitledPct >= 75) {
    audioMoodLabel = '🎭 Purista da Voz Original';
    audioMoodNote = 'Quase toda sessão manteve a atuação e sonoridade original com legendas.';
  } else if (dubbedPct >= 75) {
    audioMoodLabel = '🛋️ Mestre do Conforto Dublado';
    audioMoodNote = 'Imersão direta no idioma local para curtir a tela sem tirar os olhos da ação.';
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-500/35 bg-gradient-to-br from-[#160f05] via-zinc-950 to-[#090603] p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-400/45 bg-amber-500/15 text-[10px] font-black uppercase tracking-widest text-amber-200 mb-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>Ato IV • Cerimônia de Encerramento ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Envelopes Dourados, Máquina das Décadas & Cabine da Sessão
          </h3>
          <p className="text-xs text-zinc-400">
            Abra os {envelopes.length} envelopes premiados, viaje pelas décadas de lançamento e explore onde e como você assistiu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openSequentially}
            disabled={openingAll}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{openingAll ? 'Abrindo Envelopes...' : 'Abrir Envelopes'}</span>
          </button>

          {!allOpen && (
            <button
              type="button"
              onClick={openAllInstant}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Revelar Todos</span>
            </button>
          )}

          {openedCount > 0 && (
            <button
              type="button"
              onClick={resetCeremony}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Lacrar</span>
            </button>
          )}
        </div>
      </div>

      {/* PARTE 1: Grid de Envelopes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {envelopes.map((env, idx) => {
          const isOpen = Boolean(openedIds[env.id]);
          const posterUrl = env.movie ? resolvePosterUrl(env.movie.poster_url) : null;

          if (!isOpen) {
            return (
              <button
                key={env.id}
                type="button"
                onClick={() => openOne(env.id, idx)}
                className="group rounded-2xl border-2 border-dashed border-amber-500/35 bg-gradient-to-b from-amber-950/25 via-zinc-950 to-black hover:border-amber-400/70 p-5 flex flex-col items-center justify-center text-center gap-2.5 min-h-[186px] transition-all cursor-pointer"
              >
                <span className="text-[10.5px] font-black uppercase tracking-widest text-amber-300">
                  {env.category}
                </span>
                <div className="w-12 h-12 rounded-full border-2 border-amber-400/50 bg-amber-500/15 flex items-center justify-center text-amber-300 group-hover:scale-110 transition-transform shadow-inner">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-zinc-400">Envelope Lacrado</div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300/70">
                  Clique para abrir →
                </span>
              </button>
            );
          }

          return (
            <div
              key={env.id}
              onClick={() => openOne(env.id, idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openOne(env.id, idx);
                }
              }}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 shadow-xl cursor-pointer transition-all hover:-translate-y-0.5 ${env.accentClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-300 truncate">
                  {env.category}
                </span>
                <span className="text-[10px] font-mono text-zinc-300 bg-black/50 border border-white/10 px-2 py-0.5 rounded-full shrink-0">
                  {env.statBadge}
                </span>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-20 aspect-[2/3] rounded-xl overflow-hidden shrink-0 border border-amber-300/40 bg-zinc-900 shadow-lg">
                  {posterUrl ? (
                    <img src={posterUrl} alt={env.winnerTitle} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                      <Film className="w-5 h-5" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                  <h4 className="text-base font-black text-white leading-snug line-clamp-2 flex items-center gap-2">
                    {env.flagUrl && (
                      <img
                        src={env.flagUrl}
                        alt={env.winnerTitle}
                        className="w-6 h-4 rounded-sm object-cover border border-white/20 shrink-0"
                      />
                    )}
                    <span className="truncate">{env.winnerTitle}</span>
                  </h4>
                  {env.movie && env.winnerTitle !== env.movie.title && (
                    <div className="text-[11px] font-semibold text-amber-200 truncate">
                      Destaque: {env.movie.title}
                    </div>
                  )}
                  <p className="text-[11px] text-zinc-300 leading-snug">{env.quote}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PARTE 2: Máquina das Décadas + Onde Assistiu & Cabine Criativa de Áudio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Máquina das Décadas (mesmo estilo da imagem enviada, em destaque) */}
        <div className="lg:col-span-7 rounded-2xl border border-amber-400/25 bg-black/50 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>Máquina das Décadas • {selectedYear}</span>
              </span>
              {dnaData.spanYears > 0 && (
                <span className="px-2.5 py-0.5 rounded-full border border-amber-400/30 bg-amber-500/10 text-[10.5px] font-mono text-amber-200">
                  Salto de {dnaData.spanYears} anos
                </span>
              )}
            </div>

            {dnaData.decades.length > 0 ? (
              <div className="flex flex-col gap-2">
                {dnaData.decades.map((dec) => {
                  const widthPct = Math.max(10, Math.round((dec.count / maxDecadeCount) * 100));
                  const isActive = activeDecadeObj?.decadeNum === dec.decadeNum;
                  return (
                    <button
                      key={dec.decadeNum}
                      type="button"
                      onClick={() => setSelectedDecade(dec.decadeNum)}
                      className={`w-full text-left rounded-xl px-3 py-2 border transition-all cursor-pointer ${
                        isActive
                          ? 'border-amber-400/65 bg-amber-500/15 shadow-md shadow-amber-500/10'
                          : 'border-white/5 bg-zinc-900/65 hover:bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-black text-white">{dec.label}</span>
                        <span className="text-[11px] font-mono text-zinc-300">
                          {dec.count} {dec.count === 1 ? 'filme' : 'filmes'}
                          {dec.avgRating > 0 ? ` • ⭐ ${dec.avgRating.toFixed(1)}` : ''}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-500"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="h-40 rounded-xl border border-dashed border-zinc-800 flex items-center justify-center text-xs text-zinc-500">
                Sem datas de lançamento registradas em {selectedYear}.
              </div>
            )}
          </div>

          {/* Capas da Década Selecionada (retrato 2:3 inteiro) */}
          {activeDecadeObj && (
            <div className="pt-3 border-t border-white/10">
              <div className="text-[10.5px] font-mono uppercase tracking-wider text-zinc-400 mb-2">
                Filmes de {activeDecadeObj.label} ({activeDecadeObj.movies.length})
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
                {activeDecadeObj.movies.map((m) => {
                  const pUrl = resolvePosterUrl(m.poster_url);
                  return (
                    <div key={getMovieKey(m)} className="w-16 sm:w-[70px] shrink-0 flex flex-col gap-1">
                      <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden border border-white/15 bg-zinc-900 shadow-md">
                        {pUrl ? (
                          <img src={pUrl} alt={m.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-600">
                            <Film className="w-4 h-4" />
                          </div>
                        )}
                        {Number(m.user_rating) > 0 && (
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/85 text-[9px] font-mono font-black text-amber-300">
                            {Number(m.user_rating).toFixed(1)}
                          </span>
                        )}
                      </div>
                      <span className="text-[9.5px] text-zinc-300 truncate">{m.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Coluna Direita: Onde Assistiu (Telas) + Cabine de Áudio da Sessão */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Onde Você Assistiu — Bilheteria das Telas */}
          <div className="rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-[#061411] via-black/70 to-zinc-950 p-4 flex flex-col gap-3 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <MonitorPlay className="w-4 h-4" />
                <span>Onde Você Assistiu</span>
              </span>
              {dnaData.topPlatform && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-200">
                  Palco #1: {dnaData.topPlatform.name}
                </span>
              )}
            </div>

            {topPlatforms.length > 0 ? (
              <div className="flex flex-col gap-2">
                {topPlatforms.map((plat, idx) => {
                  const vis = resolvePlatformVisual(plat.name);
                  const barPct = Math.max(8, plat.pct);
                  return (
                    <div
                      key={plat.name}
                      className="rounded-xl border border-white/10 bg-zinc-900/75 px-3 py-2 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white flex items-center gap-1.5 truncate">
                          <span>{vis.emoji}</span>
                          <span className="truncate">{plat.name}</span>
                          {idx === 0 && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                              Principal
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[11px] text-zinc-300 shrink-0">
                          <strong className="text-white">{plat.count}</strong> ({plat.pct}%)
                          {plat.avgRating > 0 ? (
                            <span className="text-amber-300 ml-1.5">⭐ {plat.avgRating.toFixed(1)}</span>
                          ) : null}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${vis.barClass}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-zinc-500 py-4 text-center">
                Nenhuma plataforma registrada em {selectedYear}.
              </div>
            )}
          </div>

          {/* Áudio da Sessão — Mesa de Som & Ondas Criativa */}
          <div className="rounded-2xl border border-purple-400/30 bg-gradient-to-br from-[#120821] via-black/75 to-[#06131c] p-4 flex flex-col justify-between gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-purple-200 flex items-center gap-1.5">
                <Headphones className="w-4 h-4 text-purple-300" />
                <span>Cabine de Áudio da Sessão</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-cyan-300" />
                <span>{audio.audioTagged} sessões</span>
              </span>
            </div>

            {audio.audioTagged > 0 ? (
              <>
                {/* Visualizador Simétrico de Ondas Sonoras (Dublado vs Legendado) */}
                <div className="rounded-xl border border-white/10 bg-black/55 p-3 flex flex-col gap-2.5">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    {/* Ondas Dublado */}
                    <div className="flex items-end justify-end gap-1 h-10">
                      {WAVE_BARS_LEFT.map((h, i) => (
                        <div
                          key={`dl_${i}`}
                          style={{
                            height: `${Math.max(18, Math.round((h * Math.max(25, dubbedPct)) / 100))}%`,
                          }}
                          className="w-1.5 rounded-full bg-gradient-to-t from-purple-600 to-fuchsia-400 opacity-90"
                        />
                      ))}
                    </div>

                    <div className="px-2 py-1 rounded-full bg-zinc-900 border border-white/15 text-[9.5px] font-black font-mono text-zinc-300">
                      VS
                    </div>

                    {/* Ondas Legendado */}
                    <div className="flex items-end justify-start gap-1 h-10">
                      {WAVE_BARS_RIGHT.map((h, i) => (
                        <div
                          key={`sl_${i}`}
                          style={{
                            height: `${Math.max(18, Math.round((h * Math.max(25, subtitledPct)) / 100))}%`,
                          }}
                          className="w-1.5 rounded-full bg-gradient-to-t from-cyan-600 to-amber-300 opacity-90"
                        />
                      ))}
                    </div>
                  </div>

                  {/* Barra Divisória Dublado vs Legendado */}
                  <div className="w-full h-2.5 rounded-full bg-zinc-900 overflow-hidden flex border border-white/10">
                    <div
                      style={{ width: `${dubbedPct}%` }}
                      className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 transition-all duration-700"
                    />
                    <div
                      style={{ width: `${subtitledPct}%` }}
                      className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all duration-700"
                    />
                  </div>

                  {/* Placar com Nota Média por Modo */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-purple-400/25 bg-purple-500/10 px-2.5 py-2">
                      <div className="text-[10px] font-black uppercase text-purple-200 flex items-center justify-between">
                        <span>🗣️ Dublado</span>
                        <span className="font-mono">{dubbedPct}%</span>
                      </div>
                      <div className="text-[11px] font-mono text-zinc-200 mt-1 flex items-center justify-between">
                        <span>{audio.dubbedCount} filmes</span>
                        {audio.dubbedAvgRating > 0 && (
                          <span className="text-amber-300 font-bold">
                            ⭐ {audio.dubbedAvgRating.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-2">
                      <div className="text-[10px] font-black uppercase text-cyan-200 flex items-center justify-between">
                        <span>📝 Legendado</span>
                        <span className="font-mono">{subtitledPct}%</span>
                      </div>
                      <div className="text-[11px] font-mono text-zinc-200 mt-1 flex items-center justify-between">
                        <span>{audio.subtitledCount} filmes</span>
                        {audio.subtitledAvgRating > 0 && (
                          <span className="text-amber-300 font-bold">
                            ⭐ {audio.subtitledAvgRating.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Assinatura Criativa da Cabine */}
                <div className="rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-[11px]">
                  <div className="font-black text-white">{audioMoodLabel}</div>
                  <div className="text-zinc-400 leading-snug mt-0.5">{audioMoodNote}</div>
                </div>
              </>
            ) : (
              <div className="text-xs text-zinc-500 py-4 text-center">{audioMoodNote}</div>
            )}
          </div>
        </div>
      </div>

      {/* PARTE 3: Grande Prêmio Honorário (acende quando todos os envelopes estiverem abertos) */}
      <div
        className={`rounded-2xl border p-4 transition-all duration-700 flex flex-wrap items-center justify-between gap-3 ${
          allOpen
            ? 'border-amber-400/50 bg-gradient-to-r from-amber-950/50 via-zinc-950 to-amber-950/30 shadow-xl'
            : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl border border-amber-400/45 bg-amber-400/15 flex items-center justify-center text-2xl">
            {allOpen ? dnaData.passportTitle.emoji : <Sparkles className="w-5 h-5 text-zinc-500" />}
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
              Grande Prêmio Honorário • {selectedYear}
            </div>
            <div className="text-base font-black text-white">
              {allOpen ? dnaData.passportTitle.title : 'Abra todos os envelopes para o troféu final'}
            </div>
            {allOpen && <div className="text-xs text-zinc-300">{dnaData.passportTitle.subtitle}</div>}
          </div>
        </div>

        <div className="text-xs font-mono text-amber-200">
          {allOpen
            ? `🎬 ${dnaData.totalMovies} filmes • ⏱️ ${formatRuntime(dnaData.totalRuntimeMin)}`
            : `${openedCount}/${envelopes.length} abertos`}
        </div>
      </div>

      {/* PARTE 4: Estante Criativa — Sessões no Cinema & Coleção em Blu-ray */}
      <div className="pt-2 border-t border-white/10 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <span>🎟️ Telona & Alta Definição 💿</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Suas sessões especiais assistidas nas salas de Cinema e nos discos de Blu-ray em {selectedYear}.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'both', label: '✨ Lado a Lado' },
              { id: 'cinema', label: `🎟️ Cinema (${(dnaData.cinemaMovies || []).length})` },
              { id: 'bluray', label: `💿 Blu-ray (${(dnaData.blurayMovies || []).length})` },
            ].map((opt) => {
              const active = shelfFormatMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setShelfFormatMode(opt.id)}
                  className={`px-3 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-all ${
                    active
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`grid grid-cols-1 ${shelfFormatMode === 'both' ? 'lg:grid-cols-2' : ''} gap-4`}>
          {(shelfFormatMode === 'both' || shelfFormatMode === 'cinema') && (
            <TheaterFormatCabinet
              kind="cinema"
              movies={dnaData.cinemaMovies || []}
              expanded={shelfFormatMode === 'cinema'}
            />
          )}
          {(shelfFormatMode === 'both' || shelfFormatMode === 'bluray') && (
            <TheaterFormatCabinet
              kind="bluray"
              movies={dnaData.blurayMovies || []}
              expanded={shelfFormatMode === 'bluray'}
            />
          )}
        </div>
      </div>
    </section>
  );
}
