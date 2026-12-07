import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, Sparkles } from 'lucide-react';

const METRIC_VIEWS = [
  {
    id: 'ratings',
    label: '⭐ Nota Pessoal vs Crítica',
    hint: 'Evolução da sua média (0–10) comparada à média externa por ano assistido',
    chartType: 'area',
  },
  {
    id: 'volume',
    label: '🎬 Volume & Horas',
    hint: 'Quantidade de filmes e total de horas acumuladas em cada temporada',
    chartType: 'bar',
  },
  {
    id: 'age',
    label: '⏳ Idade Média dos Filmes',
    hint: 'Quantos anos de diferença existiam entre o lançamento dos filmes e o ano em que você assistiu',
    chartType: 'area',
  },
  {
    id: 'world',
    label: '🌍 % Fora dos EUA',
    hint: 'Taxa de cinema internacional não-americano em cada ano assistido',
    chartType: 'bar',
  },
  {
    id: 'runtime',
    label: '⏱️ Duração Média (min)',
    hint: 'Duração média das obras assistidas em cada temporada',
    chartType: 'area',
  },
];

/**
 * Comparativo Multi-Ano & Máquina Analítica das Temporadas (Exclusivo de Estatísticas).
 */
export default function EvolutionLabSection({
  evolution,
  selectedYear = 'Geral',
  onSelectYear,
}) {
  const [metricView, setMetricView] = useState('ratings');

  const seasonsChrono = evolution?.seasonsChrono || [];
  const seasonsDesc = evolution?.seasonsDesc || [];
  const highlights = evolution?.highlights || {};

  if (seasonsChrono.length === 0) return null;

  const currentMetric = METRIC_VIEWS.find((m) => m.id === metricView) || METRIC_VIEWS[0];

  const highlightCards = [
    highlights.mostWatched && {
      key: 'mostWatched',
      icon: '🔥',
      title: 'Temporada Mais Intensa',
      year: highlights.mostWatched.year,
      detail: `${highlights.mostWatched.count} filmes (${highlights.mostWatched.hours}h)`,
      cls: 'border-cyan-500/35 bg-cyan-950/20 text-cyan-300',
    },
    highlights.highestRated && {
      key: 'highestRated',
      icon: '😍',
      title: 'Ano Mais Generoso',
      year: highlights.highestRated.year,
      detail: `Média ${highlights.highestRated.avgUserFormatted}`,
      cls: 'border-amber-500/35 bg-amber-950/20 text-amber-300',
    },
    highlights.strictestYear &&
      highlights.strictestYear.year !== highlights.highestRated?.year && {
        key: 'strictestYear',
        icon: '🔪',
        title: 'Ano Mais Exigente',
        year: highlights.strictestYear.year,
        detail: `Média ${highlights.strictestYear.avgUserFormatted}`,
        cls: 'border-rose-500/35 bg-rose-950/20 text-rose-300',
      },
    highlights.mostClassicAge && {
      key: 'mostClassicAge',
      icon: '🏺',
      title: 'Safra Mais Clássica',
      year: highlights.mostClassicAge.year,
      detail: `${highlights.mostClassicAge.avgReleaseAge} anos de idade média`,
      cls: 'border-purple-500/35 bg-purple-950/20 text-purple-300',
    },
    highlights.mostInternational && {
      key: 'mostInternational',
      icon: '🌍',
      title: 'Ano Mais Global',
      year: highlights.mostInternational.year,
      detail: `${highlights.mostInternational.nonUsaPct}% fora dos EUA`,
      cls: 'border-emerald-500/35 bg-emerald-950/20 text-emerald-300',
    },
  ].filter(Boolean);

  return (
    <section className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-zinc-950 via-cyan-950/10 to-zinc-950 p-5 sm:p-7 shadow-2xl flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> Observatório Multi-Ano • Exclusivo Estatísticas
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
            Evolução Entre Temporadas: Volume, Rigor Crítico &amp; DNA Cinéfilo
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Compare todas as suas temporadas lado a lado — descubra se você ficou mais exigente, mais internacional ou mais clássico ao longo dos anos.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-zinc-950/90 border border-zinc-800 p-1.5 rounded-2xl self-start lg:self-center">
          {METRIC_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => setMetricView(view.id)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                metricView === view.id
                  ? 'bg-cyan-400 text-slate-950 shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      </div>

      {/* Badges de Insights Automáticos */}
      {highlightCards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {highlightCards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => onSelectYear && onSelectYear(card.year)}
              className={`rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 cursor-pointer ${card.cls} ${
                selectedYear === card.year ? 'ring-2 ring-white/50' : ''
              }`}
              title={`Filtrar temporada ${card.year}`}
            >
              <div className="text-[10px] font-black uppercase tracking-wider opacity-85 flex items-center gap-1">
                <span>{card.icon}</span>
                <span className="truncate">{card.title}</span>
              </div>
              <div className="text-xl font-black font-mono text-white mt-1">{card.year}</div>
              <div className="text-[11px] font-mono opacity-90 truncate">{card.detail}</div>
            </button>
          ))}
        </div>
      )}

      {/* Gráfico Principal de Evolução */}
      <div className="rounded-2xl bg-zinc-900/55 border border-zinc-800/90 p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-zinc-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            {currentMetric.hint}
          </span>
          <span className="text-[10px] font-mono text-zinc-400">
            {seasonsChrono.length} temporada(s) registradas
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {metricView === 'ratings' ? (
              <AreaChart data={seasonsChrono} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="year" stroke="#52525b" tick={{ fill: '#e4e4e7', fontSize: 11, fontWeight: 'bold' }} />
                <YAxis domain={[4, 10]} stroke="#52525b" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avgUserNum"
                  name="Minha Média"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fill="#f59e0b"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="avgExt10Num"
                  name="Média Externa (IMDb/Meta/Rotten)"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fill="#22d3ee"
                  fillOpacity={0.1}
                />
              </AreaChart>
            ) : metricView === 'volume' ? (
              <BarChart data={seasonsChrono} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="year" stroke="#52525b" tick={{ fill: '#e4e4e7', fontSize: 11, fontWeight: 'bold' }} />
                <YAxis stroke="#52525b" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="count" name="Filmes" fill="#22d3ee" radius={[6, 6, 0, 0]} barSize={28} />
                <Bar dataKey="hours" name="Horas Totais" fill="#a855f7" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            ) : metricView === 'age' ? (
              <AreaChart data={seasonsChrono} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="year" stroke="#52525b" tick={{ fill: '#e4e4e7', fontSize: 11, fontWeight: 'bold' }} />
                <YAxis stroke="#52525b" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avgReleaseAge"
                  name="Idade Média (anos)"
                  stroke="#c084fc"
                  strokeWidth={2.5}
                  fill="#c084fc"
                  fillOpacity={0.2}
                />
              </AreaChart>
            ) : metricView === 'world' ? (
              <BarChart data={seasonsChrono} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="year" stroke="#52525b" tick={{ fill: '#e4e4e7', fontSize: 11, fontWeight: 'bold' }} />
                <YAxis domain={[0, 100]} stroke="#52525b" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="nonUsaPct" name="% Fora dos EUA" fill="#10b981" radius={[6, 6, 0, 0]} barSize={32} />
              </BarChart>
            ) : (
              <AreaChart data={seasonsChrono} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="year" stroke="#52525b" tick={{ fill: '#e4e4e7', fontSize: 11, fontWeight: 'bold' }} />
                <YAxis stroke="#52525b" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avgRuntime"
                  name="Duração Média (min)"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  fill="#38bdf8"
                  fillOpacity={0.2}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Planilha Comparativa Completa de Temporadas */}
      <div className="w-full overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-950/90 border-b border-zinc-800 text-[10px] font-black uppercase tracking-wider text-zinc-400">
              <th className="p-3">Temporada</th>
              <th className="p-3 text-center">Filmes</th>
              <th className="p-3 text-center">Horas</th>
              <th className="p-3 text-center">Dur. Média</th>
              <th className="p-3 text-center text-amber-300">Minha Média</th>
              <th className="p-3 text-center text-cyan-300">Crítica (0–10)</th>
              <th className="p-3 text-center">Seu Viés</th>
              <th className="p-3 text-center text-purple-300">Idade Média</th>
              <th className="p-3 text-center text-emerald-300">% Fora EUA</th>
              <th className="p-3 text-center">Notas 9+</th>
            </tr>
          </thead>
          <tbody>
            {seasonsDesc.map((s) => {
              const isSelected = selectedYear === s.year;
              const biasPositive = s.bias10 >= 0;
              return (
                <tr
                  key={s.year}
                  onClick={() => onSelectYear && onSelectYear(isSelected ? 'Geral' : s.year)}
                  className={`border-b border-zinc-800/50 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 hover:bg-cyan-500/20'
                      : 'hover:bg-zinc-900/60'
                  }`}
                  title={isSelected ? 'Clique para voltar à Campanha Geral' : `Clique para focar em ${s.year}`}
                >
                  <td className="p-3 font-mono font-black text-white flex items-center gap-2">
                    <span>{s.year}</span>
                    {isSelected && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 uppercase">
                        Ativo
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center font-mono font-bold text-zinc-200">{s.count}</td>
                  <td className="p-3 text-center font-mono text-zinc-300">{s.hours}h</td>
                  <td className="p-3 text-center font-mono text-zinc-300">{s.avgRuntime}m</td>
                  <td className="p-3 text-center font-mono font-black text-amber-300">
                    ⭐ {s.avgUserFormatted}
                  </td>
                  <td className="p-3 text-center font-mono text-cyan-300">{s.avgExt10Formatted}</td>
                  <td
                    className={`p-3 text-center font-mono font-black ${
                      s.biasFormatted === '—'
                        ? 'text-zinc-500'
                        : biasPositive
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {s.biasFormatted}
                  </td>
                  <td className="p-3 text-center font-mono text-purple-300">
                    {s.avgReleaseAge > 0 ? `${s.avgReleaseAge}a` : '—'}
                  </td>
                  <td className="p-3 text-center font-mono text-emerald-300">{s.nonUsaPct}%</td>
                  <td className="p-3 text-center font-mono text-zinc-300">
                    {s.masterpiecesCount} ({s.masterpiecesPct}%)
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
