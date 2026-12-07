import React, { useState } from 'react';
import { Clock, History, Stethoscope, CheckCircle2, AlertTriangle } from 'lucide-react';

/**
 * Métricas inéditas do Laboratório: Idade do Cinema, Duração & Mídias, Saúde/Backlog do Catálogo.
 */
export default function CatalogLabSection({ catalogLab }) {
  const [activeHealthId, setActiveHealthId] = useState(null);

  if (!catalogLab || catalogLab.totalMovies === 0) return null;

  const {
    avgReleaseAge = 0,
    medianReleaseYear = null,
    ageCohorts = [],
    runtimeBuckets = [],
    platformBenchmarks = [],
    completenessPct = 100,
    healthItems = [],
  } = catalogLab;

  const selectedHealth = healthItems.find((h) => h.id === activeHealthId) || null;

  return (
    <section className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Idade do Cinema (Gap Lançamento vs Ano Assistido) */}
        <div className="rounded-3xl bg-zinc-950/90 border border-purple-500/30 p-5 sm:p-6 flex flex-col gap-4 shadow-xl">
          <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Gap Temporal do Cinema
              </span>
              <h3 className="text-lg font-black text-white mt-0.5">
                Idade dos Filmes Quando Você Assiste
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Diferença entre o ano de lançamento da obra e o ano em que foi vista.
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-black font-mono text-purple-300">{avgReleaseAge} anos</div>
              <div className="text-[10px] font-mono text-zinc-400">
                Mediana: {medianReleaseYear || '—'}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {ageCohorts.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-zinc-900/65 border border-zinc-800/80 px-3.5 py-2.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-white truncate">{c.title}</span>
                    <span className="text-[10px] font-mono text-zinc-400 shrink-0">({c.label})</span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono">
                    <span className="text-[11px] text-amber-300 font-black">⭐ {c.avgUser}</span>
                    <span className="text-xs font-black text-purple-300">
                      {c.count} ({c.pct}%)
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 rounded-full"
                    style={{ width: `${Math.min(100, c.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Duração & Comparativo de Mídias / Plataformas */}
        <div className="rounded-3xl bg-zinc-950/90 border border-sky-500/30 p-5 sm:p-6 flex flex-col gap-4 shadow-xl">
          <div className="border-b border-zinc-800/80 pb-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-sky-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Pace &amp; Formatos de Exibição
            </span>
            <h3 className="text-lg font-black text-white mt-0.5">
              Faixas de Duração &amp; Rendimento por Plataforma
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Como sua nota média varia conforme o tamanho do filme e onde você assistiu.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {runtimeBuckets.map((rb) => (
              <div
                key={rb.id}
                className="rounded-2xl bg-zinc-900/70 border border-zinc-800/80 p-3 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-black text-white truncate">{rb.title}</span>
                  <span className="font-mono text-sky-300 font-black">{rb.pct}%</span>
                </div>
                <div className="flex items-baseline justify-between text-xs font-mono mt-0.5">
                  <span className="text-zinc-300 font-bold">{rb.count} filmes</span>
                  <span className="text-amber-300 font-black">⭐ {rb.avgUser}</span>
                </div>
                <span className="text-[10px] font-mono text-zinc-500">{rb.label}</span>
              </div>
            ))}
          </div>

          {platformBenchmarks.length > 0 && (
            <div className="flex flex-col gap-2 pt-2 border-t border-zinc-800/80">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                📺 Comparativo de Nota &amp; Minutagem por Mídia / Plataforma
              </span>
              <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                {platformBenchmarks.slice(0, 8).map((p) => (
                  <div
                    key={p.name}
                    className="rounded-xl bg-zinc-900/60 border border-zinc-800/80 px-3 py-1.5 flex items-center justify-between text-xs gap-2"
                  >
                    <span className="font-bold text-zinc-100 truncate">{p.name}</span>
                    <div className="flex items-center gap-3 font-mono text-[11px] shrink-0">
                      <span className="text-zinc-400">{p.avgRuntime}m méd</span>
                      <span className="text-amber-300 font-black">⭐ {p.avgUser}</span>
                      <span className="px-2 py-0.5 rounded bg-zinc-800 text-white font-black">
                        {p.count}x ({p.pct}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Card 3: Auditor & Saúde do Catálogo */}
      <div className="rounded-3xl bg-zinc-950/90 border border-emerald-500/30 p-5 sm:p-6 flex flex-col gap-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5" /> Auditor do Catálogo • Backlog de Metadados
            </span>
            <h3 className="text-lg font-black text-white mt-0.5">
              Saúde &amp; Completude da Sua Base ({catalogLab.totalMovies} obras)
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Clique em qualquer pendência para visualizar exatamente quais filmes ainda precisam de preenchimento.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-zinc-900/80 border border-emerald-500/35 px-4 py-2.5 rounded-2xl shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                Índice de Saúde
              </div>
              <div className="text-2xl font-black font-mono text-emerald-300 leading-none">
                {completenessPct}%
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {healthItems.map((item) => {
            const isClean = item.count === 0;
            const isActive = activeHealthId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={isClean}
                onClick={() => setActiveHealthId(isActive ? null : item.id)}
                className={`rounded-2xl border p-3 text-left flex flex-col justify-between gap-1.5 transition-all ${
                  isClean
                    ? 'bg-emerald-950/15 border-emerald-500/25 opacity-80 cursor-default'
                    : isActive
                      ? 'bg-amber-500/20 border-amber-400 shadow-md cursor-pointer'
                      : 'bg-zinc-900/70 border-zinc-800 hover:border-amber-400/50 cursor-pointer'
                }`}
                title={item.hint}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-base">{item.icon}</span>
                  {isClean ? (
                    <span className="text-[10px] font-mono font-black text-emerald-400">100%</span>
                  ) : (
                    <span className="text-[10px] font-mono font-black text-amber-300 flex items-center gap-0.5">
                      <AlertTriangle className="w-3 h-3" /> {item.count}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-black text-white leading-tight">{item.label}</div>
                <div className="text-[10px] font-mono text-zinc-400">
                  {isClean ? 'Tudo preenchido' : `${item.pctOk}% completo`}
                </div>
              </button>
            );
          })}
        </div>

        {selectedHealth && selectedHealth.movies.length > 0 && (
          <div className="rounded-2xl bg-zinc-900/80 border border-amber-500/40 p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-black text-amber-300">
                {selectedHealth.icon} {selectedHealth.label} — {selectedHealth.count} obra(s) pendente(s)
              </span>
              <button
                type="button"
                onClick={() => setActiveHealthId(null)}
                className="text-[11px] font-mono text-zinc-400 hover:text-white cursor-pointer"
              >
                Fechar lista
              </button>
            </div>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
              {selectedHealth.movies.slice(0, 60).map((m, i) => (
                <span
                  key={`${m.id}_${i}`}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200"
                >
                  {m.title}{' '}
                  <span className="font-mono text-zinc-500">
                    ({m.release_year || '—'})
                  </span>
                </span>
              ))}
              {selectedHealth.movies.length > 60 && (
                <span className="text-[11px] font-mono text-zinc-400 px-2 py-1">
                  +{selectedHealth.movies.length - 60} obra(s)...
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
