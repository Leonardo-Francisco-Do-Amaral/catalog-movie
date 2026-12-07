import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Eye,
  Film,
  Orbit,
  Play,
  RotateCcw,
  Rocket,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { resolvePosterUrl } from '../../utils/analyticsEngine';
import { resolveCountryFlag } from '../../utils/countryFlags';
import {
  formatGuildTierMeta,
  RETRO_WALK_KIND_META,
} from '../../utils/retrospectiveHelpers';

const OUTER_NODES = [
  { id: 'discoveries', label: 'Territórios & Anos', emoji: '🌍', x: 50, y: 12, color: '#fb923c' },
  { id: 'cards', label: 'Cartas Secretas', emoji: '🃏', x: 18, y: 28, color: '#fbbf24' },
  { id: 'chimeras', label: 'Quimeras & Bingos', emoji: '🧬', x: 82, y: 28, color: '#a855f7' },
  { id: 'walkOfFame', label: 'Figurinhas', emoji: '🌟', x: 18, y: 74, color: '#f472b6' },
  { id: 'trophies', label: 'Troféus', emoji: '🏆', x: 82, y: 74, color: '#38bdf8' },
  { id: 'universes', label: 'Universos', emoji: '🌌', x: 50, y: 88, color: '#34d399' },
];

const CORE_NODE = {
  id: 'economy',
  label: 'Núcleo XP & Ouro',
  emoji: '☀️',
  color: '#fde047',
};

const ENERGIZE_SEQUENCE = [
  'discoveries',
  'cards',
  'chimeras',
  'walkOfFame',
  'trophies',
  'universes',
  'economy',
];

const XP_BAR_COLORS = [
  'bg-amber-400',
  'bg-sky-400',
  'bg-yellow-300',
  'bg-purple-400',
  'bg-emerald-400',
  'bg-indigo-400',
  'bg-orange-400',
  'bg-cyan-400',
  'bg-pink-400',
];

const PRE_GUILD_BLUEPRINTS = [
  { emoji: '⚡', label: 'Níveis & XP da Guilda', note: 'Lançado em 2026' },
  { emoji: '🪙', label: 'Ouro & Bazar da Guilda', note: 'Lançado em 2026' },
  { emoji: '🃏', label: 'Cartas do Arlequim', note: 'Lançado em 2026' },
  { emoji: '🌟', label: 'Figurinhas da Calçada', note: 'Lançado em 2026' },
  { emoji: '🏆', label: 'Troféus & Universos', note: 'Lançado em 2026' },
  { emoji: '🧬', label: 'Quimeras & Bingos', note: 'Lançado em 2026' },
];

const GOLD_SOURCE_ITEMS = [
  { key: 'moviesGold', label: 'Catálogo de Filmes', icon: '🎬', accent: 'text-amber-300' },
  { key: 'cardsGold', label: 'Cartas Secretas', icon: '🃏', accent: 'text-cyan-300' },
  { key: 'chimerasGold', label: 'Quimeras Alquímicas', icon: '🧬', accent: 'text-purple-300' },
  { key: 'bingosGold', label: 'Bingos Mensais', icon: '🎲', accent: 'text-emerald-300' },
  { key: 'mysteryBoxGold', label: 'Caixas Misteriosas', icon: '🎁', accent: 'text-pink-300' },
  { key: 'specialCardsGold', label: 'Cartas Especiais', icon: '🎭', accent: 'text-yellow-300' },
];

const TROPHY_TIER_ORDER = [
  { id: 'platinum', label: 'Platina', icon: '🏆' },
  { id: 'infinite', label: 'Infinito', icon: '🌟' },
  { id: 'mythic', label: 'Mítico', icon: '💎' },
  { id: 'gold', label: 'Ouro', icon: '🥇' },
  { id: 'epic', label: 'Épico', icon: '💜' },
  { id: 'silver', label: 'Prata', icon: '🥈' },
  { id: 'bronze', label: 'Bronze', icon: '🥉' },
];

function CapsuleRow({ options, activeId, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((opt) => {
        const active = activeId === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              active
                ? 'border-indigo-300/80 bg-indigo-500/25 text-white shadow-sm shadow-indigo-500/25'
                : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            {opt.icon && <span>{opt.icon}</span>}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-mono ${
                  active ? 'bg-white/15 text-white' : 'bg-black/50 text-zinc-400'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function CountryDiscoveryCard({ country }) {
  const flag = resolveCountryFlag(country.flagCode || country.name, 'w40');
  const tier = formatGuildTierMeta(country.rarity);
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/75 p-2.5 flex items-center justify-between gap-2.5 hover:border-orange-400/40 transition-colors">
      <div className="flex items-center gap-2.5 min-w-0">
        {flag.flagUrl ? (
          <img
            src={flag.flagUrl}
            alt={country.name}
            className="w-7 h-5 object-cover rounded shadow-sm shrink-0 border border-white/10"
            loading="lazy"
          />
        ) : (
          <span className="w-7 h-5 rounded bg-zinc-800 flex items-center justify-center text-sm shrink-0">
            {flag.fallbackIcon}
          </span>
        )}
        <div className="min-w-0">
          <div className="text-xs font-black text-zinc-100 truncate">{country.name}</div>
          <div className="text-[10px] text-zinc-400 truncate">
            {country.movieTitle ? `1º filme: ${country.movieTitle}` : country.continent || 'Território'}
          </div>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold ${tier.badgeClass}`}>
          {tier.dot} {tier.label}
        </span>
        <span className="text-[10px] font-mono font-black text-emerald-300">+{country.xp} XP</span>
      </div>
    </div>
  );
}

function YearDiscoveryCard({ item }) {
  const tier = formatGuildTierMeta(item.rarity);
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/75 p-2.5 flex items-center justify-between gap-2.5 hover:border-cyan-400/40 transition-colors">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-xs font-black font-mono text-cyan-200 shrink-0">
          {item.year}
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-mono text-zinc-400">{item.decade}</div>
          <div className="text-[11px] font-semibold text-zinc-200 truncate">
            {item.movieTitle || `Estreia de ${item.year}`}
          </div>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold ${tier.badgeClass}`}>
          {tier.dot} {tier.label}
        </span>
        <span className="text-[10px] font-mono font-black text-emerald-300">+{item.xp} XP</span>
      </div>
    </div>
  );
}

function PreGuildEraStage({
  metaData,
  selectedYear,
  moviesCount,
  hasCurrentYear,
  currentCalendarYear,
  onSelectYear,
  onResetVaultNote,
  preDiscoveryTab,
  setPreDiscoveryTab,
}) {
  const discoveries = metaData?.achievements?.discoveries || {};
  const newCountries = discoveries.newCountries || [];
  const newYears = discoveries.newYears || [];
  const hasPioneers = newCountries.length > 0 || newYears.length > 0;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-indigo-500/35 bg-gradient-to-br from-[#070a1d] via-[#060711] to-black p-5 sm:p-7 shadow-2xl flex flex-col gap-5">
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-indigo-400/45 bg-indigo-500/15 text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-2">
            <Orbit className="w-3.5 h-3.5" />
            <span>Ato V • Arquivos Pré-Guilda ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Antes de a Primeira Fogueira da Guilda Acender...
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300/90 mt-2 leading-relaxed">
            Em <strong className="text-amber-300">{selectedYear}</strong>, você já vivia histórias intensas na
            poltrona{moviesCount > 0 ? ` (${moviesCount} filmes catalogados nesta temporada)` : ''}, mas o céu da
            Guilda ainda dormia no escuro: o <strong className="text-cyan-300">Sistema de XP</strong>, o{' '}
            <strong className="text-amber-300">Cofre de Ouro</strong>, o baralho secreto do Arlequim, as{' '}
            <strong className="text-pink-300">Figurinhas da Calçada</strong>, os{' '}
            <strong className="text-sky-300">Troféus</strong> e as{' '}
            <strong className="text-purple-300">Quimeras</strong> só foram forjados em{' '}
            <strong className="text-emerald-300">2026</strong>.
          </p>
        </div>

        {hasCurrentYear && typeof onSelectYear === 'function' && (
          <button
            type="button"
            onClick={() => {
              onResetVaultNote?.();
              onSelectYear(String(currentCalendarYear));
            }}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 hover:brightness-110 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Saltar para {currentCalendarYear}</span>
          </button>
        )}
      </div>

      {/* 6 Sistemas dormentes */}
      <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {PRE_GUILD_BLUEPRINTS.map((bp) => (
          <div
            key={bp.label}
            className="rounded-2xl border border-dashed border-indigo-400/25 bg-zinc-950/80 p-3 flex flex-col items-center text-center gap-1.5"
          >
            <span className="text-2xl opacity-75">{bp.emoji}</span>
            <div className="text-[11px] font-black text-zinc-200 leading-tight">{bp.label}</div>
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-400/25 text-[9px] font-mono text-indigo-300">
              {bp.note}
            </span>
          </div>
        ))}
      </div>

      {/* Sementes Pioneiras opcional caso existam países/anos estreantes vistos naquele ano */}
      {hasPioneers && (
        <div className="relative rounded-2xl border border-emerald-500/25 bg-zinc-950/90 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pegadas Pioneiras que Entraram para o Mapa em {selectedYear}</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Mesmo antes da Guilda abrir em 2026, estes territórios e anos foram assistidos pela 1ª vez aqui.
              </p>
            </div>
            <CapsuleRow
              activeId={preDiscoveryTab}
              onChange={setPreDiscoveryTab}
              options={[
                { id: 'countries', label: 'Países Inéditos', icon: '🌍', count: newCountries.length },
                { id: 'years', label: 'Anos Inéditos', icon: '⏳', count: newYears.length },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
            {preDiscoveryTab === 'countries' ? (
              newCountries.length > 0 ? (
                newCountries.map((c) => <CountryDiscoveryCard key={c.code} country={c} />)
              ) : (
                <div className="col-span-full text-center py-4 text-xs text-zinc-500">
                  Nenhum país inédito inaugurado em {selectedYear}.
                </div>
              )
            ) : newYears.length > 0 ? (
              newYears.map((y) => <YearDiscoveryCard key={y.year} item={y} />)
            ) : (
              <div className="col-span-full text-center py-4 text-xs text-zinc-500">
                Nenhum ano de lançamento inédito inaugurado em {selectedYear}.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default function RetroAct5ConstellationStage({
  metaData,
  loading = false,
  selectedYear,
  moviesCount = 0,
  hasCurrentYear = false,
  currentCalendarYear = '2026',
  onSelectYear,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const [litIds, setLitIds] = useState([]);
  const [activeNodeId, setActiveNodeId] = useState('economy');
  const [energizing, setEnergizing] = useState(false);

  // Filtros internos ("Capsors") por nó
  const [economyTab, setEconomyTab] = useState('overview'); // 'overview' | 'xp' | 'gold'
  const [discoveryTab, setDiscoveryTab] = useState('countries'); // 'countries' | 'years' | 'all'
  const [walkKindTab, setWalkKindTab] = useState('all'); // 'all' | 'director' | 'actor' | 'dublador' | 'group'
  const [cardsTypeTab, setCardsTypeTab] = useState('all'); // 'all' | difficulty | 'gold_mode' | 'special'
  const [trophyTierTab, setTrophyTierTab] = useState('all'); // 'all' | 'platinum' | 'infinite' | 'mythic' | 'gold' | 'epic' | 'silver' | 'bronze'
  const [chimeraTab, setChimeraTab] = useState('all'); // 'all' | 'chimeras' | 'bingos'
  const [preDiscoveryTab, setPreDiscoveryTab] = useState('countries');

  const timersRef = useRef([]);
  const runIdRef = useRef(0);
  const onCompleteRef = useRef(onSequenceComplete);
  const triggeredAutoTokenRef = useRef(0);

  useEffect(() => {
    onCompleteRef.current = onSequenceComplete;
  }, [onSequenceComplete]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    clearTimers();
    runIdRef.current += 1;
    setLitIds([]);
    setActiveNodeId('economy');
    setEnergizing(false);
    setEconomyTab('overview');
    setDiscoveryTab('countries');
    setWalkKindTab('all');
    setCardsTypeTab('all');
    setTrophyTierTab('all');
    setChimeraTab('all');
  }, [clearTimers, selectedYear]);

  const energizeAll = useCallback(() => {
    clearTimers();
    const myRun = ++runIdRef.current;
    if (soundEnabled && audioEngine) audioEngine.unlock();
    setLitIds([]);
    setEnergizing(true);

    ENERGIZE_SEQUENCE.forEach((nodeId, idx) => {
      const t = setTimeout(() => {
        if (runIdRef.current !== myRun) return;
        setLitIds((prev) => (prev.includes(nodeId) ? prev : [...prev, nodeId]));
        setActiveNodeId(nodeId);
        if (soundEnabled && audioEngine) {
          if (idx === ENERGIZE_SEQUENCE.length - 1) audioEngine.playFinale(false);
          else audioEngine.playCandidatePing(idx, false);
        }
        if (idx === ENERGIZE_SEQUENCE.length - 1) {
          setEnergizing(false);
          const doneT = setTimeout(() => {
            if (runIdRef.current !== myRun) return;
            onCompleteRef.current?.();
          }, 1800);
          timersRef.current.push(doneT);
        }
      }, 450 + idx * 1150);
      timersRef.current.push(t);
    });
  }, [audioEngine, clearTimers, soundEnabled]);

  const revealAllNow = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setEnergizing(false);
    setLitIds([...ENERGIZE_SEQUENCE]);
    if (soundEnabled && audioEngine) audioEngine.playFinale(false);
  }, [audioEngine, clearTimers, soundEnabled]);

  const resetConstellation = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setEnergizing(false);
    setLitIds([]);
  }, [clearTimers]);

  useEffect(() => {
    if (!loading && metaData && autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      if (!metaData.isGuildEra) {
        const t = setTimeout(() => {
          triggeredAutoTokenRef.current = autoStartToken;
          onCompleteRef.current?.();
        }, 1600);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        energizeAll();
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, energizeAll, loading, metaData]);

  const nodeSummaries = useMemo(() => {
    if (!metaData) return {};
    const a = metaData.achievements;
    return {
      economy: {
        main: `+${metaData.xp.trackedTotal.toLocaleString('pt-BR')} XP`,
        sub: `+${metaData.gold.trackedEarned.toLocaleString('pt-BR')} 🪙 obtidos • Nv. ${metaData.currentProfile.level}`,
      },
      discoveries: {
        main: `${a.discoveries.newCountriesCount} países • ${a.discoveries.newYearsCount} anos`,
        sub: `+${(a.discoveries.newCountriesXp + a.discoveries.newYearsXp).toLocaleString('pt-BR')} XP inédito`,
      },
      cards: {
        main: `${a.cards.completedCount} conf. • ${a.cards.specialEventsCount || 0} esp.`,
        sub: `+${a.cards.totalXp.toLocaleString('pt-BR')} XP • +${a.cards.totalGold.toLocaleString('pt-BR')} 🪙`,
      },
      chimeras: {
        main: `${a.chimeras.claimedCount} quim. • ${a.bingos.completedCount} bingos`,
        sub: `+${(a.chimeras.totalXp + a.bingos.totalXp).toLocaleString('pt-BR')} XP • +${(a.chimeras.totalGold + a.bingos.totalGold).toLocaleString('pt-BR')} 🪙`,
      },
      walkOfFame: {
        main: `${a.walkOfFame.evolvedStarsCount} estrelas • ${a.walkOfFame.packsCount} pcts`,
        sub: `+${a.walkOfFame.estimatedXp.toLocaleString('pt-BR')} XP • ${a.walkOfFame.extraStarsUnlocked}★ extras`,
      },
      trophies: {
        main: `${a.trophies.unlockedCount} troféus`,
        sub: `+${a.trophies.totalXp.toLocaleString('pt-BR')} XP em conquistas`,
      },
      universes: {
        main: `${a.universes.completionsCount} sagas • ${a.universes.checkpointsCount} marcos`,
        sub: `+${a.universes.totalXp.toLocaleString('pt-BR')} XP cósmico`,
      },
    };
  }, [metaData]);

  if (loading) {
    return (
      <section className="rounded-3xl border border-indigo-500/30 bg-zinc-950/90 p-8 text-center text-xs font-mono text-zinc-400">
        🌌 Mapeando constelação de conquistas de {selectedYear}...
      </section>
    );
  }

  if (!metaData) return null;

  if (!metaData.isGuildEra) {
    return (
      <PreGuildEraStage
        metaData={metaData}
        selectedYear={selectedYear}
        moviesCount={moviesCount}
        hasCurrentYear={hasCurrentYear}
        currentCalendarYear={currentCalendarYear}
        onSelectYear={onSelectYear}
        preDiscoveryTab={preDiscoveryTab}
        setPreDiscoveryTab={setPreDiscoveryTab}
      />
    );
  }

  const { xp, gold, achievements, currentProfile } = metaData;
  const { cards, chimeras, bingos, walkOfFame, trophies, universes, discoveries } = achievements;
  const activeNodeMeta =
    activeNodeId === 'economy'
      ? CORE_NODE
      : OUTER_NODES.find((n) => n.id === activeNodeId) || CORE_NODE;
  const activeSummary = nodeSummaries[activeNodeId];

  // Dados filtrados por nó
  const filteredStars =
    walkKindTab === 'all'
      ? walkOfFame.highlights || []
      : (walkOfFame.highlights || []).filter((s) => s.kind === walkKindTab);

  const walkKindCapsules = [
    { id: 'all', label: 'Todas', icon: '✨', count: (walkOfFame.highlights || []).length },
    {
      id: 'director',
      label: 'Diretores',
      icon: '🎬',
      count: walkOfFame.byKind?.director?.starsCount || 0,
    },
    {
      id: 'actor',
      label: 'Atores',
      icon: '🌟',
      count: walkOfFame.byKind?.actor?.starsCount || 0,
    },
    {
      id: 'dublador',
      label: 'Dubladores',
      icon: '🎙️',
      count: walkOfFame.byKind?.dublador?.starsCount || 0,
    },
    ...(walkOfFame.byKind?.group?.starsCount > 0
      ? [
          {
            id: 'group',
            label: 'Elencos & Casais',
            icon: '👥',
            count: walkOfFame.byKind.group.starsCount,
          },
        ]
      : []),
  ];

  const cardsDifficultyCounts = cards.byDifficulty || {};
  const cardsCapsules = [
    { id: 'all', label: 'Todas Concluídas', icon: '🃏', count: cards.completedCount },
    { id: 'common', label: 'Comum', icon: '🟢', count: cardsDifficultyCounts.common || 0 },
    { id: 'medium', label: 'Mediano', icon: '🔵', count: cardsDifficultyCounts.medium || 0 },
    { id: 'hard', label: 'Difícil', icon: '💜', count: cardsDifficultyCounts.hard || 0 },
    { id: 'very_hard', label: 'Muito Difícil', icon: '🔥', count: cardsDifficultyCounts.very_hard || 0 },
    { id: 'exotic', label: 'Exótico', icon: '💎', count: cardsDifficultyCounts.exotic || 0 },
    { id: 'gold_mode', label: 'Em Ouro', icon: '🪙', count: cards.byRewardMode?.gold || 0 },
    { id: 'special', label: 'Especiais', icon: '🎭', count: cards.specialEventsCount || 0 },
  ];

  const filteredMovieCards =
    cardsTypeTab === 'all'
      ? cards.highlights || []
      : cardsTypeTab === 'gold_mode'
      ? (cards.highlights || []).filter((c) => c.rewardMode === 'gold' || c.goldAwarded > 0)
      : (cards.highlights || []).filter((c) => c.difficulty === cardsTypeTab);

  const trophyTierCapsules = [
    { id: 'all', label: 'Todos', icon: '✨', count: (trophies.highlights || []).length },
    ...TROPHY_TIER_ORDER.map((tMeta) => ({
      id: tMeta.id,
      label: tMeta.label,
      icon: tMeta.icon,
      count: trophies.byTier?.[tMeta.id] || 0,
    })),
  ];

  const filteredTrophies = (trophies.highlights || []).filter(
    (t) => trophyTierTab === 'all' || String(t.tier || '').toLowerCase() === trophyTierTab
  );

  const xpTotalSafe = Math.max(1, xp.trackedTotal || 1);
  const quickSelectNode = (id) => {
    if (!litIds.includes(id)) setLitIds((prev) => [...prev, id]);
    setActiveNodeId(id);
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-indigo-500/35 bg-gradient-to-br from-[#06091b] via-[#070a14] to-black p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-indigo-400/45 bg-indigo-500/15 text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-1.5">
            <Orbit className="w-3.5 h-3.5" />
            <span>Ato V • Constelação da Guilda ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Órbita de Conquistas, XP & Tesouro da Guilda
          </h3>
          <p className="text-xs text-zinc-400">
            Clique no Sol Central ou em qualquer astro orbital para abrir todas as cápsulas e detalhes do ano.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={energizeAll}
            disabled={energizing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{energizing ? 'Energizando...' : 'Energizar Constelação'}</span>
          </button>

          {litIds.length < ENERGIZE_SEQUENCE.length && (
            <button
              type="button"
              onClick={revealAllNow}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Revelar Tudo</span>
            </button>
          )}

          {litIds.length > 0 && (
            <button
              type="button"
              onClick={resetConstellation}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Apagar</span>
            </button>
          )}
        </div>
      </div>

      {/* Faixa Rápida de Economia Cósmica (XP & Ouro sempre visíveis + atalho direto) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => {
            quickSelectNode('economy');
            setEconomyTab('xp');
          }}
          className="text-left rounded-2xl border border-cyan-400/35 bg-cyan-950/25 hover:bg-cyan-950/40 p-3 transition-all cursor-pointer flex items-center justify-between gap-2"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Zap className="w-3 h-3" />
              <span>XP na Temporada</span>
            </div>
            <div className="text-lg font-black font-mono text-white">
              +{xp.trackedTotal.toLocaleString('pt-BR')} XP
            </div>
          </div>
          <span className="text-[10px] font-mono text-cyan-200/80 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30">
            9 fontes
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            quickSelectNode('economy');
            setEconomyTab('gold');
          }}
          className="text-left rounded-2xl border border-amber-400/35 bg-amber-950/25 hover:bg-amber-950/40 p-3 transition-all cursor-pointer flex items-center justify-between gap-2"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Coins className="w-3 h-3" />
              <span>Ouro Ganho no Ano</span>
            </div>
            <div className="text-lg font-black font-mono text-white">
              +{gold.trackedEarned.toLocaleString('pt-BR')} 🪙
            </div>
          </div>
          <span className="text-[10px] font-mono text-amber-200/80 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30">
            -{gold.trackedSpent} gasto
          </span>
        </button>

        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
              <Shield className="w-3 h-3" />
              <span>Nível & Patente Atual</span>
            </div>
            <div className="text-sm sm:text-base font-black text-white truncate">
              Nv. {currentProfile.level} • {currentProfile.levelTitle}
            </div>
          </div>
          <span className="text-[10px] font-mono text-emerald-200/80">
            {currentProfile.totalXpGlobal.toLocaleString('pt-BR')} global
          </span>
        </div>

        <div className="rounded-2xl border border-yellow-400/30 bg-zinc-950/90 p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-yellow-300">
              Cofre Atual no Bazar
            </div>
            <div className="text-lg font-black font-mono text-yellow-200">
              {currentProfile.goldBalance.toLocaleString('pt-BR')} 🪙
            </div>
          </div>
          <span className="text-[10px] font-mono text-zinc-400">
            Líquido {selectedYear}: {gold.netBalanceYear >= 0 ? `+${gold.netBalanceYear}` : gold.netBalanceYear} 🪙
          </span>
        </div>
      </div>

      {/* Palco Estelar (Esquerda) + Inspetor Turbinado (Direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Mapa Orbital */}
        <div className="lg:col-span-5 relative h-[380px] sm:h-[460px] rounded-2xl border border-indigo-400/25 bg-[#030510] overflow-hidden select-none shadow-inner">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(251,191,36,0.12),transparent_55%)]" />
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke="rgba(129,140,248,0.14)"
              strokeWidth="0.35"
              strokeDasharray="1.5 1.5"
            />
            {OUTER_NODES.map((n) => {
              const isLit = litIds.includes(n.id);
              return (
                <line
                  key={`line_${n.id}`}
                  x1="50"
                  y1="50"
                  x2={n.x}
                  y2={n.y}
                  stroke={isLit ? n.color : 'rgba(148,163,184,0.18)'}
                  strokeWidth={isLit ? '0.65' : '0.3'}
                  strokeDasharray={isLit ? undefined : '1.4 1.4'}
                />
              );
            })}
          </svg>

          {/* Sol Central Clicável (XP & Ouro) */}
          <button
            type="button"
            onClick={() => quickSelectNode('economy')}
            style={{ left: '50%', top: '50%' }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 w-28 h-28 rounded-full border-2 transition-all duration-500 cursor-pointer flex flex-col items-center justify-center text-center p-2 ${
              activeNodeId === 'economy'
                ? 'border-amber-300 bg-gradient-to-b from-amber-950/90 via-zinc-950 to-black ring-4 ring-amber-400/35 shadow-[0_0_45px_rgba(251,191,36,0.45)] scale-105'
                : 'border-amber-400/60 bg-gradient-to-b from-zinc-900 to-black hover:scale-105 shadow-[0_0_25px_rgba(251,191,36,0.22)]'
            }`}
          >
            <span className="text-[9px] font-mono uppercase text-amber-300">☀️ Sol {selectedYear}</span>
            <span className="text-[11px] font-black font-mono text-cyan-300 mt-0.5">
              +{xp.trackedTotal.toLocaleString('pt-BR')} XP
            </span>
            <span className="text-[11px] font-black font-mono text-amber-300">
              +{gold.trackedEarned.toLocaleString('pt-BR')} 🪙
            </span>
          </button>

          {/* 6 Nós Orbitais */}
          {OUTER_NODES.map((n) => {
            const isLit = litIds.includes(n.id);
            const isActive = activeNodeId === n.id;
            const summary = nodeSummaries[n.id];

            return (
              <button
                key={n.id}
                type="button"
                onClick={() => quickSelectNode(n.id)}
                style={{ left: `${n.x}%`, top: `${n.y}%`, borderColor: isActive || isLit ? n.color : undefined }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 px-2.5 py-1.5 rounded-2xl border transition-all duration-500 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-zinc-900/95 ring-2 ring-white/45 scale-105 shadow-2xl'
                    : isLit
                    ? 'bg-zinc-950/90 shadow-lg hover:scale-105'
                    : 'bg-zinc-950/75 border-zinc-800 opacity-60 hover:opacity-95'
                }`}
              >
                <span className="text-base leading-none">{n.emoji}</span>
                <div className="text-left leading-tight">
                  <div className="text-[10.5px] font-black text-white whitespace-nowrap">{n.label}</div>
                  <div className="text-[9px] font-mono text-zinc-400 whitespace-nowrap">
                    {summary?.main || '—'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Inspetor Lateral Rico com Cápsulas */}
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-zinc-950/90 p-4 flex flex-col gap-3 min-h-[460px]">
          {/* Cabeçalho do Nó Selecionado */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{activeNodeMeta.emoji}</span>
              <div>
                <h4 className="text-base font-black text-white leading-tight">{activeNodeMeta.label}</h4>
                <div className="text-xs font-mono text-cyan-300">{activeSummary?.sub}</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full border border-amber-400/40 bg-amber-500/15 text-xs font-mono font-black text-amber-200">
              {activeSummary?.main}
            </span>
          </div>

          {/* 1. NÚCLEO SOLAR: XP & OURO */}
          {activeNodeId === 'economy' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <CapsuleRow
                activeId={economyTab}
                onChange={setEconomyTab}
                options={[
                  { id: 'overview', label: 'Visão Geral', icon: '✨' },
                  { id: 'xp', label: 'Fontes de XP', icon: '⚡', count: `+${xp.trackedTotal}` },
                  { id: 'gold', label: 'Cofre de Ouro', icon: '🪙', count: `+${gold.trackedEarned}` },
                ]}
              />

              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 max-h-[340px]">
                {(economyTab === 'overview' || economyTab === 'xp') && (
                  <div className="rounded-2xl border border-cyan-500/25 bg-black/50 p-3 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-cyan-200">⚡ Espectro Cósmico de XP ({selectedYear})</span>
                      <span className="text-xs font-mono font-black text-cyan-300">
                        +{xp.trackedTotal.toLocaleString('pt-BR')} XP
                      </span>
                    </div>

                    {/* Barra de Energia Segmentada */}
                    <div className="h-3 w-full rounded-full bg-zinc-900 overflow-hidden flex border border-white/10">
                      {(xp.breakdown || []).map((item, idx) => {
                        if (!item.xp) return null;
                        const pct = Math.max(1.5, (item.xp / xpTotalSafe) * 100);
                        return (
                          <div
                            key={item.key}
                            style={{ width: `${pct}%` }}
                            title={`${item.label}: +${item.xp} XP`}
                            className={`${XP_BAR_COLORS[idx % XP_BAR_COLORS.length]} h-full transition-all`}
                          />
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(xp.breakdown || []).map((item, idx) => {
                        const pct = Math.round((item.xp / xpTotalSafe) * 100);
                        return (
                          <div
                            key={item.key}
                            className="rounded-xl border border-white/10 bg-zinc-900/70 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${XP_BAR_COLORS[idx % XP_BAR_COLORS.length]}`}
                              />
                              <span>{item.icon}</span>
                              <span className="font-bold text-zinc-200 truncate">{item.label}</span>
                              <span className="text-[10px] font-mono text-zinc-500">({item.count})</span>
                            </div>
                            <div className="font-mono font-black text-cyan-300 shrink-0">
                              +{item.xp} <span className="text-[9.5px] text-zinc-500">({pct}%)</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(economyTab === 'overview' || economyTab === 'gold') && (
                  <div className="rounded-2xl border border-amber-500/25 bg-black/50 p-3 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-amber-200">
                        🪙 Extrato de Ouro da Guilda ({selectedYear})
                      </span>
                      <div className="flex items-center gap-2 text-[11px] font-mono">
                        <span className="text-emerald-300">+{gold.trackedEarned} ganho</span>
                        <span className="text-zinc-600">•</span>
                        <span className="text-rose-300">-{gold.trackedSpent} gasto</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {GOLD_SOURCE_ITEMS.map((src) => {
                        const amt = Number(gold.breakdown?.[src.key] || 0);
                        return (
                          <div
                            key={src.key}
                            className="rounded-xl border border-white/10 bg-zinc-900/75 p-2 flex flex-col gap-0.5"
                          >
                            <div className="text-[10px] text-zinc-400 flex items-center gap-1 truncate">
                              <span>{src.icon}</span>
                              <span className="truncate">{src.label}</span>
                            </div>
                            <div className={`text-sm font-black font-mono ${src.accent}`}>
                              +{amt.toLocaleString('pt-BR')} 🪙
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {Array.isArray(gold.recentEvents) && gold.recentEvents.length > 0 && (
                      <div className="pt-1 flex flex-col gap-1">
                        <div className="text-[10px] font-mono uppercase text-zinc-500">
                          Últimos Registros no Livro-Razão
                        </div>
                        {gold.recentEvents.slice(0, 6).map((ev, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-[11px] px-2.5 py-1 rounded-lg bg-zinc-900/60 border border-white/5"
                          >
                            <span className="text-zinc-300 truncate">{ev.label}</span>
                            <span
                              className={`font-mono font-bold shrink-0 ${
                                ev.kind === 'gold_spend' ? 'text-rose-300' : 'text-amber-300'
                              }`}
                            >
                              {ev.kind === 'gold_spend' ? '-' : '+'}
                              {ev.amount} 🪙
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. TERRITÓRIOS & ANOS (com Cápsulas Países vs Anos mostrando TODOS) */}
          {activeNodeId === 'discoveries' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <CapsuleRow
                activeId={discoveryTab}
                onChange={setDiscoveryTab}
                options={[
                  {
                    id: 'countries',
                    label: 'Países Inéditos',
                    icon: '🌍',
                    count: discoveries.newCountriesCount || 0,
                  },
                  {
                    id: 'years',
                    label: 'Anos Inéditos',
                    icon: '⏳',
                    count: discoveries.newYearsCount || 0,
                  },
                  {
                    id: 'all',
                    label: 'Ver Todos Juntos',
                    icon: '✨',
                    count: (discoveries.newCountriesCount || 0) + (discoveries.newYearsCount || 0),
                  },
                ]}
              />

              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 max-h-[340px]">
                {(discoveryTab === 'countries' || discoveryTab === 'all') && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-orange-300">
                      <span>🌍 Países inaugurados em {selectedYear} ({discoveries.newCountriesCount})</span>
                      <span>+{discoveries.newCountriesXp} XP</span>
                    </div>
                    {(discoveries.newCountries || []).length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(discoveries.newCountries || []).map((c) => (
                          <CountryDiscoveryCard key={c.code} country={c} />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-zinc-800 py-5 text-center text-xs text-zinc-500">
                        Nenhum país inédito conquistado em {selectedYear}.
                      </div>
                    )}
                  </div>
                )}

                {(discoveryTab === 'years' || discoveryTab === 'all') && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
                      <span>⏳ Anos de estreia inaugurados em {selectedYear} ({discoveries.newYearsCount})</span>
                      <span>+{discoveries.newYearsXp} XP</span>
                    </div>
                    {(discoveries.newYears || []).length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(discoveries.newYears || []).map((y) => (
                          <YearDiscoveryCard key={y.year} item={y} />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-zinc-800 py-5 text-center text-xs text-zinc-500">
                        Nenhum ano de lançamento inédito conquistado em {selectedYear}.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. FIGURINHAS / CALÇADA DA FAMA (separado por Diretor, Ator e Dubladores + Todos) */}
          {activeNodeId === 'walkOfFame' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <CapsuleRow activeId={walkKindTab} onChange={setWalkKindTab} options={walkKindCapsules} />

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-zinc-900/75 border border-white/10 p-2">
                  <div className="text-[9.5px] font-mono text-zinc-400">Estrelas no Filtro</div>
                  <div className="text-sm font-black text-pink-300">{filteredStars.length}</div>
                </div>
                <div className="rounded-xl bg-zinc-900/75 border border-white/10 p-2">
                  <div className="text-[9.5px] font-mono text-zinc-400">Pacotes Somados</div>
                  <div className="text-sm font-black text-white">
                    {filteredStars.reduce((s, x) => s + (x.packsCount || 0), 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-zinc-900/75 border border-white/10 p-2">
                  <div className="text-[9.5px] font-mono text-zinc-400">XP do Filtro</div>
                  <div className="text-sm font-black font-mono text-emerald-300">
                    +{filteredStars.reduce((s, x) => s + (x.estimatedXp || 0), 0)} XP
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[285px]">
                {filteredStars.length > 0 ? (
                  filteredStars.map((st) => {
                    const kindMeta = RETRO_WALK_KIND_META[st.kind] || RETRO_WALK_KIND_META.actor;
                    const toTier = formatGuildTierMeta(st.toTier);
                    const fromTier = st.fromTier ? formatGuildTierMeta(st.fromTier) : null;
                    return (
                      <div
                        key={st.starId}
                        className="rounded-xl border border-white/10 bg-zinc-900/75 p-2.5 flex items-center gap-2.5 hover:border-pink-400/40 transition-colors"
                      >
                        {st.photoUrl ? (
                          <img
                            src={resolvePosterUrl(st.photoUrl)}
                            alt={st.name}
                            className="w-11 h-11 rounded-full object-cover border border-pink-400/40 shrink-0"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-lg shrink-0">
                            {st.icon || kindMeta.icon}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white truncate">{st.name}</span>
                            {st.extraStars > 0 && (
                              <span className="text-[10px] font-black text-amber-300 shrink-0">
                                +{st.extraStars}★
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-zinc-400 flex items-center gap-1.5 flex-wrap">
                            <span className={kindMeta.accent}>
                              {kindMeta.icon} {kindMeta.singular}
                            </span>
                            <span>•</span>
                            <span className="font-mono text-zinc-300">
                              {fromTier ? `${fromTier.label} → ` : ''}
                              {toTier.label} ({st.toPct}%)
                            </span>
                          </div>
                          {st.triggerMovieTitle && (
                            <div className="text-[9.5px] text-zinc-500 truncate">
                              🎬 {st.triggerMovieTitle}
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] font-mono font-black text-emerald-300 shrink-0">
                          +{st.estimatedXp} XP
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-full rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                    Nenhuma figurinha desta categoria evoluída em {selectedYear}.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. CARTAS SECRETAS (por Tipo & Dificuldade + Especiais do Arlequim) */}
          {activeNodeId === 'cards' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <CapsuleRow activeId={cardsTypeTab} onChange={setCardsTypeTab} options={cardsCapsules} />

              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[320px]">
                {cardsTypeTab === 'special' ? (
                  (cards.specialEvents || []).length > 0 ? (
                    (cards.specialEvents || []).map((se) => {
                      const rareMeta = formatGuildTierMeta(se.rarity);
                      return (
                        <div
                          key={se.id}
                          className="rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-950/35 to-zinc-950 p-2.5 flex items-start gap-2.5"
                        >
                          {se.imageUrl ? (
                            <img
                              src={resolvePosterUrl(se.imageUrl)}
                              alt={se.title}
                              className="w-11 h-16 rounded-lg object-cover border border-amber-400/40 shrink-0"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-11 h-16 rounded-lg bg-zinc-900 border border-amber-400/30 flex items-center justify-center text-xl shrink-0">
                              {se.icon}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black text-amber-200 truncate">
                              {se.icon} {se.title}
                            </div>
                            <span
                              className={`inline-block mt-0.5 px-1.5 py-0.5 rounded border text-[9px] font-bold ${rareMeta.badgeClass}`}
                            >
                              {se.shortTag || rareMeta.label}
                            </span>
                            {se.resultSummary && (
                              <p className="text-[10px] text-zinc-300 mt-1 line-clamp-2">{se.resultSummary}</p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="col-span-full rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                      Nenhuma Carta Especial do Arlequim foi ativada em {selectedYear}.
                    </div>
                  )
                ) : filteredMovieCards.length > 0 ? (
                  filteredMovieCards.map((c) => {
                    const diffMeta = formatGuildTierMeta(c.difficulty);
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-white/10 bg-zinc-900/75 p-2 flex items-center gap-2.5 hover:border-amber-400/40 transition-colors"
                      >
                        {c.posterUrl ? (
                          <img
                            src={resolvePosterUrl(c.posterUrl)}
                            alt={c.title}
                            className="w-9 h-13 rounded-lg object-cover border border-white/10 shrink-0"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-9 h-13 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                            <Film className="w-4 h-4 text-zinc-500" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black text-white truncate">
                            {c.title}
                            {c.releaseYear ? ` (${c.releaseYear})` : ''}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${diffMeta.badgeClass}`}>
                              {diffMeta.dot} {diffMeta.label}
                            </span>
                            {c.xpAwarded > 0 && (
                              <span className="text-[10px] font-mono font-black text-cyan-300">
                                +{c.xpAwarded} XP
                              </span>
                            )}
                            {c.goldAwarded > 0 && (
                              <span className="text-[10px] font-mono font-black text-amber-300">
                                +{c.goldAwarded} 🪙
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-full rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                    Nenhuma carta concluída nesta categoria em {selectedYear}.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. TROFÉUS (Somente Tiers/Raridades e Quantidades, sem categorias temáticas) */}
          {activeNodeId === 'trophies' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CapsuleRow activeId={trophyTierTab} onChange={setTrophyTierTab} options={trophyTierCapsules} />
                <span className="text-[10px] font-mono text-sky-300 shrink-0">
                  {filteredTrophies.length} exibido(s) • +{filteredTrophies.reduce((s, t) => s + (t.xp || 0), 0)} XP
                </span>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[290px]">
                {filteredTrophies.length > 0 ? (
                  filteredTrophies.map((tr) => {
                    const tierMeta = formatGuildTierMeta(tr.tier);
                    const isInfinite = String(tr.tier || '').toLowerCase() === 'infinite';
                    return (
                      <div
                        key={tr.id}
                        className="rounded-xl border border-white/10 bg-zinc-900/75 p-2.5 flex items-center justify-between gap-2 hover:border-sky-400/40 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl shrink-0">{tr.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{tr.title}</div>
                            {isInfinite ? (
                              <div className="text-[9.5px] text-cyan-300 font-mono truncate mt-0.5">
                                {tr.extraStars || 1}★ Estrela{(tr.extraStars || 1) > 1 ? 's' : ''} Infinita{(tr.extraStars || 1) > 1 ? 's' : ''}
                              </div>
                            ) : (
                              tr.kind === 'rank' &&
                              tr.parentTitle &&
                              tr.parentTitle !== tr.title && (
                                <div className="text-[9.5px] text-zinc-400 truncate mt-0.5">
                                  {tr.parentTitle}
                                </div>
                              )
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${tierMeta.badgeClass}`}>
                            {tierMeta.dot} {tierMeta.label}
                          </span>
                          <span className="text-[10px] font-mono font-black text-cyan-300">+{tr.xp} XP</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-full rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                    Nenhum troféu encontrado para este nível em {selectedYear}.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. QUIMERAS & BINGOS */}
          {activeNodeId === 'chimeras' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <CapsuleRow
                activeId={chimeraTab}
                onChange={setChimeraTab}
                options={[
                  {
                    id: 'all',
                    label: 'Ver Tudo',
                    icon: '✨',
                    count: (chimeras.claimedCount || 0) + (bingos.completedCount || 0),
                  },
                  { id: 'chimeras', label: 'Quimeras', icon: '🧬', count: chimeras.claimedCount || 0 },
                  { id: 'bingos', label: 'Bingos', icon: '🎲', count: bingos.completedCount || 0 },
                ]}
              />

              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2.5 max-h-[330px]">
                {(chimeraTab === 'all' || chimeraTab === 'chimeras') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(chimeras.highlights || []).length > 0 ? (
                      (chimeras.highlights || []).map((ch) => (
                        <div
                          key={ch.id}
                          className="rounded-xl border border-purple-400/30 bg-zinc-900/75 p-2 flex items-center gap-2.5"
                        >
                          {ch.posterUrl ? (
                            <img
                              src={resolvePosterUrl(ch.posterUrl)}
                              alt={ch.title}
                              className="w-9 h-13 rounded-lg object-cover shrink-0"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-9 h-13 rounded-lg bg-purple-950/60 flex items-center justify-center shrink-0">
                              🧬
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black text-white truncate">{ch.title}</div>
                            {ch.recipeLabel && (
                              <div className="text-[9.5px] text-purple-200/80 truncate">{ch.recipeLabel}</div>
                            )}
                            <div className="text-[10px] font-mono mt-0.5 flex items-center gap-2">
                              {ch.xpAwarded > 0 && <span className="text-cyan-300">+{ch.xpAwarded} XP</span>}
                              {ch.goldAwarded > 0 && <span className="text-amber-300">+{ch.goldAwarded} 🪙</span>}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="col-span-full rounded-xl border border-dashed border-zinc-800 py-5 text-center text-xs text-zinc-500">
                        Nenhuma Quimera concluída em {selectedYear}.
                      </div>
                    )}
                  </div>
                )}

                {(chimeraTab === 'all' || chimeraTab === 'bingos') && (
                  <div className="flex flex-col gap-1.5">
                    <div className="text-[11px] font-mono text-emerald-300">
                      🎲 Cartelas de Bingo em {selectedYear} ({bingos.completedCount})
                    </div>
                    {(bingos.items || []).length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(bingos.items || []).map((b) => (
                          <div
                            key={b.id}
                            className="rounded-xl border border-emerald-400/30 bg-zinc-900/75 px-3 py-2 flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-zinc-100">🎲 Bingo {b.monthKey || `#${b.id}`}</span>
                            <div className="font-mono font-bold flex items-center gap-2">
                              {b.xpAwarded > 0 && <span className="text-cyan-300">+{b.xpAwarded} XP</span>}
                              {b.goldAwarded > 0 && <span className="text-amber-300">+{b.goldAwarded} 🪙</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-zinc-800 py-5 text-center text-xs text-zinc-500">
                        Nenhuma cartela de Bingo fechada em {selectedYear}.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. UNIVERSOS & MARCOS */}
          {activeNodeId === 'universes' && (
            <div className="flex flex-col gap-3 flex-1 min-h-0">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-zinc-900/75 border border-white/10 p-2.5">
                  <div className="text-[10px] font-mono text-zinc-400">Sagas 100%</div>
                  <div className="text-base font-black text-emerald-300">{universes.completionsCount}</div>
                </div>
                <div className="rounded-xl bg-zinc-900/75 border border-white/10 p-2.5">
                  <div className="text-[10px] font-mono text-zinc-400">Marcos Liberados</div>
                  <div className="text-base font-black text-white">{universes.checkpointsCount}</div>
                </div>
                <div className="rounded-xl bg-zinc-900/75 border border-white/10 p-2.5">
                  <div className="text-[10px] font-mono text-zinc-400">XP de Universos</div>
                  <div className="text-base font-black font-mono text-cyan-300">+{universes.totalXp} XP</div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 max-h-[290px]">
                {(universes.completedSagas || []).length > 0 ? (
                  (universes.completedSagas || []).map((s) => {
                    const tierMeta = formatGuildTierMeta(s.tier);
                    return (
                      <div
                        key={s.id}
                        className="rounded-xl border border-emerald-400/30 bg-zinc-900/75 px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl">{s.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{s.title}</div>
                            <div className="text-[10px] text-zinc-400 uppercase">{s.entityType}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${tierMeta.badgeClass}`}>
                            {tierMeta.dot} {tierMeta.label}
                          </span>
                          <span className="text-xs font-mono font-black text-cyan-300">+{s.xpAwarded} XP</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                    Nenhuma saga fechada 100% em {selectedYear} ({universes.checkpointsCount} marcos intermediários
                    alcançados).
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
