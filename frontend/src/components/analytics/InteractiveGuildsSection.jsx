import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import PosterThumb from './PosterThumb';

const GUILD_CATEGORIES = [
  { key: 'directors', title: '🎬 Diretores', accent: 'text-amber-300' },
  { key: 'writers', title: '✍️ Roteiristas', accent: 'text-cyan-300' },
  { key: 'studios', title: '🏢 Estúdios', accent: 'text-purple-300' },
  { key: 'distributors', title: '📦 Distribuidoras', accent: 'text-emerald-300' },
  { key: 'tags', title: '🏷️ Minhas Tags', accent: 'text-rose-300' },
  { key: 'platforms', title: '📺 Plataformas / Mídias', accent: 'text-sky-300' },
];

/**
 * Observatório Interativo das 6 Guildas: ordenável por volume/média, com busca e drill-down de filmografia.
 */
export default function InteractiveGuildsSection({ interactiveGuilds }) {
  const [sortMode, setSortMode] = useState('count'); // 'count' | 'avgDesc' | 'avgAsc'
  const [minMovies, setMinMovies] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntity, setSelectedEntity] = useState(null); // { categoryTitle, item }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const processedBoxes = useMemo(() => {
    return GUILD_CATEGORIES.map((cat) => {
      const raw = interactiveGuilds?.[cat.key] || [];
      let list = raw.filter((item) => item.count >= minMovies);
      if (normalizedQuery) {
        list = list.filter((item) => item.name.toLowerCase().includes(normalizedQuery));
      }
      if (sortMode === 'avgDesc') {
        list = [...list]
          .filter((item) => item.ratedCount > 0)
          .sort((a, b) => b.avgRating - a.avgRating || b.count - a.count);
      } else if (sortMode === 'avgAsc') {
        list = [...list]
          .filter((item) => item.ratedCount > 0)
          .sort((a, b) => a.avgRating - b.avgRating || b.count - a.count);
      } else {
        list = [...list].sort((a, b) => b.count - a.count || b.avgRating - a.avgRating);
      }

      return {
        ...cat,
        totalAvailable: raw.length,
        list: list.slice(0, 25),
      };
    });
  }, [interactiveGuilds, minMovies, normalizedQuery, sortMode]);

  return (
    <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 sm:p-7 flex flex-col gap-5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
            🕴️ Observatório Interativo &amp; Drill-Down
          </span>
          <h2 className="text-xl font-black text-white mt-0.5">
            Guildas Dominantes: Diretores, Roteiristas, Estúdios, Distribuidoras, Tags &amp; Plataformas
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Ordene por volume ou nota média, filtre por quantidade mínima e clique em qualquer item para inspecionar todos os filmes assistidos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nome..."
              className="pl-8 pr-7 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60 w-44"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-xl text-[11px] font-black">
            {[
              { id: 'count', label: '🔥 Mais Vistos' },
              { id: 'avgDesc', label: '⭐ Melhor Média' },
              { id: 'avgAsc', label: '💀 Pior Média' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortMode(s.id)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all ${
                  sortMode === s.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-xl text-[11px] font-mono font-bold">
            {[1, 2, 3, 5].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setMinMovies(min)}
                className={`px-2 py-1 rounded-lg cursor-pointer transition-all ${
                  minMovies === min
                    ? 'bg-cyan-400 text-slate-950 font-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {min}+
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Painel Inline de Filmografia Selecionada */}
      {selectedEntity && (
        <div className="rounded-2xl bg-gradient-to-br from-amber-950/25 via-zinc-900 to-zinc-950 border border-amber-400/50 p-4 flex flex-col gap-3 shadow-lg">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-2.5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                {selectedEntity.categoryTitle} • Inspeção Completa
              </span>
              <h3 className="text-lg font-black text-white">
                {selectedEntity.item.name}{' '}
                <span className="text-xs font-mono text-zinc-400 font-bold">
                  ({selectedEntity.item.count} filmes • {selectedEntity.item.totalHours}h • Média ⭐{' '}
                  {selectedEntity.item.avgFormatted})
                </span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEntity(null)}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
              title="Fechar inspeção"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {selectedEntity.item.movies.map((m, idx) => (
              <div
                key={`${m.id}_${idx}`}
                className="rounded-xl bg-zinc-950/90 border border-zinc-800/90 p-2.5 flex items-center gap-2.5"
              >
                <PosterThumb url={m.poster_url} title={m.title} className="w-10 h-14 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-white truncate">{m.title}</div>
                  <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                    Lanç: {m.release_year || '—'} {m.year_seen ? `• Visto: ${m.year_seen}` : ''}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-400">
                    {m.runtime > 0 ? `${m.runtime} min` : '—'}
                  </div>
                </div>
                {m.user_rating !== null && (
                  <span className="text-xs font-mono font-black text-amber-300 shrink-0">
                    ⭐ {Number(m.user_rating).toFixed(3)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {processedBoxes.map((gBox) => (
          <div
            key={gBox.key}
            className="rounded-2xl bg-zinc-900/55 border border-zinc-800 p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className={`text-xs font-black uppercase tracking-wider ${gBox.accent}`}>
                {gBox.title}
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                {gBox.list.length}/{gBox.totalAvailable}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-1">
              {gBox.list.map((item, idx) => {
                const isSelected =
                  selectedEntity?.item?.name === item.name &&
                  selectedEntity?.categoryTitle === gBox.title;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() =>
                      setSelectedEntity(
                        isSelected ? null : { categoryTitle: gBox.title, item }
                      )
                    }
                    className={`w-full text-left rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-400/60'
                        : 'bg-zinc-950/80 border-zinc-800/80 hover:border-zinc-600 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="font-bold text-zinc-200 truncate">
                      <span className="font-mono text-zinc-500 mr-1.5">{idx + 1}.</span>
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 font-mono">
                      <span className="text-[10px] text-amber-300 font-bold">
                        ⭐ {item.avgFormatted}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-800 text-white font-black text-[11px]">
                        {item.count}x
                      </span>
                    </div>
                  </button>
                );
              })}
              {gBox.list.length === 0 && (
                <span className="text-xs text-zinc-500 italic py-4 text-center">
                  Nenhum resultado com este filtro
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
