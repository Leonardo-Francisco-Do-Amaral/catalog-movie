import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

const CATEGORY_CATALOG = [
  {
    system: 'trophy',
    label: 'Troféus',
    shortLabel: 'Troféus',
    icon: '🏆',
    chipIdle:
      'bg-amber-950/55 border-amber-400/35 text-amber-100 hover:border-amber-300/75 hover:bg-amber-900/45',
    chipActive:
      'bg-gradient-to-r from-amber-400/30 to-orange-500/25 border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.28)]',
    countPill: 'bg-amber-400/25 text-amber-200 border-amber-300/50',
    drawerTone: 'border-amber-400/45 bg-gradient-to-br from-amber-950/35 via-zinc-950/90 to-black/80',
    accentText: 'text-amber-300',
  },
  {
    system: 'walk_of_fame',
    label: 'Álbum da Fama',
    shortLabel: 'Álbum da Fama',
    icon: '🌟',
    chipIdle:
      'bg-yellow-950/50 border-yellow-400/35 text-yellow-100 hover:border-yellow-300/75 hover:bg-yellow-900/40',
    chipActive:
      'bg-gradient-to-r from-yellow-400/30 to-amber-500/25 border-yellow-300 text-yellow-50 shadow-[0_0_16px_rgba(250,204,21,0.28)]',
    countPill: 'bg-yellow-400/25 text-yellow-200 border-yellow-300/50',
    drawerTone: 'border-yellow-400/45 bg-gradient-to-br from-yellow-950/30 via-zinc-950/90 to-black/80',
    accentText: 'text-yellow-300',
  },
  {
    system: 'time_machine',
    label: 'Máquina do Tempo',
    shortLabel: 'Máquina do Tempo',
    icon: '⏳',
    chipIdle:
      'bg-cyan-950/50 border-cyan-400/35 text-cyan-100 hover:border-cyan-300/75 hover:bg-cyan-900/40',
    chipActive:
      'bg-gradient-to-r from-cyan-500/30 to-sky-500/25 border-cyan-300 text-cyan-50 shadow-[0_0_16px_rgba(34,211,238,0.26)]',
    countPill: 'bg-cyan-400/25 text-cyan-200 border-cyan-300/50',
    drawerTone: 'border-cyan-400/45 bg-gradient-to-br from-cyan-950/30 via-zinc-950/90 to-black/80',
    accentText: 'text-cyan-300',
  },
  {
    system: 'world_challenge',
    label: 'Desafio 195',
    shortLabel: 'Desafio 195',
    icon: '🌍',
    chipIdle:
      'bg-emerald-950/50 border-emerald-400/35 text-emerald-100 hover:border-emerald-300/75 hover:bg-emerald-900/40',
    chipActive:
      'bg-gradient-to-r from-emerald-500/30 to-teal-500/25 border-emerald-300 text-emerald-50 shadow-[0_0_16px_rgba(16,185,129,0.26)]',
    countPill: 'bg-emerald-400/25 text-emerald-200 border-emerald-300/50',
    drawerTone: 'border-emerald-400/45 bg-gradient-to-br from-emerald-950/30 via-zinc-950/90 to-black/80',
    accentText: 'text-emerald-300',
  },
  {
    system: 'universe',
    label: 'Universos & Sagas',
    shortLabel: 'Universos',
    icon: '🌌',
    chipIdle:
      'bg-purple-950/50 border-purple-400/35 text-purple-100 hover:border-purple-300/75 hover:bg-purple-900/40',
    chipActive:
      'bg-gradient-to-r from-purple-500/30 to-fuchsia-500/25 border-purple-300 text-purple-50 shadow-[0_0_16px_rgba(168,85,247,0.28)]',
    countPill: 'bg-purple-400/25 text-purple-200 border-purple-300/50',
    drawerTone: 'border-purple-400/45 bg-gradient-to-br from-purple-950/30 via-zinc-950/90 to-black/80',
    accentText: 'text-purple-300',
  },
];

const FALLBACK_CATEGORY = {
  system: 'other',
  label: 'Outros Marcos',
  shortLabel: 'Outros',
  icon: '✨',
  chipIdle: 'bg-zinc-900/80 border-zinc-600/50 text-zinc-200 hover:border-zinc-400',
  chipActive: 'bg-zinc-800 border-zinc-300 text-white',
  countPill: 'bg-zinc-700/70 text-zinc-200 border-zinc-500/60',
  drawerTone: 'border-zinc-700 bg-zinc-950/90',
  accentText: 'text-zinc-300',
};

function getMilestoneKindInfo(m) {
  const label = String(m?.label || '');
  if (label.startsWith('Desbloqueia Troféu:')) {
    return {
      isUnlock: true,
      priority: 0,
      badge: '✨ Desbloqueia',
      badgeCls: 'bg-amber-400/25 border-amber-300/70 text-amber-100',
      cleanTitle: label.replace(/^Desbloqueia Troféu:\s*/i, '').trim(),
    };
  }
  if (label.startsWith('+Estrela Infinita')) {
    return {
      isUnlock: true,
      priority: 0,
      badge: '★ +Estrela',
      badgeCls: 'bg-fuchsia-500/25 border-fuchsia-300/70 text-fuchsia-100',
      cleanTitle: label.replace(/^\+Estrela Infinita em\s*/i, '').trim(),
    };
  }
  if (label.startsWith('Avança Troféu:')) {
    return {
      isUnlock: false,
      priority: 2,
      badge: '📈 Avança',
      badgeCls: 'bg-zinc-800/90 border-zinc-600/70 text-zinc-300',
      cleanTitle: label.replace(/^Avança Troféu:\s*/i, '').trim(),
    };
  }
  if (label.startsWith('Álbum (')) {
    const match = label.match(/^Álbum \(([^)]+)\):\s*(.+)$/i);
    return {
      isUnlock: false,
      priority: 1,
      badge: match ? `🌟 ${match[1]}` : '🌟 Álbum',
      badgeCls: 'bg-yellow-400/20 border-yellow-300/55 text-yellow-100',
      cleanTitle: match ? match[2].trim() : label,
    };
  }
  if (label.startsWith('Completa') || label.startsWith('País inédito') || label.startsWith('Ano inédito') || label.startsWith('Checkpoint')) {
    return {
      isUnlock: true,
      priority: 0,
      badge: '🔓 Inédito / Marco',
      badgeCls: 'bg-emerald-500/20 border-emerald-300/60 text-emerald-100',
      cleanTitle: label,
    };
  }
  return {
    isUnlock: false,
    priority: 1,
    badge: null,
    badgeCls: '',
    cleanTitle: label,
  };
}

/**
 * Agrupador interativo de marcos da Sessão Secreta: resume por categoria
 * (Troféus, Álbum da Fama, Máquina do Tempo, Desafio 195, Universos) e expande sob demanda.
 */
export default function SecretMilestoneExplorer({
  milestones = [],
  resetKey = null,
  heading = null,
  compact = false,
}) {
  const [selectedSystem, setSelectedSystem] = useState(null);

  useEffect(() => {
    setSelectedSystem(null);
  }, [resetKey]);

  const groups = useMemo(() => {
    if (!Array.isArray(milestones) || milestones.length === 0) return [];
    const bySystem = new Map();

    for (const raw of milestones) {
      if (!raw) continue;
      const sys = CATEGORY_CATALOG.some((c) => c.system === raw.system) ? raw.system : 'other';
      if (!bySystem.has(sys)) bySystem.set(sys, []);
      bySystem.get(sys).push({
        ...raw,
        _meta: getMilestoneKindInfo(raw),
      });
    }

    const ordered = [];
    for (const def of [...CATEGORY_CATALOG, FALLBACK_CATEGORY]) {
      const items = bySystem.get(def.system);
      if (!items || items.length === 0) continue;
      items.sort((a, b) => a._meta.priority - b._meta.priority);
      const unlockCount = items.filter((it) => it._meta.isUnlock).length;
      ordered.push({
        ...def,
        items,
        unlockCount,
      });
    }
    return ordered;
  }, [milestones]);

  if (groups.length === 0) return null;

  const activeGroups =
    selectedSystem === '__all__'
      ? groups
      : selectedSystem
        ? groups.filter((g) => g.system === selectedSystem)
        : [];

  return (
    <div className="flex flex-col gap-2">
      {/* Cabeçalho opcional + chips resumidos por categoria */}
      <div className="flex flex-wrap items-center gap-1.5">
        {heading && (
          <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-300/95 mr-0.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-300" />
            {heading}
          </span>
        )}

        {groups.map((grp) => {
          const isOpen = selectedSystem === grp.system || selectedSystem === '__all__';
          return (
            <button
              key={grp.system}
              type="button"
              onClick={() =>
                setSelectedSystem((cur) => (cur === grp.system ? null : grp.system))
              }
              title={`Clique para ${isOpen ? 'ocultar' : 'explorar'} os ${grp.items.length} marco(s) de ${grp.label}`}
              className={`group inline-flex items-center gap-1.5 rounded-xl border font-bold transition-all cursor-pointer ${
                compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1 text-[11px]'
              } ${isOpen ? grp.chipActive : grp.chipIdle}`}
            >
              <span className="leading-none">{grp.icon}</span>
              <span>{grp.shortLabel}</span>
              <span
                className={`px-1.5 py-[1px] rounded-md border text-[10px] font-mono font-black ${grp.countPill}`}
              >
                {grp.items.length}
              </span>
              {grp.unlockCount > 0 && grp.system === 'trophy' && (
                <span className="px-1.5 py-[1px] rounded-md bg-amber-300/20 border border-amber-200/60 text-[9.5px] font-black text-amber-100">
                  ✨ {grp.unlockCount}
                </span>
              )}
              {isOpen ? (
                <ChevronUp className="w-3 h-3 opacity-80" />
              ) : (
                <ChevronDown className="w-3 h-3 opacity-70 group-hover:opacity-100" />
              )}
            </button>
          );
        })}

        {groups.length > 1 && (
          <button
            type="button"
            onClick={() =>
              setSelectedSystem((cur) => (cur === '__all__' ? null : '__all__'))
            }
            className={`inline-flex items-center gap-1 rounded-xl border font-black uppercase tracking-wider transition cursor-pointer ${
              compact ? 'px-2 py-1 text-[9.5px]' : 'px-2.5 py-1 text-[10px]'
            } ${
              selectedSystem === '__all__'
                ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                : 'bg-black/45 border-white/15 text-zinc-400 hover:text-zinc-100 hover:border-white/30'
            }`}
            title="Expandir ou recolher todas as categorias de uma vez"
          >
            {selectedSystem === '__all__'
              ? 'Recolher tudo'
              : `Ver tudo (${milestones.length})`}
          </button>
        )}
      </div>

      {/* Gaveta Expandida da(s) Categoria(s) Selecionada(s) */}
      {activeGroups.length > 0 && (
        <div className="flex flex-col gap-2">
          {activeGroups.map((grp) => (
            <div
              key={`drawer_${grp.system}`}
              className={`rounded-2xl border p-2.5 sm:p-3 flex flex-col gap-2 ${grp.drawerTone}`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <span className={`text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 ${grp.accentText}`}>
                  <span>{grp.icon}</span>
                  <span>
                    {grp.label} ({grp.items.length})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSystem(null)}
                  className="text-[10px] font-bold text-zinc-400 hover:text-white px-1.5 py-0.5 rounded bg-black/40 border border-white/10 cursor-pointer"
                >
                  Fechar ✕
                </button>
              </div>

              <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-1.5 max-h-56 overflow-y-auto pr-0.5`}>
                {grp.items.map((item, idx) => (
                  <div
                    key={`${grp.system}_${idx}`}
                    className={`rounded-xl border px-2.5 py-1.5 flex items-start gap-2 ${
                      item._meta.isUnlock
                        ? 'border-amber-300/45 bg-amber-500/10'
                        : 'border-white/10 bg-black/50'
                    }`}
                  >
                    <span className="text-sm leading-none shrink-0 mt-0.5">
                      {item.icon || grp.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item._meta.badge && (
                          <span
                            className={`px-1.5 py-[1px] rounded border text-[9px] font-black uppercase tracking-wider shrink-0 ${item._meta.badgeCls}`}
                          >
                            {item._meta.badge}
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-zinc-100 leading-snug">
                          {item._meta.cleanTitle}
                        </span>
                      </div>
                      {item.detail && (
                        <div className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                          {item.detail}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
