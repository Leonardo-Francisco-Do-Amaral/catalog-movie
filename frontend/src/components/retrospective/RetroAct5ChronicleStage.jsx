import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Compass,
  Eye,
  Film,
  Lock,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  Zap,
} from 'lucide-react';
import { resolvePosterUrl } from '../../utils/analyticsEngine';
import { formatGuildTierMeta } from '../../utils/retrospectiveHelpers';

export default function RetroAct5ChronicleStage({
  metaData,
  loading = false,
  selectedYear,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const [step, setStep] = useState(0); // 0 = fechado, 1..4 capítulos
  const [opening, setOpening] = useState(false);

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
    setStep(0);
    setOpening(false);
  }, [clearTimers, selectedYear]);

  const startChronicle = useCallback(() => {
    clearTimers();
    const myRun = ++runIdRef.current;
    if (soundEnabled && audioEngine) audioEngine.unlock();
    setStep(0);
    setOpening(true);

    [1, 2, 3, 4].forEach((s, idx) => {
      const t = setTimeout(() => {
        if (runIdRef.current !== myRun) return;
        setStep(s);
        if (soundEnabled && audioEngine) {
          if (s === 4) audioEngine.playFinale(false);
          else audioEngine.playGoldLock(0);
        }
        if (s === 4) {
          setOpening(false);
          const doneT = setTimeout(() => {
            if (runIdRef.current !== myRun) return;
            onCompleteRef.current?.();
          }, 1200);
          timersRef.current.push(doneT);
        }
      }, 240 + idx * 800);
      timersRef.current.push(t);
    });
  }, [audioEngine, clearTimers, soundEnabled]);

  useEffect(() => {
    if (!loading && metaData && autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        startChronicle();
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, loading, metaData, startChronicle]);

  const revealAll = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setOpening(false);
    setStep(4);
    if (soundEnabled && audioEngine) {
      audioEngine.unlock();
      audioEngine.playFinale(false);
    }
  }, [audioEngine, clearTimers, soundEnabled]);

  const resetChronicle = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setOpening(false);
    setStep(0);
  }, [clearTimers]);

  if (loading) {
    return (
      <section className="rounded-3xl border border-emerald-500/30 bg-zinc-950/90 p-8 text-center text-xs font-mono text-zinc-400">
        ⏳ Consultando pergaminhos da Guilda em {selectedYear}...
      </section>
    );
  }

  if (!metaData) return null;

  const { xp, gold, achievements, currentProfile, isGuildEra } = metaData;
  const { cards, chimeras, bingos, walkOfFame, trophies, universes, discoveries } = achievements;
  const maxXpItem = Math.max(1, ...(xp.breakdown || []).map((x) => x.xp || 0));

  return (
    <section className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-[#071512] via-[#090d14] to-black p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 text-[10px] font-black uppercase tracking-widest text-emerald-200 mb-1.5">
            <ScrollText className="w-3.5 h-3.5" />
            <span>Ato V • Opção 1 • Tomo da Guilda ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Crônica de Conquistas, XP & Ouro da Temporada
          </h3>
          <p className="text-xs text-zinc-400">
            {isGuildEra
              ? `Resumo completo de Troféus, Cartas, Quimeras, Bingos, Figurinhas, XP e Ouro obtidos em ${selectedYear}.`
              : `Os módulos da Guilda nasceram em 2026 — abaixo estão as descobertas de países, anos e filmes de ${selectedYear}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startChronicle}
            disabled={opening}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{opening ? 'Abrindo Tomo...' : step >= 4 ? 'Reabrir Crônica' : 'Abrir Crônica'}</span>
          </button>

          {step < 4 && (
            <button
              type="button"
              onClick={revealAll}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Revelar Tudo</span>
            </button>
          )}

          {step > 0 && (
            <button
              type="button"
              onClick={resetChronicle}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Fechar</span>
            </button>
          )}
        </div>
      </div>

      {/* Capítulo I: Cofre de XP & Ouro */}
      <div
        className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col gap-4 ${
          step >= 1
            ? 'border-amber-400/40 bg-black/50 shadow-xl'
            : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>Capítulo I • Forja de XP & Ouro ({selectedYear})</span>
          </span>
          {step >= 1 && currentProfile && (
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 font-bold">
              Nível Atual {currentProfile.level} • {currentProfile.levelTitle}
            </span>
          )}
        </div>

        {step >= 1 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 flex flex-col gap-2.5">
              <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3.5">
                <div className="text-[10px] font-black uppercase text-cyan-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>XP Rastreado no Ano</span>
                </div>
                <div className="text-3xl font-black font-mono text-white mt-0.5">
                  +{xp.trackedTotal.toLocaleString('pt-BR')} <span className="text-sm text-cyan-300">XP</span>
                </div>
              </div>

              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
                <div className="text-[10px] font-black uppercase text-amber-200 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" />
                  <span>Ouro Obtido no Ano</span>
                </div>
                <div className="text-3xl font-black font-mono text-white mt-0.5">
                  +{gold.trackedEarned.toLocaleString('pt-BR')} <span className="text-sm">🪙</span>
                </div>
                <div className="text-[10.5px] font-mono text-zinc-300 mt-1">
                  Filmes {gold.breakdown.moviesGold} • Cartas {gold.breakdown.cardsGold} • Quim.{' '}
                  {gold.breakdown.chimerasGold} • Bingos {gold.breakdown.bingosGold} • Caixas{' '}
                  {gold.breakdown.mysteryBoxGold}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-2">
              {xp.breakdown.map((src) => {
                const barW = src.xp > 0 ? Math.max(8, Math.round((src.xp / maxXpItem) * 100)) : 0;
                return (
                  <div
                    key={src.key}
                    className="rounded-xl border border-white/10 bg-zinc-900/75 px-3 py-2 flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-zinc-200 truncate">
                        {src.icon} {src.label}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">{src.count}</span>
                    </div>
                    <div className="text-sm font-black font-mono text-cyan-300">
                      +{src.xp.toLocaleString('pt-BR')} XP
                    </div>
                    <div className="w-full h-1 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300"
                        style={{ width: `${barW}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="h-24 flex items-center justify-center text-xs text-zinc-600 gap-2">
            <Lock className="w-4 h-4" />
            <span>Aguardando abertura do Tomo...</span>
          </div>
        )}
      </div>

      {/* Capítulo II: Cartas, Quimeras & Bingos */}
      <div
        className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col gap-3 ${
          step >= 2
            ? 'border-purple-400/35 bg-black/50 shadow-xl'
            : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
        }`}
      >
        <span className="text-xs font-black uppercase tracking-wider text-purple-300">
          Capítulo II • Cartas Concluídas, Quimeras & Bingos
        </span>

        {step >= 2 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-zinc-900/75 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-black text-white">
                <span>🃏 Cartas Concluídas</span>
                <span className="text-amber-300 font-mono">{cards.completedCount}</span>
              </div>
              <div className="text-[11px] font-mono text-zinc-300">
                +{cards.totalXp} XP • +{cards.totalGold} 🪙 • {cards.declinedCount} recusadas
              </div>
              {cards.highlights[0] && (
                <div className="flex items-center gap-2 pt-1 border-t border-white/10">
                  {cards.highlights[0].posterUrl && (
                    <img
                      src={resolvePosterUrl(cards.highlights[0].posterUrl)}
                      alt={cards.highlights[0].title}
                      className="w-10 aspect-[2/3] rounded object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 text-[11px]">
                    <div className="font-bold text-white truncate">{cards.highlights[0].title}</div>
                    <div className="text-zinc-400 font-mono">
                      +{cards.highlights[0].xpAwarded} XP / +{cards.highlights[0].goldAwarded} 🪙
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-zinc-900/75 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-black text-white">
                <span>🧬 Quimeras Concluídas</span>
                <span className="text-emerald-300 font-mono">{chimeras.claimedCount}</span>
              </div>
              <div className="text-[11px] font-mono text-zinc-300">
                +{chimeras.totalXp} XP • +{chimeras.totalGold} 🪙
              </div>
              {chimeras.highlights[0] ? (
                <div className="flex items-center gap-2 pt-1 border-t border-white/10">
                  {chimeras.highlights[0].posterUrl && (
                    <img
                      src={resolvePosterUrl(chimeras.highlights[0].posterUrl)}
                      alt={chimeras.highlights[0].title}
                      className="w-10 aspect-[2/3] rounded object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 text-[11px]">
                    <div className="font-bold text-white truncate">{chimeras.highlights[0].title}</div>
                    <div className="text-zinc-400 font-mono">
                      +{chimeras.highlights[0].xpAwarded} XP / +{chimeras.highlights[0].goldAwarded} 🪙
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-zinc-500 pt-1">Nenhuma Quimera resgatada em {selectedYear}.</div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-zinc-900/75 p-3 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-xs font-black text-white">
                <span>🎲 Bingos Concluídos</span>
                <span className="text-cyan-300 font-mono">{bingos.completedCount}</span>
              </div>
              <div className="text-lg font-black font-mono text-white">
                +{bingos.totalXp} XP <span className="text-amber-300">/ +{bingos.totalGold} 🪙</span>
              </div>
              <div className="text-[11px] text-zinc-400">
                Cartelas e linhas encerradas durante {selectedYear}.
              </div>
            </div>
          </div>
        ) : (
          <div className="h-16 flex items-center justify-center text-xs text-zinc-600 gap-2">
            <Lock className="w-4 h-4" />
            <span>Aguardando Capítulo II...</span>
          </div>
        )}
      </div>

      {/* Capítulo III & IV: Troféus, Figurinhas, Universos & Descobertas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col gap-3 ${
            step >= 3
              ? 'border-yellow-400/35 bg-black/50 shadow-xl'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
          }`}
        >
          <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            <span>Capítulo III • Troféus, Figurinhas & Universos</span>
          </span>

          {step >= 3 ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-zinc-900 border border-white/10 p-2.5">
                  <div className="text-lg font-black font-mono text-amber-300">{trophies.unlockedCount}</div>
                  <div className="text-[10px] text-zinc-400">🏆 Troféus</div>
                </div>
                <div className="rounded-xl bg-zinc-900 border border-white/10 p-2.5">
                  <div className="text-lg font-black font-mono text-fuchsia-300">
                    {walkOfFame.packsCount}
                  </div>
                  <div className="text-[10px] text-zinc-400">🌟 Pacotes Calçada</div>
                </div>
                <div className="rounded-xl bg-zinc-900 border border-white/10 p-2.5">
                  <div className="text-lg font-black font-mono text-cyan-300">
                    {universes.completionsCount}
                  </div>
                  <div className="text-[10px] text-zinc-400">🌌 Sagas 100%</div>
                </div>
              </div>

              {trophies.highlights.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {trophies.highlights.slice(0, 4).map((tr) => {
                    const tm = formatGuildTierMeta(tr.tier);
                    return (
                      <span
                        key={tr.id}
                        className={`px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${tm.badgeClass}`}
                      >
                        {tr.icon} {tr.title}
                      </span>
                    );
                  })}
                </div>
              )}

              {walkOfFame.highlights.length > 0 && (
                <div className="text-[11px] text-zinc-300 bg-zinc-900/60 border border-white/5 rounded-xl px-3 py-2">
                  🌟 Calçada: <strong className="text-white">{walkOfFame.evolvedStarsCount} estrelas</strong>{' '}
                  evoluídas ({walkOfFame.extraStarsUnlocked} estrelas extras) — destaque para{' '}
                  <strong className="text-amber-300">{walkOfFame.highlights[0].name}</strong> (
                  {formatGuildTierMeta(walkOfFame.highlights[0].toTier).label})
                </div>
              )}
            </div>
          ) : (
            <div className="h-24 flex items-center justify-center text-xs text-zinc-600 gap-2">
              <Lock className="w-4 h-4" />
              <span>Aguardando Capítulo III...</span>
            </div>
          )}
        </div>

        <div
          className={`rounded-2xl border p-4 transition-all duration-700 flex flex-col gap-3 ${
            step >= 4
              ? 'border-sky-400/40 bg-black/50 shadow-xl'
              : 'opacity-25 grayscale border-zinc-800 bg-zinc-950/60 select-none'
          }`}
        >
          <span className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
            <Compass className="w-4 h-4" />
            <span>Capítulo IV • Territórios & Anos Inéditos</span>
          </span>

          {step >= 4 ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-zinc-900 border border-white/10 p-3">
                  <div className="text-[10px] text-sky-300 font-bold uppercase">🌍 Países Inéditos</div>
                  <div className="text-2xl font-black font-mono text-white">
                    {discoveries.newCountriesCount}
                  </div>
                  <div className="text-[10.5px] font-mono text-zinc-400">+{discoveries.newCountriesXp} XP</div>
                </div>
                <div className="rounded-xl bg-zinc-900 border border-white/10 p-3">
                  <div className="text-[10px] text-amber-300 font-bold uppercase">⏳ Anos Inéditos</div>
                  <div className="text-2xl font-black font-mono text-white">
                    {discoveries.newYearsCount}
                  </div>
                  <div className="text-[10.5px] font-mono text-zinc-400">+{discoveries.newYearsXp} XP</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {discoveries.newCountries.slice(0, 6).map((c) => (
                  <span
                    key={c.code}
                    className="px-2 py-0.5 rounded-full border border-sky-400/35 bg-sky-500/15 text-[10.5px] font-bold text-sky-200"
                  >
                    🌍 {c.name}
                  </span>
                ))}
                {discoveries.newYears.slice(0, 6).map((y) => (
                  <span
                    key={y.year}
                    className="px-2 py-0.5 rounded-full border border-amber-400/35 bg-amber-500/15 text-[10.5px] font-mono font-bold text-amber-200"
                  >
                    ⏳ {y.year}
                  </span>
                ))}
                {discoveries.newCountriesCount === 0 && discoveries.newYearsCount === 0 && (
                  <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                    <Film className="w-3.5 h-3.5" />
                    <span>Territórios revisitados nesta temporada.</span>
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="h-24 flex items-center justify-center text-xs text-zinc-600 gap-2">
              <Lock className="w-4 h-4" />
              <span>Aguardando Capítulo IV...</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
