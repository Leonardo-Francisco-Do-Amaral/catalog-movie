import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Scale, Flame } from 'lucide-react';
import PosterThumb from './PosterThumb';

/**
 * Laboratório de Notas, Divergências Críticas, Pirâmide de Qualidade & Gêneros.
 */
export default function RatingsLabSection({ pantheon, ratingsLab }) {
  const [divergenceTab, setDivergenceTab] = useState('userLoved'); // 'userLoved' | 'criticLoved' | 'sync'
  const [genreSort, setGenreSort] = useState('count'); // 'count' | 'avgDesc'
  const [minGenreMovies, setMinGenreMovies] = useState(2);
  const [showFourThrones, setShowFourThrones] = useState(false);

  const agreement = ratingsLab?.agreementStats || {};
  const qualityTiers = ratingsLab?.qualityTiers || [];

  const filteredGenres = useMemo(() => {
    const genreMatrixRaw = ratingsLab?.genreMatrix || [];
    const base = genreMatrixRaw.filter((g) => g.count >= minGenreMovies);
    const list = base.length > 0 ? base : genreMatrixRaw;
    return [...list].sort((a, b) =>
      genreSort === 'avgDesc'
        ? b.avgUser - a.avgUser || b.count - a.count
        : b.count - a.count || b.avgUser - a.avgUser
    );
  }, [ratingsLab?.genreMatrix, minGenreMovies, genreSort]);

  const divergenceList =
    divergenceTab === 'userLoved'
      ? ratingsLab?.userLovedMore || []
      : divergenceTab === 'criticLoved'
        ? ratingsLab?.criticsLovedMore || []
        : ratingsLab?.closestSync || [];

  const throneColumns = [
    {
      key: 'unified4',
      title: '🌟 Top 5 Todas as 4 Notas',
      subtitle: 'Consenso normalizado (0–100): Minha, IMDb, Meta e Rotten',
      border: 'border-amber-500/35',
      badgeBg: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
      items: pantheon?.top5Unified || [],
      renderScore: (m) => `${m.unifiedFormatted}/100`,
    },
    {
      key: 'imdb',
      title: '🟡 Top 5 IMDb',
      subtitle: 'A elite segundo o público mundial',
      border: 'border-yellow-500/35',
      badgeBg: 'bg-yellow-500/20 border-yellow-400/50 text-yellow-200',
      items: pantheon?.top5Imdb || [],
      renderScore: (m) => `${Number(m.rawImdb).toFixed(1)} / 10`,
    },
    {
      key: 'meta',
      title: '🟩 Top 5 Metacritic',
      subtitle: 'A nata da crítica especializada',
      border: 'border-emerald-500/35',
      badgeBg: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200',
      items: pantheon?.top5Metacritic || [],
      renderScore: (m) => `${m.rawMeta} / 100`,
    },
    {
      key: 'rotten',
      title: '🍅 Top 5 Rotten Tomatoes',
      subtitle: 'Maior aprovação no Tomatômetro',
      border: 'border-rose-500/35',
      badgeBg: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
      items: pantheon?.top5Rotten || [],
      renderScore: (m) => `${m.rawRotten}%`,
    },
  ];

  return (
    <section className="flex flex-col gap-6">
      {/* Arena de Divergências Críticas + Termômetro dos 4 Juízes */}
      <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-zinc-950 via-amber-950/15 to-zinc-950 p-5 sm:p-7 shadow-2xl flex flex-col gap-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" /> Laboratório de Notas &amp; Divergências Críticas
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
              Você vs Crítica Mundial: Choques de Opinião &amp; Sintonia Fina
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Analisando {agreement.comparedCount || 0} filmes com nota pessoal e pelo menos 2 notas externas — viés médio:{' '}
              <strong className={agreement.avgBias10 >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                {agreement.avgBias10 >= 0 ? '+' : ''}
                {Number(agreement.avgBias10 || 0).toFixed(2)} pts
              </strong>{' '}
              na escala 0–10 ({agreement.warmerPct || 0}% acima da crítica • {agreement.alignedPct || 0}% alinhado •{' '}
              {agreement.stricterPct || 0}% mais rigoroso).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-zinc-950 border border-zinc-800 p-1 rounded-2xl self-start lg:self-center">
            <button
              type="button"
              onClick={() => setDivergenceTab('userLoved')}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                divergenceTab === 'userLoved'
                  ? 'bg-amber-400 text-slate-950 shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              🔥 Você Amou Mais
            </button>
            <button
              type="button"
              onClick={() => setDivergenceTab('criticLoved')}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                divergenceTab === 'criticLoved'
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              🧊 Crítica Amou Mais
            </button>
            <button
              type="button"
              onClick={() => setDivergenceTab('sync')}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                divergenceTab === 'sync'
                  ? 'bg-emerald-400 text-slate-950 shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              🤝 Sintonia Máxima
            </button>
          </div>
        </div>

        {/* Cards de Divergência */}
        {divergenceList.length === 0 ? (
          <div className="text-center py-8 text-xs text-zinc-500 italic">
            Sem filmes suficientes com notas externas nesta seleção.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {divergenceList.map((item, idx) => {
              const isWarm = item.delta10 >= 0;
              return (
                <div
                  key={item.movie.movie_id || item.movie.id || idx}
                  className="rounded-2xl bg-zinc-900/75 border border-zinc-800/90 p-4 flex flex-col justify-between gap-3 hover:border-zinc-700 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <PosterThumb
                      url={item.movie.poster_url}
                      title={item.movie.title}
                      className="w-14 h-20 rounded-xl shadow-md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-black text-zinc-400">
                          #{idx + 1} • {item.movie.release_year || '—'}
                        </span>
                        <span
                          className={`text-[11px] font-mono font-black px-2 py-0.5 rounded-lg border ${
                            divergenceTab === 'sync'
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                              : isWarm
                                ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                                : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                          }`}
                        >
                          {isWarm ? '+' : ''}
                          {item.delta10.toFixed(2)} pts
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-white line-clamp-2 leading-snug mt-1">
                        {item.movie.title}
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/80 text-xs font-mono">
                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-2.5 py-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-amber-300 font-sans font-bold">Você</span>
                      <span className="font-black text-white">{item.rawUser.toFixed(3)}</span>
                    </div>
                    <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-cyan-300 font-sans font-bold">Mundo</span>
                      <span className="font-black text-cyan-200">{item.avgExt10.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Termômetro Comparativo dos 4 Juízes */}
        <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-zinc-200">
              ⚖️ Termômetro dos 4 Juízes (Média Geral Normalizada 0–100 no Catálogo)
            </span>
            {pantheon?.harshest && pantheon?.mostGenerous && (
              <span className="text-[11px] text-cyan-300 font-bold">
                Mais Generoso:{' '}
                <strong>
                  {pantheon.mostGenerous.shortLabel} ({pantheon.mostGenerous.avg100.toFixed(1)})
                </strong>{' '}
                • Mais Carrasco:{' '}
                <strong className="text-rose-300">
                  {pantheon.harshest.shortLabel} ({pantheon.harshest.avg100.toFixed(1)})
                </strong>
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(pantheon?.judges || []).map((j) => (
              <div
                key={j.id}
                className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-zinc-200">
                    {j.icon} {j.label}
                  </span>
                  <span className={`font-mono font-black ${j.textColor}`}>{j.avg100.toFixed(1)}/100</span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${j.barColor}`}
                    style={{ width: `${Math.min(100, j.avg100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-zinc-400">
                  Escala original: {j.rawDisplay} ({j.count} filmes)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pirâmide de Patamares + Matriz Analítica por Gênero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Esquerda (5 cols): Pirâmide de Qualidade */}
        <div className="lg:col-span-5 rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 sm:p-6 flex flex-col gap-4 shadow-xl">
          <div className="border-b border-zinc-800/80 pb-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
              🔺 Pirâmide das Notas Pessoais
            </span>
            <h3 className="text-lg font-black text-white mt-0.5">
              Patamares de Qualidade ({ratingsLab?.totalRated || 0} avaliados)
            </h3>
          </div>

          <div className="flex flex-col gap-3">
            {qualityTiers.map((tier) => (
              <div key={tier.id} className="rounded-2xl bg-zinc-900/65 border border-zinc-800/80 p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span>{tier.icon}</span>
                    <span className="font-black text-white truncate">{tier.title}</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${tier.badgeCls}`}>
                      {tier.label}
                    </span>
                  </div>
                  <span className="font-mono font-black text-zinc-200 shrink-0">
                    {tier.count} ({tier.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${tier.barCls}`}
                    style={{ width: `${Math.min(100, tier.pct)}%` }}
                  />
                </div>
                {tier.avgRuntime > 0 && (
                  <span className="text-[10px] font-mono text-zinc-400">
                    Duração média nesse patamar: {tier.avgRuntime} min
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Direita (7 cols): Raio-X por Gênero */}
        <div className="lg:col-span-7 rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 sm:p-6 flex flex-col gap-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> Matriz de Gêneros
              </span>
              <h3 className="text-lg font-black text-white mt-0.5">
                Volume vs Qualidade Real por Gênero
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGenreSort('count')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer border ${
                  genreSort === 'count'
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                Mais Vistos
              </button>
              <button
                type="button"
                onClick={() => setGenreSort('avgDesc')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer border ${
                  genreSort === 'avgDesc'
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                Maior Média
              </button>
              <button
                type="button"
                onClick={() => setMinGenreMovies((prev) => (prev === 1 ? 3 : 1))}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-700 cursor-pointer"
              >
                Mín: {minGenreMovies}+
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
            {filteredGenres.map((g, idx) => (
              <div
                key={g.name}
                className="rounded-xl bg-zinc-900/70 border border-zinc-800/80 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-zinc-500 font-bold w-5">#{idx + 1}</span>
                  <span className="font-black text-white truncate">{g.name}</span>
                  {g.masterpieces > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                      💎 {g.masterpieces}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                  <span className="text-zinc-400">{g.hours}h</span>
                  <span
                    className={
                      g.bias10 >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'
                    }
                    title="Diferença entre sua média e a crítica externa"
                  >
                    {g.bias10 >= 0 ? '+' : ''}
                    {g.bias10.toFixed(2)}
                  </span>
                  <span className="text-amber-300 font-black">⭐ {g.avgUserFormatted}</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-white font-black">
                    {g.count}x
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tronos Externos em Gaveta Opcional Colapsável */}
      <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-4 sm:p-5 flex flex-col gap-4">
        <button
          type="button"
          onClick={() => setShowFourThrones((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
        >
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
              🏛️ Consenso &amp; Plataformas Externas
            </span>
            <h3 className="text-base font-black text-white group-hover:text-amber-200 transition-colors">
              Os 4 Tronos: Top 5 Todas as 4 Notas, IMDb, Metacritic &amp; Rotten Tomatoes
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-black uppercase tracking-wider shrink-0">
            <span>{showFourThrones ? 'Recolher' : 'Espiar Top 5'}</span>
            {showFourThrones ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showFourThrones && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pt-2 border-t border-zinc-800/80">
            {throneColumns.map((col) => (
              <div
                key={col.key}
                className={`rounded-2xl bg-zinc-900/60 border ${col.border} p-4 flex flex-col gap-3`}
              >
                <div className="border-b border-zinc-800/80 pb-2">
                  <h4 className="text-sm font-black text-white">{col.title}</h4>
                  <p className="text-[11px] text-zinc-400">{col.subtitle}</p>
                </div>

                <div className="flex flex-col gap-2">
                  {col.items.map((m, idx) => (
                    <div
                      key={m.movie_id || m.id}
                      className="rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-2 flex items-center gap-2.5"
                    >
                      <span className="w-5 text-center font-mono text-xs font-black text-zinc-400 shrink-0">
                        #{idx + 1}
                      </span>
                      <PosterThumb url={m.poster_url} title={m.title} className="w-9 h-13 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-white truncate">{m.title}</div>
                        <div className="text-[10px] font-mono text-zinc-400">{m.release_year || '—'}</div>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-black px-2 py-0.5 rounded-lg border shrink-0 ${col.badgeBg}`}
                      >
                        {col.renderScore(m)}
                      </span>
                    </div>
                  ))}
                  {col.items.length === 0 && (
                    <div className="text-xs text-zinc-500 italic py-4 text-center">Sem dados</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
