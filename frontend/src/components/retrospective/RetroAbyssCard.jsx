import React from 'react';
import { Flame, Film, Lock, Sparkles, Swords } from 'lucide-react';
import { formatRuntime, resolvePosterUrl } from '../../utils/analyticsEngine';

export default function RetroAbyssCard({ selectedYear, abyss, unlocked = false }) {
  if (!abyss?.bestMovie || !abyss?.worstMovie) return null;

  if (!unlocked) {
    return (
      <section className="relative overflow-hidden rounded-3xl border border-dashed border-purple-500/35 bg-gradient-to-r from-amber-950/15 via-zinc-950 to-rose-950/15 p-5 sm:p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-400/35 flex items-center justify-center text-purple-300">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-zinc-200">
                O Abismo de {selectedYear} — Do Céu ao Inferno
              </h3>
              <p className="text-[11px] text-zinc-400">
                Confronto final lacrado até o fim da animação do Mural Ouro vs. Sangue acima.
              </p>
            </div>
          </div>

          <div className="px-3.5 py-1.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs font-mono font-black text-zinc-400">
            🔒 Aguardando revelação
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
          <div className="rounded-2xl border border-dashed border-amber-500/25 bg-zinc-950/80 p-4 flex items-center gap-4 min-h-[116px]">
            <div className="w-16 sm:w-20 aspect-[2/3] rounded-xl border border-zinc-800 bg-zinc-900 flex items-center justify-center text-amber-400/60 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase">
                <Sparkles className="w-3 h-3" />
                <span>#1 Melhor do Ano</span>
              </span>
              <div className="text-xs font-bold text-zinc-500 mt-2">
                Campeão secreto • revelação ao final do duelo
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 px-4 py-2 text-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Abismo</div>
            <div className="w-40 md:w-36 h-3 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden p-0.5">
              <div className="h-full w-1/4 rounded-full bg-zinc-700" />
            </div>
            <div className="text-[10px] font-mono text-zinc-500">Δ ??? pts de distância</div>
          </div>

          <div className="rounded-2xl border border-dashed border-rose-500/25 bg-zinc-950/80 p-4 flex items-center gap-4 min-h-[116px]">
            <div className="w-16 sm:w-20 aspect-[2/3] rounded-xl border border-zinc-800 bg-zinc-900 flex items-center justify-center text-rose-400/60 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 text-[10px] font-black uppercase">
                <Flame className="w-3 h-3" />
                <span>#1 Pior do Ano</span>
              </span>
              <div className="text-xs font-bold text-zinc-500 mt-2">
                Maior bomba secreta • revelação ao final do duelo
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const bestPoster = resolvePosterUrl(abyss.bestMovie.poster_url);
  const worstPoster = resolvePosterUrl(abyss.worstMovie.poster_url);
  const gapPct = Math.min(100, Math.max(8, (abyss.gapPoints / 10) * 100));

  return (
    <section className="relative overflow-hidden rounded-3xl border border-purple-500/35 bg-gradient-to-r from-amber-950/30 via-zinc-950 to-rose-950/35 p-5 sm:p-6 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <Swords className="w-5 h-5 text-purple-300" />
          <div>
            <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-zinc-100">
              O Abismo de {selectedYear} — Do Céu ao Inferno
            </h3>
            <p className="text-[11px] text-zinc-400">
              A distância exata entre o seu filme mais amado e a maior decepção da temporada.
            </p>
          </div>
        </div>

        <div className="px-3.5 py-1.5 rounded-2xl bg-purple-500/15 border border-purple-400/40 text-xs font-mono font-black text-purple-200">
          Δ {abyss.gapPoints.toFixed(3)} pts de distância
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
        {/* #1 Melhor */}
        <div className="rounded-2xl border border-amber-400/45 bg-amber-950/20 p-4 flex items-center gap-4">
          <div className="w-16 sm:w-20 aspect-[2/3] rounded-xl overflow-hidden shrink-0 border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.3)] bg-zinc-900">
            {bestPoster ? (
              <img src={bestPoster} alt={abyss.bestMovie.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-600">
                <Film className="w-5 h-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
              <Sparkles className="w-3 h-3" />
              <span>#1 Melhor do Ano</span>
            </span>
            <h4 className="text-sm sm:text-base font-black text-white mt-1.5 line-clamp-2">
              {abyss.bestMovie.title}
            </h4>
            <div className="mt-1 flex items-center gap-3 text-xs">
              <span className="font-mono font-black text-amber-300 text-base">
                ⭐ {abyss.bestRating.toFixed(3)}
              </span>
              <span className="text-zinc-400 text-[11px]">
                Média Top 5: <strong className="text-amber-200">{abyss.top5Avg.toFixed(3)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Medidor Central */}
        <div className="flex flex-col items-center justify-center gap-2 px-2 py-2 text-center">
          <div className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Abismo</div>
          <div className="w-40 md:w-36 h-3 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-purple-500 to-rose-500"
              style={{ width: `${gapPct}%` }}
            />
          </div>
          <div className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
            Soma da duração dos 5 filmes
          </div>
          <div className="text-[11px] font-mono text-zinc-300 leading-relaxed">
            <span>⏱️ {formatRuntime(abyss.top5RuntimeMin)} curtidas nos 5 melhores</span>
            <br />
            <span>🔥 {formatRuntime(abyss.bottom5RuntimeMin)} aguentadas nos 5 piores</span>
          </div>
        </div>

        {/* #1 Pior */}
        <div className="rounded-2xl border border-rose-500/45 bg-rose-950/20 p-4 flex items-center gap-4">
          <div className="w-16 sm:w-20 aspect-[2/3] rounded-xl overflow-hidden shrink-0 border-2 border-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.3)] bg-zinc-900">
            {worstPoster ? (
              <img src={worstPoster} alt={abyss.worstMovie.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-600">
                <Film className="w-5 h-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase">
              <Flame className="w-3 h-3" />
              <span>#1 Pior do Ano</span>
            </span>
            <h4 className="text-sm sm:text-base font-black text-white mt-1.5 line-clamp-2">
              {abyss.worstMovie.title}
            </h4>
            <div className="mt-1 flex items-center gap-3 text-xs">
              <span className="font-mono font-black text-rose-300 text-base">
                💀 {abyss.worstRating.toFixed(3)}
              </span>
              <span className="text-zinc-400 text-[11px]">
                Média 5 Piores: <strong className="text-rose-200">{abyss.bottom5Avg.toFixed(3)}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
