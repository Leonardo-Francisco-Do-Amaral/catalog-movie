import React from 'react';
import { Dices, Dna, Flame, Pin, Sparkles, Compass, CheckCircle2 } from 'lucide-react';

const MOOD_FILTERS = [
  { id: 'all', label: 'Tudo (Programação do Dia)', icon: Sparkles, cls: 'bg-amber-400 text-slate-950 border-amber-300' },
  { id: 'pinned', label: 'Fixados', icon: Pin, cls: 'bg-amber-500 text-slate-950 border-amber-300' },
  { id: 'queue', label: 'Fixados & Mix', icon: CheckCircle2, cls: 'bg-fuchsia-500 text-white border-fuchsia-300' },
  { id: 'dna', label: 'Meu DNA', icon: Dna, cls: 'bg-purple-500 text-white border-purple-300' },
  { id: 'missions', label: 'Missões & Metas', icon: Flame, cls: 'bg-cyan-400 text-slate-950 border-cyan-300' },
  { id: 'taste', label: 'Gosto & Descobertas', icon: Compass, cls: 'bg-rose-500 text-white border-rose-300' },
];

export default function StreamingMoodBar({
  activeMood = 'all',
  onSelectMood = () => {},
  tasteProfile = null,
  pinnedCount = 0,
  onPickRoulette = () => {},
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-lg">
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5 lg:pb-0">
        {MOOD_FILTERS.map((mood) => {
          const Icon = mood.icon;
          const active = activeMood === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => onSelectMood(mood.id)}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-black transition cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                active
                  ? mood.cls
                  : 'border-white/10 bg-zinc-900/80 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{mood.label}</span>
              {mood.id === 'pinned' && pinnedCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-black ${
                    active ? 'bg-slate-950/20 text-slate-950' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {pinnedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between lg:justify-end gap-2.5 shrink-0">
        {tasteProfile?.topGenres?.length > 0 && (
          <span className="hidden xl:inline-flex items-center gap-1 text-[10.5px] font-mono text-zinc-400 bg-zinc-900/90 border border-white/10 px-2.5 py-1.5 rounded-xl">
            <span>DNA:</span>
            <strong className="text-amber-300">
              {tasteProfile.topGenres.slice(0, 2).map((g) => g.name).join(' • ')}
            </strong>
          </span>
        )}

        <button
          type="button"
          onClick={onPickRoulette}
          title="Escolher um filme aleatório da sua fila / recomendações para assistir hoje e abrir com trailer"
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-500 hover:brightness-110 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-fuchsia-500/20 transition"
        >
          <Dices className="w-3.5 h-3.5" />
          <span>Arlequim Escolhe Hoje</span>
        </button>
      </div>
    </div>
  );
}
