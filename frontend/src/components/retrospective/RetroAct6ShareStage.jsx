import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Camera,
  Check,
  Clock,
  Disc,
  Download,
  Film,
  Globe,
  Maximize2,
  Palette,
  Shuffle,
  Sparkles,
  Ticket,
  Wand2,
  X,
} from 'lucide-react';
import { resolvePosterUrl } from '../../utils/analyticsEngine';
import { resolveCountryFlag } from '../../utils/countryFlags';
import { getMovieKey, isUsaCountryName } from '../../utils/retrospectiveHelpers';
import { exportShareStoryPng } from '../../utils/retroShareExporter';

const TEMPLATE_CATEGORIES = [
  { id: 'classic', label: '🏆 Clássicos & Guilda (7)' },
  { id: 'countries', label: '🌍 Países (5)' },
  { id: 'years', label: '⏳ Anos (2)' },
  { id: 'media', label: '🎟️ Cinema & Blu-ray (4)' },
  { id: 'worst', label: '💀 Piores Filmes (3)' },
];

const SHARE_TEMPLATES = [
  // Clássicos & Guilda
  {
    id: 'holo',
    cat: 'classic',
    label: '🌈 Holo Eclético',
    desc: 'Pôster mais alto, fonte grande e títulos inteiros sem "..."',
  },
  {
    id: 'tickets',
    cat: 'classic',
    label: '🎟️ 5 Passes VIP',
    desc: 'Ingressos grandes com nomes completos em 2 linhas',
  },
  {
    id: 'rpgcard',
    cat: 'classic',
    label: '🛡️ Carta RPG Guilda',
    desc: 'Atributos + blocos inferiores empilhados bem maiores',
  },
  {
    id: 'harlequin',
    cat: 'classic',
    label: '🎭 Cartaz Arlequim',
    desc: 'Festival noir & ouro com 4 selos e barra RPG',
  },
  {
    id: 'filmstrip',
    cat: 'classic',
    label: '🎞️ Película 35mm',
    desc: 'Rolo analógico com 3 frames e notas grandes',
  },
  {
    id: 'duel',
    cat: 'classic',
    label: '⚔️ Céu vs Abismo',
    desc: 'Duelo partido entre melhor e pior nota do ano',
  },
  {
    id: 'brutalist',
    cat: 'classic',
    label: '⚡ Cartaz Tipográfico',
    desc: 'Número gigante + Top 3 neon amarelo e ciano',
  },
  // 3 Temáticos de Países
  {
    id: 'country_atlas',
    cat: 'countries',
    label: '🌍 Atlas Top 5 Países',
    desc: 'Ranking dos 5 países mais vistos com bandeiras e médias',
  },
  {
    id: 'country_passport',
    cat: 'countries',
    label: '🛂 Passaporte & Visto',
    desc: 'Carimbo oficial campeão (sem EUA) + países inéditos',
  },
  {
    id: 'country_world',
    cat: 'countries',
    label: '🗺️ EUA vs Mundo',
    desc: 'Placar Hollywood × Resto do Mundo + Top 3 estrangeiros',
  },
  {
    id: 'country_frontiers',
    cat: 'countries',
    label: '✈️ Rota 5 Fronteiras',
    desc: 'Novo • 5 países novos descobertos com bandeiras e filmes',
  },
  {
    id: 'country_treasures',
    cat: 'countries',
    label: '🧭 5 Tesouros Globais',
    desc: 'Novo • Pôsteres + bandeiras dos 5 países com nota',
  },
  // 2 Temáticos de Anos
  {
    id: 'year_treasures',
    cat: 'years',
    label: '🕰️ 5 Marcos do Tempo',
    desc: 'Novo • Pôsteres + anos de estreia em destaque com nota',
  },
  {
    id: 'year_timeline',
    cat: 'years',
    label: '🚀 Linha do Tempo: 5 Épocas',
    desc: 'Novo • Viagem cronológica pelos 5 anos selecionados',
  },
  // 4 Temáticos de Cinema & Blu-ray
  {
    id: 'cinema_ticket',
    cat: 'media',
    label: '🎟️ Bilhete VIP: Telona',
    desc: 'Ingresso perfurado com destaque #1 e sessões no Cinema',
  },
  {
    id: 'bluray_steelbook',
    cat: 'media',
    label: '💿 Steelbook Colecionador',
    desc: 'Caixinha metálica Blu-ray™ com disco + prateleira HD',
  },
  {
    id: 'cinema_vs_bluray',
    cat: 'media',
    label: '🍿 Telona × Blu-ray',
    desc: 'Duelo lado a lado comparando salas de Cinema e discos Blu-ray',
  },
  {
    id: 'cinema_marquee',
    cat: 'media',
    label: '📽️ Letreiro Em Cartaz',
    desc: 'Marquee luminoso retrô com sua programação Cinema + Blu-ray',
  },
  // 3 Temáticos de Piores Filmes
  {
    id: 'worst_wanted',
    cat: 'worst',
    label: '💀 Procurados: As Bombas',
    desc: 'Cartaz policial "Crime contra o Cinema" com Réu #1 a #5',
  },
  {
    id: 'worst_rotten',
    cat: 'worst',
    label: '🍅 Tribunal dos Podres',
    desc: 'Sua nota contra a nota do IMDb nos 3 piores do ano',
  },
  {
    id: 'worst_coffin',
    cat: 'worst',
    label: '⚰️ Obituário das Sessões',
    desc: 'Arquivo morto com minutos perdidos e os 5 piores',
  },
];

const TICKET_ACCENTS = [
  'bg-indigo-400 text-slate-950',
  'bg-violet-400 text-slate-950',
  'bg-purple-400 text-slate-950',
  'bg-yellow-300 text-slate-950',
  'bg-sky-400 text-slate-950',
];

const TICKET_ROTATIONS = ['-rotate-2', 'rotate-2', '-rotate-2', 'rotate-0', 'rotate-2'];

function StoryPosterImg({ url, title, className = '', round = false }) {
  const resolved = resolvePosterUrl(url);
  if (resolved) {
    return (
      <img
        src={resolved}
        alt={title || 'Filme'}
        className={`${className} ${round ? 'rounded-full' : ''} object-cover`}
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={`${className} ${round ? 'rounded-full' : ''} bg-zinc-800 flex items-center justify-center text-amber-300 font-black`}
    >
      <Film className="w-5 h-5" />
    </div>
  );
}

function StoryFlagBadge({ isoOrName, className = 'w-7 h-5' }) {
  const flag = resolveCountryFlag(isoOrName, 'w80');
  if (flag.flagUrl) {
    return (
      <img
        src={flag.flagUrl}
        alt={isoOrName || 'País'}
        className={`${className} object-cover rounded border border-white/20 shrink-0`}
        loading="lazy"
      />
    );
  }
  return (
    <span
      className={`${className} rounded bg-slate-800 border border-white/15 flex items-center justify-center text-[10px] font-mono font-bold text-sky-300 shrink-0`}
    >
      {flag.fallbackIcon}
    </span>
  );
}

/* 1. HOLO ECLÉTICO (Pôster mais alto, fonte maior, sem cortar título) */
function HoloEclecticCard({ data }) {
  return (
    <div className="relative w-full h-full bg-[#09090b] px-3.5 py-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div
        className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 w-[115%] h-[52%] rounded-full blur-2xl opacity-75"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.8) 0%, rgba(16,185,129,0.55) 42%, rgba(249,115,22,0.45) 75%, transparent 100%)',
        }}
      />

      <div className="relative z-10 text-center text-[9.5px] font-mono font-black uppercase tracking-widest text-white/85">
        RETROSPECTIVA {data.year}
      </div>

      {/* Pôster subido mais acima */}
      <div className="relative z-10 flex flex-col items-center">
        <StoryPosterImg
          url={data.heroPosterUrl}
          title={data.heroTitle}
          className="w-[40%] aspect-[2/3] rounded-xl shadow-[0_14px_35px_rgba(0,0,0,0.8)] border border-white/25"
        />
        <div className="mt-1.5 text-center text-[11px] font-black text-white leading-tight px-1 break-words">
          {data.heroTitle} • <span className="text-amber-300 font-mono">★ {data.heroRatingStr}</span>
        </div>
      </div>

      {/* Colunas sem "..." (quebra natural) */}
      <div className="relative z-10 grid grid-cols-2 gap-2.5 text-[#fed7aa]">
        <div>
          <div className="text-[9px] font-black opacity-85 mb-1">DIRETORES TOP 5</div>
          <div className="flex flex-col gap-1">
            {data.topDirectorsList.slice(0, 5).map((dir, i) => (
              <div key={i} className="text-[10.5px] font-black leading-[1.15] flex items-start gap-1">
                <span className="text-rose-400 font-mono shrink-0">{i + 1}</span>
                <span className="break-words">{dir}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[9px] font-black opacity-85 mb-1">FILMES FAVORITOS</div>
          <div className="flex flex-col gap-1">
            {data.topMoviesList.slice(0, 5).map((mov, i) => (
              <div key={i} className="text-[10.5px] font-black leading-[1.15] flex items-start gap-1">
                <span className="text-rose-400 font-mono shrink-0">{i + 1}</span>
                <span className="break-words">{mov}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-2 gap-2.5 text-[#fda486] pt-1.5 border-t border-white/10">
        <div>
          <div className="text-[8.5px] font-extrabold opacity-80">MINUTOS ASSISTIDOS</div>
          <div className="text-2xl font-black leading-none">{data.totalMinutesStr}</div>
          <div className="text-[10px] font-mono font-bold text-amber-300 mt-0.5">
            ★ {data.avgRatingStr} • {data.totalMovies} filmes
          </div>
        </div>
        <div>
          <div className="text-[8.5px] font-extrabold opacity-80">GÊNERO FAVORITO</div>
          <div className="text-sm font-black leading-tight break-words">{data.topGenreLabel}</div>
          <div className="text-[8.5px] font-mono text-right text-zinc-400 mt-1.5">CINEGUILD • {data.year}</div>
        </div>
      </div>
    </div>
  );
}

/* 2. PASSES VIP (Sem "..." nos nomes) */
function VipTicketsCard({ data }) {
  const list = (data.topMoviesRaw || []).slice(0, 5);
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#25225c] via-[#131129] to-zinc-950 p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center pt-0.5">
        <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-indigo-200">
          TOP 5 • RETROSPECTIVA {data.year}
        </div>
        <h4 className="text-sm font-black text-white tracking-tight">
          {data.rankingMode === 'worst' ? 'AS 5 BOMBAS DO ANO' : 'OS 5 GIGANTES DO ANO'}
        </h4>
      </div>

      <div className="flex flex-col gap-2 my-0.5">
        <div className="grid grid-cols-2 gap-2 px-0.5">
          {list.slice(0, 2).map((m, idx) => (
            <div
              key={idx}
              className={`relative rounded-2xl bg-zinc-950 border border-white/20 p-2 pr-4 flex flex-col justify-between shadow-2xl ${TICKET_ROTATIONS[idx]}`}
            >
              <div
                className={`absolute top-1.5 bottom-1.5 right-1 w-3 rounded-lg flex items-center justify-center ${TICKET_ACCENTS[idx]}`}
              >
                <span className="text-[6.5px] font-black font-mono uppercase [writing-mode:vertical-rl]">
                  #{idx + 1} • {data.year}
                </span>
              </div>
              <StoryPosterImg
                url={m.poster_url}
                title={m.title}
                className="w-full aspect-[2/2.25] rounded-lg border border-white/15"
              />
              <div className="min-w-0 pt-1">
                <div className="text-[10px] font-black text-white leading-[1.12] break-words">
                  {m.title}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono font-black text-yellow-300 mt-0.5">
                  <span>★ {m.user_rating ? Number(m.user_rating).toFixed(1) : '—'}</span>
                  <span className="text-[8px] text-zinc-400">{m.release_year || ''}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {list.slice(2, 5).map((m, i) => {
            const idx = i + 2;
            return (
              <div
                key={idx}
                className={`relative rounded-xl bg-zinc-950 border border-white/20 p-1.5 pr-3.5 flex flex-col justify-between shadow-xl ${TICKET_ROTATIONS[idx]}`}
              >
                <div
                  className={`absolute top-1 bottom-1 right-1 w-2.5 rounded flex items-center justify-center ${TICKET_ACCENTS[idx]}`}
                >
                  <span className="text-[5.5px] font-black font-mono [writing-mode:vertical-rl]">
                    #{idx + 1}
                  </span>
                </div>
                <StoryPosterImg
                  url={m.poster_url}
                  title={m.title}
                  className="w-full aspect-[2/2.25] rounded-md border border-white/10"
                />
                <div className="min-w-0 pt-1">
                  <div className="text-[8.5px] font-black text-white leading-[1.12] break-words">
                    {m.title}
                  </div>
                  <div className="text-[9px] font-mono font-black text-yellow-300 mt-0.5">
                    ★ {m.user_rating ? Number(m.user_rating).toFixed(1) : '—'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-indigo-400/35 bg-white/5 px-2.5 py-2 text-center">
        <div className="text-[10.5px] font-black font-mono text-indigo-100">
          {data.totalMovies} FILMES • {data.totalHoursStr} • ★ {data.avgRatingStr}
        </div>
      </div>
    </div>
  );
}

/* 3. CARTA RPG DA GUILDA (Parte inferior empilhada 1 embaixo do outro!) */
function GuildRpgCardPreview({ data }) {
  const stats = [
    { label: '🎬 SESSÕES', val: `${data.totalMovies} filmes`, pct: Math.min(100, data.totalMovies), bar: 'bg-sky-400' },
    { label: '⏱️ MARATONA', val: data.totalHoursStr, pct: Math.min(100, Math.round(data.totalMinutes / 90)), bar: 'bg-amber-400' },
    { label: '⚖️ MÉDIA', val: `★ ${data.avgRatingStr}`, pct: Math.min(100, data.avgRatingNum * 10), bar: 'bg-emerald-400' },
    { label: '🌍 PAÍSES', val: `${data.countriesCount} países`, pct: Math.min(100, Math.round((data.countriesCount / 30) * 100)), bar: 'bg-pink-400' },
  ];

  const stackedArsenal = data.isGuildEra
    ? [
        { k: '⚡ XP NO ANO', v: `+${data.xpYearStr} XP`, cls: 'text-cyan-300' },
        { k: '🪙 OURO OBTIDO', v: `+${data.goldYearStr} 🪙`, cls: 'text-amber-300' },
        { k: '🏆 TROFÉUS', v: `${data.trophiesTotal} 🏆`, cls: 'text-sky-300' },
        { k: '🃏 CARTAS & FIG.', v: `${data.cardsCompleted}🃏 • ${data.walkStarsCount}🌟`, cls: 'text-pink-300' },
      ]
    : [
        { k: '⏳ DÉCADA TOP', v: data.favoriteDecadeLabel, cls: 'text-purple-300' },
        { k: '🌍 PAÍS #2', v: data.passportCountryName, cls: 'text-sky-300' },
        { k: '🎭 GÊNERO #1', v: data.topGenreLabel, cls: 'text-emerald-300' },
        { k: '⏱️ MINUTOS', v: `${data.totalMinutesStr}m`, cls: 'text-amber-300' },
      ];

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#041f1a] via-[#070b12] to-[#181004] p-2.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="flex-1 rounded-[20px] border-2 border-emerald-400/80 p-2.5 flex flex-col justify-between bg-[#070b12]/90">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[8.5px] font-mono font-black text-emerald-300">🛡️ CARTA LENDÁRIA • {data.year}</span>
            <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-zinc-950 text-[9.5px] font-mono font-black">
              {data.isGuildEra ? `NV. ${data.level}` : data.year}
            </span>
          </div>
          <h4 className="text-xs font-black text-white break-words leading-tight mt-0.5">
            {data.isGuildEra ? data.levelTitle : 'Guardião da Sétima Arte'}
          </h4>
        </div>

        <div className="rounded-xl border border-emerald-400/50 bg-slate-900/90 p-2 flex items-center gap-2">
          <StoryPosterImg url={data.heroPosterUrl} title={data.heroTitle} className="w-11 aspect-[2/3] rounded-md shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[7.5px] font-mono font-black text-emerald-300">FILME ESTRELA</div>
            <div className="text-[11px] font-black text-white leading-tight break-words">{data.heroTitle}</div>
            <div className="text-sm font-black font-mono text-yellow-300 leading-tight">★ {data.heroRatingStr}</div>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          {stats.map((st) => (
            <div key={st.label}>
              <div className="flex items-center justify-between text-[8.5px] font-mono font-black">
                <span className="text-zinc-300">{st.label}</span>
                <span className="text-white">{st.val}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div style={{ width: `${Math.max(12, st.pct)}%` }} className={`h-full rounded-full ${st.bar}`} />
              </div>
            </div>
          ))}
        </div>

        {/* Arsenal empilhado 1 embaixo do outro */}
        <div className="flex flex-col gap-1.5">
          {stackedArsenal.map((row) => (
            <div
              key={row.k}
              className="rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-2"
            >
              <span className="text-[8.5px] font-mono font-bold text-zinc-300">{row.k}</span>
              <span className={`text-xs font-black ${row.cls}`}>{row.v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 4. CARTAZ DO ARLEQUIM */
function HarlequinPosterCard({ data }) {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#160d02] via-[#070709] to-[#12081e] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="flex-1 rounded-[20px] border-2 border-amber-400/50 bg-zinc-950/80 p-3 flex flex-col justify-between relative overflow-hidden">
        <div className="text-center text-[9.5px] font-mono font-black uppercase tracking-widest text-amber-400">
          🎭 CARTAZ DO ARLEQUIM • {data.year}
        </div>

        <div className="flex flex-col items-center my-0.5">
          <div className="p-1 rounded-2xl border-2 border-amber-400 bg-zinc-900 shadow-[0_0_28px_rgba(251,191,36,0.3)] w-[45%]">
            <StoryPosterImg url={data.heroPosterUrl} title={data.heroTitle} className="w-full aspect-[2/3] rounded-xl" />
          </div>
          <div className="-mt-2.5 px-3 py-1 rounded-2xl bg-amber-400 text-zinc-950 text-[10px] font-black text-center max-w-[95%] leading-tight shadow-lg break-words">
            👑 {data.heroTitle} • ★ {data.heroRatingStr}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-xl border border-white/15 bg-zinc-900/90 p-2">
            <div className="text-[7.5px] font-mono font-black text-sky-400">🌍 PASSAPORTE #2</div>
            <div className="text-[11px] font-black text-white leading-tight break-words">{data.passportCountryName}</div>
          </div>
          <div className="rounded-xl border border-white/15 bg-zinc-900/90 p-2">
            <div className="text-[7.5px] font-mono font-black text-purple-400">⏳ DÉCADA</div>
            <div className="text-[11px] font-black text-white leading-tight break-words">{data.favoriteDecadeLabel}</div>
          </div>
          <div className="rounded-xl border border-white/15 bg-zinc-900/90 p-2">
            <div className="text-[7.5px] font-mono font-black text-emerald-400">🎬 DIRETOR #1</div>
            <div className="text-[11px] font-black text-white leading-tight break-words">{data.topDirectorName}</div>
          </div>
          {data.showWorst && data.worstTitle ? (
            <div className="rounded-xl border border-rose-400/35 bg-rose-950/40 p-2">
              <div className="text-[7.5px] font-mono font-black text-rose-400">💀 PIOR BOMBA</div>
              <div className="text-[10.5px] font-black text-white leading-tight break-words">
                {data.worstTitle} ({data.worstRatingStr})
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-white/15 bg-zinc-900/90 p-2">
              <div className="text-[7.5px] font-mono font-black text-amber-400">🎭 GÊNERO #1</div>
              <div className="text-[11px] font-black text-white leading-tight break-words">{data.topGenreLabel}</div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-amber-400/45 bg-amber-500/15 p-2 text-center">
          <div className="text-[11px] font-black font-mono text-amber-200">
            {data.totalMovies} FILMES • {data.totalMinutesStr}m • ★ {data.avgRatingStr}
          </div>
          <div className="text-[9px] font-black text-zinc-100 mt-0.5 leading-tight break-words">
            {data.showGuild && data.isGuildEra
              ? `🛡️ Nv.${data.level} • +${data.xpYearStr} XP • +${data.goldYearStr} 🪙 • ${data.trophiesTotal} 🏆`
              : `📍 ${data.topPlatformLabel} • ${data.audioSummary}`}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 5. PELÍCULA 35MM ANALÓGICA */
function FilmStrip35mmCard({ data }) {
  const list = (data.topMoviesRaw || []).slice(0, 3);
  return (
    <div className="relative w-full h-full bg-[#090806] px-6 py-3 flex flex-col justify-between overflow-hidden select-none text-white">
      {[0, 1].map((side) => (
        <div
          key={side}
          className={`pointer-events-none absolute top-0 bottom-0 ${side === 0 ? 'left-1' : 'right-1'} w-3.5 flex flex-col justify-around py-2`}
        >
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="w-2.5 h-3.5 rounded-sm bg-black border border-amber-500/30 mx-auto" />
          ))}
        </div>
      ))}

      <div className="text-center">
        <div className="text-[8.5px] font-mono font-black text-amber-400 tracking-widest">
          KODAK CINEGUILD 35MM • {data.year}
        </div>
        <h4 className="text-base font-black text-white tracking-tight">ROLO DO ANO</h4>
      </div>

      <div className="flex flex-col gap-2 my-1">
        {list.map((m, i) => (
          <div key={i} className="rounded-xl border border-amber-500/40 bg-[#14110c] p-2 flex items-center gap-2.5 shadow-lg">
            <StoryPosterImg url={m.poster_url} title={m.title} className="w-12 h-[72px] rounded-md shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[8px] font-mono font-black text-amber-400">
                FRAME 0{i + 1}A • {m.release_year || data.year}
              </div>
              <div className="text-[11px] font-black text-white leading-tight break-words">{m.title}</div>
              <div className="text-base font-black font-mono text-yellow-300 leading-tight">
                ★ {m.user_rating ? Number(m.user_rating).toFixed(1) : '—'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border-2 border-amber-500 bg-[#1f180e] p-2.5 text-center">
        <div className="text-[8px] font-mono font-black text-amber-300">RESUMO DA PROJEÇÃO</div>
        <div className="text-lg font-black text-white leading-tight">{data.totalMovies} FILMES</div>
        <div className="text-[10.5px] font-mono font-black text-amber-200">
          {data.totalMinutesStr} MIN • MÉDIA ★ {data.avgRatingStr}
        </div>
      </div>
    </div>
  );
}

/* 6. CÉU VS ABISMO */
function HeavenVsAbyssCard({ data }) {
  const best = data.bestMovie || {};
  const isWorstMode = Boolean(data.showWorst && data.worstMovie);
  const botMovie = isWorstMode ? data.worstMovie : data.topMoviesRaw[1] || best;

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none text-white bg-zinc-950">
      <div className="flex-1 bg-gradient-to-b from-amber-950/75 via-zinc-950 to-zinc-950 p-4 flex flex-col justify-center">
        <div className="text-center text-[9.5px] font-mono font-black text-amber-400 mb-2">
          👑 O CÉU DE {data.year}
        </div>
        <div className="flex items-center gap-3">
          <StoryPosterImg
            url={best.poster_url || data.heroPosterUrl}
            title={best.title || data.heroTitle}
            className="w-24 aspect-[2/3] rounded-xl border border-amber-400/50 shadow-xl shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-4xl font-black font-mono text-yellow-300 leading-none">
              {best.user_rating ? Number(best.user_rating).toFixed(1) : data.heroRatingStr}
            </div>
            <div className="text-xs font-black text-white leading-tight mt-1 break-words">
              {best.title || data.heroTitle}
            </div>
            <div className="text-[10px] text-amber-200 mt-1">{best.release_year || data.topGenreLabel}</div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-center -my-4">
        <div className="px-4 py-1.5 rounded-full bg-zinc-950 border-2 border-zinc-200 text-[10.5px] font-mono font-black text-white shadow-2xl">
          {data.gapPoints > 0 ? `⚡ ABISMO DE ${data.gapPoints.toFixed(1)} PTS` : '⚡ DUELO DO ANO'}
        </div>
      </div>

      <div className="flex-1 bg-gradient-to-t from-rose-950/75 via-zinc-950 to-zinc-950 p-4 flex flex-col justify-center border-t border-white/15">
        <div className={`text-center text-[9.5px] font-mono font-black mb-2 ${isWorstMode ? 'text-rose-400' : 'text-sky-400'}`}>
          {isWorstMode ? `💀 O ABISMO DE ${data.year}` : `🥈 VICE-CAMPEÃO DE ${data.year}`}
        </div>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 text-right">
            <div className={`text-4xl font-black font-mono leading-none ${isWorstMode ? 'text-rose-400' : 'text-sky-300'}`}>
              {botMovie?.user_rating !== undefined ? Number(botMovie.user_rating).toFixed(1) : '—'}
            </div>
            <div className="text-xs font-black text-white leading-tight mt-1 break-words">
              {botMovie?.title || '—'}
            </div>
            <div className="text-[10px] text-zinc-400 mt-1">
              {data.totalMovies} filmes • ★ {data.avgRatingStr}
            </div>
          </div>
          <StoryPosterImg
            url={botMovie?.poster_url}
            title={botMovie?.title}
            className="w-24 aspect-[2/3] rounded-xl border border-rose-400/50 shadow-xl shrink-0"
          />
        </div>
      </div>
    </div>
  );
}

/* 7. CARTAZ TIPOGRÁFICO BRUTALISTA */
function NeonBrutalistCard({ data }) {
  const list = (data.topMoviesRaw || []).slice(0, 3);
  return (
    <div className="relative w-full h-full bg-[#050505] p-3.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="rounded-lg bg-yellow-400 text-black px-2.5 py-1 text-[10px] font-mono font-black tracking-tight">
        EDIÇÃO {data.year} // ARQUIVO FINAL
      </div>

      <div className="flex items-center justify-between gap-2 my-1">
        <div className="min-w-0 flex-1">
          <div className="text-6xl font-black text-yellow-400 leading-none tracking-tighter">{data.totalMovies}</div>
          <div className="text-lg font-black text-white leading-none">FILMES</div>
          <div className="text-[10px] font-mono font-black text-cyan-300 mt-1">
            {data.totalHoursStr.toUpperCase()} • ★ {data.avgRatingStr}
          </div>
        </div>
        <StoryPosterImg url={data.heroPosterUrl} title={data.heroTitle} className="w-24 aspect-[2/3] rounded-lg border-2 border-yellow-400 shrink-0" />
      </div>

      <div className="flex flex-col gap-1.5">
        {list.map((m, i) => (
          <div key={i} className={`rounded-xl bg-zinc-900/90 border p-1.5 flex items-center gap-2 ${i === 0 ? 'border-yellow-400' : 'border-zinc-800'}`}>
            <StoryPosterImg url={m.poster_url} title={m.title} className="w-8 h-11 rounded shrink-0" />
            <div className="min-w-0 flex-1">
              <div className={`text-[8.5px] font-mono font-black ${i === 0 ? 'text-yellow-400' : 'text-cyan-300'}`}>#0{i + 1}</div>
              <div className="text-[11px] font-black text-white leading-tight break-words">{m.title}</div>
            </div>
            <span className="text-xs font-mono font-black text-yellow-300 shrink-0">
              ★ {m.user_rating ? Number(m.user_rating).toFixed(1) : '—'}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-cyan-400/60 bg-cyan-950/40 p-2">
          <div className="text-[8px] font-mono font-black text-cyan-300">DIRETOR #1</div>
          <div className="text-[11px] font-black text-white leading-tight break-words">{data.topDirectorName}</div>
        </div>
        <div className="rounded-xl border border-fuchsia-400/60 bg-fuchsia-950/40 p-2">
          <div className="text-[8px] font-mono font-black text-fuchsia-300">GÊNERO #1</div>
          <div className="text-[11px] font-black text-white leading-tight break-words">{data.topGenreLabel}</div>
        </div>
      </div>
    </div>
  );
}

/* 8. PAÍS TEMÁTICO 1: ATLAS TOP 5 PAÍSES */
function CountryAtlasCard({ data }) {
  const usingCustom = Boolean(data.hasCustomCountryPick);
  const list = usingCustom
    ? (data.selectedCountryCards || []).slice(0, 5)
    : (data.topCountriesList || []).slice(0, 5);
  const maxCnt = Math.max(1, ...list.map((c) => c.count || 1));

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#0c2742] via-[#071222] to-[#04060d] p-3.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[9.5px] font-mono font-black text-sky-400">🌍 ATLAS CINEMATOGRÁFICO • {data.year}</div>
        <div className="text-3xl font-black text-white leading-none mt-0.5">{data.countriesCount} PAÍSES</div>
        <div className="text-[8.5px] font-bold text-sky-200 uppercase">
          {usingCustom ? 'Seleção personalizada' : 'Origens únicas no ano'}
        </div>
      </div>

      {list.length > 0 ? (
        <div className="flex flex-col gap-1.5 my-1">
          {list.map((c, idx) => (
            <div
              key={c.name}
              className={`rounded-xl border p-2 flex items-center gap-2.5 bg-slate-900/80 ${
                idx === 0 ? 'border-sky-400' : 'border-white/10'
              }`}
            >
              <StoryFlagBadge isoOrName={c.iso || c.name} className="w-8 h-5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black text-white break-words">
                    #{idx + 1} {c.name}
                  </span>
                  <span className="text-[10.5px] font-mono font-black text-yellow-300 shrink-0">
                    {c.count || 1} {(c.count || 1) === 1 ? 'filme' : 'filmes'}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 mt-1 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(12, Math.round(((c.count || 1) / maxCnt) * 100))}%` }}
                    className={`h-full rounded-full ${idx === 0 ? 'bg-sky-400' : 'bg-emerald-400'}`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-sky-400/35 bg-slate-900/50 p-6 text-center text-[11px] text-sky-200">
          Escolha de 1 a 5 países no painel ao lado para exibir aqui.
        </div>
      )}

      <div className="rounded-xl border border-amber-400/50 bg-[#081b2e] p-2 flex items-center gap-2.5">
        <StoryPosterImg
          url={data.passportTopMoviePoster || data.heroPosterUrl}
          title={data.passportTopMovieTitle || data.heroTitle}
          className="w-10 h-14 rounded shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[8px] font-mono font-black text-amber-300">🏆 CAMPEÃO SEM EUA</div>
          <div className="text-xs font-black text-white leading-tight">{data.passportCountryName}</div>
          <div className="text-[9.5px] text-sky-200 leading-tight break-words">
            {data.passportTopMovieTitle || data.heroTitle}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 9. PAÍS TEMÁTICO 2: PASSAPORTE & VISTO */
function CountryPassportCard({ data }) {
  const customStamp =
    data.hasCustomCountryPick && data.selectedCountryCards?.length > 0
      ? data.selectedCountryCards[0]
      : null;
  const stampName = customStamp?.name || data.passportCountryName;
  const stampIso = customStamp?.iso || data.passportCountryIso || stampName;
  const stampCount = customStamp?.count || data.passportCountryCount;
  const stampMovie = customStamp?.movieTitle || data.passportTopMovieTitle || data.heroTitle;
  const stampPoster = customStamp?.posterUrl || data.passportTopMoviePoster || data.heroPosterUrl;

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#07142b] via-[#0b1e3d] to-[#040a16] p-2.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="flex-1 rounded-[20px] border-2 border-yellow-500/80 bg-[#060e1e]/90 p-3 flex flex-col justify-between">
        <div className="text-center">
          <div className="text-[8px] font-mono font-black text-yellow-400 tracking-wider">
            PASSAPORTE CINEMATOGRÁFICO • VISTO ANUAL
          </div>
          <div className="text-base font-black text-white">EXPEDIÇÃO {data.year}</div>
        </div>

        <div className="rounded-xl border border-sky-400/50 bg-[#0f2547] p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <StoryFlagBadge isoOrName={stampIso} className="w-12 h-8" />
            <div className="min-w-0 flex-1">
              <div className="text-[7.5px] font-mono font-black text-sky-300">
                {customStamp ? 'CARIMBO SELECIONADO' : 'CARIMBO CAMPEÃO (S/ EUA)'}
              </div>
              <div className="text-sm font-black text-white leading-tight break-words">{stampName}</div>
            </div>
          </div>
          <div className="text-[10px] font-mono font-black text-yellow-300">
            {stampCount} {stampCount === 1 ? 'SESSÃO' : 'SESSÕES'} • {stampMovie}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-yellow-500/40 bg-[#0b1830] p-2">
            <div className="text-[7.5px] font-mono font-black text-yellow-400">🌍 INÉDITOS</div>
            <div className="text-2xl font-black text-white leading-tight">{data.newCountriesCount || data.countriesCount}</div>
            <div className="text-[8.5px] text-sky-200">de {data.countriesCount} países</div>
          </div>
          <div className="rounded-xl border border-sky-400/40 bg-[#0b1830] p-2">
            <div className="text-[7.5px] font-mono font-black text-sky-300">⏳ SALTO</div>
            <div className="text-2xl font-black text-white leading-tight">{data.spanYears}a</div>
            <div className="text-[8.5px] font-mono text-slate-300">
              {data.oldestMovieYear || '?'} → {data.newestMovieYear || data.year}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/15 bg-[#071021] p-2 flex items-center gap-2.5">
          <StoryPosterImg
            url={stampPoster}
            title={stampMovie}
            className="w-12 h-[72px] rounded-lg shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[8px] font-mono font-black text-yellow-400">DESTINO DE HONRA</div>
            <div className="text-[11px] font-black text-white leading-tight break-words">
              {stampMovie}
            </div>
            <div className="text-[9px] text-emerald-300 mt-0.5 font-bold">
              {data.favoriteDecadeLabel} • {data.topPlatformLabel}
            </div>
          </div>
        </div>

        <div className="text-center text-[8.5px] font-mono font-black text-yellow-400">
          {data.totalMovies} FILMES • ★ {data.avgRatingStr}
        </div>
      </div>
    </div>
  );
}

/* 10. PAÍS TEMÁTICO 3: HOLLYWOOD VS CINEMA MUNDIAL */
function CountryWorldSplitCard({ data }) {
  const customCards =
    data.hasCustomCountryPick && data.selectedCountryCards?.length > 0
      ? data.selectedCountryCards.slice(0, 3).map((c) => ({
          title: c.movieTitle || c.name,
          posterUrl: c.posterUrl,
          ratingStr: c.ratingStr || '—',
          countryName: c.name,
          countryIso: c.iso || c.name,
        }))
      : null;
  const intl = customCards || (data.topIntlMovies || []).slice(0, 3);

  return (
    <div className="relative w-full h-full bg-[#07090e] p-3.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[9px] font-mono font-black text-emerald-400">🗺️ DUELO GLOBAL • {data.year}</div>
        <h4 className="text-sm font-black text-white">EUA vs CINEMA MUNDIAL</h4>
      </div>

      <div className="rounded-xl border border-emerald-400/35 bg-slate-900 p-2.5">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-2xl font-black text-rose-400 leading-none">{data.usaPct}%</div>
            <div className="text-[8.5px] font-mono font-black text-rose-200 mt-0.5 flex items-center gap-1">
              <StoryFlagBadge isoOrName="us" className="w-4 h-3" />
              <span>EUA ({data.usaCount})</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-emerald-400 leading-none">{data.worldPct}%</div>
            <div className="text-[8.5px] font-mono font-black text-emerald-200 mt-0.5">🌍 MUNDO ({data.worldCount})</div>
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-emerald-400 overflow-hidden mt-2">
          <div style={{ width: `${data.usaPct}%` }} className="h-full bg-rose-500" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="text-[8.5px] font-mono font-black text-sky-400">
          {customCards ? '🏆 SELEÇÃO MUNDIAL ESCOLHIDA' : '🏆 TOP 3 OBRAS FORA DOS EUA'}
        </div>
        {intl.length > 0 ? (
          intl.map((entry, idx) => (
            <div key={idx} className="rounded-xl border border-sky-400/30 bg-slate-900/90 p-2 flex items-center gap-2">
              <StoryPosterImg url={entry.posterUrl} title={entry.title} className="w-9 h-[54px] rounded shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <StoryFlagBadge isoOrName={entry.countryIso || entry.countryName} className="w-5 h-3.5" />
                    <span className="text-[9px] font-mono font-bold text-sky-300 truncate">{entry.countryName}</span>
                  </div>
                  <span className="text-[10.5px] font-mono font-black text-yellow-300 shrink-0">★ {entry.ratingStr}</span>
                </div>
                <div className="text-[10.5px] font-black text-white leading-tight break-words mt-0.5">{entry.title}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-[10px] text-zinc-500">
            Todos os filmes desta temporada foram dos EUA.
          </div>
        )}
      </div>

      <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 p-2 text-center">
        <div className="text-[8px] font-mono font-black text-emerald-300">CABINE DE ÁUDIO</div>
        <div className="text-[11px] font-black text-white mt-0.5">
          🎙️ {data.dubbedPct}% Dublado • 📝 {data.subtitledPct}% Legendado
        </div>
      </div>
    </div>
  );
}

/* 11. PIORES TEMÁTICO 1: PROCURADOS — FICHA CRIMINAL DAS BOMBAS */
function WorstWantedCard({ data }) {
  const worstList = data.worstAll || [];
  const p1 = worstList[0] || {};
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#1f0409] via-[#090708] to-[#18050b] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="rounded-lg bg-yellow-400 text-zinc-950 px-2 py-1 text-center text-[9.5px] font-mono font-black">
        ⚠️ PROCURADO: CRIME CONTRA O CINEMA ({data.year})
      </div>

      <div className="rounded-xl border-2 border-rose-500 bg-[#14080c] p-2.5 flex items-center gap-2.5">
        <StoryPosterImg url={p1.poster_url} title={p1.title} className="w-16 h-24 rounded-lg shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-[8.5px] font-mono font-black text-rose-400">💀 RÉU #1 • DADO 1 SUPREMO</div>
          <div className="text-3xl font-black font-mono text-rose-500 leading-none">
            {p1.user_rating !== undefined ? Number(p1.user_rating).toFixed(1) : '—'}
          </div>
          <div className="text-[11px] font-black text-white leading-tight break-words mt-0.5">{p1.title || '—'}</div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="text-[8.5px] font-mono font-black text-amber-400">DOSSIÊ DOS CÚMPLICES</div>
        {worstList.slice(1, 5).map((m, idx) => (
          <div key={idx} className="rounded-xl border border-rose-500/35 bg-zinc-900/80 px-2.5 py-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-mono font-black text-rose-400 shrink-0">#{idx + 2}</span>
              <span className="text-[10.5px] font-black text-white leading-tight break-words">{m.title}</span>
            </div>
            <span className="text-xs font-mono font-black text-rose-500 shrink-0">
              {m.user_rating !== undefined ? Number(m.user_rating).toFixed(1) : '—'}
            </span>
          </div>
        ))}
      </div>

      <div className="rounded-lg bg-rose-600 text-white py-1.5 px-2 text-center text-[9.5px] font-mono font-black">
        ⏱️ {data.bottom5RuntimeStr} PERDIDOS NAS 5 PIORES
      </div>
    </div>
  );
}

/* 12. PIORES TEMÁTICO 2: TRIBUNAL DOS PODRES */
function WorstRottenCourtCard({ data }) {
  const worst3 = (data.worstAll || []).slice(0, 3);
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#071c0e] via-[#090a0d] to-[#260611] p-3.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[9px] font-mono font-black text-lime-400">🍅 TRIBUNAL DOS PODRES • {data.year}</div>
        <h4 className="text-base font-black text-white leading-tight">BOMBAS TÓXICAS</h4>
        <div className="text-[8.5px] text-lime-200">Sua sentença contra a nota do IMDb</div>
      </div>

      <div className="flex flex-col gap-2 my-1">
        {worst3.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl border p-2 flex items-center gap-2.5 bg-[#0f1410] ${
              idx === 0 ? 'border-lime-400' : 'border-zinc-700'
            }`}
          >
            <StoryPosterImg url={m.poster_url} title={m.title} className="w-11 h-16 rounded-md shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[10.5px] font-black text-white leading-tight break-words">{m.title}</div>
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                <div className="rounded bg-[#3f0b17] border border-rose-400/50 px-1.5 py-0.5">
                  <div className="text-[7px] font-mono text-rose-200">VOCÊ</div>
                  <div className="text-xs font-mono font-black text-white">
                    {m.user_rating !== undefined ? Number(m.user_rating).toFixed(1) : '—'}
                  </div>
                </div>
                <div className="rounded bg-slate-800 border border-yellow-400/50 px-1.5 py-0.5">
                  <div className="text-[7px] font-mono text-yellow-200">IMDb</div>
                  <div className="text-xs font-mono font-black text-white">
                    {Number(m.imdb_rating) > 0 ? Number(m.imdb_rating).toFixed(1) : 'N/A'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-lime-400 bg-[#1a2e05] p-2 text-center">
        <div className="text-[10.5px] font-black text-lime-200">
          {data.lowRatedCount > 0 ? `${data.lowRatedCount} FILMES COM NOTA ≤ 5.0` : '3 MAIORES DECEPÇÕES'}
        </div>
        <div className="text-[9px] font-mono font-bold text-white">
          {data.lowRatedRuntimeStr || data.bottom5RuntimeStr} de tempo testado
        </div>
      </div>
    </div>
  );
}

/* 13. PIORES TEMÁTICO 3: OBITUÁRIO DAS SESSÕES */
function WorstCoffinCard({ data }) {
  const stamps = ['DADO 1 SUPREMO', 'BOMBA TÓXICA', 'REPROVADO', 'DECEPÇÃO', 'TEMPO PERDIDO'];
  const worst5 = (data.worstAll || []).slice(0, 5);
  const best = data.bestMovie || {};

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#14050a] via-[#070608] to-zinc-950 p-2.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="flex-1 rounded-[20px] border border-rose-500/45 bg-[#0a080c]/90 p-3 flex flex-col justify-between">
        <div className="text-center">
          <div className="text-[9px] font-mono font-black text-rose-400">⚰️ ARQUIVO MORTO • {data.year}</div>
          <div className="text-2xl font-black text-white leading-none mt-0.5">
            {data.lowRatedRuntimeStr || data.bottom5RuntimeStr}
          </div>
          <div className="text-[8.5px] font-bold text-rose-200">QUE NUNCA MAIS VOLTAM NA VIDA</div>
        </div>

        <div className="flex flex-col gap-1 my-1">
          {worst5.map((m, idx) => (
            <div key={idx} className="rounded-lg border border-white/10 bg-[#141118] px-2 py-1 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[7.5px] font-mono font-black text-rose-400">💀 {stamps[idx] || 'BOMBA'}</div>
                <div className="text-[10px] font-black text-white leading-tight break-words">{m.title}</div>
              </div>
              <span className="text-xs font-mono font-black text-rose-500 shrink-0">
                {m.user_rating !== undefined ? Number(m.user_rating).toFixed(1) : '—'}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-emerald-400/50 bg-[#0c231a] p-2 flex items-center gap-2">
          <StoryPosterImg url={best.poster_url || data.heroPosterUrl} title={best.title || data.heroTitle} className="w-9 h-13 rounded shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[7.5px] font-mono font-black text-emerald-300">🛡️ SOBREVIVENTE QUE SALVOU</div>
            <div className="text-[10.5px] font-black text-white leading-tight break-words">{best.title || data.heroTitle}</div>
            <div className="text-[10px] font-mono font-black text-yellow-300">
              ★ {best.user_rating ? Number(best.user_rating).toFixed(1) : data.heroRatingStr}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 14. NOVO PAÍS 4: ROTA DAS 5 FRONTEIRAS */
function CountryFrontiersCard({ data }) {
  const cards = (data.selectedCountryCards || []).slice(0, 5);
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#04121c] via-[#031d19] to-[#05080d] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[9px] font-mono font-black text-emerald-400">
          ✈️ ROTA DAS 5 FRONTEIRAS • {data.year}
        </div>
        <div className="text-xl font-black text-white leading-tight">
          {data.newCountriesCount > 0 ? `${data.newCountriesCount} NOVOS PAÍSES` : `${data.countriesCount} PAÍSES NO ANO`}
        </div>
      </div>

      {cards.length > 0 ? (
        <div className="relative flex flex-col gap-1.5 my-1">
          {cards.map((c, idx) => (
            <div key={c.name} className="flex items-center gap-2">
              <div
                className={`w-6 h-6 rounded-full text-[9.5px] font-mono font-black flex items-center justify-center shrink-0 text-black ${
                  c.isNew ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
              >
                0{idx + 1}
              </div>
              <div
                className={`flex-1 rounded-xl border p-2 bg-[#0a181d]/90 flex flex-col gap-0.5 ${
                  c.isNew ? 'border-emerald-400/70' : 'border-sky-400/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <StoryFlagBadge isoOrName={c.iso || c.name} className="w-6 h-4" />
                    <span className="text-[11px] font-black text-white leading-tight break-words">{c.name}</span>
                  </div>
                  <span className="text-[9px] font-mono font-black text-yellow-300 shrink-0">
                    {c.ratingStr && c.ratingStr !== '—'
                      ? `★ ${c.ratingStr}`
                      : c.isNew
                      ? '🆕 NOVO'
                      : `${c.count || 1}x`}
                  </span>
                </div>
                {c.movieTitle && (
                  <div className="text-[9.5px] text-emerald-200 leading-tight break-words">
                    🎬 {c.movieTitle}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-emerald-400/35 bg-[#0a181d]/60 p-6 text-center text-[11px] text-emerald-200">
          Escolha de 1 a 5 países no painel ao lado para traçar sua rota.
        </div>
      )}

      <div className="rounded-xl border border-emerald-400/50 bg-[#06261d] p-2 text-center text-[9.5px] font-mono font-black text-yellow-300">
        {data.newCountriesCount > 0
          ? `${data.newCountriesCount} NOVOS TERRITÓRIOS • ${data.countriesCount} PAÍSES TOTAIS`
          : `${data.countriesCount} PAÍSES • MÉDIA ★ ${data.avgRatingStr}`}
      </div>
    </div>
  );
}

/* 15. PAÍS 5: 5 TESOUROS GLOBAIS (Com NOTA em vez de XP!) */
function CountryTreasuresCard({ data }) {
  const cards = (data.selectedCountryCards || []).slice(0, 5);
  const c0 = cards[0];

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#140f04] via-[#08090e] to-[#041221] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[8.5px] font-mono font-black text-amber-400">
          🧭 5 TESOUROS GLOBAIS • {data.year}
        </div>
        <div className="text-xs font-black text-white leading-tight break-words">
          {data.hasCustomCountryPick ? 'MINHA SELEÇÃO MUNDIAL' : '5 NOVOS TERRITÓRIOS & FILMES'}
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-400/40 bg-[#120e07]/70 p-6 text-center text-[11px] text-amber-200 my-auto">
          Escolha de 1 a 5 países no painel ao lado para preencher os tesouros.
        </div>
      ) : (
        <>
          {c0 && (
            <div className="rounded-xl border-2 border-amber-400/80 bg-[#120e07] p-2 flex items-center gap-2.5">
              <div className="relative shrink-0">
                <StoryPosterImg url={c0.posterUrl} title={c0.movieTitle || c0.name} className="w-12 h-[72px] rounded-lg" />
                <StoryFlagBadge isoOrName={c0.iso || c0.name} className="w-6 h-4 absolute -bottom-1 -right-1 shadow" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[8.5px] font-mono font-black text-amber-300">
                  🏺 TESOURO #1{c0.ratingStr && c0.ratingStr !== '—' ? ` • ★ ${c0.ratingStr}` : ''}
                </div>
                <div className="text-xs font-black text-white leading-tight break-words">{c0.name}</div>
                <div className="text-[9.5px] text-amber-100 leading-tight break-words mt-0.5">
                  {c0.movieTitle || 'Obra desbravadora'}
                </div>
              </div>
            </div>
          )}

          {cards.length > 1 && (
            <div className="grid grid-cols-2 gap-1.5 my-0.5">
              {cards.slice(1, 5).map((c, idx) => (
                <div
                  key={c.name}
                  className={`rounded-xl border p-1.5 bg-[#0d111a] flex flex-col gap-1 ${
                    c.isNew ? 'border-amber-400/45' : 'border-sky-400/35'
                  }`}
                >
                  <div className="flex items-start gap-1.5">
                    <StoryPosterImg url={c.posterUrl} title={c.movieTitle || c.name} className="w-9 h-[52px] rounded shrink-0" />
                    <div className="min-w-0 flex-1">
                      <StoryFlagBadge isoOrName={c.iso || c.name} className="w-6 h-4" />
                      <div className="text-[8px] font-mono font-black text-sky-300 mt-0.5">#0{idx + 2}</div>
                      <div className="text-[9.5px] font-mono font-black text-yellow-300">
                        {c.ratingStr && c.ratingStr !== '—' ? `★ ${c.ratingStr}` : `${c.count || 1}x`}
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] font-black text-white leading-tight break-words">{c.name}</div>
                  <div className="text-[8.5px] text-zinc-300 leading-tight break-words">{c.movieTitle || 'Registrado'}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <div className="rounded-lg border border-amber-400/45 bg-[#171207] py-1 px-2 text-center text-[9px] font-mono font-black text-amber-200">
        {data.countriesCount} PAÍSES • {data.totalMovies} FILMES • ★ {data.avgRatingStr}
      </div>
    </div>
  );
}

/* 16. NOVO ANO 1: 5 MARCOS DO TEMPO */
function YearTreasuresCard({ data }) {
  const cards = (data.selectedYearCards || []).slice(0, 5);
  const y0 = cards[0];

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#071226] via-[#090910] to-[#160b24] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[8.5px] font-mono font-black text-cyan-400">
          🕰️ 5 MARCOS DO TEMPO • {data.year}
        </div>
        <div className="text-xs font-black text-white leading-tight break-words">
          {data.hasCustomYearPick ? 'MINHA MÁQUINA DO TEMPO' : '5 ANOS DO CINEMA DESBRAVADOS'}
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-cyan-400/40 bg-[#091526]/70 p-6 text-center text-[11px] text-cyan-200 my-auto">
          Escolha de 1 a 5 anos no painel ao lado para exibir aqui.
        </div>
      ) : (
        <>
          {y0 && (
            <div className="rounded-xl border-2 border-cyan-400/80 bg-[#091526] p-2 flex items-center gap-2.5">
              <StoryPosterImg url={y0.posterUrl} title={y0.movieTitle || String(y0.year)} className="w-12 h-[72px] rounded-lg shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[8.5px] font-mono font-black text-cyan-300">
                  ⏳ MARCO #1 ({y0.decade}){y0.ratingStr && y0.ratingStr !== '—' ? ` • ★ ${y0.ratingStr}` : ''}
                </div>
                <div className="text-xl font-black font-mono text-white leading-none">{y0.year}</div>
                <div className="text-[9.5px] text-cyan-100 leading-tight break-words mt-0.5">
                  {y0.movieTitle || `Sessão de ${y0.year}`}
                </div>
              </div>
            </div>
          )}

          {cards.length > 1 && (
            <div className="grid grid-cols-2 gap-1.5 my-0.5">
              {cards.slice(1, 5).map((yr, idx) => (
                <div
                  key={yr.year}
                  className={`rounded-xl border p-1.5 bg-[#0c101d] flex flex-col gap-1 ${
                    yr.isNew ? 'border-cyan-400/50' : 'border-purple-400/35'
                  }`}
                >
                  <div className="flex items-start gap-1.5">
                    <StoryPosterImg url={yr.posterUrl} title={yr.movieTitle || String(yr.year)} className="w-9 h-[52px] rounded shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[7.5px] font-mono text-cyan-300">#0{idx + 2} • {yr.decade}</div>
                      <div className="text-sm font-black font-mono text-white leading-none">{yr.year}</div>
                      <div className="text-[9.5px] font-mono font-black text-yellow-300 mt-0.5">
                        {yr.ratingStr && yr.ratingStr !== '—' ? `★ ${yr.ratingStr}` : `${yr.count || 1}x`}
                      </div>
                    </div>
                  </div>
                  <div className="text-[8.5px] text-zinc-200 leading-tight break-words">
                    {yr.movieTitle || `Ano ${yr.year}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <div className="rounded-lg border border-cyan-400/45 bg-[#091526] py-1 px-2 text-center text-[9px] font-mono font-black text-cyan-200">
        SALTO DE {data.spanYears} ANOS • {data.totalMovies} FILMES • ★ {data.avgRatingStr}
      </div>
    </div>
  );
}

/* 17. NOVO ANO 2: LINHA DO TEMPO — 5 ÉPOCAS */
function YearTimelineCard({ data }) {
  const cards = [...(data.selectedYearCards || []).slice(0, 5)].sort((a, b) => a.year - b.year);
  const firstY = cards[0]?.year || data.oldestMovieYear || data.year;
  const lastY = cards[cards.length - 1]?.year || data.newestMovieYear || data.year;
  const customSpan = Math.max(0, Number(lastY) - Number(firstY));

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#100821] via-[#070a18] to-[#04050a] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[9px] font-mono font-black text-purple-300">🚀 LINHA DO TEMPO • {data.year}</div>
        <div className="text-lg font-black font-mono text-white leading-tight">
          {firstY} → {lastY}
        </div>
      </div>

      {cards.length > 0 ? (
        <div className="flex flex-col gap-1.5 my-1">
          {cards.map((yr) => (
            <div key={yr.year} className="flex items-center gap-2">
              <div
                className={`px-1.5 py-1 rounded-full text-[9px] font-mono font-black shrink-0 text-black ${
                  yr.isNew ? 'bg-purple-400' : 'bg-sky-400'
                }`}
              >
                {yr.year}
              </div>
              <div className="flex-1 rounded-xl border border-purple-400/45 bg-[#110c20]/90 p-1.5 flex items-center gap-2">
                <StoryPosterImg url={yr.posterUrl} title={yr.movieTitle || String(yr.year)} className="w-7 h-10 rounded shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[8px] font-mono font-bold text-purple-300">
                      {yr.decade}{yr.isNew ? ' • 🆕' : ''}
                    </span>
                    <span className="text-[9px] font-mono font-black text-yellow-300">
                      {yr.ratingStr && yr.ratingStr !== '—' ? `★ ${yr.ratingStr}` : ''}
                    </span>
                  </div>
                  <div className="text-[10px] font-black text-white leading-tight break-words">
                    {yr.movieTitle || `Obra de ${yr.year}`}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-purple-400/35 bg-[#110c20]/70 p-6 text-center text-[11px] text-purple-200">
          Escolha de 1 a 5 anos no painel ao lado para montar a linha do tempo.
        </div>
      )}

      <div className="rounded-xl border border-purple-400/50 bg-[#190c2e] p-2 text-center text-[9.5px] font-mono font-black text-yellow-300">
        SALTO DE {customSpan || data.spanYears} ANOS ENTRE ESSAS SESSÕES
      </div>
    </div>
  );
}

/* 18. BILHETE VIP: TELONA (Ingresso de Cinema Perfurado) */
function CinemaTicketCard({ data }) {
  const cards = (data.cinemaCards || []).slice(0, 5);
  const hero = cards[0];

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#2a060e] via-[#0b0608] to-[#1c1003] p-2.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="relative flex-1 rounded-[20px] border-2 border-amber-400 bg-[#110a0c] p-2.5 flex flex-col justify-between overflow-hidden">
        {/* Picotes semicirculares estilo cupom de bilheteria */}
        <span className="pointer-events-none absolute -left-2.5 bottom-12 w-5 h-5 rounded-full bg-[#150809] border-r-2 border-amber-400/70" />
        <span className="pointer-events-none absolute -right-2.5 bottom-12 w-5 h-5 rounded-full bg-[#150809] border-l-2 border-amber-400/70" />

        <div>
          <div className="rounded-lg bg-rose-700 px-2 py-1 text-center text-[8px] font-mono font-black text-yellow-200 tracking-wider">
            🎟️ INGRESSO VIP TELONA • {data.year}
          </div>
          <div className="text-center text-sm font-black text-white mt-1 leading-tight">
            {data.cinemaCount} {data.cinemaCount === 1 ? 'SESSÃO NO CINEMA' : 'SESSÕES NO CINEMA'}
          </div>
        </div>

        {cards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-amber-400/40 bg-black/40 p-4 text-center text-[10.5px] text-amber-200 my-auto">
            Nenhuma sessão no Cinema selecionada para esta temporada.
          </div>
        ) : (
          <>
            {hero && (
              <div className="rounded-xl border border-amber-400/75 bg-[#1b0f11] p-2 flex items-center gap-2">
                <StoryPosterImg url={hero.posterUrl} title={hero.title} className="w-11 h-[66px] rounded-lg shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[8px] font-mono font-black text-amber-300">
                    👑 SALA #1 • {hero.ratingStr && hero.ratingStr !== '—' ? `★ ${hero.ratingStr}` : 'TELONA'}
                  </div>
                  <div className="text-[11px] font-black text-white leading-tight break-words">{hero.title}</div>
                  <div className="text-[8.5px] font-mono text-rose-200 mt-0.5 truncate">
                    {[hero.releaseYear, hero.audioType, hero.runtime ? `${hero.runtime}m` : null]
                      .filter(Boolean)
                      .join(' • ') || 'Exibição em Cinema'}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1 my-0.5">
              {cards.slice(1, 5).map((m, idx) => (
                <div
                  key={`${m.title}-${idx}`}
                  className="rounded-lg border border-amber-400/25 bg-[#161116] px-2 py-1 flex items-center gap-2"
                >
                  <StoryPosterImg url={m.posterUrl} title={m.title} className="w-6 h-9 rounded shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[7.5px] font-mono font-bold text-amber-300">
                      SALA 0{idx + 2}{m.releaseYear ? ` • ${m.releaseYear}` : ''}
                    </div>
                    <div className="text-[9.5px] font-black text-white leading-tight break-words">{m.title}</div>
                  </div>
                  <span className="text-[9.5px] font-mono font-black text-yellow-300 shrink-0">
                    {m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : '🎟️'}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="pt-1.5 border-t-2 border-dashed border-amber-400/45 text-center">
          <div className="text-[9px] font-mono font-black text-amber-200">
            {data.cinemaHoursStr} NA POLTRONA • ★ {data.cinemaAvgStr}
          </div>
          <div className="text-[7.5px] font-mono text-rose-300/90 mt-0.5">
            CINEGUILD BILHETERIA • ADMIT ONE
          </div>
        </div>
      </div>
    </div>
  );
}

/* 19. STEELBOOK COLECIONADOR BLU-RAY */
function BluraySteelbookCard({ data }) {
  const cards = (data.blurayCards || []).slice(0, 5);
  const hero = cards[0];

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#041432] via-[#070b15] to-[#041b29] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div>
        <div className="rounded-lg bg-sky-600 border border-sky-300/70 px-2 py-1 text-center text-[8px] font-mono font-black text-white tracking-wider shadow">
          💿 BLU-RAY DISC™ • COLECIONADOR {data.year}
        </div>
        <div className="text-center text-xs font-black text-sky-100 mt-1 leading-tight">
          {data.blurayCount} {data.blurayCount === 1 ? 'DISCO EM ALTA DEFINIÇÃO' : 'DISCOS EM ALTA DEFINIÇÃO'}
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-sky-400/40 bg-[#071426]/70 p-5 text-center text-[10.5px] text-sky-200 my-auto">
          Nenhum disco Blu-ray selecionado para esta temporada.
        </div>
      ) : (
        <>
          {hero && (
            <div className="relative rounded-xl border-2 border-sky-400/80 bg-[#071426] p-2 flex items-center gap-2.5 overflow-hidden">
              <div className="relative shrink-0 pr-3">
                <div
                  className="absolute top-1.5 right-0 w-14 h-14 rounded-full border border-white/40 opacity-90"
                  style={{
                    background:
                      'radial-gradient(circle, #071426 18%, #38bdf8 34%, #bae6fd 60%, #0284c7 85%, #e0f2fe 100%)',
                  }}
                />
                <StoryPosterImg
                  url={hero.posterUrl}
                  title={hero.title}
                  className="relative z-10 w-11 h-[66px] rounded-md border border-sky-300/60"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[8px] font-mono font-black text-sky-300">
                  💎 STEELBOOK #1 • {hero.ratingStr && hero.ratingStr !== '—' ? `★ ${hero.ratingStr}` : 'HD'}
                </div>
                <div className="text-[11px] font-black text-white leading-tight break-words">{hero.title}</div>
                <div className="text-[8.5px] font-mono text-sky-200 mt-0.5 truncate">
                  {[hero.releaseYear, hero.audioType, hero.runtime ? `${hero.runtime}m` : null]
                    .filter(Boolean)
                    .join(' • ') || 'Alta Definição'}
                </div>
              </div>
            </div>
          )}

          {cards.length > 1 && (
            <div className="grid grid-cols-2 gap-1.5 my-0.5">
              {cards.slice(1, 5).map((m, idx) => (
                <div
                  key={`${m.title}-${idx}`}
                  className="rounded-xl border border-sky-400/40 bg-[#091122] overflow-hidden flex flex-col"
                >
                  <div className="bg-sky-600 px-1.5 py-0.5 flex items-center justify-between text-[7px] font-mono font-black">
                    <span>💿 BD #0{idx + 2}</span>
                    <span className="text-yellow-300">
                      {m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : 'HD'}
                    </span>
                  </div>
                  <div className="p-1.5 flex items-center gap-1.5">
                    <StoryPosterImg url={m.posterUrl} title={m.title} className="w-7 h-10 rounded shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[7.5px] font-mono text-sky-300">{m.releaseYear || 'HD'}</div>
                      <div className="text-[8.5px] font-black text-white leading-tight break-words">{m.title}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <div className="rounded-lg border border-sky-400/50 bg-[#061a33] py-1.5 px-2 text-center text-[8.5px] font-mono font-black text-sky-200">
        {data.blurayHoursStr} EM BLU-RAY • MÉDIA ★ {data.blurayAvgStr}
      </div>
    </div>
  );
}

/* 20. DUELO: TELONA (CINEMA) × BLU-RAY DISC */
function CinemaVsBlurayCard({ data }) {
  const cCount = Number(data.cinemaCount || 0);
  const bCount = Number(data.blurayCount || 0);
  const sum = Math.max(1, cCount + bCount);
  const cPct = Math.round((cCount / sum) * 100);
  const cinemaList = (data.cinemaCards || []).slice(0, 3);
  const blurayList = (data.blurayCards || []).slice(0, 3);

  return (
    <div className="relative w-full h-full bg-[#07080e] p-3 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="text-center">
        <div className="text-[8.5px] font-mono font-black text-amber-400">🍿 SESSÃO DUPLA • {data.year}</div>
        <div className="text-xs font-black text-white">TELONA (CINEMA) × BLU-RAY</div>
      </div>

      <div className="rounded-xl border border-white/15 bg-[#10121d] p-2">
        <div className="flex items-end justify-between text-xs font-mono font-black">
          <div className="text-amber-300">
            🎟️ {cCount} <span className="text-[8.5px] text-amber-100">★ {data.cinemaAvgStr}</span>
          </div>
          <div className="text-sky-300">
            <span className="text-[8.5px] text-sky-100">★ {data.blurayAvgStr}</span> {bCount} 💿
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-sky-500 overflow-hidden mt-1.5">
          <div style={{ width: `${cPct}%` }} className="h-full bg-amber-400" />
        </div>
      </div>

      <div className="rounded-xl border border-amber-400/50 bg-[#1b0c0a] p-2 flex flex-col gap-1">
        <div className="text-[8px] font-mono font-black text-amber-300">🎟️ DESTAQUES NO CINEMA</div>
        {cinemaList.length > 0 ? (
          cinemaList.map((m, idx) => (
            <div key={`${m.title}-${idx}`} className="flex items-center gap-1.5 bg-black/45 rounded-lg p-1">
              <StoryPosterImg url={m.posterUrl} title={m.title} className="w-6 h-8 rounded shrink-0" />
              <div className="min-w-0 flex-1 text-[9px] font-black text-white leading-tight break-words">{m.title}</div>
              <span className="text-[9px] font-mono font-black text-yellow-300 shrink-0">
                {m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : ''}
              </span>
            </div>
          ))
        ) : (
          <div className="text-[9px] text-zinc-400 py-1 text-center">Sem sessões de Cinema</div>
        )}
      </div>

      <div className="rounded-xl border border-sky-400/50 bg-[#071326] p-2 flex flex-col gap-1">
        <div className="text-[8px] font-mono font-black text-sky-300">💿 DESTAQUES EM BLU-RAY</div>
        {blurayList.length > 0 ? (
          blurayList.map((m, idx) => (
            <div key={`${m.title}-${idx}`} className="flex items-center gap-1.5 bg-black/45 rounded-lg p-1">
              <StoryPosterImg url={m.posterUrl} title={m.title} className="w-6 h-8 rounded shrink-0" />
              <div className="min-w-0 flex-1 text-[9px] font-black text-white leading-tight break-words">{m.title}</div>
              <span className="text-[9px] font-mono font-black text-yellow-300 shrink-0">
                {m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : ''}
              </span>
            </div>
          ))
        ) : (
          <div className="text-[9px] text-zinc-400 py-1 text-center">Sem discos Blu-ray</div>
        )}
      </div>

      <div className="rounded-lg border border-amber-400/35 bg-[#141522] py-1 px-2 text-center text-[8.5px] font-mono font-black text-zinc-200">
        {cCount + bCount} SESSÕES ESPECIAIS • ★ {data.avgRatingStr}
      </div>
    </div>
  );
}

/* 21. LETREIRO LUMINOSO EM CARTAZ (Mix Selecionável) */
function CinemaMarqueeCard({ data }) {
  const cards = (data.selectedMediaCards || []).slice(0, 5);

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#1e050a] via-[#09070b] to-[#140814] p-2.5 flex flex-col justify-between overflow-hidden select-none text-white">
      <div className="flex-1 rounded-[20px] border-[3px] border-dotted border-amber-300/90 bg-[#0c080e]/95 p-2.5 flex flex-col justify-between">
        <div className="text-center">
          <div className="text-[8px] font-mono font-black text-amber-300 tracking-widest">
            📽️ LETREIRO EM CARTAZ • {data.year}
          </div>
          <div className="text-xs font-black text-white leading-tight">
            {data.hasCustomMediaPick ? 'PROGRAMAÇÃO ESPECIAL' : 'TELONA & ALTA DEFINIÇÃO'}
          </div>
        </div>

        {cards.length > 0 ? (
          <div className="flex flex-col gap-1.5 my-1">
            {cards.map((m, idx) => {
              const isBd = m.mediaKind === 'bluray';
              return (
                <div
                  key={`${m.mediaKind}-${m.title}-${idx}`}
                  className={`rounded-xl border p-1.5 flex items-center gap-2 ${
                    isBd ? 'border-sky-400/55 bg-[#081326]' : 'border-amber-400/55 bg-[#1b0d10]'
                  }`}
                >
                  <StoryPosterImg url={m.posterUrl} title={m.title} className="w-7 h-10 rounded shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[7.5px] font-mono font-black ${isBd ? 'text-sky-300' : 'text-amber-300'}`}>
                        {isBd ? '💿 BLU-RAY' : '🎟️ CINEMA'} • #0{idx + 1}
                      </span>
                      <span className="text-[9px] font-mono font-black text-yellow-300">
                        {m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : ''}
                      </span>
                    </div>
                    <div className="text-[9.5px] font-black text-white leading-tight break-words">{m.title}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-amber-400/40 bg-black/40 p-5 text-center text-[10.5px] text-amber-200 my-auto">
            Selecione de 1 a 5 filmes de Cinema ou Blu-ray no painel ao lado.
          </div>
        )}

        <div className="rounded-lg border border-amber-400/50 bg-[#1a1004] py-1 px-2 text-center text-[8.5px] font-mono font-black text-amber-200">
          🎟️ {data.cinemaCount} CINEMA • 💿 {data.blurayCount} BLU-RAY
        </div>
      </div>
    </div>
  );
}

function renderTemplateCard(templateId, shareData) {
  switch (templateId) {
    case 'tickets':
      return <VipTicketsCard data={shareData} />;
    case 'rpgcard':
      return <GuildRpgCardPreview data={shareData} />;
    case 'harlequin':
      return <HarlequinPosterCard data={shareData} />;
    case 'filmstrip':
      return <FilmStrip35mmCard data={shareData} />;
    case 'duel':
      return <HeavenVsAbyssCard data={shareData} />;
    case 'brutalist':
      return <NeonBrutalistCard data={shareData} />;
    case 'country_atlas':
      return <CountryAtlasCard data={shareData} />;
    case 'country_passport':
      return <CountryPassportCard data={shareData} />;
    case 'country_world':
      return <CountryWorldSplitCard data={shareData} />;
    case 'country_frontiers':
      return <CountryFrontiersCard data={shareData} />;
    case 'country_treasures':
      return <CountryTreasuresCard data={shareData} />;
    case 'year_treasures':
      return <YearTreasuresCard data={shareData} />;
    case 'year_timeline':
      return <YearTimelineCard data={shareData} />;
    case 'cinema_ticket':
      return <CinemaTicketCard data={shareData} />;
    case 'bluray_steelbook':
      return <BluraySteelbookCard data={shareData} />;
    case 'cinema_vs_bluray':
      return <CinemaVsBlurayCard data={shareData} />;
    case 'cinema_marquee':
      return <CinemaMarqueeCard data={shareData} />;
    case 'worst_wanted':
      return <WorstWantedCard data={shareData} />;
    case 'worst_rotten':
      return <WorstRottenCourtCard data={shareData} />;
    case 'worst_coffin':
      return <WorstCoffinCard data={shareData} />;
    case 'holo':
    default:
      return <HoloEclecticCard data={shareData} />;
  }
}

function normalizeSlotMovie(raw, fallbackByTitle = null) {
  if (!raw) return null;
  const title = String(raw.title || raw.movieTitle || '').trim();
  if (!title) return null;
  const lookup = fallbackByTitle?.get(title.toLowerCase()) || null;
  const rawRating = raw.user_rating ?? raw.rating ?? lookup?.user_rating;
  const ratingNum = Number(rawRating || 0);
  const posterUrl = resolvePosterUrl(raw.poster_url || raw.posterUrl || lookup?.poster_url) || null;
  return {
    title,
    posterUrl,
    ratingNum: Number.isFinite(ratingNum) ? ratingNum : 0,
    ratingStr: Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum.toFixed(1) : '—',
    releaseYear: raw.release_year || lookup?.release_year || null,
  };
}

function dedupeSlotMovies(movies) {
  const seen = new Set();
  const out = [];
  for (const m of movies) {
    if (!m?.title) continue;
    const key = m.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(m);
  }
  return out;
}

function computeToggleItem(currentKeys, key, activeSlotIdx = 0) {
  const existingIdx = currentKeys.indexOf(key);
  if (existingIdx !== -1) {
    const next = currentKeys.filter((_, idx) => idx !== existingIdx);
    return {
      nextKeys: next,
      nextSlotIdx: Math.max(0, Math.min(activeSlotIdx, Math.max(0, next.length - 1))),
    };
  }
  if (currentKeys.length < 5) {
    const next = [...currentKeys, key];
    return {
      nextKeys: next,
      nextSlotIdx: Math.min(next.length - 1, 4),
    };
  }
  const safeTarget = Math.max(0, Math.min(activeSlotIdx, 4));
  const next = [...currentKeys];
  next[safeTarget] = key;
  return {
    nextKeys: next,
    nextSlotIdx: (safeTarget + 1) % 5,
  };
}

function computeDirectSlotSet(currentKeys, slotIdx, newKey) {
  if (!newKey) return currentKeys;
  const next = [...currentKeys];
  const existingIdx = next.indexOf(newKey);
  if (slotIdx >= next.length) {
    if (existingIdx !== -1) next.splice(existingIdx, 1);
    next.push(newKey);
    return next.slice(0, 5);
  }
  if (existingIdx !== -1 && existingIdx !== slotIdx) {
    [next[existingIdx], next[slotIdx]] = [next[slotIdx], next[existingIdx]];
  } else {
    next[slotIdx] = newKey;
  }
  return next;
}

function computePromoteToFirst(currentKeys, fromIdx) {
  if (fromIdx <= 0 || fromIdx >= currentKeys.length) return currentKeys;
  const next = [...currentKeys];
  const [picked] = next.splice(fromIdx, 1);
  next.unshift(picked);
  return next;
}

const PICKER_ACCENT_STYLES = {
  sky: {
    header: 'text-sky-300',
    slot: 'border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/50',
    chip: 'border-sky-400 bg-sky-500/25 text-white shadow-sm',
  },
  cyan: {
    header: 'text-cyan-300',
    slot: 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-400/50',
    chip: 'border-cyan-400 bg-cyan-500/25 text-white shadow-sm',
  },
  amber: {
    header: 'text-amber-300',
    slot: 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50',
    chip: 'border-amber-400 bg-amber-500/25 text-white shadow-sm',
  },
};

function FiveSlotPicker({
  icon: IconComponent,
  accentColor = 'sky',
  unitLabel = 'país',
  headerLabel,
  presets,
  onPickPreset,
  slots,
  pool,
  activeSlotIdx,
  onSelectSlot,
  onSetSlotDirect,
  onRemoveSlot,
  onPromoteFirst,
  onToggleItem,
  onSelectMovie,
  getKey,
  getLabel,
  getSubLabel,
  renderBadge,
}) {
  const palette = PICKER_ACCENT_STYLES[accentColor] || PICKER_ACCENT_STYLES.sky;
  const headerTextCls = palette.header;
  const activeSlotBorderCls = palette.slot;
  const activeChipCls = palette.chip;

  const selectedKeysSet = new Set(slots.map(getKey));
  const unselectedPool = pool.filter((item) => !selectedKeysSet.has(getKey(item)));
  const canAddEmptySlot = slots.length < 5 && unselectedPool.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`text-[11px] font-black uppercase tracking-wider ${headerTextCls} flex items-center gap-1.5`}>
          <IconComponent className="w-3.5 h-3.5" />
          <span>{headerLabel}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPickPreset(p.id)}
              className={`px-2 py-1 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${p.cls}`}
            >
              {p.shuffleIcon && <Shuffle className="w-3 h-3" />}
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Slots #1..#5: dropdown direto de País/Ano + dropdown direto de Filme + promover + remover */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {slots.map((slot, idx) => {
          const itemKey = getKey(slot);
          const isTarget = activeSlotIdx === idx;
          const movies = slot.allMovies || [];
          return (
            <div
              key={`${itemKey}-${idx}`}
              onClick={() => onSelectSlot(idx)}
              className={`rounded-xl border p-2 transition-all cursor-pointer flex flex-col gap-1.5 ${
                isTarget ? activeSlotBorderCls : 'border-zinc-800 bg-zinc-900/75 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-black shrink-0 ${
                      idx === 0 ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {idx === 0 ? '#1 DESTAQUE' : `#${idx + 1}`}
                  </span>
                  {renderBadge(slot)}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {slot.ratingStr && slot.ratingStr !== '—' && (
                    <span className="text-[10px] font-mono font-black text-yellow-300">★ {slot.ratingStr}</span>
                  )}
                  {idx > 0 && (
                    <button
                      type="button"
                      title="Mover para #1 Destaque"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPromoteFirst(idx);
                      }}
                      className="p-1 rounded-md border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/30 text-amber-200 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    title={`Remover ${unitLabel} deste cartão`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveSlot(idx);
                    }}
                    className="p-1 rounded-md border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Seletor direto de País / Ano do slot */}
              <select
                aria-label={`Escolher ${unitLabel} da posição ${idx + 1}`}
                value={itemKey}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  e.stopPropagation();
                  onSetSlotDirect(idx, e.target.value);
                }}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] font-bold text-white focus:outline-none focus:border-sky-400 cursor-pointer"
              >
                {pool.map((opt) => {
                  const optKey = getKey(opt);
                  return (
                    <option key={optKey} value={optKey}>
                      {getLabel(opt)}
                      {opt.isNew ? ' (Novo)' : ''}
                    </option>
                  );
                })}
              </select>

              {/* Seletor direto de Filme daquele País / Ano */}
              {movies.length > 1 ? (
                <select
                  aria-label={`Escolher filme de ${getLabel(slot)}`}
                  value={slot.movieTitle || movies[0]?.title || ''}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    e.stopPropagation();
                    onSelectMovie(itemKey, e.target.value);
                  }}
                  className="w-full rounded-lg border border-zinc-700/80 bg-zinc-950/90 px-2 py-1 text-[10px] text-amber-200 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {movies.map((mv) => (
                    <option key={mv.title} value={mv.title}>
                      🎬 {mv.title}
                      {mv.ratingStr && mv.ratingStr !== '—' ? ` (★ ${mv.ratingStr})` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-[10px] text-zinc-400 truncate pl-0.5">
                  {getSubLabel ? getSubLabel(slot) : `🎬 ${slot.movieTitle || 'Obra registrada'}`}
                </div>
              )}
            </div>
          );
        })}

        {canAddEmptySlot && (
          <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-2 flex flex-col justify-center gap-1.5">
            <div className="text-[10px] font-mono font-bold text-zinc-400">
              {slots.length === 0 ? `#1 DESTAQUE (vazio)` : `+ Adicionar #${slots.length + 1}`}
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) onSetSlotDirect(slots.length, e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] font-bold text-sky-200 focus:outline-none focus:border-sky-400 cursor-pointer"
            >
              <option value="">+ Escolher {unitLabel}...</option>
              {unselectedPool.map((opt) => {
                const optKey = getKey(opt);
                return (
                  <option key={optKey} value={optKey}>
                    {getLabel(opt)}
                    {opt.isNew ? ' (Novo)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {/* Lista clicável: clique para marcar ou desmarcar */}
      <div className="text-[10px] text-zinc-400">
        Clique abaixo para <span className="text-emerald-300 font-bold">marcar</span> ou{' '}
        <span className="text-rose-300 font-bold">desmarcar</span> — ou escolha direto nos menus acima ({pool.length}{' '}
        disponíveis):
      </div>
      <div className="max-h-40 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
        {pool.map((item) => {
          const itemKey = getKey(item);
          const slotIdx = slots.findIndex((s) => getKey(s) === itemKey);
          const isSelected = slotIdx !== -1;
          return (
            <button
              key={itemKey}
              type="button"
              onClick={() => onToggleItem(itemKey)}
              title={
                isSelected
                  ? `Clique para remover ${getLabel(item)}`
                  : item.movieTitle
                  ? `${getLabel(item)} — ${item.movieTitle}`
                  : getLabel(item)
              }
              className={`px-2 py-1 rounded-xl border text-[10.5px] font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                isSelected
                  ? activeChipCls
                  : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              {renderBadge(item)}
              <span>{getLabel(item)}</span>
              {item.isNew && (
                <span className="text-[8.5px] px-1 rounded bg-emerald-500/25 text-emerald-200 font-mono">
                  NOVO
                </span>
              )}
              {isSelected && (
                <span className="text-[9px] font-mono font-black text-amber-300">
                  #{slotIdx + 1} ✕
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function RetroAct6ShareStage({
  selectedYear,
  yearData,
  dnaData,
  metaData,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const [templateCategory, setTemplateCategory] = useState('classic');
  const [templateId, setTemplateId] = useState('holo');
  const [rankingMode, setRankingMode] = useState('best');
  const [heroPickIdx, setHeroPickIdx] = useState(0);
  const [selectedCountryNames, setSelectedCountryNames] = useState(null); // null = padrão (5 inéditos ou Top 5); [] = vazio
  const [countrySlotIdx, setCountrySlotIdx] = useState(0);
  const [countryMovieOverrides, setCountryMovieOverrides] = useState({});
  const [selectedYearValues, setSelectedYearValues] = useState(null); // null = padrão (5 inéditos ou mais antigos); [] = vazio
  const [yearSlotIdx, setYearSlotIdx] = useState(0);
  const [yearMovieOverrides, setYearMovieOverrides] = useState({});
  const [selectedMediaKeys, setSelectedMediaKeys] = useState(null); // null = automático Cinema/Blu-ray; [] = vazio
  const [mediaSlotIdx, setMediaSlotIdx] = useState(0);
  const [showWorst, setShowWorst] = useState(true);
  const [showGuild, setShowGuild] = useState(true);
  const [cleanModalOpen, setCleanModalOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState(null);
  const [exportError, setExportError] = useState('');

  const onCompleteRef = useRef(onSequenceComplete);
  const triggeredAutoTokenRef = useRef(0);

  useEffect(() => {
    onCompleteRef.current = onSequenceComplete;
  }, [onSequenceComplete]);

  useEffect(() => {
    setHeroPickIdx(0);
  }, [selectedYear, rankingMode]);

  useEffect(() => {
    setSelectedCountryNames(null);
    setCountrySlotIdx(0);
    setCountryMovieOverrides({});
    setSelectedYearValues(null);
    setYearSlotIdx(0);
    setYearMovieOverrides({});
    setSelectedMediaKeys(null);
    setMediaSlotIdx(0);
  }, [selectedYear]);

  useEffect(() => {
    if (autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      triggeredAutoTokenRef.current = autoStartToken;
      if (soundEnabled && audioEngine) audioEngine.playFinale(false);
      const t = setTimeout(() => {
        onCompleteRef.current?.();
      }, 1500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, audioEngine, soundEnabled]);

  const handleSelectCategory = (catId) => {
    setTemplateCategory(catId);
    const first = SHARE_TEMPLATES.find((t) => t.cat === catId);
    if (first) setTemplateId(first.id);
  };

  const activeTop5 = useMemo(() => {
    if (rankingMode === 'worst') {
      return yearData?.duelBottom5 || yearData?.bottom5 || [];
    }
    return yearData?.top5 || [];
  }, [rankingMode, yearData]);

  // Mapa auxiliar por título para enriquecer notas e pôsteres quando faltarem
  const movieLookupByTitle = useMemo(() => {
    const map = new Map();
    for (const m of yearData?.uniqueMovies || []) {
      const k = String(m?.title || '').trim().toLowerCase();
      if (k && !map.has(k)) map.set(k, m);
    }
    return map;
  }, [yearData]);

  // Pool unificado de Países do Ano (Novos Inéditos + Mais Assistidos + países dos filmes vistos)
  const countryPool = useMemo(() => {
    const newList = metaData?.achievements?.discoveries?.newCountries || [];
    const watchedList = dnaData?.countries || [];
    const byKey = new Map();

    const norm = (s) =>
      String(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();

    const canonicalCountryKey = (name, isoHint = '') => {
      const resolved = resolveCountryFlag(isoHint || name, 'w80');
      return resolved?.territoryCode || norm(name);
    };

    for (const nc of newList) {
      const iso = nc.flagCode || nc.code || nc.name;
      const k = canonicalCountryKey(nc.name, iso);
      if (!k) continue;
      const seedMovie = normalizeSlotMovie(
        {
          title: nc.movieTitle,
          posterUrl: nc.posterUrl,
          rating: nc.rating,
        },
        movieLookupByTitle
      );
      byKey.set(k, {
        name: nc.name,
        iso,
        flagUrl: resolveCountryFlag(iso, 'w80').flagUrl,
        isNew: true,
        xp: Number(nc.xp || 30),
        rarity: nc.rarity || 'common',
        count: 1,
        avgRating: 0,
        movieTitle: seedMovie?.title || nc.movieTitle || '',
        posterUrl: seedMovie?.posterUrl || resolvePosterUrl(nc.posterUrl) || null,
        ratingNum: seedMovie?.ratingNum || 0,
        ratingStr: seedMovie?.ratingStr || '—',
        releaseYear: seedMovie?.releaseYear || null,
        allMovies: seedMovie ? [seedMovie] : [],
      });
    }

    for (const wc of watchedList) {
      const k = canonicalCountryKey(wc.name, wc.iso);
      if (!k) continue;
      const existing = byKey.get(k);
      const iso = existing?.iso || wc.iso || wc.name;
      const watchedMovies = (wc.movies || [])
        .map((m) => normalizeSlotMovie(m, movieLookupByTitle))
        .filter(Boolean);

      if (existing) {
        existing.count = Math.max(existing.count, Number(wc.count || 1));
        existing.avgRating = Number(wc.avgRating || 0);
        existing.allMovies = dedupeSlotMovies([...existing.allMovies, ...watchedMovies]);
        const primary = existing.allMovies[0];
        if (primary) {
          existing.movieTitle = primary.title;
          existing.posterUrl = existing.posterUrl || primary.posterUrl;
          existing.ratingNum = primary.ratingNum;
          existing.ratingStr = primary.ratingStr;
          existing.releaseYear = existing.releaseYear || primary.releaseYear || null;
        }
      } else {
        const merged = dedupeSlotMovies(watchedMovies);
        const primary = merged[0] || null;
        byKey.set(k, {
          name: wc.name,
          iso,
          flagUrl: resolveCountryFlag(iso, 'w80').flagUrl,
          isNew: false,
          xp: 0,
          rarity: 'common',
          count: Number(wc.count || 1),
          avgRating: Number(wc.avgRating || 0),
          movieTitle: primary?.title || '',
          posterUrl: primary?.posterUrl || null,
          ratingNum: primary?.ratingNum || 0,
          ratingStr: primary?.ratingStr || '—',
          releaseYear: primary?.releaseYear || null,
          allMovies: merged,
        });
      }
    }

    return Array.from(byKey.values()).sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      if ((b.count || 0) !== (a.count || 0)) return (b.count || 0) - (a.count || 0);
      return a.name.localeCompare(b.name, 'pt-BR');
    });
  }, [dnaData, metaData, movieLookupByTitle]);

  const defaultFiveCountries = useMemo(() => {
    const newOnes = countryPool.filter((c) => c.isNew);
    const nonUsaWatched = countryPool.filter((c) => !c.isNew && !isUsaCountryName(c.name));
    const usaFallback = countryPool.filter((c) => isUsaCountryName(c.name));
    return [...newOnes, ...nonUsaWatched, ...usaFallback].slice(0, 5);
  }, [countryPool]);

  const effectiveSelectedCountries = useMemo(() => {
    const base =
      selectedCountryNames !== null
        ? (() => {
            const poolMap = new Map(countryPool.map((c) => [c.name, c]));
            return selectedCountryNames.map((n) => poolMap.get(n)).filter(Boolean).slice(0, 5);
          })()
        : defaultFiveCountries;

    return base.map((c, idx) => {
      const chosenTitle = countryMovieOverrides[c.name];
      const chosenMovie =
        (chosenTitle && c.allMovies?.find((m) => m.title === chosenTitle)) || c.allMovies?.[0] || null;
      if (!chosenMovie) return { ...c, origIdx: idx };
      return {
        ...c,
        origIdx: idx,
        movieTitle: chosenMovie.title,
        posterUrl: chosenMovie.posterUrl || c.posterUrl,
        ratingNum: chosenMovie.ratingNum,
        ratingStr: chosenMovie.ratingStr,
        releaseYear: chosenMovie.releaseYear || c.releaseYear || null,
      };
    });
  }, [countryMovieOverrides, countryPool, defaultFiveCountries, selectedCountryNames]);

  const toggleCountryChip = useCallback(
    (countryName) => {
      const current = effectiveSelectedCountries.map((c) => c.name);
      const { nextKeys, nextSlotIdx } = computeToggleItem(current, countryName, countrySlotIdx);
      setSelectedCountryNames(nextKeys);
      setCountrySlotIdx(nextSlotIdx);
    },
    [countrySlotIdx, effectiveSelectedCountries]
  );

  const setCountrySlotDirect = useCallback(
    (slotIdx, newName) => {
      const current = effectiveSelectedCountries.map((c) => c.name);
      setSelectedCountryNames(computeDirectSlotSet(current, slotIdx, newName));
      setCountrySlotIdx(Math.min(slotIdx, 4));
    },
    [effectiveSelectedCountries]
  );

  const removeCountrySlot = useCallback(
    (removeIdx) => {
      const current = effectiveSelectedCountries.map((c) => c.name);
      const next = current.filter((_, idx) => idx !== removeIdx);
      setSelectedCountryNames(next);
      setCountrySlotIdx((prev) => Math.max(0, Math.min(prev, Math.max(0, next.length - 1))));
    },
    [effectiveSelectedCountries]
  );

  const promoteCountryToFirst = useCallback(
    (fromIdx) => {
      const current = effectiveSelectedCountries.map((c) => c.name);
      setSelectedCountryNames(computePromoteToFirst(current, fromIdx));
      setCountrySlotIdx(0);
    },
    [effectiveSelectedCountries]
  );

  const pickPresetCountries = useCallback(
    (mode) => {
      if (mode === 'new5') {
        setSelectedCountryNames(null);
      } else if (mode === 'clear') {
        setSelectedCountryNames([]);
      } else if (mode === 'top5') {
        const top = [...countryPool]
          .sort((a, b) => (b.count || 0) - (a.count || 0))
          .slice(0, 5)
          .map((c) => c.name);
        setSelectedCountryNames(top);
      } else if (mode === 'shuffle') {
        const pool = [...countryPool];
        for (let i = pool.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        setSelectedCountryNames(pool.slice(0, 5).map((c) => c.name));
      }
      setCountrySlotIdx(0);
    },
    [countryPool]
  );

  // Pool unificado de Anos de Lançamento (Novos Inéditos + todos os anos vistos na temporada)
  const yearPool = useMemo(() => {
    const newYears = metaData?.achievements?.discoveries?.newYears || [];
    const byYear = new Map();

    for (const ny of newYears) {
      const yr = Number(ny.year);
      if (!Number.isFinite(yr) || yr <= 1880) continue;
      const seedMovie = normalizeSlotMovie(
        {
          title: ny.movieTitle,
          posterUrl: ny.posterUrl,
          rating: ny.rating,
          release_year: yr,
        },
        movieLookupByTitle
      );
      byYear.set(yr, {
        year: yr,
        decade: ny.decade || `${Math.floor(yr / 10) * 10}s`,
        isNew: true,
        xp: Number(ny.xp || 30),
        count: 0,
        movieTitle: seedMovie?.title || ny.movieTitle || '',
        posterUrl: seedMovie?.posterUrl || resolvePosterUrl(ny.posterUrl) || null,
        ratingNum: seedMovie?.ratingNum || 0,
        ratingStr: seedMovie?.ratingStr || '—',
        allMovies: seedMovie ? [seedMovie] : [],
      });
    }

    const moviesByYear = new Map();
    for (const m of yearData?.uniqueMovies || []) {
      const yr = Number(m?.release_year);
      if (!Number.isFinite(yr) || yr <= 1880) continue;
      const normalized = normalizeSlotMovie(m);
      if (!normalized) continue;
      if (!moviesByYear.has(yr)) moviesByYear.set(yr, []);
      moviesByYear.get(yr).push(normalized);
    }

    for (const [yr, list] of moviesByYear.entries()) {
      list.sort((a, b) => (b.ratingNum || 0) - (a.ratingNum || 0));
      const existing = byYear.get(yr);
      if (existing) {
        existing.count = list.length;
        existing.allMovies = dedupeSlotMovies([...existing.allMovies, ...list]);
        const primary = existing.allMovies[0];
        if (primary) {
          existing.movieTitle = primary.title;
          existing.posterUrl = existing.posterUrl || primary.posterUrl;
          existing.ratingNum = primary.ratingNum;
          existing.ratingStr = primary.ratingStr;
        }
      } else {
        const merged = dedupeSlotMovies(list);
        const primary = merged[0] || null;
        byYear.set(yr, {
          year: yr,
          decade: `${Math.floor(yr / 10) * 10}s`,
          isNew: false,
          xp: 0,
          count: list.length,
          movieTitle: primary?.title || '',
          posterUrl: primary?.posterUrl || null,
          ratingNum: primary?.ratingNum || 0,
          ratingStr: primary?.ratingStr || '—',
          allMovies: merged,
        });
      }
    }

    return Array.from(byYear.values()).sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      return a.year - b.year;
    });
  }, [metaData, movieLookupByTitle, yearData]);

  const defaultFiveYears = useMemo(() => {
    const newOnes = yearPool.filter((y) => y.isNew);
    const othersOldestFirst = yearPool.filter((y) => !y.isNew).sort((a, b) => a.year - b.year);
    return [...newOnes, ...othersOldestFirst].slice(0, 5);
  }, [yearPool]);

  const effectiveSelectedYears = useMemo(() => {
    const base =
      selectedYearValues !== null
        ? (() => {
            const poolMap = new Map(yearPool.map((y) => [String(y.year), y]));
            return selectedYearValues.map((val) => poolMap.get(String(val))).filter(Boolean).slice(0, 5);
          })()
        : defaultFiveYears;

    return base.map((y, idx) => {
      const yKey = String(y.year);
      const chosenTitle = yearMovieOverrides[yKey];
      const chosenMovie =
        (chosenTitle && y.allMovies?.find((m) => m.title === chosenTitle)) || y.allMovies?.[0] || null;
      if (!chosenMovie) return { ...y, origIdx: idx };
      return {
        ...y,
        origIdx: idx,
        movieTitle: chosenMovie.title,
        posterUrl: chosenMovie.posterUrl || y.posterUrl,
        ratingNum: chosenMovie.ratingNum,
        ratingStr: chosenMovie.ratingStr,
      };
    });
  }, [defaultFiveYears, selectedYearValues, yearMovieOverrides, yearPool]);

  const toggleYearChip = useCallback(
    (yrStr) => {
      const current = effectiveSelectedYears.map((y) => String(y.year));
      const { nextKeys, nextSlotIdx } = computeToggleItem(current, String(yrStr), yearSlotIdx);
      setSelectedYearValues(nextKeys);
      setYearSlotIdx(nextSlotIdx);
    },
    [effectiveSelectedYears, yearSlotIdx]
  );

  const setYearSlotDirect = useCallback(
    (slotIdx, newYr) => {
      const current = effectiveSelectedYears.map((y) => String(y.year));
      setSelectedYearValues(computeDirectSlotSet(current, slotIdx, String(newYr)));
      setYearSlotIdx(Math.min(slotIdx, 4));
    },
    [effectiveSelectedYears]
  );

  const removeYearSlot = useCallback(
    (removeIdx) => {
      const current = effectiveSelectedYears.map((y) => String(y.year));
      const next = current.filter((_, idx) => idx !== removeIdx);
      setSelectedYearValues(next);
      setYearSlotIdx((prev) => Math.max(0, Math.min(prev, Math.max(0, next.length - 1))));
    },
    [effectiveSelectedYears]
  );

  const promoteYearToFirst = useCallback(
    (fromIdx) => {
      const current = effectiveSelectedYears.map((y) => String(y.year));
      setSelectedYearValues(computePromoteToFirst(current, fromIdx));
      setYearSlotIdx(0);
    },
    [effectiveSelectedYears]
  );

  const pickPresetYears = useCallback(
    (mode) => {
      if (mode === 'new5') {
        setSelectedYearValues(null);
      } else if (mode === 'clear') {
        setSelectedYearValues([]);
      } else if (mode === 'oldest5') {
        const oldest = [...yearPool]
          .sort((a, b) => a.year - b.year)
          .slice(0, 5)
          .map((y) => String(y.year));
        setSelectedYearValues(oldest);
      } else if (mode === 'shuffle') {
        const pool = [...yearPool];
        for (let i = pool.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        setSelectedYearValues(pool.slice(0, 5).map((y) => String(y.year)));
      }
      setYearSlotIdx(0);
    },
    [yearPool]
  );

  // Pool unificado de Cinema & Blu-ray para os 4 modelos dedicados
  const mediaPool = useMemo(() => {
    const toItem = (m, mediaKind) => {
      const ratingNum = Number(m?.user_rating || 0);
      return {
        key: `${mediaKind}:${getMovieKey(m)}`,
        mediaKind,
        title: m?.title || 'Sem título',
        movieTitle: m?.title || 'Sem título',
        posterUrl: resolvePosterUrl(m?.poster_url) || null,
        ratingNum: Number.isFinite(ratingNum) ? ratingNum : 0,
        ratingStr: Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum.toFixed(1) : '—',
        releaseYear: m?.release_year || null,
        runtime: Number(m?.runtime) || 0,
        audioType: m?.audio_type || null,
        platform: m?.platform || (mediaKind === 'bluray' ? 'Blu-ray' : 'Cinema'),
        allMovies: [],
      };
    };

    const cItems = (dnaData?.cinemaMovies || []).map((m) => toItem(m, 'cinema'));
    const bItems = (dnaData?.blurayMovies || []).map((m) => toItem(m, 'bluray'));
    return [...cItems, ...bItems].sort(
      (a, b) => (b.ratingNum || 0) - (a.ratingNum || 0) || a.title.localeCompare(b.title, 'pt-BR')
    );
  }, [dnaData]);

  const defaultFiveMedia = useMemo(() => {
    if (templateId === 'cinema_ticket') {
      return mediaPool.filter((m) => m.mediaKind === 'cinema').slice(0, 5);
    }
    if (templateId === 'bluray_steelbook') {
      return mediaPool.filter((m) => m.mediaKind === 'bluray').slice(0, 5);
    }
    return mediaPool.slice(0, 5);
  }, [mediaPool, templateId]);

  const effectiveSelectedMedia = useMemo(() => {
    const base =
      selectedMediaKeys !== null
        ? (() => {
            const poolMap = new Map(mediaPool.map((m) => [m.key, m]));
            return selectedMediaKeys.map((k) => poolMap.get(k)).filter(Boolean).slice(0, 5);
          })()
        : defaultFiveMedia;

    return base.map((m, idx) => ({ ...m, origIdx: idx }));
  }, [defaultFiveMedia, mediaPool, selectedMediaKeys]);

  const toggleMediaChip = useCallback(
    (key) => {
      const current = effectiveSelectedMedia.map((m) => m.key);
      const { nextKeys, nextSlotIdx } = computeToggleItem(current, key, mediaSlotIdx);
      setSelectedMediaKeys(nextKeys);
      setMediaSlotIdx(nextSlotIdx);
    },
    [effectiveSelectedMedia, mediaSlotIdx]
  );

  const setMediaSlotDirect = useCallback(
    (slotIdx, newKey) => {
      const current = effectiveSelectedMedia.map((m) => m.key);
      setSelectedMediaKeys(computeDirectSlotSet(current, slotIdx, newKey));
      setMediaSlotIdx(Math.min(slotIdx, 4));
    },
    [effectiveSelectedMedia]
  );

  const removeMediaSlot = useCallback(
    (removeIdx) => {
      const current = effectiveSelectedMedia.map((m) => m.key);
      const next = current.filter((_, idx) => idx !== removeIdx);
      setSelectedMediaKeys(next);
      setMediaSlotIdx((prev) => Math.max(0, Math.min(prev, Math.max(0, next.length - 1))));
    },
    [effectiveSelectedMedia]
  );

  const promoteMediaToFirst = useCallback(
    (fromIdx) => {
      const current = effectiveSelectedMedia.map((m) => m.key);
      setSelectedMediaKeys(computePromoteToFirst(current, fromIdx));
      setMediaSlotIdx(0);
    },
    [effectiveSelectedMedia]
  );

  const pickPresetMedia = useCallback(
    (mode) => {
      if (mode === 'auto') {
        setSelectedMediaKeys(null);
      } else if (mode === 'clear') {
        setSelectedMediaKeys([]);
      } else if (mode === 'only_cinema') {
        setSelectedMediaKeys(
          mediaPool.filter((m) => m.mediaKind === 'cinema').slice(0, 5).map((m) => m.key)
        );
      } else if (mode === 'only_bluray') {
        setSelectedMediaKeys(
          mediaPool.filter((m) => m.mediaKind === 'bluray').slice(0, 5).map((m) => m.key)
        );
      }
      setMediaSlotIdx(0);
    },
    [mediaPool]
  );

  const shareData = useMemo(() => {
    const heroMovie = activeTop5[heroPickIdx] || activeTop5[0] || yearData?.abyss?.bestMovie || {};
    const totalMin = Number(yearData?.totalRuntimeMin || 0);
    const hours = Math.round(totalMin / 60);
    const avg = Number(yearData?.avgUserRating || 0);
    const isGuildEra = Boolean(metaData?.isGuildEra);
    const trophies = metaData?.achievements?.trophies || {};
    const bestMovie = yearData?.abyss?.bestMovie || null;
    const worstMovie = yearData?.abyss?.worstMovie || null;
    const worstAll = yearData?.duelBottom5 || yearData?.bottom5 || [];
    const dubbedPct = dnaData?.audio?.dubbedPct || 0;
    const subPct = dnaData?.audio?.subtitledPct || 0;

    // Dados específicos de Países
    const allCountries = dnaData?.countries || [];
    const usaEntry = allCountries.find((c) => isUsaCountryName(c.name));
    const usaCount = usaEntry?.count || 0;
    const worldCount = allCountries
      .filter((c) => !isUsaCountryName(c.name))
      .reduce((acc, c) => acc + (c.count || 0), 0);
    const originSum = Math.max(1, usaCount + worldCount);
    const usaPct = Math.round((usaCount / originSum) * 100);
    const worldPct = Math.max(0, 100 - usaPct);

    const passportCountry = dnaData?.passportChampionCountry || dnaData?.topCountry || null;
    const passportTopMovie = passportCountry?.movies?.[0] || null;

    // Coleta Top 3 filmes estrangeiros (melhor nota entre origens não-EUA)
    const intlCandidates = [];
    const seenIntl = new Set();
    for (const c of allCountries) {
      if (isUsaCountryName(c.name)) continue;
      for (const m of c.movies || []) {
        const title = m?.title || '';
        if (!title || seenIntl.has(title)) continue;
        seenIntl.add(title);
        intlCandidates.push({
          title,
          posterUrl: resolvePosterUrl(m.poster_url),
          ratingNum: Number(m.user_rating || 0),
          ratingStr: m.user_rating ? Number(m.user_rating).toFixed(1) : '—',
          releaseYear: m.release_year || null,
          countryName: c.name,
          countryIso: c.iso || c.name,
        });
      }
    }
    intlCandidates.sort((a, b) => b.ratingNum - a.ratingNum);
    const topIntlMovies = intlCandidates.slice(0, 3);

    const reorderedTop = [
      heroMovie,
      ...activeTop5.filter((_, idx) => idx !== heroPickIdx),
    ];

    const bottom5RuntimeMin = Number(yearData?.abyss?.bottom5RuntimeMin || 0);
    const lowRatedRuntimeMin = Number(yearData?.abyss?.lowRatedRuntimeMin || 0);
    const fmtDurationMin = (mins) => {
      if (!mins) return '0 min';
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h > 0 ? `${h}h ${m}min` : `${mins} min`;
    };

    // Array unificado de pôsteres e bandeiras para o Canvas Exporter
    const allPosterUrls = [
      ...reorderedTop.slice(0, 5).map((m) => resolvePosterUrl(m?.poster_url)),
      ...Array.from({ length: Math.max(0, 5 - reorderedTop.length) }, () => null),
      resolvePosterUrl(worstMovie?.poster_url),
      resolvePosterUrl(passportTopMovie?.poster_url),
      ...topIntlMovies.map((im) => im.posterUrl),
      ...Array.from({ length: Math.max(0, 3 - topIntlMovies.length) }, () => null),
      ...worstAll.slice(0, 5).map((wm) => resolvePosterUrl(wm?.poster_url)),
    ];

    const allFlagUrls = [
      ...allCountries.slice(0, 5).map((c) => resolveCountryFlag(c.iso || c.name, 'w80').flagUrl),
      ...Array.from({ length: Math.max(0, 5 - Math.min(5, allCountries.length)) }, () => null),
      passportCountry ? resolveCountryFlag(passportCountry.iso || passportCountry.name, 'w80').flagUrl : null,
      null,
      ...topIntlMovies.map((im) => resolveCountryFlag(im.countryIso || im.countryName, 'w80').flagUrl),
      ...Array.from({ length: Math.max(0, 3 - topIntlMovies.length) }, () => null),
      resolveCountryFlag('us', 'w80').flagUrl, // índice 10 garantido para EUA vs Mundo
    ];

    // Sumário & cartões selecionáveis para Cinema e Blu-ray
    const allCinemaMedia = mediaPool.filter((m) => m.mediaKind === 'cinema');
    const allBlurayMedia = mediaPool.filter((m) => m.mediaKind === 'bluray');
    const summarizeMediaGroup = (list) => {
      const rated = list.filter((x) => x.ratingNum > 0);
      const groupAvg =
        rated.length > 0 ? rated.reduce((sum, x) => sum + x.ratingNum, 0) / rated.length : 0;
      const mins = list.reduce((sum, x) => sum + (x.runtime || 0), 0);
      const hrs = Math.floor(mins / 60);
      const rem = mins % 60;
      return {
        count: list.length,
        avgStr: groupAvg > 0 ? groupAvg.toFixed(2) : '—',
        hoursStr: hrs > 0 ? `${hrs}h ${rem}min` : `${mins} min`,
      };
    };

    const cinemaStats = summarizeMediaGroup(allCinemaMedia);
    const blurayStats = summarizeMediaGroup(allBlurayMedia);

    const hasCustomMediaPick = selectedMediaKeys !== null;
    const selectedCinemaOnly = effectiveSelectedMedia.filter((m) => m.mediaKind === 'cinema');
    const selectedBlurayOnly = effectiveSelectedMedia.filter((m) => m.mediaKind === 'bluray');

    const cinemaCardsBase = hasCustomMediaPick
      ? templateId === 'cinema_ticket'
        ? selectedCinemaOnly
        : selectedCinemaOnly.length > 0
        ? selectedCinemaOnly
        : allCinemaMedia
      : allCinemaMedia;

    const blurayCardsBase = hasCustomMediaPick
      ? templateId === 'bluray_steelbook'
        ? selectedBlurayOnly
        : selectedBlurayOnly.length > 0
        ? selectedBlurayOnly
        : allBlurayMedia
      : allBlurayMedia;

    const cinemaCards = cinemaCardsBase.slice(0, 5).map((m, idx) => ({ ...m, origIdx: idx }));
    const blurayCards = blurayCardsBase.slice(0, 5).map((m, idx) => ({ ...m, origIdx: idx }));

    return {
      year: String(selectedYear),
      rankingMode,
      heroTitle: heroMovie.title || `Temporada ${selectedYear}`,
      heroPosterUrl: resolvePosterUrl(heroMovie.poster_url) || null,
      heroRatingStr: heroMovie.user_rating ? Number(heroMovie.user_rating).toFixed(1) : '—',
      topMoviesRaw: activeTop5,
      topMoviesList: activeTop5.map((m) => m.title || '—'),
      topDirectorsList: (dnaData?.directors || []).slice(0, 5).map((d) => d.name),
      topDirectorName: dnaData?.topDirector?.name || 'Vários',
      topGenreLabel: dnaData?.topGenre?.name || 'Cinema Variado',
      posterUrls: allPosterUrls.slice(0, 6),
      allPosterUrls,
      allFlagUrls,
      totalMovies: yearData?.uniqueMovies?.length || 0,
      totalMinutes: totalMin,
      totalMinutesStr: totalMin.toLocaleString('pt-BR'),
      totalHoursStr: `${hours}h de tela`,
      avgRatingNum: avg,
      avgRatingStr: avg > 0 ? avg.toFixed(2) : '—',
      countriesCount: allCountries.length,
      topCountriesList: allCountries.slice(0, 5),
      selectedCountryCards: effectiveSelectedCountries,
      hasCustomCountryPick: selectedCountryNames !== null,
      newCountriesCount: metaData?.achievements?.discoveries?.newCountriesCount || 0,
      newCountriesXp: metaData?.achievements?.discoveries?.newCountriesXp || 0,
      selectedYearCards: effectiveSelectedYears,
      hasCustomYearPick: selectedYearValues !== null,
      newYearsCount: metaData?.achievements?.discoveries?.newYearsCount || 0,
      cinemaCount: cinemaStats.count,
      cinemaAvgStr: cinemaStats.avgStr,
      cinemaHoursStr: cinemaStats.hoursStr,
      cinemaCards,
      blurayCount: blurayStats.count,
      blurayAvgStr: blurayStats.avgStr,
      blurayHoursStr: blurayStats.hoursStr,
      blurayCards,
      selectedMediaCards: effectiveSelectedMedia,
      hasCustomMediaPick,
      passportCountryName: passportCountry?.name || 'Cinema Global',
      passportCountryIso: passportCountry?.iso || null,
      passportCountryCount: passportCountry?.count || 0,
      passportTopMovieTitle: passportTopMovie?.title || null,
      passportTopMoviePoster: resolvePosterUrl(passportTopMovie?.poster_url) || null,
      usaCount,
      worldCount,
      usaPct,
      worldPct,
      topIntlMovies,
      dubbedPct,
      subtitledPct: subPct,
      favoriteDecadeLabel: dnaData?.favoriteDecade?.label || 'Mista',
      oldestMovieYear: dnaData?.oldestMovie?.release_year || null,
      newestMovieYear: dnaData?.newestMovie?.release_year || null,
      spanYears: dnaData?.spanYears || 0,
      topPlatformLabel: dnaData?.topPlatform?.name || 'Telona & Streaming',
      audioSummary: dubbedPct >= subPct ? `${dubbedPct}% Dublado` : `${subPct}% Legendado`,
      bestMovie,
      worstMovie,
      worstAll,
      gapPoints: Number(yearData?.abyss?.gapPoints || 0),
      worstTitle: worstMovie?.title || null,
      worstRatingStr:
        worstMovie?.user_rating !== undefined ? Number(worstMovie.user_rating).toFixed(1) : '',
      bottom5RuntimeStr: fmtDurationMin(bottom5RuntimeMin),
      lowRatedCount: Number(yearData?.abyss?.lowRatedCount || 0),
      lowRatedRuntimeStr: lowRatedRuntimeMin > 0 ? fmtDurationMin(lowRatedRuntimeMin) : fmtDurationMin(bottom5RuntimeMin),
      showWorst,
      showGuild,
      isGuildEra,
      level: metaData?.currentProfile?.level || 1,
      levelTitle: metaData?.currentProfile?.levelTitle || 'Aventureiro',
      xpYearStr: Number(metaData?.xp?.trackedTotal || 0).toLocaleString('pt-BR'),
      goldYearStr: Number(metaData?.gold?.trackedEarned || 0).toLocaleString('pt-BR'),
      trophiesTotal: trophies.unlockedCount || 0,
      cardsCompleted: metaData?.achievements?.cards?.completedCount || 0,
      walkStarsCount: metaData?.achievements?.walkOfFame?.evolvedStarsCount || 0,
    };
  }, [
    activeTop5,
    dnaData,
    effectiveSelectedCountries,
    effectiveSelectedMedia,
    effectiveSelectedYears,
    heroPickIdx,
    mediaPool,
    metaData,
    rankingMode,
    selectedCountryNames,
    selectedMediaKeys,
    selectedYear,
    selectedYearValues,
    showGuild,
    showWorst,
    templateId,
    yearData,
  ]);

  const handleExportPng = useCallback(
    async (format) => {
      try {
        setExportStatus('exporting');
        setExportError('');
        await exportShareStoryPng({ templateId, format, data: shareData });
        setExportStatus('done');
        if (soundEnabled && audioEngine) audioEngine.playGoldLock(0);
        setTimeout(() => setExportStatus(null), 2600);
      } catch (err) {
        setExportStatus('error');
        setExportError(err?.message || 'Erro ao exportar PNG.');
      }
    },
    [audioEngine, shareData, soundEnabled, templateId]
  );

  const visibleTemplates = SHARE_TEMPLATES.filter((t) => t.cat === templateCategory);

  const slotPickerConfigs = {
    countries: {
      icon: Globe,
      accentColor: 'sky',
      unitLabel: 'país',
      headerLabel: `Escolha de 1 a 5 Países (${effectiveSelectedCountries.length}/5 no cartão)`,
      presets: [
        {
          id: 'new5',
          label: '✨ 5 Novos',
          cls: 'border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200',
        },
        {
          id: 'top5',
          label: '🌍 Top 5',
          cls: 'border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200',
        },
        {
          id: 'shuffle',
          label: 'Sortear 5',
          shuffleIcon: true,
          cls: 'border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200',
        },
        {
          id: 'clear',
          label: '🧹 Zerar',
          cls: 'border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200',
        },
      ],
      onPickPreset: pickPresetCountries,
      slots: effectiveSelectedCountries,
      pool: countryPool,
      activeSlotIdx: countrySlotIdx,
      onSelectSlot: setCountrySlotIdx,
      onSetSlotDirect: setCountrySlotDirect,
      onRemoveSlot: removeCountrySlot,
      onPromoteFirst: promoteCountryToFirst,
      onToggleItem: toggleCountryChip,
      onSelectMovie: (countryName, movieTitle) =>
        setCountryMovieOverrides((prev) => ({ ...prev, [countryName]: movieTitle })),
      getKey: (c) => c.name,
      getLabel: (c) => c.name,
      renderBadge: (c) => <StoryFlagBadge isoOrName={c.iso || c.name} className="w-4 h-3" />,
    },
    years: {
      icon: Clock,
      accentColor: 'cyan',
      unitLabel: 'ano',
      headerLabel: `Escolha de 1 a 5 Anos (${effectiveSelectedYears.length}/5 no cartão)`,
      presets: [
        {
          id: 'new5',
          label: '✨ 5 Anos Novos',
          cls: 'border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200',
        },
        {
          id: 'oldest5',
          label: '🏺 5 Mais Antigos',
          cls: 'border-purple-400/50 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200',
        },
        {
          id: 'shuffle',
          label: 'Sortear 5',
          shuffleIcon: true,
          cls: 'border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200',
        },
        {
          id: 'clear',
          label: '🧹 Zerar',
          cls: 'border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200',
        },
      ],
      onPickPreset: pickPresetYears,
      slots: effectiveSelectedYears,
      pool: yearPool,
      activeSlotIdx: yearSlotIdx,
      onSelectSlot: setYearSlotIdx,
      onSetSlotDirect: setYearSlotDirect,
      onRemoveSlot: removeYearSlot,
      onPromoteFirst: promoteYearToFirst,
      onToggleItem: toggleYearChip,
      onSelectMovie: (yrKey, movieTitle) =>
        setYearMovieOverrides((prev) => ({ ...prev, [yrKey]: movieTitle })),
      getKey: (y) => String(y.year),
      getLabel: (y) => `${y.year} (${y.decade})`,
      renderBadge: () => <Clock className="w-3.5 h-3.5 text-cyan-300 shrink-0" />,
    },
    media: {
      icon: Ticket,
      accentColor: 'amber',
      unitLabel: 'filme',
      headerLabel: `Escolha de 1 a 5 Filmes (${effectiveSelectedMedia.length}/5 no cartão)`,
      presets: [
        {
          id: 'auto',
          label: '✨ Melhores',
          cls: 'border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200',
        },
        {
          id: 'only_cinema',
          label: '🎟️ Só Cinema',
          cls: 'border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200',
        },
        {
          id: 'only_bluray',
          label: '💿 Só Blu-ray',
          cls: 'border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200',
        },
        {
          id: 'clear',
          label: '🧹 Zerar',
          cls: 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300',
        },
      ],
      onPickPreset: pickPresetMedia,
      slots: effectiveSelectedMedia,
      pool: mediaPool,
      activeSlotIdx: mediaSlotIdx,
      onSelectSlot: setMediaSlotIdx,
      onSetSlotDirect: setMediaSlotDirect,
      onRemoveSlot: removeMediaSlot,
      onPromoteFirst: promoteMediaToFirst,
      onToggleItem: toggleMediaChip,
      onSelectMovie: () => {},
      getKey: (m) => m.key,
      getLabel: (m) => m.title,
      getSubLabel: (m) =>
        `${m.mediaKind === 'bluray' ? '💿 Blu-ray' : '🎟️ Cinema'}${m.releaseYear ? ` • ${m.releaseYear}` : ''}${
          m.runtime ? ` • ${m.runtime}min` : ''
        }`,
      renderBadge: (m) =>
        m.mediaKind === 'bluray' ? (
          <Disc className="w-3.5 h-3.5 text-sky-300 shrink-0" />
        ) : (
          <Ticket className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        ),
    },
  };

  const activeSlotConfig = slotPickerConfigs[templateCategory] || null;
  const section2Title =
    templateCategory === 'countries'
      ? '2. Escolha os Países & Filmes para Exibir'
      : templateCategory === 'years'
      ? '2. Escolha os Anos & Filmes para Exibir'
      : templateCategory === 'media'
      ? '2. Escolha os Filmes de Cinema & Blu-ray para Exibir'
      : '2. Ajuste do Ranking & Pôster';

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-500/35 bg-gradient-to-br from-[#0e0b16] via-[#09090d] to-black p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-pink-400/45 bg-pink-500/15 text-[10px] font-black uppercase tracking-widest text-pink-200 mb-1.5">
            <Camera className="w-3.5 h-3.5" />
            <span>Ato VI • Estúdio Postável ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            21 Cartões Postáveis — Clássicos, Países, Anos, Cinema & Blu-ray
          </h3>
          <p className="text-xs text-zinc-400">
            Títulos inteiros sem cortar com &ldquo;...&rdquo;, fontes grandes para Instagram e blocos dedicados a Países,
            Anos, Cinema, Blu-ray e Piores Filmes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCleanModalOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
          <span>Modo Print Limpo</span>
        </button>
      </div>

      {/* Área Principal: Preview 9:16 + Estúdio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col items-center gap-3">
          <div className="w-full max-w-[345px] aspect-[9/16] rounded-[30px] overflow-hidden border-4 border-zinc-800/90 shadow-[0_25px_70px_rgba(0,0,0,0.85)] ring-1 ring-white/15">
            {renderTemplateCard(templateId, shareData)}
          </div>
          <span className="text-[10px] font-mono text-zinc-500">
            Prévia 9:16 • PNG exporta em 1080×1920 sem cortar títulos
          </span>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* 1. Categorias + Modelos */}
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-3.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-pink-400" />
                <span>1. Escolha o Tema & Modelo</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TEMPLATE_CATEGORIES.map((cat) => {
                  const active = templateCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-all ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visibleTemplates.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'border-pink-400/80 bg-pink-500/20 text-white shadow-md shadow-pink-500/15'
                        : 'border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800/80 text-zinc-300'
                    }`}
                  >
                    <div className="text-xs font-black">{tpl.label}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{tpl.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Ajustes / Seletor Dedicado */}
          <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-3.5 flex flex-col gap-3">
            <div className="text-xs font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{section2Title}</span>
            </div>

            {activeSlotConfig ? (
              activeSlotConfig.pool.length > 0 ? (
                <FiveSlotPicker {...activeSlotConfig} />
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-400">
                  Nenhum registro disponível nesta temporada para personalizar este cartão.
                </div>
              )
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-zinc-400 mb-1.5">Lista dos 5 Filmes:</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRankingMode('best')}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          rankingMode === 'best'
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        👑 Melhores
                      </button>
                      <button
                        type="button"
                        onClick={() => setRankingMode('worst')}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          rankingMode === 'worst'
                            ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        💣 Bombas
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-zinc-400 mb-1.5">Pôster Principal:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeTop5.slice(0, 5).map((m, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setHeroPickIdx(i)}
                          title={m.title}
                          className={`px-2.5 py-2 rounded-xl border text-xs font-black font-mono cursor-pointer ${
                            heroPickIdx === i
                              ? 'border-cyan-400 bg-cyan-500/25 text-white'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
                          }`}
                        >
                          #{i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showWorst}
                      onChange={(e) => setShowWorst(e.target.checked)}
                      className="accent-rose-500"
                    />
                    <span>Mostrar pior bomba no Cartaz/Duelo</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGuild}
                      onChange={(e) => setShowGuild(e.target.checked)}
                      className="accent-amber-400"
                    />
                    <span>Incluir XP, Ouro e Troféus da Guilda</span>
                  </label>
                </div>
              </>
            )}
          </div>

          {/* 3. Exportar PNG */}
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/20 p-4 flex flex-col gap-3">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>3. Baixar Imagem PNG</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={exportStatus === 'exporting'}
                onClick={() => handleExportPng('story')}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-amber-400 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {exportStatus === 'done' ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                <span>{exportStatus === 'exporting' ? 'Gerando PNG...' : 'Baixar Story (1080×1920)'}</span>
              </button>

              <button
                type="button"
                disabled={exportStatus === 'exporting'}
                onClick={() => handleExportPng('feed')}
                className="py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 border border-white/15 text-xs font-black uppercase tracking-wider text-zinc-100 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-sky-300" />
                <span>Baixar Feed 4:5 (1080×1350)</span>
              </button>
            </div>

            {exportError && <p className="text-[11px] text-rose-300">{exportError}</p>}
            {exportStatus === 'done' && (
              <p className="text-[11px] text-emerald-300 font-bold">
                ✅ Imagem salva! Pronta para postar no Instagram Stories ou WhatsApp.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Modal Modo Print Limpo */}
      {cleanModalOpen && (
        <div
          onClick={() => setCleanModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 gap-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[390px] aspect-[9/16] rounded-[32px] overflow-hidden shadow-2xl border-2 border-white/15"
          >
            {renderTemplateCard(templateId, shareData)}
            <button
              type="button"
              onClick={() => setCleanModalOpen(false)}
              title="Fechar tela cheia"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <span className="text-xs text-zinc-400">Toque fora do cartão ou no X para voltar</span>
        </div>
      )}
    </section>
  );
}
