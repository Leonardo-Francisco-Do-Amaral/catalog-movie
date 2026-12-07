import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Eye, Lock, Play, RotateCcw, Trophy, Zap } from 'lucide-react';
import { formatGuildTierMeta } from '../../utils/retrospectiveHelpers';

const SEGMENT_COLORS = [
  'bg-amber-400',
  'bg-yellow-300',
  'bg-cyan-400',
  'bg-emerald-400',
  'bg-purple-400',
  'bg-sky-400',
  'bg-rose-400',
  'bg-fuchsia-400',
  'bg-lime-400',
];

export default function RetroAct5TreasuryStage({
  metaData,
  loading = false,
  selectedYear,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const [phase, setPhase] = useState('ready'); // 'ready' | 'counting' | 'open'
  const [litChests, setLitChests] = useState(0); // 0..4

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
    setPhase('ready');
    setLitChests(0);
  }, [clearTimers, selectedYear]);

  const countTreasure = useCallback(() => {
    clearTimers();
    const myRun = ++runIdRef.current;
    if (soundEnabled && audioEngine) audioEngine.unlock();
    setPhase('counting');
    setLitChests(0);

    [1, 2, 3, 4].forEach((idx) => {
      const t = setTimeout(() => {
        if (runIdRef.current !== myRun) return;
        setLitChests(idx);
        if (soundEnabled && audioEngine) {
          if (idx === 4) audioEngine.playFinale(false);
          else audioEngine.playGoldLock(0);
        }
        if (idx === 4) {
          setPhase('open');
          const doneT = setTimeout(() => {
            if (runIdRef.current !== myRun) return;
            onCompleteRef.current?.();
          }, 1200);
          timersRef.current.push(doneT);
        }
      }, 240 + (idx - 1) * 760);
      timersRef.current.push(t);
    });
  }, [audioEngine, clearTimers, soundEnabled]);

  useEffect(() => {
    if (!loading && metaData && autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        countTreasure();
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, countTreasure, loading, metaData]);

  const revealAll = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setLitChests(4);
    setPhase('open');
    if (soundEnabled && audioEngine) {
      audioEngine.unlock();
      audioEngine.playFinale(false);
    }
  }, [audioEngine, clearTimers, soundEnabled]);

  const resetVault = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setLitChests(0);
    setPhase('ready');
  }, [clearTimers]);

  if (loading) {
    return (
      <section className="rounded-3xl border border-amber-500/30 bg-zinc-950/90 p-8 text-center text-xs font-mono text-zinc-400">
        🪙 Pesando moedas e XP da Guilda em {selectedYear}...
      </section>
    );
  }

  if (!metaData) return null;

  const { xp, gold, achievements, currentProfile } = metaData;
  const { cards, chimeras, bingos, walkOfFame, trophies, universes, discoveries } = achievements;
  const totalXpSum = Math.max(1, xp.trackedTotal || 1);

  const goldSources = [
    { label: '🎬 Filmes', amount: gold.breakdown.moviesGold },
    { label: '🃏 Cartas', amount: gold.breakdown.cardsGold },
    { label: '🧬 Quimeras', amount: gold.breakdown.chimerasGold },
    { label: '🎲 Bingos', amount: gold.breakdown.bingosGold },
    { label: '🎁 Caixas Mist.', amount: gold.breakdown.mysteryBoxGold },
    { label: '✨ Cartas Especiais', amount: gold.breakdown.specialCardsGold },
  ];

  const isRevealed = phase === 'open';

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-500/35 bg-gradient-to-br from-[#171104] via-[#0b0907] to-black p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-400/45 bg-amber-500/15 text-[10px] font-black uppercase tracking-widest text-amber-200 mb-1.5">
            <Coins className="w-3.5 h-3.5" />
            <span>Ato V • Opção 2 • Cofre do Tesouro ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Fornalha de Ouro, Reator de XP & Baús da Guilda
          </h3>
          <p className="text-xs text-zinc-400">
            Abra os 4 baús da temporada para contabilizar seu tesouro de {selectedYear}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={countTreasure}
            disabled={phase === 'counting'}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{phase === 'counting' ? 'Contando Tesouro...' : 'Contar Tesouro'}</span>
          </button>

          {!isRevealed && (
            <button
              type="button"
              onClick={revealAll}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Abrir Baús</span>
            </button>
          )}

          {litChests > 0 && (
            <button
              type="button"
              onClick={resetVault}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Trancar</span>
            </button>
          )}
        </div>
      </div>

      {/* Fornalha Dual: Ouro & XP */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Fornalha de Ouro */}
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col gap-3 ${
            litChests >= 1
              ? 'border-amber-400/50 bg-black/55 shadow-xl'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              <span>Fornalha de Ouro ({selectedYear})</span>
            </span>
            <span className="text-xl font-black font-mono text-amber-200">
              {litChests >= 1 ? `+${gold.trackedEarned.toLocaleString('pt-BR')} 🪙` : '---'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {goldSources.map((gs) => (
              <div key={gs.label} className="rounded-xl bg-zinc-900/80 border border-white/10 p-2.5">
                <div className="text-[10px] text-zinc-400">{gs.label}</div>
                <div className="text-sm font-black font-mono text-amber-300 mt-0.5">
                  {litChests >= 1 ? `+${gs.amount} 🪙` : '—'}
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] font-mono text-zinc-400 pt-1 border-t border-white/10 flex justify-between">
            <span>Gasto rastreado no Bazar: {litChests >= 1 ? `${gold.trackedSpent} 🪙` : '—'}</span>
            <span className="text-amber-200">
              Cofre atual: {litChests >= 1 ? `${currentProfile.goldBalance} 🪙` : '—'}
            </span>
          </div>
        </div>

        {/* Reator de XP */}
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col gap-3 ${
            litChests >= 2
              ? 'border-cyan-400/45 bg-black/55 shadow-xl'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4" />
              <span>Reator de XP ({selectedYear})</span>
            </span>
            <span className="text-xl font-black font-mono text-cyan-200">
              {litChests >= 2 ? `+${xp.trackedTotal.toLocaleString('pt-BR')} XP` : '---'}
            </span>
          </div>

          {/* Barra segmentada proporcional */}
          <div className="w-full h-3.5 rounded-full bg-zinc-950 border border-white/10 overflow-hidden flex">
            {litChests >= 2 &&
              xp.breakdown.map((src, idx) => {
                const pct = Math.max(0, (src.xp / totalXpSum) * 100);
                if (pct <= 0) return null;
                return (
                  <div
                    key={src.key}
                    style={{ width: `${pct}%` }}
                    title={`${src.label}: +${src.xp} XP`}
                    className={`h-full ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`}
                  />
                );
              })}
          </div>

          <div className="flex flex-wrap gap-1.5 text-[10.5px] font-mono">
            {xp.breakdown
              .filter((s) => s.xp > 0)
              .map((src, idx) => (
                <span
                  key={src.key}
                  className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200 flex items-center gap-1.5"
                >
                  <span className={`w-2 h-2 rounded-full ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`} />
                  <span>{src.icon} {src.label}:</span>
                  <strong className="text-cyan-300">+{src.xp}</strong>
                </span>
              ))}
          </div>
        </div>
      </div>

      {/* Os 4 Baús Abaixo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Baú 1: Cartas & Quimeras */}
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col justify-between gap-2 ${
            litChests >= 3
              ? 'border-purple-400/50 bg-gradient-to-b from-purple-950/50 to-black shadow-lg'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/70'
          }`}
        >
          <div className="text-[10.5px] font-black uppercase tracking-wider text-purple-300">
            🃏 Baú I • Cartas & Quimeras
          </div>
          {litChests >= 3 ? (
            <>
              <div className="text-2xl font-black font-mono text-white">
                {cards.completedCount} <span className="text-xs text-zinc-400">cartas</span> •{' '}
                {chimeras.claimedCount} <span className="text-xs text-zinc-400">quim.</span>
              </div>
              <div className="text-[11px] font-mono text-purple-200">
                +{cards.totalXp + chimeras.totalXp} XP • +{cards.totalGold + chimeras.totalGold} 🪙
              </div>
            </>
          ) : (
            <div className="py-4 text-center text-zinc-600">
              <Lock className="w-5 h-5 mx-auto" />
            </div>
          )}
        </div>

        {/* Baú 2: Figurinhas & Bingos */}
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col justify-between gap-2 ${
            litChests >= 3
              ? 'border-fuchsia-400/50 bg-gradient-to-b from-fuchsia-950/45 to-black shadow-lg'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/70'
          }`}
        >
          <div className="text-[10.5px] font-black uppercase tracking-wider text-fuchsia-300">
            🌟 Baú II • Figurinhas & Bingos
          </div>
          {litChests >= 3 ? (
            <>
              <div className="text-2xl font-black font-mono text-white">
                {walkOfFame.packsCount} <span className="text-xs text-zinc-400">pacotes</span> •{' '}
                {bingos.completedCount} <span className="text-xs text-zinc-400">bingos</span>
              </div>
              <div className="text-[11px] font-mono text-fuchsia-200">
                {walkOfFame.evolvedStarsCount} estrelas evoluídas ({walkOfFame.extraStarsUnlocked}★ extras)
              </div>
            </>
          ) : (
            <div className="py-4 text-center text-zinc-600">
              <Lock className="w-5 h-5 mx-auto" />
            </div>
          )}
        </div>

        {/* Baú 3: Troféus & Universos */}
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col justify-between gap-2 ${
            litChests >= 4
              ? 'border-amber-400/50 bg-gradient-to-b from-amber-950/45 to-black shadow-lg'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/70'
          }`}
        >
          <div className="text-[10.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            <span>Baú III • Troféus & Sagas</span>
          </div>
          {litChests >= 4 ? (
            <>
              <div className="text-2xl font-black font-mono text-white">
                {trophies.unlockedCount} <span className="text-xs text-zinc-400">troféus</span> •{' '}
                {universes.completionsCount} <span className="text-xs text-zinc-400">sagas</span>
              </div>
              <div className="text-[11px] text-amber-200 truncate">
                {trophies.highlights[0]
                  ? `Destaque: ${trophies.highlights[0].icon} ${trophies.highlights[0].title} (${formatGuildTierMeta(trophies.highlights[0].tier).label})`
                  : `+${trophies.totalXp + universes.totalXp} XP totais`}
              </div>
            </>
          ) : (
            <div className="py-4 text-center text-zinc-600">
              <Lock className="w-5 h-5 mx-auto" />
            </div>
          )}
        </div>

        {/* Baú 4: Países & Anos Inéditos */}
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col justify-between gap-2 ${
            litChests >= 4
              ? 'border-sky-400/50 bg-gradient-to-b from-sky-950/45 to-black shadow-lg'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/70'
          }`}
        >
          <div className="text-[10.5px] font-black uppercase tracking-wider text-sky-300">
            🌍 Baú IV • Fronteiras Novas
          </div>
          {litChests >= 4 ? (
            <>
              <div className="text-2xl font-black font-mono text-white">
                {discoveries.newCountriesCount} <span className="text-xs text-zinc-400">países</span> •{' '}
                {discoveries.newYearsCount} <span className="text-xs text-zinc-400">anos</span>
              </div>
              <div className="text-[11px] font-mono text-sky-200">
                +{discoveries.newCountriesXp + discoveries.newYearsXp} XP em descobertas inéditas
              </div>
            </>
          ) : (
            <div className="py-4 text-center text-zinc-600">
              <Lock className="w-5 h-5 mx-auto" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
