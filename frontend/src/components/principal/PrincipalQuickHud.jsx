import React from 'react';
import {
  ArrowRight,
  Film,
  Plus,
  RefreshCw,
} from 'lucide-react';

export default function PrincipalQuickHud({
  moviesCount = 0,
  xpStatus = null,
  walkOfFamePackCount = 0,
  pendingCoprodCount = 0,
  guildReadyCount = 0,
  futureCapsuleReadyCount = 0,
  futureCapsuleAlertCount = 0,
  physicalShelfPendingCount = 0,
  refreshingFeed = false,
  onRefreshFeed = () => {},
  onAddMovie = () => {},
  onNavigateTab = () => {},
  onSubTabChange = () => {},
}) {
  const level = Number(xpStatus?.level || 1);
  const rankTitle = xpStatus?.rankTitle || xpStatus?.title || 'Cinéfilo';
  const levelProgressPct = Math.max(0, Math.min(100, Number(xpStatus?.progressPercent ?? 0)));

  const alerts = [
    walkOfFamePackCount > 0 && {
      key: 'wof',
      label: `🎁 ${walkOfFamePackCount} pacotinho(s) no Álbum`,
      cls: 'border-rose-400/55 bg-rose-500/15 hover:bg-rose-500/25 text-rose-100',
      onClick: () => onSubTabChange('walk_of_fame'),
    },
    pendingCoprodCount > 0 && {
      key: 'coprod',
      label: `⚠️ ${pendingCoprodCount} coprodução(ões) pendente(s)`,
      cls: 'border-amber-400/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100',
      onClick: () => onSubTabChange('challenge'),
    },
    guildReadyCount > 0 && {
      key: 'guild',
      label: `⚔️ ${guildReadyCount} recompensa(s) na Guilda`,
      cls: 'border-fuchsia-400/55 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 text-fuchsia-100',
      onClick: () => onNavigateTab('guilda'),
    },
    futureCapsuleReadyCount > 0 && {
      key: 'cap_ready',
      label: `🔮 ${futureCapsuleReadyCount} cápsula(s) p/ romper selo`,
      cls: 'border-purple-400/55 bg-purple-500/15 hover:bg-purple-500/25 text-purple-100',
      onClick: () => onNavigateTab('retrospective', 'future'),
    },
    futureCapsuleAlertCount > 0 && {
      key: 'cap_alert',
      label: `🎟️ ${futureCapsuleAlertCount} estreia(s) no Cofre`,
      cls: 'border-emerald-400/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100',
      onClick: () => onNavigateTab('retrospective', 'future'),
    },
    physicalShelfPendingCount > 0 && {
      key: 'physical_shelf',
      label: `💿 ${physicalShelfPendingCount} disco(s) p/ guardar na estante`,
      cls: 'border-sky-400/60 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100',
      onClick: () => onSubTabChange('physical_shelf'),
    },
  ].filter(Boolean);

  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#161022]/90 via-zinc-950/95 to-zinc-950 p-3.5 sm:p-4 shadow-xl flex flex-col xl:flex-row xl:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl border border-amber-400/30 bg-amber-500/10">
          <Film className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-black text-white leading-tight">
              Nv. {level} • {rankTitle}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="w-24 h-1.5 rounded-full bg-zinc-900 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-fuchsia-400"
                  style={{ width: `${levelProgressPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-zinc-400">
                {Math.round(levelProgressPct)}% • {moviesCount} filmes
              </span>
            </div>
          </div>
        </div>

        {alerts.length > 0 ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            {alerts.map((al) => (
              <button
                key={al.key}
                type="button"
                onClick={al.onClick}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition cursor-pointer inline-flex items-center gap-1 ${al.cls}`}
              >
                <span>{al.label}</span>
                <ArrowRight className="w-3 h-3 opacity-80" />
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[11px] font-semibold text-emerald-300/90 bg-emerald-500/10 border border-emerald-400/25 px-2.5 py-1 rounded-xl">
            ✓ Tudo em dia nos seus alertas
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <button
          type="button"
          disabled={refreshingFeed}
          onClick={onRefreshFeed}
          title="Sortear uma nova programação do dia"
          className="px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-300 ${refreshingFeed ? 'animate-spin' : ''}`} />
          <span>{refreshingFeed ? 'Sorteando...' : 'Novo Sorteio'}</span>
        </button>

        <button
          type="button"
          onClick={onAddMovie}
          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/15 transition"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Adicionar Filme</span>
        </button>
      </div>
    </section>
  );
}
